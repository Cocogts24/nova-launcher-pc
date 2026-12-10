// Nova — jeux du Microsoft Store / Xbox : paquets Windows (AppModel) dont le dossier porte un MicrosoftGame.config
const path = require('path');

// « Microsoft.4297127D64EC6_2.6.2.0_x64__8wekyb3d8bbwe » → « Microsoft.4297127D64EC6_8wekyb3d8bbwe »
function familyName(fullName) {
  const s = String(fullName || '');
  const name = s.split('_')[0];
  const pub = (s.match(/__([^_]+)$/) || [])[1];
  return pub ? `${name}_${pub}` : name;
}

const attr = (tag, name) => (tag.match(new RegExp(`\\b${name}="([^"]*)"`)) || [])[1] || null;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// AppxManifest.xml : première <Application> et ses VisualElements
function parseAppxManifest(xml) {
  const s = String(xml || '');
  const app = s.match(/<Application\b[^>]*>/);
  if (!app) return { appId: null, displayName: null, logo: null };
  const end = s.indexOf('</Application>', app.index);
  const block = s.slice(app.index, end < 0 ? undefined : end);
  const ve = block.match(/<[\w:]*VisualElements\b[^>]*>/);
  return { appId: attr(app[0], 'Id'), displayName: ve ? attr(ve[0], 'DisplayName') : null, logo: ve ? attr(ve[0], 'Square150x150Logo') : null };
}

// MicrosoftGame.config : le nom affiché dans le Store
function parseGameConfig(xml) {
  const sv = String(xml || '').match(/<ShellVisuals\b[^>]*>/);
  return { name: sv ? attr(sv[0], 'DefaultDisplayName') : null };
}

// Les logos existent en plusieurs échelles (Logo.scale-200.png) : on prend la plus grande
function findLogo(root, logoRel, deps) {
  if (!logoRel) return null;
  const rel = String(logoRel).replace(/\//g, '\\');
  const dir = path.join(root, path.dirname(rel));
  const ext = path.extname(rel), base = path.basename(rel, ext);
  let names = [];
  try { names = deps.readdir(dir) || []; } catch { return null; }
  const re = new RegExp(`^${esc(base)}(?:\\.scale-(\\d+))?${esc(ext)}$`, 'i');
  let best = null, bestScale = -1;
  for (const n of names) {
    const m = n.match(re);
    if (!m) continue;
    const scale = m[1] ? +m[1] : 0;
    if (scale > bestScale) { bestScale = scale; best = n; }
  }
  return best ? path.join(dir, best) : null;
}

const NOT_GAMES = /\bxbox\b|gaming services/i;

function msstoreGames(reg, deps) {
  const out = [];
  for (const { id, root } of reg.appx || []) {
    if (!id || !root) continue;
    const cfg = path.join(root, 'MicrosoftGame.config');
    if (!deps.exists(cfg)) continue;
    let name = null, manifest = { appId: null, displayName: null, logo: null };
    try { name = parseGameConfig(deps.readFile(cfg)).name; } catch {}
    try { manifest = parseAppxManifest(deps.readFile(path.join(root, 'AppxManifest.xml'))); } catch {}
    name = name || manifest.displayName || '';
    if (!name || /^ms-resource:/i.test(name)) name = id.split('_')[0]; // nom dans un fichier de ressources : on prend celui du paquet
    if (!manifest.appId || NOT_GAMES.test(name)) continue;
    const fam = familyName(id);
    out.push({
      kind: 'msstore', id: fam, name, dir: root, exe: null,
      iconPath: findLogo(root, manifest.logo, deps),
      launch: { file: 'explorer.exe', args: [`shell:AppsFolder\\${fam}!${manifest.appId}`] },
      match: [],
    });
  }
  return out;
}

module.exports = { familyName, parseAppxManifest, parseGameConfig, findLogo, msstoreGames };
