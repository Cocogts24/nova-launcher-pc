// Temps de jeu : surveillance d'une partie lancée depuis Nova (module pur, commandes et horloge injectées)
const { test } = require('node:test');
const assert = require('node:assert');
const { parseTasklist, candidateExes, watchFor, isRunning, createWatcher, applySession, createSessionController, isGame, CLIENT_EXES } = require('../stores/playtime');

const TASKLIST = '"System Idle Process","0","Services","0","8 Ko"\r\n"Dofus.exe","1234","Console","1","200 Ko"\r\n"Battle.net.exe","99","Console","1","50 Ko"\r\n';

test('parseTasklist garde le nom de chaque processus en minuscules', () => {
  const s = parseTasklist(TASKLIST);
  assert.ok(s.has('dofus.exe') && s.has('system idle process') && s.has('battle.net.exe'));
  assert.equal(s.size, 3);
  assert.equal(parseTasklist('').size, 0);
});

test('candidateExes prend l\'exe de la boutique et la cible du raccourci, sans les clients', () => {
  const entry = { store: { exe: 'C:\\Games\\HS\\Hearthstone.exe' }, target: 'C:\\Games\\HS\\Battle.net.exe' };
  assert.deepEqual(candidateExes(entry, { readdir: () => { throw new Error('no'); } }), ['hearthstone.exe']);
  assert.ok(CLIENT_EXES.has('battle.net.exe'));
  // La cible du raccourci compte quand c'est un exe ; dédoublonnage
  assert.deepEqual(candidateExes({ store: { exe: 'C:\\G\\Game.exe' }, target: 'C:\\G\\game.EXE' }, {}), ['game.exe']);
  assert.deepEqual(candidateExes({ target: 'C:\\G\\lien.url' }, {}), []);
});

test('candidateExes liste les exe du dossier du jeu quand aucun exe n\'est connu', () => {
  const tree = { 'C:\\Games\\Roblox': ['Game.exe', 'data', 'readme.txt'], 'C:\\Games\\Roblox\\data': ['Tool.exe', 'CrashReporter.exe', 'deep'], 'C:\\Games\\Roblox\\data\\deep': ['Hidden.exe'] };
  const deps = { readdir: (d) => { if (!(d in tree)) throw new Error('ENOENT'); return tree[d]; } };
  assert.deepEqual(candidateExes({ store: { dir: 'C:\\Games\\Roblox' }, target: '' }, deps), ['game.exe', 'tool.exe']);
  assert.deepEqual(candidateExes({ store: { dir: 'C:\\nulle-part' } }, deps), []);
});

test('watchFor : Steam par son appid, sinon les exe, sinon null', () => {
  assert.deepEqual(watchFor({ store: { kind: 'steam', appid: 252950 } }, {}), { kind: 'steam', appid: 252950 });
  assert.deepEqual(watchFor({ store: { kind: 'battlenet', exe: 'C:\\HS\\Hearthstone.exe' } }, {}), { kind: 'exes', exes: ['hearthstone.exe'] });
  assert.equal(watchFor({ store: { kind: 'battlenet', exe: 'C:\\Battle.net\\Battle.net.exe' } }, {}), null);
  assert.equal(watchFor({ target: '' }, {}), null);
});

test('isRunning Steam lit la valeur Running du registre', async () => {
  const w = { kind: 'steam', appid: 252950 };
  const calls = [];
  const exec = (out) => async (cmd, args) => { calls.push([cmd, args]); if (out instanceof Error) throw out; return out; };
  assert.equal(await isRunning(w, exec('\r\nHKEY_CURRENT_USER\\Software\\Valve\\Steam\\Apps\\252950\r\n    Running    REG_DWORD    0x1\r\n')), true);
  assert.equal(await isRunning(w, exec('    Running    REG_DWORD    0x0\r\n')), false);
  assert.equal(await isRunning(w, exec(new Error('absent'))), false);
  assert.deepEqual(calls[0], ['reg', ['query', 'HKCU\\Software\\Valve\\Steam\\Apps\\252950', '/v', 'Running']]);
});

test('isRunning exes : tasklist en échec rend null', async () => {
  const w = { kind: 'exes', exes: ['dofus.exe'] };
  assert.equal(await isRunning(w, async () => { throw new Error('timeout'); }), null);
  assert.equal(await isRunning(w, async (cmd, args) => { assert.deepEqual([cmd, args], ['tasklist', ['/FO', 'CSV', '/NH']]); return TASKLIST; }), true);
  assert.equal(await isRunning({ kind: 'exes', exes: ['wakfu.exe'] }, async () => TASKLIST), false);
});

