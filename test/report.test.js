// Rapport de détection anonyme (bouton « Signaler un jeu manquant ») et erreurs des lecteurs
const { test } = require('node:test');
const assert = require('node:assert');
const { anonymize, launcherPresence, buildReport } = require('../stores/report');
const { otherStoreGames } = require('../stores');
const { EMPTY_REGISTRY } = require('../stores/registry');

test('anonymize masque le nom d\'utilisateur, avec espaces, accents et les deux barres', () => {
  assert.equal(anonymize('C:\\Users\\Jean Dupont\\Desktop\\a.lnk et C:/Users/Éléa/x'), 'C:\\Users\\…\\Desktop\\a.lnk et C:/Users/…/x');
  assert.equal(anonymize('c:\\users\\Jean\\AppData'), 'c:\\users\\…\\AppData');
  assert.equal(anonymize('rien à masquer'), 'rien à masquer');
});

test('launcherPresence lit les dossiers et le registre', () => {
  const PD = 'C:\\ProgramData', AD = 'C:\\Users\\x\\AppData\\Roaming';
  const dirs = new Set([PD + '\\Battle.net', AD + '\\zaap2']);
  const reg = { ...EMPTY_REGISTRY, ubisoft: [{ id: '1', dir: 'C:\\U' }], appx: [{ id: 'a', root: 'r' }, { id: 'b', root: 's' }], uninstall: [{ name: 'EA app', publisher: 'Electronic Arts' }] };
  const p = launcherPresence({ reg, deps: { exists: (d) => dirs.has(d) }, appData: AD, programData: PD, steamInstalled: true });
  assert.deepEqual(p, { steam: true, epic: false, battlenet: true, riot: false, ankama: true, googleplay: false, ubisoft: true, gog: false, ea: true, appx: 2 });
});

test('buildReport : en-tête, boutiques, jeux triés, raccourcis hors boutiques, erreurs, anonymisé', () => {
  const presence = { steam: true, epic: false, battlenet: true, riot: false, ankama: false, googleplay: false, ubisoft: false, gog: false, ea: false, appx: 3 };
  const txt = buildReport({
    version: '1.2.0', osRelease: '10.0.26300', lang: 'fr', date: '2026-12-11',
    presence,
    others: [{ kind: 'msstore', name: 'Roblox' }, { kind: 'battlenet', name: 'Hearthstone' }],
    entries: [{ name: 'Steam', autoCategory: 'Launchers', source: 'bureau' }, { name: 'Clash Royale', autoCategory: 'Jeux', source: 'bureau' }, { name: 'Roblox', autoCategory: 'Jeux', source: 'boutique' }],
    errors: ['riot : ENOENT C:\\Users\\Jean Dupont\\x'],
  });
  for (const h of ['Nova Launcher 1.2.0 · Windows 10.0.26300 · fr · 2026-12-11', 'Launchers détectés :', 'Jeux trouvés par boutique :', 'Raccourcis du Bureau :', 'Erreurs de lecture :']) assert.ok(txt.includes(h), h);
  assert.ok(txt.includes('Steam : oui') && txt.includes('Epic : non') && txt.includes('Microsoft Store : 3 paquets'));
  assert.ok(txt.indexOf('- battlenet : Hearthstone') < txt.indexOf('- msstore : Roblox'));
  assert.ok(txt.includes('- Jeux : Clash Royale') && txt.includes('- Launchers : Steam') && !txt.includes('- Jeux : Roblox'));
  assert.ok(!txt.includes('Jean Dupont') && txt.includes('C:\\Users\\…\\x'));
  const vide = buildReport({ version: '1', osRelease: '1', lang: 'en', date: 'd', presence, others: [], entries: [], errors: [] });
  assert.ok(vide.includes('(aucun)') && vide.includes('(aucune)'));
});

test('otherStoreGames remplit opts.errors quand la lecture du registre casse', async () => {
  const errors = [];
  const games = await otherStoreGames({ readRegistry: async () => { throw new Error('PowerShell absent'); }, errors, appData: 'C:\\nulle-part', programData: 'C:\\nulle-part' });
  assert.ok(Array.isArray(games));
  assert.deepEqual(errors, ['registre : PowerShell absent']);
});

test('buildReport masque le prénom des raccourcis de profil de navigateur', () => {
  const presence = {};
  const txt = buildReport({
    version: '1', osRelease: '1', lang: 'fr', date: 'd', presence, others: [],
    entries: [
      { name: 'Camille - Chrome', autoCategory: 'Internet', source: 'bureau' },
      { name: 'Camille Dupont - Microsoft Edge', autoCategory: 'Internet', source: 'bureau' },
      { name: 'Google Chrome', autoCategory: 'Internet', source: 'bureau' },
      { name: 'Clash Royale', autoCategory: 'Jeux', source: 'bureau' },
    ],
    errors: [],
  });
  assert.ok(txt.includes('- Internet : … - Chrome'), txt);
  assert.ok(txt.includes('- Internet : … - Microsoft Edge'), txt);
  assert.ok(!txt.includes('Camille'), txt);
  assert.ok(txt.includes('- Internet : Google Chrome') && txt.includes('- Jeux : Clash Royale'));
});

test('buildReport ignore les raccourcis web (.url http) : jamais un jeu à détecter, souvent personnels', () => {
  const txt = buildReport({
    version: '1', osRelease: '1', lang: 'fr', date: 'd', presence: {}, others: [],
    entries: [
      { name: 'Ma banque', autoCategory: 'Internet', source: 'bureau', target: 'https://banque.example' },
      { name: 'Clash Royale', autoCategory: 'Jeux', source: 'bureau', target: 'googleplaygames://launch/?id=com.supercell.clashroyale' },
      { name: 'Dofus', autoCategory: 'Jeux', source: 'bureau', target: 'C:\\Ankama\\Dofus.exe' },
    ],
    errors: [],
  });
  assert.ok(!txt.includes('Ma banque'), txt);
  assert.ok(txt.includes('- Jeux : Clash Royale') && txt.includes('- Jeux : Dofus'), txt);
});
