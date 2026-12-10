# Temps de jeu et signalement — plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Nova mesure la durée des parties lancées depuis lui et l'affiche ; un bouton des Réglages produit un rapport de détection anonyme à coller sur itch.io.

**Architecture:** Deux modules purs et testés dans `stores/` (`playtime.js` : machine à états de session avec commandes et horloge injectées ; `report.js` : texte du rapport et anonymisation), un petit script partagé `src/duration.js` (format des durées, chargé par le renderer et par les tests Node), et du code de branchement dans `main.js`, `preload.js`, `src/app.js`, `src/gamepage.js`, `src/index.html`, `src/i18n.js`. Le processus principal surveille le jeu après un lancement (setInterval 20 s → `watcher.tick()`), écrit les secondes dans `launcher-data.json` et pousse des événements `play` au renderer.

**Tech Stack:** Electron 33, Node 26, `node --test`, `tasklist` et `reg.exe` via `child_process.execFile`.

**Spec:** `docs/superpowers/specs/2026-12-11-temps-de-jeu-signalement-design.md`

## Global Constraints

- Electron 33, Node 26, Windows 10/11, aucun module natif.
- Tests `node --test`, un fichier par module, faux systèmes de fichiers et commandes injectées ; `npm test` vert à chaque commit.
- Textes français d'abord, traduction anglaise dans `src/i18n.js` (`I18N.en`).
- Icônes existantes seulement (`hourglass`, `stopwatch`, `chat-circle`) ; aucune image générée.
- Fichiers en LF (`.gitattributes`) ; commits terminés par `Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>`.
- Rapport sans nom d'utilisateur ni chemin personnel ; rien n'est envoyé automatiquement.
- Suivi uniquement des parties lancées depuis Nova ; un seul jeu suivi à la fois.

## Review Focus

1. Le jeu tourne sous un exe de client (ex. `Battle.net.exe`) ou n'a aucun exe connu : aucune session ne doit démarrer, aucun plantage (Task 1 : `watchFor` rend `null`).
2. `tasklist` échoue (antivirus, délai) : la session en cours ne doit pas être close ; l'état reste inchangé (Task 1 : `tick()` rend `unknown`).
3. Nova fermé en pleine partie : le temps déjà joué est écrit toutes les 2 min (Task 1 : `save` tous les 6 ticks ; `applySession` idempotent).
4. Deuxième lancement pendant une partie : la première session est arrêtée et son temps écrit, la seconde surveillée (Task 1 : `stop()` ; Task 3 : glue).
5. Nom d'utilisateur avec espace et accent (`C:\Users\Jean Dupont\…`, `C:/Users/Éléa/…`) : anonymisé dans le rapport, quel que soit le sens des barres (Task 5).
6. Partie à cheval sur minuit : comptée le jour du lancement (Task 1 : `applySession` écrit le jour reçu).

---

### Task 1 : `stores/playtime.js` — surveillance d'une partie (module pur)

**Files:**
- Create: `stores/playtime.js`
- Test: `test/playtime.test.js`

