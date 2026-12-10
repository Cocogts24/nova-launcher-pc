// Google Play Games : les raccourcis du dossier « Google Play Games » du menu Démarrer
const { test } = require('node:test');
const assert = require('node:assert');
const { googleplayGames } = require('../stores/googleplay');

const AD = 'C:\\AD', PD = 'C:\\PD';
const USER = AD + '\\Microsoft\\Windows\\Start Menu\\Programs\\Google Play Games';
const COMMON = PD + '\\Microsoft\\Windows\\Start Menu\\Programs\\Google Play Games';
const URL = 'googleplaygames://launch/?id=com.supercell.clashroyale&lid=1&pid=1';
const ICON = 'C:\\LA\\Google\\Play Games\\image_cache\\com.supercell.clashroyale.appicon.ico';
const bufs = {
  [USER + '\\Clash Royale.lnk']: Buffer.from('H' + URL + '\0 Clash Royale', 'utf16le'),
  [USER + '\\Autre.lnk']: Buffer.from('Hhttps://example.com/x\0', 'utf16le'),
  [COMMON + '\\Google Play Games.lnk']: Buffer.from('rien', 'utf16le'),
};
const dirs = { [USER]: ['Clash Royale.lnk', 'Autre.lnk', 'notes.txt'], [COMMON]: ['Google Play Games.lnk'] };
const deps = {
  appData: AD, programData: PD,
  exists: (p) => p in dirs || p in bufs || p === ICON,
  readdir: (d) => dirs[d] || [],
  readFileBuffer: (p) => bufs[p] || Buffer.alloc(0),
  readLnk: (p) => (p === USER + '\\Clash Royale.lnk' ? { icon: ICON, description: 'Clash Royale – Google Play Games' } : {}),
};

test('googleplayGames garde les raccourcis googleplaygames:// et ignore le reste', () => {
  const games = googleplayGames(deps);
  assert.deepEqual(games.map((g) => g.id), ['com.supercell.clashroyale']);
});

test('googleplayGames décrit Clash Royale', () => {
  const [cr] = googleplayGames(deps);
  assert.equal(cr.kind, 'googleplay');
  assert.equal(cr.name, 'Clash Royale');
  assert.equal(cr.launch, URL);
  assert.equal(cr.iconPath, ICON);
  assert.deepEqual(cr.match, ['com.supercell.clashroyale']);
  assert.equal(cr.dir, null);
  assert.equal(cr.exe, null);
});

test('googleplayGames rend [] sans dossier et sans icône disparue', () => {
  assert.deepEqual(googleplayGames({ ...deps, exists: () => false }), []);
  const sansIcone = googleplayGames({ ...deps, exists: (p) => p !== ICON && deps.exists(p) });
  assert.equal(sansIcone[0].iconPath, null);
});

test('googleplayGames reconstruit le lien de lancement à partir de l\'identifiant', () => {
  const sale = Buffer.from('H' + URL + 'Asuite', 'utf16le'); // « A » = longueur de la chaîne suivante, collée à l'URL dans le .lnk
  const d = { ...deps, readFileBuffer: (p) => (p === USER + '\\Clash Royale.lnk' ? sale : bufs[p] || Buffer.alloc(0)) };
  assert.equal(googleplayGames(d)[0].launch, 'googleplaygames://launch/?id=com.supercell.clashroyale&lid=1&pid=1');
  const sansLid = { ...deps, readFileBuffer: (p) => (p === USER + '\\Clash Royale.lnk' ? Buffer.from('Hgoogleplaygames://launch/?id=com.x.y\0', 'utf16le') : bufs[p] || Buffer.alloc(0)) };
  assert.equal(googleplayGames(sansLid)[0].launch, 'googleplaygames://launch/?id=com.x.y');
});
