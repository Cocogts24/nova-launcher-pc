// Nova — boutiques : Steam et Epic (steam-epic.js), plus Battle.net, Riot, Ankama, Google Play Games,
// Microsoft Store, Ubisoft, GOG et EA, agrégés ici et fusionnés avec les raccourcis du Bureau.
const fs = require('fs');
const steamEpic = require('./steam-epic');
const { readRegistry, EMPTY_REGISTRY } = require('./registry');
const { norm } = require('./util');
const { battlenetGames } = require('./battlenet');
const { ubisoftGames } = require('./ubisoft');
const { gogGames } = require('./gog');
const { eaGames } = require('./ea');
const { riotGames } = require('./riot');
const { ankamaGames } = require('./ankama');
const { googleplayGames } = require('./googleplay');
const { msstoreGames } = require('./msstore');

const FS_DEPS = {
  exists: (p) => { try { return !!p && fs.existsSync(p); } catch { return false; } },
  readFile: (p) => fs.readFileSync(p, 'utf8'),
  readFileBuffer: (p) => fs.readFileSync(p),
  readdir: (d) => fs.readdirSync(d),
};

// Tous les jeux des « autres » boutiques. opts.readLnk : shell.readShortcutLink d'Electron (icône des raccourcis Google Play).
async function otherStoreGames(opts = {}) {
  const deps = {
    ...FS_DEPS,
    appData: opts.appData || process.env.APPDATA || '',
    programData: opts.programData || process.env.ProgramData || 'C:\\ProgramData',
    readLnk: opts.readLnk || (() => ({})),
  };
  const errors = Array.isArray(opts.errors) ? opts.errors : null; // pour le rapport de détection
  let reg = EMPTY_REGISTRY;
  try { reg = await (opts.readRegistry || readRegistry)(); } catch (x) { if (errors) errors.push(`registre : ${x.message || x}`); }
  const readers = [
    ['battlenet', () => battlenetGames(reg, deps)], ['ubisoft', () => ubisoftGames(reg, deps)], ['gog', () => gogGames(reg, deps)], ['ea', () => eaGames(reg, deps)],
    ['riot', () => riotGames(deps)], ['ankama', () => ankamaGames(deps)], ['googleplay', () => googleplayGames(deps)], ['msstore', () => msstoreGames(reg, deps)],
  ];
  const out = [];
  for (const [name, read] of readers) { try { out.push(...read()); } catch (x) { if (errors) errors.push(`${name} : ${x.message || x}`); } } // un lecteur qui casse ne cache pas les autres
  return out;
}

// Un raccourci du Bureau et un jeu de boutique sont le même jeu si le raccourci pointe dans son dossier,
// si son lien ou ses arguments portent l'identifiant du jeu, ou si les noms normalisés sont égaux.
function matchStore(entry, game) {
  const win = (p) => String(p || '').toLowerCase().replace(/\//g, '\\'); // Ubisoft enregistre ses dossiers avec des /
  const target = win(entry.target);
  if (game.dir && target) {
    const dir = win(game.dir).replace(/\\+$/, '') + '\\';
    if (target.startsWith(dir)) return true;
  }
  const hay = `${entry.url || ''} ${entry.args || ''}`.toLowerCase();
  if (hay.trim() && (game.match || []).some((m) => m && hay.includes(String(m).toLowerCase()))) return true;
  return !!entry.name && norm(entry.name) === norm(game.name);
}

// Boutique d'un raccourci : Steam/Epic par leur lien, sinon un jeu détecté qui lui correspond,
// sinon la famille devinée par le lien (zaap://, googleplaygames://) pour garder au moins le libellé.
function pickStore(entry, steam, epic, others) {
  const s = steamEpic.storeOf(entry, steam, epic);
  if (s && (s.appid || s.appName)) return s;
  return (others || []).find((g) => matchStore(entry, g)) || s || null;
}

module.exports = { ...steamEpic, otherStoreGames, matchStore, pickStore, norm };
