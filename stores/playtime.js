// Nova — temps de jeu : surveillance d'une partie lancée depuis Nova.
// Module pur : la liste des processus (tasklist), le registre (reg.exe) et l'horloge sont injectés.
// Steam dit lui-même si un jeu tourne (clé Running du registre) ; pour les autres on cherche l'exe du jeu
// dans la liste des processus, par son nom de fichier.
const path = require('path');

// Exe des clients et outils annexes : jamais pris pour le jeu lui-même
const CLIENT_EXES = new Set([
  'battle.net.exe', 'agent.exe', 'riotclientservices.exe', 'riotclientux.exe', 'riotclientuxrender.exe',
  'epicgameslauncher.exe', 'steam.exe', 'steamwebhelper.exe', 'galaxyclient.exe', 'eadesktop.exe', 'ealauncher.exe',
  'eabackgroundservice.exe', 'upc.exe', 'ubisoftconnect.exe', 'ankama launcher.exe', 'zaap.exe', 'explorer.exe',
  'crashreporter.exe', 'unitycrashhandler64.exe', 'unitycrashhandler32.exe', 'crashpad_handler.exe', 'cefsharp.browsersubprocess.exe',
]);

// Sortie de `tasklist /FO CSV /NH` → noms de processus en minuscules
function parseTasklist(csv) {
  const out = new Set();
  for (const line of String(csv || '').split(/\r?\n/)) {
    const m = line.match(/^"([^"]*)"/);
    if (m && m[1]) out.add(m[1].toLowerCase());
  }
  return out;
}

const exeName = (p) => (p && /\.exe$/i.test(p) ? path.basename(p).toLowerCase() : '');

// Noms d'exe qui peuvent être le jeu : l'exe connu, la cible du raccourci, sinon les exe du dossier du jeu
function candidateExes(entry, deps = {}) {
  const found = [];
  const add = (n) => { if (n && !CLIENT_EXES.has(n) && !found.includes(n)) found.push(n); };
  add(exeName(entry?.store?.exe));
  add(exeName(entry?.target));
  if (entry?.store?.dir && typeof deps.readdir === 'function') { // même avec un exe connu : PlayGTAV.exe passe la main à GTA5.exe
    const list = (d) => { try { return deps.readdir(d) || []; } catch { return []; } };
    const top = list(entry.store.dir);
    for (const f of top) add(exeName(f));
    for (const f of top) if (!/\.[a-z0-9]{2,4}$/i.test(f)) for (const g of list(path.join(entry.store.dir, f))) add(exeName(g));
  }
  return found;
}

// Comment reconnaître que le jeu tourne, ou null si on ne peut pas
function watchFor(entry, deps) {
  if (entry?.store?.kind === 'steam' && entry.store.appid) return { kind: 'steam', appid: entry.store.appid };
  const exes = candidateExes(entry, deps);
  return exes.length ? { kind: 'exes', exes } : null;
}

// true / false, ou null quand le contrôle est impossible (tasklist en échec)
async function isRunning(watch, exec) {
  if (watch.kind === 'steam') {
    try { return /Running\s+REG_DWORD\s+0x1\b/i.test(await exec('reg', ['query', `HKCU\\Software\\Valve\\Steam\\Apps\\${watch.appid}`, '/v', 'Running'])); }
    catch { return false; } // clé absente : le jeu n'a jamais tourné
  }
  let list;
  try { list = parseTasklist(await exec('tasklist', ['/FO', 'CSV', '/NH'])); } catch { return null; }
  return watch.exes.some((e) => list.has(e));
}

