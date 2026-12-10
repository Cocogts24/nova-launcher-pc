// Nova — jeux Riot installés (fichiers du Riot Client dans ProgramData), lancés par RiotClientServices.exe
const path = require('path');
const { firstExe } = require('./util');

const RIOT_NAMES = { league_of_legends: 'League of Legends', valorant: 'VALORANT', bacon: 'Legends of Runeterra', teamfighttactics: 'Teamfight Tactics', lion: '2XKO' };
// Exécutable qui porte l'icône du jeu, selon le produit
const EXES = { league_of_legends: 'LeagueClient.exe', teamfighttactics: 'LeagueClient.exe', valorant: 'live\\VALORANT.exe', bacon: 'live\\LoR.exe' };

const win = (p) => (p ? String(p).replace(/\//g, '\\').replace(/\\+$/, '') : null);

// product_settings.yaml : seuls les deux chemins nous intéressent
function parseProductSettings(txt) {
  const get = (k) => {
    const m = String(txt || '').match(new RegExp(`^\\s*${k}:\\s*"?([^"\\r\\n]+?)"?\\s*$`, 'm'));
    return m ? win(m[1].trim()) : null;
  };
  return { fullPath: get('product_install_full_path'), root: get('product_install_root') };
}

function riotGames(deps) {
  const base = path.join(deps.programData, 'Riot Games');
  const installs = path.join(base, 'RiotClientInstalls.json');
  if (!deps.exists(installs)) return [];
  let rc = null;
  try {
    const j = JSON.parse(deps.readFile(installs));
    rc = win(j.rc_default || j.rc_live || Object.values(j.patchlines || {})[0]);
  } catch { return []; }
  if (!rc || !deps.exists(rc)) return [];

  const meta = path.join(base, 'Metadata');
  let dirs = [];
  try { dirs = deps.readdir(meta) || []; } catch { return []; }
  const out = [];
  for (const d of dirs) {
    const m = d.match(/^([a-z0-9_]+)\.([a-z0-9_]+)$/i); // « league_of_legends.live » (pas « ….live.game_patch »)
    if (!m) continue;
    const [, product, patchline] = m;
    const file = path.join(meta, d, `${d}.product_settings.yaml`);
    if (!deps.exists(file)) continue;
    let settings;
    try { settings = parseProductSettings(deps.readFile(file)); } catch { continue; } // un fichier illisible n'écarte que ce produit
    const { fullPath, root } = settings;
    const dir = fullPath && deps.exists(fullPath) ? fullPath : null;
    let exeDir = dir;
    if (!dir) {
      // TFT vit dans le client de LoL : pas de dossier propre
      if (product !== 'teamfighttactics' || !root) continue;
      const lol = path.join(root, 'League of Legends');
      if (!deps.exists(lol)) continue;
      exeDir = lol;
    }
    const known = EXES[product] ? path.join(exeDir, EXES[product]) : null;
    const exe = known && deps.exists(known) ? known : firstExe(exeDir, deps);
    const name = (RIOT_NAMES[product] || product) + (patchline.toLowerCase() !== 'live' ? ` (${patchline.toUpperCase()})` : '');
    out.push({
      kind: 'riot', id: `${product}.${patchline}`, name, dir, exe, iconPath: exe,
      launch: { file: rc, args: [`--launch-product=${product}`, `--launch-patchline=${patchline}`] },
      match: [`--launch-product=${product}`],
    });
  }
  return out;
}

module.exports = { parseProductSettings, riotGames, RIOT_NAMES };