// Horloge et commande simulées : chaque tick avance de 20 s, la liste `seen` dit si le jeu est présent
function fakeWatcher(seen, opts = {}) {
  let t = 0, i = 0;
  const now = () => t;
  const exec = async () => { const s = seen[i++]; if (s === 'err') throw new Error('tasklist'); return s ? '"Dofus.exe","1","Console","1","1 Ko"\r\n' : '"System","4","Services","0","1 Ko"\r\n'; };
  const w = createWatcher({ watch: { kind: 'exes', exes: ['dofus.exe'] }, exec, now, intervalMs: 20000, ...opts });
  return { w, tick: async () => { const r = await w.tick(); t += 20000; return r; }, jump: (ms) => { t += ms; } };
}

test('createWatcher : attente puis partie puis fin après deux absences', async () => {
  const { w, tick } = fakeWatcher([false, true, true, true, false, false]);
  const out = [];
  for (let k = 0; k < 6; k++) { const r = await tick(); out.push([r.state, r.seconds]); }
  assert.deepEqual(out, [['waiting', 0], ['running', 20], ['running', 40], ['running', 60], ['running', 60], ['ended', 60]]);
  assert.equal(w.state, 'ended');
});

test('createWatcher : abandon après waitMs sans jeu', async () => {
  const { tick, jump } = fakeWatcher([false, false], { waitMs: 600000 });
  assert.equal((await tick()).state, 'waiting');
  jump(601000);
  assert.equal((await tick()).state, 'abandoned');
});

test('createWatcher : contrôle impossible = unknown, rien ne change', async () => {
  const { tick } = fakeWatcher([true, 'err', 'err', 'err', true]);
  assert.equal((await tick()).state, 'running');
  for (let k = 0; k < 3; k++) { const r = await tick(); assert.equal(r.state, 'unknown'); assert.equal(r.seconds, 20); }
  const r = await tick(); assert.equal(r.state, 'running'); assert.equal(r.seconds, 100);
});

test('createWatcher : save vrai tous les 6 ticks de partie', async () => {
  const { tick } = fakeWatcher(Array(12).fill(true));
  const saves = [];
  for (let k = 1; k <= 12; k++) { const r = await tick(); if (r.save) saves.push(k); }
  assert.deepEqual(saves, [6, 12]);
});

test('createWatcher : stop rend les secondes jouées', async () => {
  const a = fakeWatcher([true, true]);
  await a.tick(); await a.tick();
  assert.deepEqual(a.w.stop(), { seconds: 40, ran: true });
  const b = fakeWatcher([false]);
  await b.tick();
  assert.deepEqual(b.w.stop(), { seconds: 0, ran: false });
});

test('applySession écrit total, dernière session et jour, sans double compte', () => {
  const data = { items: { x: { launches: 2, playtime: 100 } }, stats: { playtime: { '2026-12-11': 50 } } };
  const base = { item: 100, day: 50 };
  applySession(data, { id: 'x', day: '2026-12-11', startedAt: 1000, seconds: 60, base });
  applySession(data, { id: 'x', day: '2026-12-11', startedAt: 1000, seconds: 120, base });
  assert.equal(data.items.x.playtime, 220);
  assert.equal(data.items.x.launches, 2);
  assert.deepEqual(data.items.x.lastSession, { at: 1000, seconds: 120 });
  assert.equal(data.stats.playtime['2026-12-11'], 170);
  // Données vides : tout est créé
  const d2 = applySession({}, { id: 'y', day: '2026-12-12', startedAt: 5, seconds: 30, base: { item: 0, day: 0 } });
  assert.equal(d2.items.y.playtime, 30); assert.equal(d2.stats.playtime['2026-12-12'], 30);
});

