// EA app : jeux de l'éditeur « Electronic Arts » dans le registre Uninstall, lancés par l'EA app via leur contentID
const { test } = require('node:test');
const assert = require('node:assert');
const { eaGames } = require('../stores/ea');

const BF6 = 'C:\\EA\\Battlefield 6', F1 = 'C:\\EA\\F1 24';
const XML = '<?xml version="1.0"?><DiPManifest><contentIDs><contentID>Origin.OFR.50.0001234</contentID><contentID>Origin.OFR.50.0009999</contentID></contentIDs></DiPManifest>';
const reg = {
  uninstall: [
    { key: '{1865c9bd}', name: 'EA app', publisher: 'Electronic Arts', dir: '', icon: 'C:\\ProgramData\\Package Cache\\x\\EAappOfflineInstaller.exe,0', uninstall: '' },
    { key: 'BF6', name: 'Battlefield 6', publisher: 'Electronic Arts', dir: BF6, icon: BF6 + '\\bf6.exe', uninstall: '' },
    { key: 'F1', name: 'F1 24', publisher: 'Electronic Arts', dir: F1, icon: '', uninstall: '' },
    { key: 'Old', name: 'Need for Speed', publisher: 'Electronic Arts', dir: 'E:\\Parti', icon: '', uninstall: '' },
  ],
};
const deps = {
  exists: (p) => [BF6, F1, BF6 + '\\__Installer\\installerdata.xml'].includes(p),
  readFile: (p) => (p === BF6 + '\\__Installer\\installerdata.xml' ? XML : ''),
  readdir: (d) => (d === F1 ? ['F1_24.exe', 'EAAntiCheat.Installer.exe'] : []),
};

test('eaGames ignore l\'EA app et les dossiers disparus', () => {
  assert.deepEqual(eaGames(reg, deps).map((g) => g.name), ['Battlefield 6', 'F1 24']);
});

test('eaGames lance par l\'EA app avec le premier contentID', () => {
  const [bf6] = eaGames(reg, deps);
  assert.equal(bf6.kind, 'ea');
  assert.equal(bf6.id, 'Origin.OFR.50.0001234');
  assert.equal(bf6.dir, BF6);
  assert.equal(bf6.exe, BF6 + '\\bf6.exe');
  assert.equal(bf6.launch, 'origin2://game/launch?offerIds=Origin.OFR.50.0001234&autoDownload=1');
  assert.deepEqual(bf6.match, ['offerids=origin.ofr.50.0001234']);
});

test('eaGames se rabat sur le premier exe du dossier sans installerdata.xml', () => {
  const f1 = eaGames(reg, deps)[1];
  assert.equal(f1.exe, F1 + '\\F1_24.exe');
  assert.equal(f1.launch, f1.exe);
  assert.equal(f1.id, 'F1');
});

test('eaGames ignore les outils EA (anticheat, service de fond, EA Desktop, Origin)', () => {
  const outils = ['EA anticheat', 'EA Anti-Cheat', 'EA Background Service', 'EA Desktop', 'Origin'].map((n) => ({ key: n, name: n, publisher: 'Electronic Arts', dir: BF6, icon: '', uninstall: '' }));
  assert.deepEqual(eaGames({ uninstall: [...outils, reg.uninstall[1]] }, deps).map((g) => g.name), ['Battlefield 6']);
});
