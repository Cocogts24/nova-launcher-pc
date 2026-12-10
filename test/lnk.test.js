// URL d'un raccourci « protocole » (zaap://, googleplaygames://) lue dans les octets du .lnk
const { test } = require('node:test');
const assert = require('node:assert');
const { lnkUrl } = require('../stores/lnk');

const URL_ZAAP = 'zaap://Krosmoz/game/dofus/dofus3/windows?launch&trigger=desktop_shortcut';
const URL_GPG = 'googleplaygames://launch/?id=com.supercell.clashroyale&lid=1';

test('lnkUrl trouve l\'URL UTF-16 et s\'arrête au caractère nul', () => {
  assert.equal(lnkUrl(Buffer.from('xx' + URL_ZAAP + '\0junk', 'utf16le')), URL_ZAAP);
});

test('lnkUrl rend null sans URL', () => {
  assert.equal(lnkUrl(Buffer.from('rien du tout', 'utf16le')), null);
  assert.equal(lnkUrl(Buffer.alloc(0)), null);
});

test('lnkUrl lit aussi une URL désalignée d\'un octet', () => {
  const buf = Buffer.concat([Buffer.from([0x41]), Buffer.from(URL_GPG, 'utf16le')]);
  assert.equal(lnkUrl(buf), URL_GPG);
});

test('lnkUrl ignore ce qui suit une URL web collée à d\'autres chaînes (raccourci classique)', () => {
  // Dans un .lnk, les chaînes se suivent sans séparateur : « https://discord.com » puis « $..\AppData\… »
  assert.equal(lnkUrl(Buffer.from('https://discord.com$..\\AppData\\Local\\Discord\\Discord.exe9C:\\Users\\x', 'utf16le')), 'https://discord.com');
});

test('lnkUrl s\'arrête à un espace ou un guillemet', () => {
  assert.equal(lnkUrl(Buffer.from('a "' + URL_GPG + '" b', 'utf16le')), URL_GPG);
  assert.equal(lnkUrl(Buffer.from(URL_ZAAP + ' suite', 'utf16le')), URL_ZAAP);
});
