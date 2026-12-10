// Outils partagés : normalisation des noms, DisplayIcon → exe, premier exe d'un dossier
const { test } = require('node:test');
const assert = require('node:assert');
const { norm, stripIcon, firstExe } = require('../stores/util');

test('norm aplatit casse, symboles et espaces', () => {
  assert.equal(norm('Rocket League®'), 'rocket league');
  assert.equal(norm('  DOFUS:  Retro ™'), 'dofus retro');
});

test('stripIcon retire guillemets et index d\'icône', () => {
  assert.equal(stripIcon('"C:\\a b\\x.exe",0'), 'C:\\a b\\x.exe');
  assert.equal(stripIcon('C:\\a\\x.exe,-12'), 'C:\\a\\x.exe');
  assert.equal(stripIcon(''), null);
  assert.equal(stripIcon(undefined), null);
});

test('firstExe saute désinstalleurs et outils, préfère le motif demandé', () => {
  const deps = { readdir: (d) => (d === 'C:\\J' ? ['unins000.exe', 'CrashHandler.exe', 'data.pak', 'Game.exe', 'Launcher.exe'] : []) };
  assert.equal(firstExe('C:\\J', deps), 'C:\\J\\Game.exe');
  assert.equal(firstExe('C:\\J', deps, /launcher/i), 'C:\\J\\Launcher.exe');
  assert.equal(firstExe('C:\\Vide', deps), null);
  assert.equal(firstExe('C:\\J', { readdir: () => { throw new Error('ENOENT'); } }), null);
});
