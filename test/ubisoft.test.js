// Ubisoft Connect : dossiers d'installation dans le registre, nom et exe via « Uplay Install <id> »
const { test } = require('node:test');
const assert = require('node:assert');
const { ubisoftGames } = require('../stores/ubisoft');

const AC = 'C:\\Jeux\\Assassins Creed Valhalla';
const reg = {
  ubisoft: [{ id: '5595', dir: AC + '/' }, { id: '720', dir: 'D:\\Jeux\\Rayman Legends' }, { id: '999', dir: 'E:\\Disparu' }],
  uninstall: [{ key: 'Uplay Install 5595', name: "Assassin's Creed Valhalla", publisher: 'Ubisoft', dir: AC, icon: AC + '\\ACValhalla.exe', uninstall: '' }],
};
const deps = {
  exists: (p) => [AC, 'D:\\Jeux\\Rayman Legends'].includes(p),
  readdir: (d) => (d === 'D:\\Jeux\\Rayman Legends' ? ['Rayman Legends.exe', 'unins000.exe'] : []),
  readFile: () => '',
};

test('ubisoftGames décrit un jeu connu du registre Uninstall', () => {
  const games = ubisoftGames(reg, deps);
  const ac = games.find((g) => g.id === '5595');
  assert.equal(ac.kind, 'ubisoft');
  assert.equal(ac.name, "Assassin's Creed Valhalla");
  assert.equal(ac.dir, AC); // sans la barre finale
  assert.equal(ac.exe, AC + '\\ACValhalla.exe');
  assert.equal(ac.iconPath, ac.exe);
  assert.equal(ac.launch, 'uplay://launch/5595/0');
  assert.deepEqual(ac.match, ['uplay://launch/5595']);
});

test('ubisoftGames se rabat sur le nom du dossier et son premier exe', () => {
  const ray = ubisoftGames(reg, deps).find((g) => g.id === '720');
  assert.equal(ray.name, 'Rayman Legends');
  assert.equal(ray.exe, 'D:\\Jeux\\Rayman Legends\\Rayman Legends.exe');
});

test('ubisoftGames ignore un dossier disparu', () => {
  assert.deepEqual(ubisoftGames(reg, deps).map((g) => g.id), ['5595', '720']);
});
