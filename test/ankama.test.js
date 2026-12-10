// Ankama : jeux installés d'après le Ankama Launcher 2 (zaap2/games.json), sinon l'ancien launcher (zaap/release.json)
const { test } = require('node:test');
const assert = require('node:assert');
const { parseZaap2, parseZaapRelease, ankamaGames, ANKAMA_NAMES } = require('../stores/ankama');

const GAMES_JSON = JSON.stringify({
  gameReleases: {
    'retro/main/windows': { installLocation: 'C:\\LA\\Retro', installState: 'ready', installVersion: '6.0_1.50' },
    'dofus/dofus3/windows': { installLocation: 'C:\\LA\\Games\\dofus', installVersion: '6.0_3.8.3.7', installState: 'ready', shortcutPaths: ['C:\\Users\\u\\Desktop\\Dofus 3.0.lnk'] },
    'waven/main/windows': { installLocation: 'C:\\LA\\Waven', installState: 'installing' },
  },
  library: ['dofus/dofus3', 'retro/main'],
});
const V1_DOFUS3 = '{"id":"dofusdofus3","gameUid":"dofus","gameId":1,"gameName":"Dofus","name":"dofus3","location":"C:\\\\LA\\\\Dofus-dofus3","installedFragments":["configuration","win32_x64"],"isInstalling":false,"isUpdating":true}';
const V1_WAKFU = '{"id":"wakfumain","gameUid":"wakfu","gameName":"Wakfu","name":"main","location":"C:\\\\LA\\\\Wakfu","installedFragments":["main"],"isInstalling":false,"isUpdating":false}';
const V1_RETRO = '{"id":"retromain","gameUid":"retro","gameName":"Retro","name":"main","location":"C:\\\\LA\\\\Retro","installedFragments":["main"],"isInstalling":false}';

test('parseZaap2 ne garde que les versions prêtes', () => {
  assert.deepEqual(parseZaap2(GAMES_JSON), [
    { game: 'retro', release: 'main', dir: 'C:\\LA\\Retro' },
    { game: 'dofus', release: 'dofus3', dir: 'C:\\LA\\Games\\dofus' },
  ]);
  assert.deepEqual(parseZaap2('nope'), []);
});

test('parseZaapRelease lit l\'ancien format, même en cours de mise à jour', () => {
  assert.deepEqual(parseZaapRelease(V1_DOFUS3), { game: 'dofus', release: 'dofus3', dir: 'C:\\LA\\Dofus-dofus3' });
  assert.equal(parseZaapRelease('{"gameUid":"x","name":"main","location":"C:\\\\x","installedFragments":[]}'), null);
  assert.equal(parseZaapRelease('{"gameUid":"x","name":"main","location":"C:\\\\x","installedFragments":["a"],"isInstalling":true}'), null);
});

const AD = 'C:\\AD';
const PROD1 = AD + '\\zaap\\repositories\\production';
const files = {
  [AD + '\\zaap2\\games.json']: GAMES_JSON,
  [PROD1 + '\\dofus\\dofus3\\release.json']: V1_DOFUS3,
  [PROD1 + '\\wakfu\\main\\release.json']: V1_WAKFU,
  [PROD1 + '\\retro\\main\\release.json']: V1_RETRO,
};
const dirs = {
  'C:\\LA\\Games\\dofus': ['crashpad_handler.exe', 'Dofus.exe', 'UnityCrashHandler64.exe'],
  'C:\\LA\\Retro': ['Dofus Retro.exe', 'locales'],
  'C:\\LA\\Wakfu': ['Wakfu.exe'],
  'C:\\LA\\Dofus-dofus3': ['manifest.json', 'zaap.yml'],
  [PROD1]: ['dofus', 'retro', 'wakfu'],
  [PROD1 + '\\dofus']: ['beta', 'dofus3', 'main'],
  [PROD1 + '\\retro']: ['main'],
  [PROD1 + '\\wakfu']: ['main'],
};
const icons = new Set([AD + '\\zaap2\\repositories\\production\\dofus\\dofus3\\windows\\assets\\shortcut.ico', PROD1 + '\\retro\\main\\data\\shortcut.ico']);
const deps = {
  appData: AD,
  exists: (p) => p in files || p in dirs || icons.has(p),
  readFile: (p) => files[p] || '',
  readdir: (d) => dirs[d] || [],
};

test('ankamaGames : zaap2 d\'abord, puis les jeux v1 encore présents, sans doublon', () => {
  const games = ankamaGames(deps);
  assert.deepEqual(games.map((g) => g.id), ['retro/main', 'dofus/dofus3', 'wakfu/main']);
  assert.deepEqual(games.map((g) => g.name), ['Dofus Retro', 'Dofus 3', 'Wakfu']);
  assert.equal(ANKAMA_NAMES['dofus/beta'], 'Dofus (bêta)');
});

test('ankamaGames décrit Dofus 3 : dossier zaap2, exe du jeu, icône du launcher, lien zaap', () => {
  const d3 = ankamaGames(deps).find((g) => g.id === 'dofus/dofus3');
  assert.equal(d3.kind, 'ankama');
  assert.equal(d3.dir, 'C:\\LA\\Games\\dofus');
  assert.equal(d3.exe, 'C:\\LA\\Games\\dofus\\Dofus.exe');
  assert.equal(d3.iconPath, AD + '\\zaap2\\repositories\\production\\dofus\\dofus3\\windows\\assets\\shortcut.ico');
  assert.equal(d3.launch, 'zaap://Krosmoz/game/dofus/dofus3/windows?launch');
  assert.deepEqual(d3.match, ['dofus/dofus3']);
});

test('ankamaGames : icône v1 pour Retro, exe pour Wakfu, nom par défaut sinon', () => {
  const games = ankamaGames(deps);
  assert.equal(games.find((g) => g.id === 'retro/main').iconPath, PROD1 + '\\retro\\main\\data\\shortcut.ico');
  assert.equal(games.find((g) => g.id === 'wakfu/main').iconPath, 'C:\\LA\\Wakfu\\Wakfu.exe');
  assert.equal(ANKAMA_NAMES['krosmaga/main'], 'Krosmaga');
  const sansZaap2 = { ...deps, exists: (p) => p !== AD + '\\zaap2\\games.json' && deps.exists(p) };
  assert.deepEqual(ankamaGames(sansZaap2).map((g) => g.name), ['Dofus Retro', 'Wakfu']); // v1 Dofus 3 : dossier sans exe → ignoré
});

test('ankamaGames : un fichier illisible ne cache pas les autres jeux', () => {
  const wakfuCasse = { ...deps, readFile: (p) => { if (p === PROD1 + '\\wakfu\\main\\release.json') throw new Error('EACCES'); return deps.readFile(p); } };
  assert.deepEqual(ankamaGames(wakfuCasse).map((g) => g.name), ['Dofus Retro', 'Dofus 3']);
  const zaap2Casse = { ...deps, readFile: (p) => { if (p === AD + '\\zaap2\\games.json') throw new Error('EACCES'); return deps.readFile(p); } };
  assert.deepEqual(ankamaGames(zaap2Casse).map((g) => g.name), ['Dofus Retro', 'Wakfu']);
});
