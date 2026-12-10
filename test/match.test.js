// Agrégation des boutiques et fusion avec les raccourcis du Bureau
const { test } = require('node:test');
const assert = require('node:assert');
const stores = require('../stores');

const hearthstone = { kind: 'battlenet', id: 'hs_beta', name: 'Hearthstone', dir: 'c:\\users\\u\\desktop\\hearthstone', exe: null, iconPath: null, launch: 'x', match: ['hs_beta'] };
const dofus3 = { kind: 'ankama', id: 'dofus/dofus3', name: 'Dofus 3', dir: 'C:\\LA\\Games\\dofus', exe: null, iconPath: null, launch: 'zaap://Krosmoz/game/dofus/dofus3/windows?launch', match: ['dofus/dofus3'] };
const retro = { kind: 'ankama', id: 'retro/main', name: 'DOFUS RETRO', dir: null, exe: null, iconPath: null, launch: 'x', match: ['retro/main'] };
const entry = (o) => ({ name: '', target: '', url: '', args: '', ...o });

test('matchStore : un raccourci qui pointe dans le dossier du jeu', () => {
  assert.equal(stores.matchStore(entry({ name: 'Jouer à HS', target: 'C:\\Users\\u\\Desktop\\Hearthstone\\Hearthstone.exe' }), hearthstone), true);
  assert.equal(stores.matchStore(entry({ name: 'Autre', target: 'C:\\Users\\u\\Desktop\\HearthstoneDeckTracker\\HDT.exe' }), hearthstone), false);
});

test('matchStore : le lien ou les arguments portent l\'identifiant du jeu', () => {
  assert.equal(stores.matchStore(entry({ name: 'Dofus 3.0', url: 'zaap://Krosmoz/game/dofus/dofus3/windows?launch&trigger=desktop_shortcut' }), dofus3), true);
  assert.equal(stores.matchStore(entry({ name: 'Dofus 3.0', args: 'zaap://Krosmoz/game/DOFUS/DOFUS3/windows?launch' }), dofus3), true);
});

test('matchStore : même nom normalisé, sinon rien', () => {
  assert.equal(stores.matchStore(entry({ name: 'Dofus Retro' }), retro), true);
  assert.equal(stores.matchStore(entry({ name: 'Dofus 3.0' }), { ...dofus3, dir: null, match: [] }), false);
});

test('pickStore : un jeu détecté passe avant la famille devinée par le lien', () => {
  const dofusLnk = entry({ name: 'Dofus 3.0', url: 'zaap://Krosmoz/game/dofus/dofus3/windows?launch' });
  assert.equal(stores.pickStore(dofusLnk, [], [], [retro, dofus3]), dofus3);
  assert.deepEqual(stores.pickStore(dofusLnk, [], [], []), { kind: 'ankama' }); // rien de détecté : on garde la famille
  const steamGame = { kind: 'steam', appid: 2100280, name: 'World of Tanks HEAT', launch: 'steam://rungameid/2100280' };
  assert.equal(stores.pickStore(entry({ name: 'WoT', url: 'steam://rungameid/2100280' }), [steamGame], [], [hearthstone]), steamGame);
  assert.equal(stores.pickStore(entry({ name: 'Blender', target: 'C:\\Blender\\blender.exe' }), [], [], [hearthstone]), null);
});

test('stores ré-exporte Steam et Epic', () => {
  assert.equal(typeof stores.steamGames, 'function');
  assert.equal(typeof stores.epicGames, 'function');
  assert.equal(typeof stores.storeOf, 'function');
  assert.equal(typeof stores.artFor, 'function');
  assert.equal(typeof stores.otherStoreGames, 'function');
  assert.ok(Array.isArray(stores.FREE_GAMES));
});

test('otherStoreGames rend une liste même quand un lecteur casse', async () => {
  const games = await stores.otherStoreGames({ readLnk: () => { throw new Error('boum'); }, readRegistry: async () => { throw new Error('boum'); } });
  assert.ok(Array.isArray(games));
  for (const g of games) { assert.ok(g.kind && g.id && g.name, JSON.stringify(g)); assert.ok(Array.isArray(g.match)); }
});

test('matchStore : un dossier Ubisoft écrit avec des / relie quand même le raccourci', () => {
  const ac = { kind: 'ubisoft', id: '5595', name: "Assassin's Creed Valhalla", dir: 'C:/Program Files (x86)/Ubisoft/Ubisoft Game Launcher/games/ACV', exe: null, iconPath: null, launch: 'uplay://launch/5595/0', match: ['uplay://launch/5595'] };
  assert.equal(stores.matchStore(entry({ name: 'ACV', target: 'C:\\Program Files (x86)\\Ubisoft\\Ubisoft Game Launcher\\games\\ACV\\ACValhalla.exe' }), ac), true);
  assert.equal(stores.matchStore(entry({ name: 'ACV', target: 'C:/Program Files (x86)/Ubisoft/Ubisoft Game Launcher/games/ACV/ACValhalla.exe' }), { ...ac, dir: 'C:\\Program Files (x86)\\Ubisoft\\Ubisoft Game Launcher\\games\\ACV' }), true);
});

test('otherStoreGames accepte des dossiers appData/programData injectés', async () => {
  const games = await stores.otherStoreGames({ readLnk: () => ({}), readRegistry: async () => ({ uninstall: [], ubisoft: [], gog: [], galaxy: null, appx: [] }), appData: 'C:\\nulle-part\\AD', programData: 'C:\\nulle-part\\PD' });
  assert.deepEqual(games, []);
});
