// Nova — jeux Ankama installés : Ankama Launcher 2 (zaap2/games.json) d'abord, puis l'ancien launcher (zaap/release.json)
const path = require('path');
const { firstExe } = require('./util');

const ANKAMA_NAMES = {
  'dofus/dofus3': 'Dofus 3', 'dofus/main': 'Dofus', 'dofus/beta': 'Dofus (bêta)', 'retro/main': 'Dofus Retro',
  'wakfu/main': 'Wakfu', 'waven/main': 'Waven', 'krosmaga/main': 'Krosmaga',
};
const nameOf = (game, release) => ANKAMA_NAMES[`${game}/${release}`] || (game.charAt(0).toUpperCase() + game.slice(1) + (release !== 'main' ? ` ${release}` : ''));

// zaap2/games.json : « gameReleases » → "<jeu>/<version>/windows"
function parseZaap2(txt) {
  let j;
  try { j = JSON.parse(txt); } catch { return []; }
  const out = [];
  for (const [key, v] of Object.entries((j && j.gameReleases) || {})) {
    const m = key.match(/^([^/]+)\/([^/]+)\/windows$/);
    if (!m || !v || v.installState !== 'ready' || !v.installLocation) continue;
    out.push({ game: m[1], release: m[2], dir: String(v.installLocation) });
  }
  return out;
}

// zaap/repositories/production/<jeu>/<version>/release.json (ancien launcher)
function parseZaapRelease(txt) {
  let j;
  try { j = JSON.parse(txt); } catch { return null; }
  if (!j || !j.gameUid || !j.name || !j.location || j.isInstalling) return null;
  if (!Array.isArray(j.installedFragments) || !j.installedFragments.length) return null;
  return { game: String(j.gameUid), release: String(j.name), dir: String(j.location) };
}

function ankamaGames(deps) {
  const z2 = path.join(deps.appData, 'zaap2');
  const z1 = path.join(deps.appData, 'zaap', 'repositories', 'production');
  const found = new Map();
  const gamesJson = path.join(z2, 'games.json');
  if (deps.exists(gamesJson)) {
    let txt = '';
    try { txt = deps.readFile(gamesJson); } catch {} // illisible : on se rabat sur l'ancien launcher
    for (const r of parseZaap2(txt)) found.set(`${r.game}/${r.release}`, r);
  }

  // Ancien launcher : seulement les versions inconnues de zaap2 et dont le dossier contient encore un exe
  let games = [];
  try { games = deps.exists(z1) ? deps.readdir(z1) || [] : []; } catch {}
  for (const game of games) {
    let rels = [];
    try { rels = deps.readdir(path.join(z1, game)) || []; } catch {}
    for (const release of rels) {
      const key = `${game}/${release}`;
      if (found.has(key)) continue;
      const f = path.join(z1, game, release, 'release.json');
      if (!deps.exists(f)) continue;
      let r;
      try { r = parseZaapRelease(deps.readFile(f)); } catch { continue; } // un fichier illisible n'écarte que ce jeu
      if (!r || !deps.exists(r.dir) || !firstExe(r.dir, deps)) continue;
      found.set(key, r);
    }
  }

  const out = [];
  for (const [key, r] of found) {
    if (!deps.exists(r.dir)) continue;
    const exe = firstExe(r.dir, deps, /dofus|wakfu|waven|retro|krosmaga/i);
    const ico2 = path.join(z2, 'repositories', 'production', r.game, r.release, 'windows', 'assets', 'shortcut.ico');
    const ico1 = path.join(z1, r.game, r.release, 'data', 'shortcut.ico');
    out.push({
      kind: 'ankama', id: key, name: nameOf(r.game, r.release), dir: r.dir, exe,
      iconPath: deps.exists(ico2) ? ico2 : deps.exists(ico1) ? ico1 : exe,
      launch: `zaap://Krosmoz/game/${r.game}/${r.release}/windows?launch`,
      match: [key],
    });
  }
  return out;
}

module.exports = { parseZaap2, parseZaapRelease, ankamaGames, ANKAMA_NAMES };
