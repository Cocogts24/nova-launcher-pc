// Lancement détaché d'un programme avec ses arguments (clients de boutiques, explorer.exe)
const { test } = require('node:test');
const assert = require('node:assert');
const { launchDetached } = require('../stores/spawn');

test('launchDetached rend "" quand le programme démarre', async () => {
  assert.equal(await launchDetached({ file: 'cmd.exe', args: ['/c', 'exit 0'] }, { windowsHide: true }), '');
});

test('launchDetached rend le message d\'erreur quand le programme n\'existe pas', async () => {
  assert.match(await launchDetached({ file: 'C:\\nulle-part\\inexistant.exe', args: [] }), /ENOENT/);
});

test('launchDetached refuse une spec mal formée sans rien lancer', async () => {
  assert.match(await launchDetached({ file: 42, args: 'x' }), /invalide/i);
  assert.match(await launchDetached({ file: 'cmd.exe', args: [1] }), /invalide/i);
  assert.match(await launchDetached(null), /invalide/i);
});