**Interfaces:**
- Consumes: `firstExe` de `stores/util.js` n'est pas utilisé ; `deps.readdir(dir) → string[]`, `deps.exists(p) → boolean` (même forme que `FS_DEPS` dans `stores/index.js`).
- Produces:
  - `CLIENT_EXES: Set<string>` (minuscules) : `battle.net.exe`, `agent.exe`, `riotclientservices.exe`, `riotclientux.exe`, `riotclientuxrender.exe`, `epicgameslauncher.exe`, `steam.exe`, `steamwebhelper.exe`, `galaxyclient.exe`, `eadesktop.exe`, `ealauncher.exe`, `eabackgroundservice.exe`, `upc.exe`, `ubisoftconnect.exe`, `ankama launcher.exe`, `zaap.exe`, `explorer.exe`, `crashreporter.exe`, `unitycrashhandler64.exe`, `unitycrashhandler32.exe`, `crashpad_handler.exe`, `cefsharp.browsersubprocess.exe`.
  - `parseTasklist(csv: string) → Set<string>` : premier champ CSV de chaque ligne, sans guillemets, en minuscules.
  - `candidateExes(entry, deps) → string[]` : noms de fichiers `.exe` en minuscules, dédoublonnés, hors `CLIENT_EXES` ; pris de `entry.store?.exe`, de `entry.target` (si `.exe`), et sinon des `.exe` de `entry.store?.dir` (dossier et un niveau de sous-dossiers, `readdir` qui échoue = aucun).
  - `watchFor(entry, deps) → { kind: 'steam', appid: number } | { kind: 'exes', exes: string[] } | null` : Steam quand `entry.store?.kind === 'steam'` et `appid` ; sinon `exes` si `candidateExes` n'est pas vide ; sinon `null`.
  - `isRunning(watch, exec) → Promise<boolean | null>` ; `exec(cmd: string, args: string[]) → Promise<string>` (rejette si le programme échoue). Steam : `exec('reg', ['query', 'HKCU\\Software\\Valve\\Steam\\Apps\\<appid>', '/v', 'Running'])`, vrai si la sortie contient `Running` suivi de `REG_DWORD` et `0x1` ; rejet = `false`. Exes : `exec('tasklist', ['/FO', 'CSV', '/NH'])`, vrai si un candidat est dans `parseTasklist` ; rejet = `null` (inconnu).
  - `createWatcher({ watch, exec, now = Date.now, intervalMs = 20000, waitMs = 600000, missLimit = 2, saveEvery = 6 })` → `{ tick(): Promise<{ state, seconds, save }>, stop(): { seconds, ran }, state }`. États : `waiting` (jeu pas encore vu ; `abandoned` si `now() - créé > waitMs`), `running` (vu au moins une fois ; `seconds = round((lastSeen - firstSeen) / 1000) + round(intervalMs / 1000)`), `unknown` (contrôle impossible, rien ne change), `ended` (absent `missLimit` contrôles de suite ; `seconds` figé). `save` vaut `true` sur chaque 6e tick `running` consécutif (120 s). `stop()` rend `{ seconds, ran: state était running ou ended }`.
  - `applySession(data, { id, day, startedAt, seconds, base }) → data` : `data.items[id].playtime = base.item + seconds`, `data.items[id].lastSession = { at: startedAt, seconds }`, `data.stats.playtime[day] = base.day + seconds` (crée `items`, `stats`, `stats.playtime` au besoin). Idempotent : rappelée avec un `seconds` plus grand, elle remplace.

- [ ] **Step 1 : écrire les tests qui échouent** (`test/playtime.test.js`, `node:test` + `node:assert/strict`, comme `test/spawn.test.js`)

```js
test('parseTasklist garde le nom de chaque processus en minuscules', ...)      // '"Dofus.exe","1234","Console","1","200 Ko"\r\n"System","4",...' → has('dofus.exe'), has('system')
test('candidateExes prend l\'exe de la boutique et la cible du raccourci, sans les clients', ...) // store.exe 'C:\\Games\\HS\\Hearthstone.exe', target 'C:\\Games\\HS\\Battle.net.exe' → ['hearthstone.exe']
test('candidateExes liste les exe du dossier du jeu quand aucun exe n\'est connu', ...) // readdir fake : dir → ['Game.exe','data'], dir\\data → ['Tool.exe'] → ['game.exe','tool.exe']
test('watchFor : Steam par son appid, sinon les exe, sinon null', ...)          // steam appid 252950 → {kind:'steam', appid:252950} ; aucun exe (que Battle.net.exe) → null
test('isRunning Steam lit la valeur Running du registre', ...)                 // sortie '    Running    REG_DWORD    0x1' → true ; '0x0' → false ; exec rejette → false
test('isRunning exes : tasklist en échec rend null', ...)                      // exec rejette → null ; sortie contenant "Dofus.exe" → true
test('createWatcher : attente puis partie puis fin après deux absences', ...)  // now contrôlé, ticks à t = 0, 20, 40, 60, 80, 100 s ; exec simulé : [absent, présent, présent, présent, absent, absent] → états waiting(0), running(20), running(40), running(60), running(60), ended(60) : seconds = (lastSeen − firstSeen)/1000 + 20, figé à la fin
test('createWatcher : abandon après waitMs sans jeu', ...)                     // now avance de 601 s → 'abandoned'
test('createWatcher : contrôle impossible = unknown, rien ne change', ...)     // running puis exec rejette → state 'unknown', seconds inchangé, pas de miss compté
test('createWatcher : save vrai tous les 6 ticks de partie', ...)              // 12 présences → save aux ticks 6 et 12
test('createWatcher : stop rend les secondes jouées', ...)                     // après 2 présences → { seconds: 40, ran: true } ; avant toute présence → { seconds: 0, ran: false }
test('applySession écrit total, dernière session et jour, sans double compte', ...) // base {item:100, day:50}, seconds 60 puis 120 → playtime 220, stats.playtime['2026-12-11'] 170, lastSession {at, seconds:120}
```

