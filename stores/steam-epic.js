// Nova — jeux Steam et Epic, état des mises à jour Steam et images officielles (voir index.js pour les autres boutiques)
const fs = require('fs');
const path = require('path');

const STEAM_DIR = 'C:\\Program Files (x86)\\Steam';
const NOT_GAMES = /redistributable|steamworks|proton|sdk|dedicated server|soundtrack|steamvr|wallpaper engine/i;

// Quelques jeux connus hors Steam mais dont les images officielles existent sur Steam
const KNOWN_STEAM = { 'rocket league': 252950, 'wakfu': 215080 };

const readSafe = (p) => { try { return fs.readFileSync(p, 'utf8'); } catch { return ''; } };
const vdfVal = (txt, key) => (txt.match(new RegExp(`"${key}"\\s+"([^"]*)"`, 'i')) || [])[1];

function steamLibraries() {
  const txt = readSafe(path.join(STEAM_DIR, 'steamapps', 'libraryfolders.vdf'));
  const libs = [...txt.matchAll(/"path"\s+"([^"]+)"/g)].map((m) => m[1].replace(/\\\\/g, '\\'));
  if (!libs.length && fs.existsSync(STEAM_DIR)) libs.push(STEAM_DIR);
  return libs.map((l) => path.join(l, 'steamapps'));
}

// Jeux Steam installés + état de mise à jour lu dans les fichiers de Steam
function steamGames() {
  const out = [];
  for (const dir of steamLibraries()) {
    let files = [];
    try { files = fs.readdirSync(dir).filter((f) => /^appmanifest_\d+\.acf$/.test(f)); } catch { continue; }
    for (const f of files) {
      const txt = readSafe(path.join(dir, f));
      const appid = +vdfVal(txt, 'appid'), name = vdfVal(txt, 'name') || '';
      if (!appid || NOT_GAMES.test(name) || appid === 228980) continue;
      const flags = +vdfVal(txt, 'StateFlags') || 0;
      const toDl = +vdfVal(txt, 'BytesToDownload') || 0, dl = +vdfVal(txt, 'BytesDownloaded') || 0;
      const updating = !!(flags & 1024) || !!(flags & 256);
      const installing = !(flags & 4); // pas encore complètement installé
      out.push({
        kind: 'steam', appid, name, installing,
        update: !!(flags & 2) || updating,
        updating, pct: (updating || installing) && toDl ? Math.round((dl / toDl) * 100) : null,
        size: toDl,
        launch: `steam://rungameid/${appid}`,
      });
    }
  }
  return out;
}

// Jeux Epic installés (les outils comme Unreal Engine sont ignorés)
function epicGames() {
  const dir = 'C:\\ProgramData\\Epic\\EpicGamesLauncher\\Data\\Manifests';
  let files = [];
  try { files = fs.readdirSync(dir).filter((f) => f.endsWith('.item')); } catch { return []; }
  return files.map((f) => { try { return JSON.parse(readSafe(path.join(dir, f))); } catch { return null; } })
    .filter((j) => j && (j.AppCategories || []).includes('games') && !(j.AppCategories || []).includes('plugins') && !/unreal engine|bridge|fab/i.test(j.DisplayName))
    .map((j) => ({
      kind: 'epic', appName: j.AppName, name: j.DisplayName.replace(/[®™]/g, ''),
      dir: j.InstallLocation || null,
      exe: j.InstallLocation && j.LaunchExecutable ? path.join(j.InstallLocation, j.LaunchExecutable) : null,
      launch: `com.epicgames.launcher://apps/${j.CatalogNamespace}%3A${j.CatalogItemId}%3A${j.AppName}?action=launch&silent=true`,
    }));
}

