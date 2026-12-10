# Détection des jeux installés sans raccourci — plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Nova affiche les jeux installés par Battle.net, Riot, Ankama, Google Play Games, Microsoft Store, Ubisoft, GOG et EA, une seule fois chacun, avec icône et lancement par la boutique.

**Architecture:** Un module par boutique dans `stores/`, chacun réduit à des fonctions pures (texte ou objet → liste de jeux) autour d'un petit lecteur de registre (PowerShell → JSON, pour l'UTF-8). `stores/index.js` agrège, re-exporte l'ancien `stores.js` (déplacé en `stores/steam-epic.js`) et fournit la fusion avec les raccourcis du Bureau. `main.js` branche le tout dans `scan()`, les icônes et le lancement `{ file, args }`.

**Tech Stack:** Node 26 (`node --test`), Electron 33, PowerShell 5.1 pour le registre. Aucune dépendance ajoutée.

**Spec:** `docs/superpowers/specs/2026-12-10-detection-jeux-design.md`

## Global Constraints

- Aucune nouvelle dépendance npm ; commentaires et libellés en français (UI traduite via `t()` quand il s'agit de phrases).
- Registre lu une seule fois par scan, via un seul processus PowerShell qui sort du JSON UTF-8 (`reg.exe` sort en page de code OEM et casse les accents : « français » devient `fran\x87ais`). Jamais de parcours complet répété.
- Forme commune d'un jeu de boutique (toutes les boutiques) :
  `{ kind, id, name, dir, exe, iconPath, launch, match }` avec `kind` ∈ `battlenet|riot|ankama|googleplay|msstore|ubisoft|gog|ea`, `id` unique dans sa boutique, `dir`/`exe`/`iconPath` chemins absolus ou `null`, `launch` une URL (string) ou `{ file, args: string[] }`, `match` tableau de chaînes en minuscules que peut contenir le lien ou les arguments d'un raccourci.
- Un jeu n'est retenu que si son dossier d'installation existe (ou son exe) : jamais de jeu « fantôme ».
- Les clients eux-mêmes (Battle.net, EA app, Riot Client, Xbox, Gaming Services, Ubisoft Connect, GOG Galaxy) ne sont jamais des jeux.

## Review Focus

- Dossier utilisateur accentué (`C:\Users\Jérôme\…`) : les chemins doivent rester intacts → test `parseRegistryJson` (Task 1).
- Enregistrements périmés : Ankama v1 pointant un dossier vide, Riot sans dossier installé, entrée Uninstall dont `InstallLocation` n'existe plus → ignorés (tests Tasks 3, 5, 6).
- Doublon jeu + raccourci : « Dofus 3.0.lnk » et l'entrée zaap2 `dofus/dofus3`, Hearthstone installé dans un dossier du Bureau → un seul jeu (Task 9).
- Client manquant : Battle.net.exe ou GalaxyClient.exe absent → lancement par l'exe du jeu (Tasks 3, 4).
- Raccourci « protocole » (zaap, googleplaygames) : Electron rend `target: ''` ; l'URL doit être lue dans les octets du .lnk (Task 2, Task 10).

---

### Task 1 : lecteur de registre `stores/registry.js`

**Files:**
- Create: `stores/registry.js`, `test/registry.test.js`
- Modify: `package.json` (script `"test": "node --test"`)

**Interfaces:**
- Produces: `parseRegistryJson(text: string) → Registry` et `readRegistry() → Promise<Registry>` où
  `Registry = { uninstall: [{ key, name, publisher, dir, icon, uninstall }], ubisoft: [{ id, dir }], gog: [{ id, name, path, exe, dependsOn }], galaxy: string|null, appx: [{ id, root }] }` ; toute liste absente ou `null` devient `[]`, jamais d'exception (erreur → `EMPTY_REGISTRY`).

- [ ] **Step 1 : test**

```js
// test/registry.test.js
const { test } = require('node:test'); const assert = require('node:assert');
const { parseRegistryJson, EMPTY_REGISTRY } = require('../stores/registry');
test('parseRegistryJson garde les accents et normalise les listes', () => {
  const r = parseRegistryJson(JSON.stringify({ uninstall: [{ PSChildName: 'Hearthstone', DisplayName: 'Hearthstone', Publisher: 'Blizzard Entertainment', InstallLocation: 'C:\\Users\\Jérôme\\Desktop\\Hearthstone', DisplayIcon: 'C:\\Users\\Jérôme\\Desktop\\Hearthstone\\Hearthstone.exe', UninstallString: '"x" --uid=hs_beta' }], ubisoft: null, gog: { id: '1', gameName: 'Jeu' }, galaxy: null, appx: [] }));
  assert.equal(r.uninstall[0].dir, 'C:\\Users\\Jérôme\\Desktop\\Hearthstone');
  assert.equal(r.uninstall[0].uninstall, '"x" --uid=hs_beta');
  assert.deepEqual(r.ubisoft, []);
  assert.equal(r.gog.length, 1); // objet seul (PowerShell déballe les listes à un élément) → liste
  assert.equal(r.gog[0].name, 'Jeu');
});
test('parseRegistryJson ne lance jamais', () => { assert.deepEqual(parseRegistryJson('pas du json'), EMPTY_REGISTRY); });
```

- [ ] **Step 2 : lancer `npm test`** → échec « Cannot find module '../stores/registry' ».
- [ ] **Step 3 : implémenter.** `PS_SCRIPT` (string) : `[Console]::OutputEncoding=[Text.Encoding]::UTF8`, `$ErrorActionPreference='SilentlyContinue'`, puis `Get-ItemProperty` sur les trois ruches `Uninstall\*` (champs PSChildName, DisplayName, Publisher, InstallLocation, DisplayIcon, UninstallString), `Get-ChildItem` de `HKLM:\SOFTWARE\WOW6432Node\Ubisoft\Launcher\Installs` (id + InstallDir), de `HKLM:\SOFTWARE\WOW6432Node\GOG.com\Games` (id, gameName, path, exe, dependsOn), `(Get-ItemProperty 'HKLM:\SOFTWARE\WOW6432Node\GOG.com\GalaxyClient\paths').client`, et de `HKCU:\Software\Classes\Local Settings\Software\Microsoft\Windows\CurrentVersion\AppModel\Repository\Packages` (id + PackageRootFolder) ; sortie `ConvertTo-Json -InputObject $obj -Compress -Depth 4`. `readRegistry()` : `execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', PS_SCRIPT], { maxBuffer: 32e6, windowsHide: true })` promisifié, puis `parseRegistryJson`. Renommage des champs PowerShell vers la forme `Registry` dans `parseRegistryJson`.
- [ ] **Step 4 : `npm test`** → 2 tests passent. Vérifier aussi en vrai : `node -e "require('./stores/registry').readRegistry().then(r=>console.log(r.uninstall.length, r.appx.length))"` → deux nombres > 0 en moins de 3 s.
- [ ] **Step 5 : commit** `git add stores/registry.js test package.json && git commit -m "Registre Windows lu en JSON UTF-8 via PowerShell"`.

### Task 2 : URL d'un raccourci protocole `stores/lnk.js`

**Files:** Create `stores/lnk.js`, `test/lnk.test.js`

**Interfaces:**
- Produces: `lnkUrl(buf: Buffer) → string|null` : première URL `scheme://…` trouvée dans les octets UTF-16LE du .lnk (schémas `[a-z][\w.+-]*`, fin à l'espace, au guillemet ou au caractère nul), `null` sinon.

- [ ] **Step 1 : test** — `Buffer.from('xx' + 'zaap://Krosmoz/game/dofus/dofus3/windows?launch&trigger=desktop_shortcut' + '\0junk', 'utf16le')` → l'URL exacte ; `Buffer.from('rien', 'utf16le')` → `null` ; un buffer où l'URL est précédée d'un octet impair (`Buffer.concat([Buffer.from([0x41]), Buffer.from('googleplaygames://launch/?id=com.supercell.clashroyale&lid=1', 'utf16le')])`) → l'URL (décoder aux deux alignements).
- [ ] **Step 2 : `npm test`** → échec. **Step 3 : implémenter.** **Step 4 : `npm test`** passe.
- [ ] **Step 5 : commit** `"Lecture de l'URL d'un raccourci protocole"`.

### Task 3 : Battle.net `stores/battlenet.js`

**Files:** Create `stores/battlenet.js`, `test/battlenet.test.js`

**Interfaces:**
- Consumes: `Registry.uninstall` (Task 1).
- Produces: `BNET_CODES` (`{ hs_beta: 'WTCG', wow: 'WoW', prometheus: 'Pro', fenris: 'Fen', diablo3: 'D3', osiris: 'OSI', s2: 'S2', s1: 'S1', heroes: 'Hero', w3: 'W3', anbs: 'ANBS', viper: 'VIPR', odin: 'ODIN', lazarus: 'LAZR', zeus: 'ZEUS', fore: 'FORE', auks: 'AUKS', wlby: 'WLBY', rtro: 'RTRO' }`) et `battlenetGames(reg, deps) → Game[]` avec `deps = { exists(path) → bool }`.

- [ ] **Step 1 : tests** (registre factice avec Battle.net lui-même, Hearthstone `--uid=hs_beta` dans `C:\Users\u\Desktop\Hearthstone`, et « Diablo IV » dont le dossier n'existe pas) :
  - Battle.net absent de la liste ; Diablo IV ignoré ; Hearthstone : `kind 'battlenet'`, `id 'hs_beta'`, `dir`, `exe` = DisplayIcon sans `,0`, `iconPath === exe`, `match` contient `'hs_beta'`.
  - Si `exists('C:\\Program Files (x86)\\Battle.net\\Battle.net.exe')` : `launch = { file: <ce chemin>, args: ['--exec=launch WTCG'] }` (le dossier vient de l'entrée Uninstall « Battle.net » si elle existe, sinon ce chemin par défaut).
  - Sinon, ou uid inconnu : `launch === exe`.
- [ ] **Step 2 → 4 :** échec, implémenter, succès.
- [ ] **Step 5 : commit** `"Détection des jeux Battle.net"`.

### Task 4 : Ubisoft, GOG, EA `stores/ubisoft.js`, `stores/gog.js`, `stores/ea.js`

**Files:** Create les trois modules et `test/ubisoft.test.js`, `test/gog.test.js`, `test/ea.test.js`, plus `stores/util.js`.

**Interfaces:**
- Produces (`stores/util.js`) : `norm(name) → string` (minuscules, sans `®™:`, espaces réduits, trim), `stripIcon(displayIcon) → string|null` (retire `,N` et les guillemets), `firstExe(dir, fs, prefer?: RegExp) → string|null` (premier `.exe` du dossier, ignorant `/unins|crash|helper|redist|setup|patcher|report/i`, en préférant `prefer`).
- Produces : `ubisoftGames(reg, deps)`, `gogGames(reg, deps)`, `eaGames(reg, deps)` → `Game[]`, `deps = { exists, readFile(path) → string, readdir(dir) → string[] }`.
  - Ubisoft : `id` = clé Installs, `dir` = InstallDir (sans `/` final), nom et exe depuis l'entrée Uninstall `Uplay Install <id>` (sinon `basename(dir)` et `firstExe`), `launch 'uplay://launch/<id>/0'`, `match [`uplay://launch/<id>`]`.
  - GOG : ignore `dependsOn` non vide ; `name = gameName`, `dir = path`, `exe = join(path, exe)` ; `launch = { file: join(galaxy, 'GalaxyClient.exe'), args: ['/command=runGame', '/gameId=<id>', '/path=<path>'] }` si ce fichier existe, sinon `exe` ; `match [`/gameid=<id>`]`.
  - EA : entrées `publisher === 'Electronic Arts'` dont le nom n'est pas `/^(EA app|EA Desktop|Origin)/i` et dont `dir` existe ; `contentID` = première balise `<contentID>…</contentID>` de `dir\__Installer\installerdata.xml` ; `launch 'origin2://game/launch?offerIds=<contentID>&autoDownload=1'` si trouvé, sinon `exe` (DisplayIcon ou `firstExe`) ; `match [`offerids=<contentID>`]`.
- [ ] **Step 1 : tests** — un jeu valide par boutique avec les valeurs ci-dessus ; GOG : un DLC (`dependsOn: '1207658924'`) ignoré et le cas Galaxy absent → `launch === exe` ; EA : « EA app » ignorée, jeu sans `installerdata.xml` → `launch === exe`.
- [ ] **Step 2 → 4 :** échec, implémenter, succès.
- [ ] **Step 5 : commit** `"Détection des jeux Ubisoft, GOG et EA"`.

### Task 5 : Riot `stores/riot.js`

**Files:** Create `stores/riot.js`, `test/riot.test.js`

**Interfaces:**
- Produces : `RIOT_NAMES` (`league_of_legends: 'League of Legends', valorant: 'VALORANT', bacon: 'Legends of Runeterra', teamfighttactics: 'Teamfight Tactics', lion: '2XKO'`), `parseProductSettings(yaml) → { fullPath, root }` (valeurs de `product_install_full_path` et `product_install_root`, guillemets retirés, `/` → `\`), `riotGames(deps)` avec `deps = { exists, readFile, readdir, programData: string }`.
  - Dossiers `<programData>\Riot Games\Metadata\<product>.<patchline>` contenant `<même nom>.product_settings.yaml`. Jeu retenu si `fullPath` existe ; cas TFT (pas de fullPath) : retenu si `<root>\League of Legends` existe, avec `dir = null` et `exe` = `LeagueClient.exe` de ce dossier.
  - `name` = `RIOT_NAMES[product] || product`, suffixe ` (PBE)` quand `patchline !== 'live'` ; `id` = `<product>.<patchline>` ; exe pour l'icône : `LeagueClient.exe`, `live\VALORANT.exe`, `live\LoR.exe` selon le produit, sinon `firstExe` ; `launch = { file: rc, args: ['--launch-product=<product>', '--launch-patchline=<patchline>'] }` où `rc` = `rc_default` de `<programData>\Riot Games\RiotClientInstalls.json` ; aucun jeu si ce fichier manque ; `match [`--launch-product=<product>`]`.
- [ ] **Step 1 : tests** — `parseProductSettings` sur l'extrait réel (`product_install_full_path: "C:/Riot Games/League of Legends (PBE)"`) ; `riotGames` avec un faux système : LoL live installé (dossier existe) → 1 jeu nommé « League of Legends », launch avec les deux args ; LoL PBE sans dossier → ignoré ; TFT live avec `League of Legends` existant → « Teamfight Tactics », `dir null` ; `RiotClientInstalls.json` absent → `[]`.
- [ ] **Step 2 → 4 :** échec, implémenter, succès.
- [ ] **Step 5 : commit** `"Détection des jeux Riot"`.

### Task 6 : Ankama `stores/ankama.js`

**Files:** Create `stores/ankama.js`, `test/ankama.test.js`

**Interfaces:**
- Produces : `ANKAMA_NAMES` (`'dofus/dofus3': 'Dofus 3', 'dofus/main': 'Dofus', 'dofus/beta': 'Dofus (bêta)', 'retro/main': 'Dofus Retro', 'wakfu/main': 'Wakfu', 'waven/main': 'Waven', 'krosmaga/main': 'Krosmaga'`, défaut : jeu capitalisé + ` <release>` si ≠ main), `parseZaap2(jsonText) → [{ game, release, dir }]` (clés `gameReleases` `"<game>/<release>/windows"` avec `installState === 'ready'`), `parseZaapRelease(jsonText) → { game, release, dir }|null` (champs `gameUid`, `name`, `location`, ignoré si `isInstalling` ou `installedFragments` vide), `ankamaGames(deps)` avec `deps = { exists, readFile, readdir, appData }`.
  - zaap2 d'abord (`<appData>\zaap2\games.json`), puis v1 (`<appData>\zaap\repositories\production\<game>\<release>\release.json`) seulement pour une clé `game/release` absente ET dont `dir` contient un `.exe`.
  - `dir` doit exister ; `exe = firstExe(dir, …, /dofus|wakfu|waven|retro/i)` ; `iconPath` : `<appData>\zaap2\repositories\production\<game>\<release>\windows\assets\shortcut.ico`, sinon `<appData>\zaap\repositories\production\<game>\<release>\data\shortcut.ico`, sinon `exe` ; `launch 'zaap://Krosmoz/game/<game>/<release>/windows?launch'` ; `id '<game>/<release>'` ; `match ['<game>/<release>']`.
- [ ] **Step 1 : tests** — `parseZaap2` sur le vrai extrait (retro/main et dofus/dofus3 → 2 entrées, `dir` exact) ; `parseZaapRelease` sur le release.json v1 de Dofus 3 (`isUpdating:true` mais fragments présents → retenu) ; `ankamaGames` : zaap2 donne dofus/dofus3, v1 donne aussi dofus/dofus3 vers `…\Dofus-dofus3` sans exe → un seul jeu « Dofus 3 » vers `…\Games\dofus`.
- [ ] **Step 2 → 4 :** échec, implémenter, succès.
- [ ] **Step 5 : commit** `"Détection des jeux Ankama"`.

### Task 7 : Google Play Games `stores/googleplay.js`

**Files:** Create `stores/googleplay.js`, `test/googleplay.test.js`

**Interfaces:**
- Consumes: `lnkUrl` (Task 2).
- Produces : `googleplayGames(deps)` avec `deps = { exists, readdir, readFileBuffer(path) → Buffer, readLnk(path) → { icon, description }, appData, programData }`.
  - Dossiers `<appData>\Microsoft\Windows\Start Menu\Programs\Google Play Games` et `<programData>\Microsoft\Windows\Start Menu\Programs\Google Play Games`, fichiers `.lnk` sauf `Google Play Games.lnk` ; URL via `lnkUrl` ; retenu seulement si l'URL commence par `googleplaygames://launch/` et porte `id=` ; `id` = valeur de `id=`, `name` = nom du fichier sans extension, `launch` = l'URL, `iconPath` = `readLnk().icon` s'il existe, `match [id]`, `dir null`, `exe null`.
- [ ] **Step 1 : test** — faux système avec `Clash Royale.lnk` (buffer utf16le contenant l'URL réelle) et `Google Play Games.lnk` → 1 jeu `id 'com.supercell.clashroyale'`, nom « Clash Royale », launch = URL ; sans dossier → `[]`.
- [ ] **Step 2 → 4 :** échec, implémenter, succès.
- [ ] **Step 5 : commit** `"Détection des jeux Google Play Games"`.

### Task 8 : Microsoft Store / Xbox `stores/msstore.js`

**Files:** Create `stores/msstore.js`, `test/msstore.test.js`

**Interfaces:**
- Consumes: `Registry.appx` (Task 1).
- Produces : `familyName(fullName) → string` (`Microsoft.4297127D64EC6_2.6.2.0_x64__8wekyb3d8bbwe` → `Microsoft.4297127D64EC6_8wekyb3d8bbwe` : nom avant le premier `_` + `_` + segment après `__`), `parseAppxManifest(xml) → { appId, displayName, logo }` (premier `<Application Id>`, `DisplayName` et `Square150x150Logo` de ses `VisualElements`), `parseGameConfig(xml) → { name }` (`DefaultDisplayName`), `findLogo(root, logoRel, deps) → string|null` (le fichier `<base>.scale-<N>.png` au plus grand N, sinon `<base>.png`, dans le dossier du logo), `msstoreGames(reg, deps)` avec `deps = { exists, readFile, readdir }`.
  - Retenu si `<root>\MicrosoftGame.config` existe ; exclu si le nom final matche `/xbox|gaming services/i` ; `name` = config `DefaultDisplayName` sinon manifest `DisplayName` ; `id` = famille ; `dir = root` ; `exe null` ; `iconPath = findLogo(...)` ; `launch = { file: 'explorer.exe', args: ['shell:AppsFolder\\<famille>!<appId>'] }` ; `match []`.
- [ ] **Step 1 : tests** — `familyName` sur les deux vrais noms (Minecraft, Roblox) ; `parseAppxManifest` sur un extrait avec `<Application Id="Minecraft" …><uap:VisualElements DisplayName="Minecraft Launcher" Square150x150Logo="GraphicsLogo.png"`; `findLogo` choisit `GraphicsLogo.scale-200.png` parmi `[scale-100, scale-200, scale-150]` ; `msstoreGames` : un paquet sans `MicrosoftGame.config` ignoré, un « Xbox » ignoré, Roblox retenu avec `launch.args[0] === 'shell:AppsFolder\\ROBLOXCorporation.RobloxGDK_55nm5eh3cm0pr!Game'`.
- [ ] **Step 2 → 4 :** échec, implémenter, succès.
- [ ] **Step 5 : commit** `"Détection des jeux du Microsoft Store"`.

### Task 9 : agrégation et fusion `stores/index.js`

**Files:**
- Move: `stores.js` → `stores/steam-epic.js` (`git mv`, contenu inchangé sauf l'en-tête de commentaire)
- Create: `stores/index.js`, `test/match.test.js`

**Interfaces:**
- Produces : tout l'export actuel de `stores.js` (re-exporté), plus `otherStoreGames() → Promise<Game[]>` (lit le registre une fois, appelle les sept lecteurs avec les vrais `fs`/`process.env`/`shell.readShortcutLink` injectés par `main.js` via `otherStoreGames({ readLnk })`, chaque lecteur isolé par `try/catch` → `[]`), `matchStore(entry, game) → boolean` (vrai si `entry.target` commence par `game.dir + '\\'` sans tenir compte de la casse, ou si `(entry.url + ' ' + entry.args).toLowerCase()` contient un élément de `game.match`, ou si `norm(entry.name) === norm(game.name)`), et `storeName` reste côté UI.
- [ ] **Step 1 : tests** — `matchStore` : raccourci `target 'C:\\Users\\u\\Desktop\\Hearthstone\\Hearthstone.exe'` ↔ jeu `dir 'c:\\users\\u\\desktop\\hearthstone'` → vrai ; raccourci `url 'zaap://Krosmoz/game/dofus/dofus3/windows?launch'` ↔ `match ['dofus/dofus3']` → vrai ; `name 'Dofus Retro'` ↔ `name 'DOFUS RETRO'` → vrai ; `name 'Dofus 3.0'` ↔ jeu « Dofus 3 » sans dir ni match commun → faux ; `require('../stores').steamGames` est une fonction.
- [ ] **Step 2 : `npm test`** → échec. **Step 3 : déplacer et implémenter.** **Step 4 : `npm test`** passe et `node -e "require('./stores').otherStoreGames({readLnk:()=>({})}).then(g=>console.log(g.map(x=>x.kind+':'+x.name)))"` liste au moins Hearthstone, Dofus 3, Dofus Retro, Clash Royale, Minecraft Launcher, Roblox.
- [ ] **Step 5 : commit** `"Agrégation des boutiques et fusion avec les raccourcis"`.

### Task 10 : branchement dans Nova (`main.js`, `src/app.js`, `src/games.js`)

**Files:**
- Modify: `main.js` (`buildEntry`, `scan`, handler `launch`), `src/app.js:233`, `src/games.js:37` (`storeName`), `stores/steam-epic.js` (`storeOf`, `epicGames`)

- [ ] **Step 1 : `buildEntry`** — pour un `.lnk` dont `target` est vide, `url = lnkUrl(fs.readFileSync(full)) || ''` (ainsi `storeOf` reconnaît zaap/googleplaygames par l'URL).
- [ ] **Step 2 : `epicGames`** ajoute `dir = InstallLocation` et `exe = join(InstallLocation, LaunchExecutable)` ; `scan` en profite pour l'icône.
- [ ] **Step 3 : `scan`** — lancer `stores.otherStoreGames({ readLnk: shell.readShortcutLink })` en parallèle de `Promise.all(buildEntry…)`. Pour chaque entrée : `e.store = storeOf(…) || others.find((g) => matchStore(e, g)) || null` (puis la règle existante `/dofus|wakfu|waven/`). Les jeux de boutique non reliés deviennent des entrées `{ id: '<kind>:<id>', name, path: typeof launch === 'string' ? launch : (exe || dir || ''), launchSpec: typeof launch === 'object' ? launch : null, target: exe || '', url: typeof launch === 'string' ? launch : '', args: '', ext: '', source: 'boutique', icon: await iconFor(iconPath || exe), autoCategory: 'Jeux', store: g, artId: artAppid(name, g) }`. Steam/Epic sans raccourci reçoivent aussi `icon` via `exe` quand ils en ont un.
- [ ] **Step 4 : handler `launch`** — accepte `file` objet `{ file, args }` : `spawn(file.file, file.args, { detached: true, stdio: 'ignore', windowsHide: false }).unref()` ; les stats de lancement se font comme aujourd'hui avec `id`. `src/app.js:233` : `api.launch(e.launchSpec || e.path, e.id)`.
- [ ] **Step 5 : `storeName`** — ajouter `battlenet: 'Battle.net', riot: 'Riot Games', msstore: 'Microsoft Store', ubisoft: 'Ubisoft Connect', gog: 'GOG Galaxy', ea: 'EA app'`.
- [ ] **Step 6 : vérifier** — `node --check main.js`, `npm test`, puis capture dans un profil de test avec `LAUNCHER_LOGCATS=1` : le journal liste Hearthstone, Minecraft Launcher et Roblox en plus des jeux actuels, Dofus 3.0 / Dofus Retro / Clash Royale n'apparaissent qu'une fois, et la capture montre leurs icônes. Vérifier dans la capture de la fiche Hearthstone la mention « Installé avec Battle.net ».
- [ ] **Step 7 : commit** `"Nova affiche les jeux installés sans raccourci (Battle.net, Riot, Ankama, Google Play, Microsoft Store, Ubisoft, GOG, EA)"`.
