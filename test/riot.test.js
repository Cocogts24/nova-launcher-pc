// Riot : produits installés d'après les fichiers du Riot Client, lancés par RiotClientServices.exe
const { test } = require('node:test');
const assert = require('node:assert');
const { parseProductSettings, riotGames, RIOT_NAMES } = require('../stores/riot');

const PD = 'C:\\PD';
const META = PD + '\\Riot Games\\Metadata';
const RC = 'C:\\Riot Games\\Riot Client\\RiotClientServices.exe';
const LOL = 'C:\\Riot Games\\League of Legends';
const yaml = (dir) => `${META}\\${dir}\\${dir}.product_settings.yaml`;
const files = {
  [PD + '\\Riot Games\\RiotClientInstalls.json']: '{ "rc_default": "C:/Riot Games/Riot Client/RiotClientServices.exe", "rc_live": "C:/Riot Games/Riot Client/RiotClientServices.exe" }',
  [yaml('league_of_legends.live')]: 'patching_policy: "manual"\nproduct_install_full_path: "C:/Riot Games/League of Legends"\nproduct_install_root: "C:/Riot Games"\n',
  [yaml('league_of_legends.pbe')]: 'product_install_full_path: "C:/Riot Games/League of Legends (PBE)"\nproduct_install_root: "C:/Riot Games"\n',
  [yaml('teamfighttactics.live')]: 'dependencies:\n    vanguard: true\nproduct_install_root: "C:/Riot Games/"\nshould_repair: false\n',
};
const dirs = new Set([LOL, LOL + '\\LeagueClient.exe', RC]);
const deps = {
  programData: PD,
  exists: (p) => p in files || dirs.has(p),
  readFile: (p) => files[p] || '',
  readdir: (d) => (d === META ? ['bacon.live', 'league_of_legends.live', 'league_of_legends.pbe', 'Riot Client', 'teamfighttactics.live'] : []),
};

test('parseProductSettings lit les chemins et passe aux barres Windows', () => {
  assert.deepEqual(parseProductSettings(files[yaml('league_of_legends.pbe')]), { fullPath: 'C:\\Riot Games\\League of Legends (PBE)', root: 'C:\\Riot Games' });
  assert.deepEqual(parseProductSettings(files[yaml('teamfighttactics.live')]), { fullPath: null, root: 'C:\\Riot Games' });
});

test('riotGames garde les produits dont le dossier existe', () => {
  const games = riotGames(deps);
  assert.deepEqual(games.map((g) => g.name), ['League of Legends', 'Teamfight Tactics']);
});

test('riotGames décrit League of Legends et le lance par le Riot Client', () => {
  const lol = riotGames(deps)[0];
  assert.equal(lol.kind, 'riot');
  assert.equal(lol.id, 'league_of_legends.live');
  assert.equal(lol.dir, LOL);
  assert.equal(lol.exe, LOL + '\\LeagueClient.exe');
  assert.equal(lol.iconPath, lol.exe);
  assert.deepEqual(lol.launch, { file: RC, args: ['--launch-product=league_of_legends', '--launch-patchline=live'] });
  assert.deepEqual(lol.match, ['--launch-product=league_of_legends']);
  assert.equal(RIOT_NAMES.valorant, 'VALORANT');
});

test('riotGames : TFT partage le client de LoL, sans dossier propre', () => {
  const tft = riotGames(deps)[1];
  assert.equal(tft.dir, null);
  assert.equal(tft.exe, LOL + '\\LeagueClient.exe');
  assert.equal(tft.launch.args[0], '--launch-product=teamfighttactics');
});

test('riotGames nomme le PBE et rend [] sans Riot Client', () => {
  const avecPbe = { ...deps, exists: (p) => deps.exists(p) || p === 'C:\\Riot Games\\League of Legends (PBE)' };
  assert.ok(riotGames(avecPbe).some((g) => g.name === 'League of Legends (PBE)'));
  assert.deepEqual(riotGames({ ...deps, exists: (p) => p !== PD + '\\Riot Games\\RiotClientInstalls.json' && deps.exists(p) }), []);
});

test('riotGames : un fichier de produit illisible ne cache pas les autres jeux', () => {
  const casse = { ...deps, readFile: (p) => { if (p === yaml('league_of_legends.pbe')) throw new Error('EACCES'); return deps.readFile(p); } };
  assert.deepEqual(riotGames(casse).map((g) => g.name), ['League of Legends', 'Teamfight Tactics']);
});