// Relie un raccourci du Bureau à sa boutique
function storeOf(entry, steam, epic) {
  const u = entry.url || '';
  const sid = +(u.match(/steam:\/\/rungameid\/(\d+)/i) || [])[1];
  if (sid) return steam.find((s) => s.appid === sid) || { kind: 'steam', appid: sid, launch: u };
  const ep = epic.find((e) => u.includes(e.appName));
  if (ep) return ep;
  if (/^zaap:/i.test(u) || /zaap:\/\//i.test(entry.args || '')) return { kind: 'ankama' };
  if (/googleplaygames:/i.test(u)) return { kind: 'googleplay' };
  return null;
}

const norm = (s) => s.toLowerCase().replace(/[®™:]/g, '').replace(/\s+/g, ' ').trim();
const artAppid = (name, store) => store?.appid || KNOWN_STEAM[norm(name)] || null;

// ---------- Images officielles (cache local de Steam, sinon serveur d'images de Steam) ----------
const ART_FILES = { hero: 'library_hero.jpg', logo: 'logo.png', cover: 'library_600x900.jpg' };
function findInSteamCache(appid, file) {
  const base = path.join(STEAM_DIR, 'appcache', 'librarycache', String(appid));
  const direct = path.join(base, file);
  if (fs.existsSync(direct)) return direct;
  try {
    for (const d of fs.readdirSync(base, { withFileTypes: true })) {
      if (d.isDirectory()) { const p = path.join(base, d.name, file); if (fs.existsSync(p)) return p; }
    }
  } catch {}
  const flat = path.join(STEAM_DIR, 'appcache', 'librarycache', `${appid}_${file}`);
  return fs.existsSync(flat) ? flat : null;
}

async function artFor(appid, cacheDir, net, keys = Object.keys(ART_FILES)) {
  const res = {};
  fs.mkdirSync(cacheDir, { recursive: true });
  for (const [k, file] of Object.entries(ART_FILES).filter(([k]) => keys.includes(k))) {
    let p = findInSteamCache(appid, file);
    if (!p) {
      const cached = path.join(cacheDir, `${appid}_${file}`);
      const missing = cached + '.none';
      if (fs.existsSync(cached)) p = cached;
      else if (!fs.existsSync(missing)) {
        try {
          const r = await net.fetch(`https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}/${file}`);
          if (r.ok) { fs.writeFileSync(cached, Buffer.from(await r.arrayBuffer())); p = cached; }
          else if (r.status === 404) fs.writeFileSync(missing, '');
        } catch {}
      }
    }
    if (p) res[k] = `data:image/${file.endsWith('.png') ? 'png' : 'jpeg'};base64,${fs.readFileSync(p).toString('base64')}`;
  }
  return res;
}

// ---------- Installer un jeu ----------
const steamInstalled = () => fs.existsSync(path.join(STEAM_DIR, 'steam.exe'));

// Recherche dans le catalogue Steam (API publique de la boutique)
async function searchSteam(q, lang, net) {
  const u = `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(q)}&l=${lang === 'en' ? 'english' : 'french'}&cc=FR`;
  const r = await net.fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json();
  return (j.items || []).filter((i) => i.type === 'app').slice(0, 12).map((i) => ({
    appid: i.id, name: i.name,
    price: i.price ? { cents: i.price.final, currency: i.price.currency } : null, // null = gratuit
  }));
}

// Jeux gratuits bien connus. Sur Steam : installés directement. Ailleurs : page officielle de téléchargement.
const FREE_GAMES = [
  { key: 'cs2', name: 'Counter-Strike 2', steam: 730 },
  { key: 'dota', name: 'Dota 2', steam: 570 },
  { key: 'tf2', name: 'Team Fortress 2', steam: 440 },
  { key: 'pubg', name: 'PUBG: Battlegrounds', steam: 578080 },
  { key: 'warframe', name: 'Warframe', steam: 230410 },
  { key: 'apex', name: 'Apex Legends', steam: 1172470 },
  { key: 'destiny', name: 'Destiny 2', steam: 1085660 },
  { key: 'warthunder', name: 'War Thunder', steam: 236390 },
  { key: 'wakfu', name: 'WAKFU', steam: 215080 },
  { key: 'rivals', name: 'Marvel Rivals', steam: 2767030 },
  { key: 'lol', name: 'League of Legends', site: 'Riot Games', url: { fr: 'https://www.leagueoflegends.com/fr-fr/download/', en: 'https://www.leagueoflegends.com/en-gb/download/' } },
  { key: 'valorant', name: 'Valorant', site: 'Riot Games', url: { fr: 'https://playvalorant.com/fr-fr/download/', en: 'https://playvalorant.com/en-gb/download/' } },
  { key: 'fortnite', name: 'Fortnite', site: 'Epic Games', url: { fr: 'https://store.epicgames.com/fr/p/fortnite', en: 'https://store.epicgames.com/en-US/p/fortnite' } },
  { key: 'dofus', name: 'Dofus', site: 'Ankama', url: { fr: 'https://www.dofus.com/fr/mmorpg/telecharger', en: 'https://www.dofus.com/en/mmorpg/download' } },
  { key: 'minecraft', name: 'Minecraft', site: 'Mojang', url: { fr: 'https://www.minecraft.net/fr-fr/download', en: 'https://www.minecraft.net/en-us/download' } },
  { key: 'roblox', name: 'Roblox', site: 'Roblox', url: { fr: 'https://www.roblox.com/download', en: 'https://www.roblox.com/download' } },
  { key: 'hearthstone', name: 'Hearthstone', site: 'Blizzard', url: { fr: 'https://hearthstone.blizzard.com/fr-fr', en: 'https://hearthstone.blizzard.com/en-us' } },
  { key: 'genshin', name: 'Genshin Impact', site: 'HoYoverse', url: { fr: 'https://genshin.hoyoverse.com/fr/', en: 'https://genshin.hoyoverse.com/en/' } },
];

module.exports = { steamGames, epicGames, storeOf, artAppid, artFor, steamInstalled, searchSteam, FREE_GAMES };