// Contrôleur de session (ce que main.js branche sur setInterval) : données, événements et arrêt
function fakeController(seen, opts = {}) {
  let t = 1000, i = 0;
  const store = { items: { x: { playtime: 100 } }, stats: { playtime: { '2026-12-11': 50 } } };
  const sent = [];
  const exec = async () => { const s = seen[i++]; if (s === 'err') throw new Error('tasklist'); return s ? '"Dofus.exe","1","Console","1","1 Ko"\r\n' : '"System","4","Services","0","1 Ko"\r\n'; };
  const c = createSessionController({
    id: 'x', watch: { kind: 'exes', exes: ['dofus.exe'] }, exec, now: () => t, today: () => '2026-12-11',
    loadData: () => JSON.parse(JSON.stringify(store)), saveData: (d) => Object.assign(store, d), send: (m) => sent.push(m), intervalMs: 20000, ...opts,
  });
  return { c, store, sent, tick: async () => { const r = await c.tickOnce(); t += 20000; return r; } };
}

test('createSessionController : ticks envoyés, sauvegarde à 2 min, fin écrite et annoncée', async () => {
  const { c, store, sent, tick } = fakeController([...Array(7).fill(true), false, false]);
  for (let k = 0; k < 9; k++) await tick();
  assert.equal(c.active, false);
  assert.equal(store.items.x.playtime, 100 + 140);            // 7 présences : (120 s) + 20
  assert.equal(store.stats.playtime['2026-12-11'], 50 + 140);
  assert.deepEqual(store.items.x.lastSession, { at: 1000, seconds: 140 });
  assert.equal(sent.filter((m) => m.type === 'tick').length, 7);
  assert.deepEqual(sent[0], { type: 'tick', id: 'x', seconds: 20 });
  const end = sent[sent.length - 1];
  assert.equal(end.type, 'end'); assert.equal(end.seconds, 140); assert.equal(end.meta.playtime, 240); assert.equal(end.stats.playtime['2026-12-11'], 190);
});

test('createSessionController : la sauvegarde intermédiaire écrit sans double compte', async () => {
  const { store, tick } = fakeController(Array(6).fill(true));
  for (let k = 0; k < 5; k++) await tick();
  assert.equal(store.items.x.playtime, 100);                   // rien avant le 6e tick
  await tick();
  assert.equal(store.items.x.playtime, 100 + 120);
});

test('createSessionController : stop écrit la partie en cours, rien si le jeu n\'a jamais été vu', async () => {
  const a = fakeController([true, true]);
  await a.tick(); await a.tick(); a.c.stop();
  assert.equal(a.store.items.x.playtime, 140); assert.equal(a.c.active, false);
  const b = fakeController([false]);
  await b.tick(); b.c.stop();
  assert.equal(b.store.items.x.playtime, 100);
});

test('createSessionController : abandon sans jeu, sans écriture ni événement', async () => {
  const { c, store, sent, tick } = fakeController([false, false], { waitMs: 10000 });
  await tick(); await tick();
  assert.equal(c.active, false); assert.equal(store.items.x.playtime, 100); assert.deepEqual(sent, []);
});

// ---- Corrections de relecture ----
test('candidateExes ajoute les exe du dossier même quand un exe est connu (lanceur qui se termine aussitôt)', () => {
  const deps = { readdir: (d) => (d === 'C:\\Games\\GTAV' ? ['PlayGTAV.exe', 'GTA5.exe', 'x64', 'readme.txt'] : []) };
  assert.deepEqual(candidateExes({ store: { exe: 'C:\\Games\\GTAV\\PlayGTAV.exe', dir: 'C:\\Games\\GTAV' } }, deps), ['playgtav.exe', 'gta5.exe']);
});

test('createSessionController : stop annonce la fin de la session à l\'interface', async () => {
  const a = fakeController([true, true]);
  await a.tick(); await a.tick(); a.c.stop();
  const end = a.sent[a.sent.length - 1];
  assert.equal(end.type, 'end'); assert.equal(end.seconds, 40); assert.equal(end.meta.playtime, 140); assert.equal(end.stats.playtime['2026-12-11'], 90);
  const b = fakeController([false]);
  await b.tick(); b.c.stop();
  assert.deepEqual(b.sent, []);
});

test('isGame : jeux de boutique, catégorie Jeux (auto ou choisie), rien d\'autre', () => {
  assert.equal(isGame({ store: { kind: 'steam' }, autoCategory: 'Launchers' }), true);
  assert.equal(isGame({ autoCategory: 'Jeux' }), true);
  assert.equal(isGame({ autoCategory: 'Internet' }), false);
  assert.equal(isGame({ autoCategory: 'Internet' }, { category: 'Jeux' }), true);
  assert.equal(isGame({ autoCategory: 'Jeux' }, { category: 'Autres' }), false);
});
