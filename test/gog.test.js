// GOG : jeux du registre GOG.com\Games, lancés par GOG Galaxy quand il est là
const { test } = require('node:test');
const assert = require('node:assert');
const { gogGames } = require('../stores/gog');

const W3 = 'C:\\GOG\\Witcher3';
const GALAXY = 'C:\\Program Files\\GOG Galaxy';
const reg = {
  gog: [
    { id: '1207658924', name: 'The Witcher 3: Wild Hunt', path: W3, exe: 'bin\\x64\\witcher3.exe', dependsOn: '' },
    { id: '1495134320', name: 'The Witcher 3 - Blood and Wine', path: W3, exe: '', dependsOn: '1207658924' },
    { id: '1', name: 'Disparu', path: 'E:\\Nope', exe: 'x.exe', dependsOn: '' },
  ],
  galaxy: GALAXY,
};
const deps = { exists: (p) => [W3, GALAXY + '\\GalaxyClient.exe'].includes(p), readdir: () => [], readFile: () => '' };

test('gogGames garde le jeu, pas le DLC ni le dossier disparu', () => {
  assert.deepEqual(gogGames(reg, deps).map((g) => g.id), ['1207658924']);
});

test('gogGames lance par GOG Galaxy', () => {
  const [w3] = gogGames(reg, deps);
  assert.equal(w3.kind, 'gog');
  assert.equal(w3.name, 'The Witcher 3: Wild Hunt');
  assert.equal(w3.dir, W3);
  assert.equal(w3.exe, W3 + '\\bin\\x64\\witcher3.exe');
  assert.equal(w3.iconPath, w3.exe);
  assert.deepEqual(w3.launch, { file: GALAXY + '\\GalaxyClient.exe', args: ['/command=runGame', '/gameId=1207658924', '/path=' + W3] });
  assert.deepEqual(w3.match, ['/gameid=1207658924']);
});

test('gogGames lance par l\'exe sans Galaxy', () => {
  const [w3] = gogGames({ ...reg, galaxy: null }, { ...deps, exists: (p) => p === W3 });
  assert.equal(w3.launch, W3 + '\\bin\\x64\\witcher3.exe');
});