// Machine à états d'une session : waiting → running → ended, ou abandoned si le jeu n'apparaît jamais
function createWatcher({ watch, exec, now = Date.now, intervalMs = 20000, waitMs = 600000, missLimit = 2, saveEvery = 6 }) {
  const createdAt = now();
  let state = 'waiting', firstSeen = null, lastSeen = 0, misses = 0, runTicks = 0, seconds = 0;
  const step = Math.round(intervalMs / 1000);
  const played = () => Math.round((lastSeen - firstSeen) / 1000) + step;
  return {
    get state() { return state; },
    async tick() {
      if (state === 'ended' || state === 'abandoned') return { state, seconds, save: false, seen: false };
      const t = now();
      const r = await isRunning(watch, exec);
      if (r === null) return { state: 'unknown', seconds, save: false, seen: false };
      if (r) {
        if (firstSeen === null) firstSeen = t;
        lastSeen = t; misses = 0; runTicks++; state = 'running'; seconds = played();
        return { state, seconds, save: runTicks % saveEvery === 0, seen: true };
      }
      if (state === 'running') {
        if (++misses >= missLimit) state = 'ended';
        return { state, seconds, save: false, seen: false };
      }
      if (t - createdAt > waitMs) state = 'abandoned';
      return { state, seconds: 0, save: false, seen: false };
    },
    stop() { return { seconds, ran: firstSeen !== null }; },
  };
}

// Écrit l'état d'une session dans les données (idempotent : rappelée toutes les 2 min et à la fin)
function applySession(data, { id, day, startedAt, seconds, base }) {
  const items = data.items ||= {}, m = items[id] ||= {};
  m.playtime = (base?.item || 0) + seconds;
  m.lastSession = { at: startedAt, seconds };
  const st = data.stats ||= {}; const pt = st.playtime ||= {};
  pt[day] = (base?.day || 0) + seconds;
  return data;
}

// Seuls les jeux ont un temps de jeu : jeu de boutique, ou raccourci rangé dans « Jeux » (par Nova ou par la personne)
function isGame(entry, meta) {
  return !!entry?.store || (meta?.category || entry?.autoCategory) === 'Jeux';
}

// Contrôleur d'une session : relie le watcher aux données et à l'interface. main.js appelle tickOnce()
// toutes les 20 s et stop() à la fermeture ou au lancement suivant.
//   loadData/saveData : fichier de données ; send(m) : événement 'play' vers l'interface
//   { type: 'tick', id, seconds } pendant la partie, { type: 'end', id, seconds, meta, stats } à la fin.
function createSessionController({ id, watch, exec, loadData, saveData, send, today, now = Date.now, intervalMs = 20000, waitMs, missLimit, saveEvery }) {
  const day = today();
  const data0 = loadData();
  const base = { item: data0.items?.[id]?.playtime || 0, day: data0.stats?.playtime?.[day] || 0 };
  const startedAt = now();
  const w = createWatcher({ watch, exec, now, intervalMs, waitMs, missLimit, saveEvery });
  let active = true, saved = 0, busy = false;
  const write = (seconds) => { const d = applySession(loadData(), { id, day, startedAt, seconds, base }); saveData(d); saved = seconds; return d; };
  return {
    get active() { return active; },
    async tickOnce() {
      if (!active || busy) return null;
      busy = true;
      try {
        const r = await w.tick();
        if (!active) return r;
        if (r.state === 'running') {
          if (r.save) write(r.seconds);
          if (r.seen) send({ type: 'tick', id, seconds: r.seconds }); // une absence isolée ne change rien à l'affichage
        } else if (r.state === 'ended') {
          active = false;
          const d = write(r.seconds);
          send({ type: 'end', id, seconds: r.seconds, meta: d.items[id], stats: d.stats });
        } else if (r.state === 'abandoned') active = false;
        return r;
      } finally { busy = false; }
    },
    stop() {
      if (!active) return;
      active = false;
      const { seconds, ran } = w.stop();
      if (!ran) return;
      const d = seconds > saved ? write(seconds) : loadData();
      send({ type: 'end', id, seconds, meta: d.items?.[id], stats: d.stats });
    },
  };
}

module.exports = { CLIENT_EXES, parseTasklist, candidateExes, watchFor, isRunning, createWatcher, applySession, createSessionController, isGame };