- [ ] **Step 2 : vérifier qu'ils échouent** — Run : `node --test test/playtime.test.js` — Expected : FAIL, `Cannot find module './../stores/playtime'`.
- [ ] **Step 3 : implémenter `stores/playtime.js`** avec les signatures ci-dessus. `createWatcher` garde `createdAt = now()`, `firstSeen`, `lastSeen`, `misses`, `runTicks`, `state`.
- [ ] **Step 4 : vérifier** — Run : `node --test test/playtime.test.js` — Expected : tous PASS. Puis `npm test` — Expected : 63 + nouveaux, 0 fail.
- [ ] **Step 5 : commit** — `git add stores/playtime.js test/playtime.test.js && git commit -m "Temps de jeu : surveillance d'une partie (module pur)"`.

### Task 2 : `src/duration.js` — format des durées

**Files:**
- Create: `src/duration.js`
- Modify: `src/index.html` (balise `<script src="duration.js">` avant `app.js`)
- Test: `test/duration.test.js`

**Interfaces:**
- Produces: `formatDuration(seconds: number) → string` : `< 1 min` (< 60), `12 min` (< 3600), `1 h 05`, `12 h 30` (heures puis minutes sur 2 chiffres). Script global pour le renderer ; `if (typeof module !== 'undefined') module.exports = { formatDuration };` pour Node.

- [ ] **Step 1 : test** — `formatDuration(0) === '< 1 min'`, `(59) === '< 1 min'`, `(60) === '1 min'`, `(720) === '12 min'`, `(3900) === '1 h 05'`, `(45000) === '12 h 30'`, `(-5) === '< 1 min'`.
- [ ] **Step 2 : Run** `node --test test/duration.test.js` — Expected : FAIL (module absent).
- [ ] **Step 3 : implémenter** `src/duration.js` ; ajouter `<script src="duration.js"></script>` juste avant `<script src="app.js">` dans `src/index.html`.
- [ ] **Step 4 : Run** `node --test test/duration.test.js` — Expected : PASS.
- [ ] **Step 5 : commit** — "Temps de jeu : format des durées".

### Task 3 : branchement dans `main.js` et `preload.js`

**Files:**
- Modify: `main.js` (après le handler `launch`, ~ligne 255 ; `scan()` ~ligne 113-186), `preload.js`.

**Interfaces:**
- Consumes: `watchFor`, `createWatcher`, `applySession` (Task 1) ; `FS_DEPS`-like deps = `{ exists, readdir }` locaux à `main.js`.
- Produces:
  - `main.js` : `let lastEntries = []` rempli à la fin de `scan()` ; `execOut(cmd, args) → Promise<string>` (`execFile` avec `{ windowsHide: true, timeout: 10000, maxBuffer: 4 MiB }`, rejette sur erreur) ; `startPlaytime(id)` appelé dans le handler `launch` quand `res.ok` (après `saveData`) ; `stopPlaytime()` écrit les secondes de la partie en cours (`applySession`) si `ran` et efface le timer.
  - Événement renderer `play` : `win.webContents.send('play', { type: 'tick', id, seconds })` à chaque tick `running`, `{ type: 'end', id, seconds, meta: data.items[id], stats: data.stats }` à la fin (après `applySession` + `saveData`). Rien pour `waiting`, `unknown`, `abandoned` (ce dernier efface juste le timer).
  - Sauvegarde intermédiaire : quand `tick().save` est vrai → `applySession` + `saveData` sans événement.
  - `preload.js` : `onPlay: (cb) => ipcRenderer.on('play', (_e, m) => cb(m))`.
  - À la fermeture (`app.on('will-quit')`) : `stopPlaytime()`.

