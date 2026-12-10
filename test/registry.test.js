// Lecteur de registre : le JSON PowerShell devient une structure stable, accents intacts
const { test } = require('node:test');
const assert = require('node:assert');
const { parseRegistryJson, EMPTY_REGISTRY } = require('../stores/registry');

test('parseRegistryJson garde les accents et normalise les listes', () => {
  const r = parseRegistryJson(JSON.stringify({
    uninstall: [{ PSChildName: 'Hearthstone', DisplayName: 'Hearthstone', Publisher: 'Blizzard Entertainment', InstallLocation: 'C:\\Users\\Jérôme\\Desktop\\Hearthstone', DisplayIcon: 'C:\\Users\\Jérôme\\Desktop\\Hearthstone\\Hearthstone.exe', UninstallString: '"x" --uid=hs_beta' }],
    ubisoft: null,
    gog: { id: '1', gameName: 'Jeu', path: 'C:\\Jeux\\Jeu', exe: 'jeu.exe', dependsOn: '' },
    galaxy: null,
    appx: [],
  }));
  assert.equal(r.uninstall[0].key, 'Hearthstone');
  assert.equal(r.uninstall[0].name, 'Hearthstone');
  assert.equal(r.uninstall[0].publisher, 'Blizzard Entertainment');
  assert.equal(r.uninstall[0].dir, 'C:\\Users\\Jérôme\\Desktop\\Hearthstone');
  assert.equal(r.uninstall[0].icon, 'C:\\Users\\Jérôme\\Desktop\\Hearthstone\\Hearthstone.exe');
  assert.equal(r.uninstall[0].uninstall, '"x" --uid=hs_beta');
  assert.deepEqual(r.ubisoft, []);
  // PowerShell déballe une liste à un seul élément : on la remet en liste
  assert.equal(r.gog.length, 1);
  assert.equal(r.gog[0].name, 'Jeu');
  assert.equal(r.gog[0].path, 'C:\\Jeux\\Jeu');
  assert.equal(r.galaxy, null);
  assert.deepEqual(r.appx, []);
});

test('parseRegistryJson renomme ubisoft et appx', () => {
  const r = parseRegistryJson(JSON.stringify({ ubisoft: [{ id: '1234', dir: 'C:\\Jeux\\AC/' }], appx: [{ id: 'A_1.0_x64__pub', root: 'C:\\Program Files\\WindowsApps\\A' }], galaxy: 'C:\\Program Files\\GOG Galaxy' }));
  assert.deepEqual(r.ubisoft, [{ id: '1234', dir: 'C:\\Jeux\\AC/' }]);
  assert.deepEqual(r.appx, [{ id: 'A_1.0_x64__pub', root: 'C:\\Program Files\\WindowsApps\\A' }]);
  assert.equal(r.galaxy, 'C:\\Program Files\\GOG Galaxy');
  assert.deepEqual(r.uninstall, []);
});

test('parseRegistryJson ne lance jamais', () => {
  assert.deepEqual(parseRegistryJson('pas du json'), EMPTY_REGISTRY);
  assert.deepEqual(parseRegistryJson(''), EMPTY_REGISTRY);
});
