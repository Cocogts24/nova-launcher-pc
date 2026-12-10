// Battle.net : jeux Blizzard trouvés dans le registre Uninstall, lancés par Battle.net quand on connaît leur code
const { test } = require('node:test');
const assert = require('node:assert');
const { battlenetGames, BNET_CODES } = require('../stores/battlenet');

const BNET_EXE = 'C:\\Program Files (x86)\\Battle.net\\Battle.net.exe';
const HS_DIR = 'C:\\Users\\u\\Desktop\\Hearthstone';
const reg = {
  uninstall: [
    { key: 'Battle.net', name: 'Battle.net', publisher: 'Blizzard Entertainment', dir: 'C:\\Program Files (x86)\\Battle.net', icon: BNET_EXE, uninstall: '"C:\\Program Files (x86)\\Battle.net\\Battle.net.exe" --uninstall' },
    { key: 'Hearthstone', name: 'Hearthstone', publisher: 'Blizzard Entertainment', dir: HS_DIR, icon: HS_DIR + '\\Hearthstone.exe,0', uninstall: '"C:\\ProgramData\\Battle.net\\Agent\\Blizzard Uninstaller.exe" --lang=frFR --uid=hs_beta --displayname="Hearthstone"' },
    { key: 'Diablo IV', name: 'Diablo IV', publisher: 'Blizzard Entertainment', dir: 'D:\\Jeux\\Diablo IV', icon: 'D:\\Jeux\\Diablo IV\\Diablo IV.exe', uninstall: '"x" --uid=fenris' },
    { key: 'Google Chrome', name: 'Google Chrome', publisher: 'Google LLC', dir: 'C:\\Chrome', icon: 'C:\\Chrome\\chrome.exe', uninstall: '' },
  ],
};
const existing = new Set([BNET_EXE, HS_DIR, HS_DIR + '\\Hearthstone.exe']);
const deps = { exists: (p) => existing.has(p) };

test('battlenetGames ignore Battle.net, les autres éditeurs et les dossiers disparus', () => {
  const games = battlenetGames(reg, deps);
  assert.deepEqual(games.map((g) => g.name), ['Hearthstone']);
});

test('battlenetGames décrit Hearthstone et le lance par Battle.net', () => {
  const [hs] = battlenetGames(reg, deps);
  assert.equal(hs.kind, 'battlenet');
  assert.equal(hs.id, 'hs_beta');
  assert.equal(hs.dir, HS_DIR);
  assert.equal(hs.exe, HS_DIR + '\\Hearthstone.exe');
  assert.equal(hs.iconPath, hs.exe);
  assert.ok(hs.match.includes('hs_beta'));
  assert.deepEqual(hs.launch, { file: BNET_EXE, args: ['--exec=launch WTCG'] });
  assert.equal(BNET_CODES.hs_beta, 'WTCG');
});

test('battlenetGames lance par l\'exe sans Battle.net ou sans code connu', () => {
  const sansClient = battlenetGames(reg, { exists: (p) => p !== BNET_EXE && existing.has(p) });
  assert.equal(sansClient[0].launch, HS_DIR + '\\Hearthstone.exe');
  const inconnu = { uninstall: [{ ...reg.uninstall[1], uninstall: '"x" --uid=nouveau_jeu' }] };
  assert.equal(battlenetGames(inconnu, deps)[0].launch, HS_DIR + '\\Hearthstone.exe');
  assert.equal(battlenetGames(inconnu, deps)[0].id, 'nouveau_jeu');
});

test('battlenetGames prend le dossier de Battle.net dans le registre quand il diffère', () => {
  const autre = 'D:\\Apps\\Battle.net';
  const r2 = { uninstall: [{ ...reg.uninstall[0], dir: autre }, reg.uninstall[1]] };
  const d2 = { exists: (p) => p === autre + '\\Battle.net.exe' || existing.has(p) };
  assert.deepEqual(battlenetGames(r2, d2)[0].launch, { file: autre + '\\Battle.net.exe', args: ['--exec=launch WTCG'] });
});

test('battlenetGames reconnaît l\'ancien nom « Blizzard Battle.net » et met le code dans match', () => {
  const r2 = { uninstall: [{ ...reg.uninstall[0], name: 'Blizzard Battle.net' }, reg.uninstall[1]] };
  const games = battlenetGames(r2, deps);
  assert.deepEqual(games.map((g) => g.name), ['Hearthstone']);
  assert.ok(games[0].match.includes('wtcg'), 'code de lancement en minuscules dans match');
});