- [ ] **Step 1 : implémenter** (pas de test unitaire : code de colle Electron, vérifié en Task 7 par capture et par `node --check main.js`).
- [ ] **Step 2 : Run** `node --check main.js && node --check preload.js && npm test` — Expected : ok, suite verte.
- [ ] **Step 3 : commit** — "Temps de jeu : surveillance après un lancement (main, preload)".

### Task 4 : affichage dans le renderer

**Files:**
- Modify: `src/gamepage.js:69-71` (puces) et `:85-86` (statut), `src/app.js:484-508` (`renderStats`), `src/app.js` (abonnement `api.onPlay` près de l'init, après `renderStats` défini), `src/i18n.js`.

**Interfaces:**
- Consumes: `formatDuration` (global, Task 2) ; `meta.playtime`, `meta.lastSession`, `stats.playtime` (Task 1/3) ; événement `play` (Task 3).
- Produces: `state.live = { id, seconds } | null` dans `app.js`.

- [ ] **Step 1 : fiche du jeu** — après la puce « jours joués » : si `m.playtime > 0`, puce `['hourglass', t('{d} de jeu', { d: formatDuration(m.playtime) })]` ; si `m.lastSession`, puce `['stopwatch', t('dernière partie : {d}', { d: formatDuration(m.lastSession.seconds) })]`. Statut de la barre : si `state.live?.id === e.id`, `small` = `t('En jeu')`, `b` = `formatDuration(state.live.seconds)` ; sinon inchangé.
- [ ] **Step 2 : carte « Ton activité »** — remplacer le stat `hourglass` « gagnées à ne plus chercher tes icônes » par `weekPlay = somme de stats.playtime sur daysAgo(0..6)` : `stat('', 'hourglass', formatDuration(weekPlay), t('de jeu cette semaine'))`. Supprimer la variable `saved`.
- [ ] **Step 3 : abonnement** — dans `app.js` : `state.live = null; api.onPlay((m) => { if (m.type === 'tick') { state.live = { id: m.id, seconds: m.seconds }; if (state.page === m.id) renderGamePage(); } else { state.live = null; state.meta[m.id] = m.meta; state.stats = m.stats; renderStats(); if (state.page === m.id) renderGamePage(); } });` (`renderGamePage` est défini dans `gamepage.js`, chargé après : l'appel se fait à l'exécution, pas au chargement).
- [ ] **Step 4 : i18n** — ajouter à `I18N.en` : `'{d} de jeu': '{d} played'`, `'dernière partie : {d}': 'last session: {d}'`, `'En jeu': 'Playing'`, `'de jeu cette semaine': 'played this week'`.
- [ ] **Step 5 : vérifier** — `node --check src/app.js src/gamepage.js src/i18n.js` ; capture avec un profil de test dont `launcher-data.json` contient `items['msstore:ROBLOXCORPORATION.ROBLOX_55NM5EB3CM0PR'] = { launches: 3, lastLaunch: <hier>, playtime: 45000, lastSession: { at: <hier>, seconds: 2700 } }` et `stats.playtime[<aujourd'hui>] = 12000` : la fiche Roblox montre « 12 h 30 de jeu » et « dernière partie : 45 min », l'accueil montre « 3 h 20 de jeu cette semaine ». (Si l'id Store diffère sur la machine, prendre l'id réel dans le log `LAUNCHER_LOGCATS`.)
- [ ] **Step 6 : commit** — "Temps de jeu : fiche du jeu et carte Ton activité".

### Task 5 : `stores/report.js` — rapport de détection (module pur) et erreurs des lecteurs

**Files:**
- Create: `stores/report.js`
- Modify: `stores/index.js:33-40` (lecteurs nommés, `opts.errors`)
- Test: `test/report.test.js`

**Interfaces:**
- Consumes: `EMPTY_REGISTRY` forme `{ uninstall, ubisoft, gog, galaxy, appx }` ; `deps.exists`.
- Produces:
  - `anonymize(text: string) → string` : remplace `C:\Users\<nom>` et `C:/Users/<nom>` (nom = tout sauf `\` et `/`, insensible à la casse) par `C:\Users\…` / `C:/Users/…`.
  - `launcherPresence({ reg, deps, appData, programData, steamInstalled: boolean }) → { steam, epic, battlenet, riot, ankama, googleplay, ubisoft, gog, ea: boolean, appx: number }` : epic = `exists('C:\\ProgramData\\Epic\\EpicGamesLauncher\\Data\\Manifests')`, battlenet = `exists(programData\\Battle.net)`, riot = `exists(programData\\Riot Games)`, ankama = `exists(appData\\zaap2) || exists(appData\\zaap)`, googleplay = `exists(appData\\Microsoft\\Windows\\Start Menu\\Programs\\Google Play Games) || exists(programData\\…même sous-dossier)`, ubisoft = `reg.ubisoft.length > 0`, gog = `!!reg.galaxy`, ea = `reg.uninstall.some(e => /^EA app\b/i.test(e.name))`, appx = `reg.appx.length`.
  - `buildReport({ version, osRelease, lang, date, presence, others, entries, errors }) → string` ; `others` = jeux de `otherStoreGames` + Steam + Epic (`{ kind, name }`), `entries` = entrées du scan (`{ name, autoCategory, source }`). Sections dans cet ordre, en français : `Nova Launcher <version> · Windows <osRelease> · <lang> · <date>` ; `Launchers détectés :` une ligne par clé `nom : oui/non` (Store : `Microsoft Store : <appx> paquets`) ; `Jeux trouvés par boutique :` lignes `- <kind> : <name>` triées, ou `(aucun)` ; `Raccourcis du Bureau :` lignes `- <autoCategory> : <name>` pour `source !== 'boutique'`, triées ; `Erreurs de lecture :` lignes ou `(aucune)`. Le texte entier passe par `anonymize`.
  - `stores/index.js` : `readers` devient une liste de `[nom, fn]` ; un lecteur qui lève pousse `` `${nom} : ${message}` `` dans `opts.errors` quand ce tableau est fourni.

- [ ] **Step 1 : tests**
```js
test('anonymize masque le nom d\'utilisateur, avec espaces, accents et les deux barres', ...) // 'C:\\Users\\Jean Dupont\\Desktop\\a.lnk et C:/Users/Éléa/x' → 'C:\\Users\\…\\Desktop\\a.lnk et C:/Users/…/x'
test('launcherPresence lit les dossiers et le registre', ...)                                 // exists fake sur Battle.net + zaap2, reg.ubisoft 1 élément, galaxy null → battlenet true, ankama true, ubisoft true, gog false, appx = reg.appx.length
test('buildReport : en-tête, boutiques, jeux triés, raccourcis hors boutiques, erreurs, anonymisé', ...) // vérifie les 5 titres, '- battlenet : Hearthstone' avant '- msstore : Roblox', absence de 'Jean Dupont', '(aucune)' quand errors vide
test('otherStoreGames remplit opts.errors quand un lecteur casse', ...)                      // readRegistry injecté rend EMPTY_REGISTRY ; deps.readdir lève pour le dossier Riot → errors contient 'riot : <message>' — si aucun lecteur ne propage l'erreur (ils l'avalent), remplacer par : readRegistry qui lève → errors contient 'registre : <message>' et implémenter cette entrée.
```
- [ ] **Step 2 : Run** `node --test test/report.test.js` — Expected : FAIL (module absent).
- [ ] **Step 3 : implémenter** `stores/report.js` et la modification de `stores/index.js`.
- [ ] **Step 4 : Run** `npm test` — Expected : tout PASS.
- [ ] **Step 5 : commit** — "Signalement : rapport de détection (module pur)".

### Task 6 : bouton « Signaler un jeu manquant » et fenêtre du rapport

**Files:**
- Modify: `main.js` (garder `lastOthers`, `lastErrors`, `lastSteam`, `lastEpic` dans `scan()` ; IPC `report:build` et `open:site`), `preload.js`, `src/index.html:107-137` (bouton dans les réglages, nouvelle modale `#report`), `src/app.js` (handlers), `src/i18n.js`, `src/styles.css`.

**Interfaces:**
- Consumes: `buildReport`, `launcherPresence` (Task 5) ; `stores.steamInstalled()` ; `app.getVersion()`, `os.release()`, `data.settings.lang`.
- Produces:
  - IPC `report:build` → `string` ; IPC `open:site` → `shell.openExternal('https://cocogts.itch.io/nova-launcher')` uniquement (pas d'argument).
  - `preload.js` : `buildReport: () => ipcRenderer.invoke('report:build')`, `openSite: () => ipcRenderer.invoke('open:site')`.
  - `index.html` : dans `.panel-actions` des réglages, avant « Rescanner le Bureau », `<button class="btn ghost" id="btn-report">Signaler un jeu manquant</button>` ; modale `<div class="modal hidden" id="report"><div class="panel report-panel"><h3>Signaler un jeu manquant ou mal reconnu</h3><p class="muted small">Ce rapport dit quels launchers et quels jeux Nova a trouvés sur ce PC, sans ton nom ni tes dossiers. Ajoute le nom du jeu qui manque, copie le tout et colle-le dans les commentaires de la page itch.io.</p><textarea id="report-text" spellcheck="false"></textarea><div class="panel-actions"><button class="btn ghost" id="report-itch">Ouvrir la page itch.io</button><button class="btn" id="report-copy">Copier le rapport</button><button class="btn ghost" id="report-close">Fermer</button></div></div></div>`.
  - `app.js` : `#btn-report` → ferme les réglages, remplit `#report-text` avec `t('Jeu manquant ou mal reconnu : ') + '\n\n' + await api.buildReport()`, affiche `#report` ; `#report-copy` → `navigator.clipboard.writeText(textarea.value)` puis `toast(null, t('Rapport copié'), false, 'check-circle')` ; `#report-itch` → `api.openSite()` ; `#report-close` et Échap → cache.
  - `styles.css` : `.report-panel { width: min(720px, 92vw); } .report-panel textarea { width: 100%; height: 320px; resize: vertical; font: 12px/1.45 ui-monospace, Consolas, monospace; color: var(--txt); background: rgba(0,0,0,.35); border: 1px solid rgba(255,255,255,.12); border-radius: 10px; padding: 12px; }` (adapter les noms de variables à ceux de `styles.css`).
  - `i18n.js` : `'Signaler un jeu manquant': 'Report a missing game'`, `'Signaler un jeu manquant ou mal reconnu': 'Report a missing or misdetected game'`, la phrase d'explication, `'Ouvrir la page itch.io': 'Open the itch.io page'`, `'Copier le rapport': 'Copy the report'`, `'Rapport copié': 'Report copied'`, `'Jeu manquant ou mal reconnu : ': 'Missing or misdetected game: '`.

- [ ] **Step 1 : implémenter** main/preload/html/app/i18n/css.
- [ ] **Step 2 : Run** `node --check main.js preload.js src/app.js && npm test` — Expected : ok, suite verte.
- [ ] **Step 3 : capture** — profil de test, `LAUNCHER_SNAPSHOT_JS="state.settings.intro='none'; enterNova(); closeTour(); setTimeout(() => document.querySelector('#btn-report').click(), 800); 1"` : la fenêtre montre le rapport, sans `Jean Dupont` dans le texte (vérifier via un `console.log(document.querySelector('#report-text').value.includes('Jean Dupont'))` dans le JS de capture, lu dans le `.log`).
- [ ] **Step 4 : commit** — "Signalement : bouton dans les réglages et fenêtre du rapport".

### Task 7 : vérification d'ensemble, README

**Files:**
- Modify: `README.md` (section du dossier `stores/` : `playtime.js`, `report.js` ; `src/duration.js`).

- [ ] **Step 1 :** `npm test > log` — Expected : 0 fail.
- [ ] **Step 2 :** capture d'ensemble (accueil FR et EN) dans un profil de test avec données de temps de jeu : « 3 h 20 de jeu cette semaine » / « 3 h 20 played this week ».
- [ ] **Step 3 :** README ; commit "README : temps de jeu et rapport".
