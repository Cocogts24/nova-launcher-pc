// Nova Launcher — processus principal Electron
const { app, BrowserWindow, ipcMain, shell, dialog, globalShortcut, nativeImage, net } = require('electron');
const stores = require('./stores');
const { lnkUrl } = require('./stores/lnk');
const { launchDetached } = require('./stores/spawn');
const playtime = require('./stores/playtime');
const report = require('./stores/report');
const { readRegistry } = require('./stores/registry');
const { readDataFile, writeDataFile } = require('./stores/datafile');
const os = require('os');
const { execFile } = require('child_process');
const path = require('path');
const fs = require('fs');

const EXTENSIONS = ['.lnk', '.url', '.exe', '.appref-ms', '.bat'];
let win;
// Commandes { file, args } des jeux lancés par leur client, construites par scan() : le processus principal ne lance
// que celles-ci, jamais une commande envoyée par l'interface
let launchSpecs = new Map();
let lastEntries = []; // entrées du dernier scan (temps de jeu, rapport)
let lastScan = { others: [], steam: [], epic: [], errors: [] }; // pour le rapport de détection

// ---------- Données persistantes (favoris, catégories perso, lancements...) ----------
const dataFile = () => path.join(app.getPath('userData'), 'launcher-data.json');
const loadData = () => readDataFile(dataFile(), () => ({ items: {}, extraPaths: [], settings: {} }));
function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const saveData = (d) => writeDataFile(dataFile(), d);

// ---------- Détection de catégorie ----------
// Clients, boutiques, launchers, émulateurs, gestionnaires de mods, trackers et installeurs : ce ne sont pas des jeux
const LAUNCHER_NAME = /\bsteam\b|epic games|battle\.net|riot client|client riot|^ea$|ea app|ea desktop|origin|gog galaxy|ubisoft connect|uplay|rockstar games launcher|ankama launcher|zaap|play games|xbox app|great owl|\blauncher\b|curseforge|thunderstore|vortex|overwolf|ldplayer|ldmulti|bluestacks|romstation|retroarch|playnite|heroic|itch|deck tracker|firestone|u\.gg|legendstracker|porofessor|mobalytics|blitz|wheelwizard|wiicompiled|installer|setup/i;
const LAUNCHER_TARGET = /steam\.exe$|epicgameslauncher|battle\.net launcher|riotclientservices|ealauncher|galaxyclient|ubisoftconnect|launcherpatcher|ankama launcher|play games\\bootstrapper|great owl studio launcher|curseforge|overwolflauncher|dnplayer|dnmultiplayer|romstation|hearthstonedecktracker|u\.gg\.exe|chrome_proxy\.exe|installer|setup\.exe|-setup\.exe$/i;

const RULES = [
  ['Création', /blender|photoshop|illustrator|premiere|after effects|lightroom|gimp|krita|inkscape|davinci|resolve|\bobs\b|obs studio|audacity|fl studio|ableton|unity hub|unreal|godot|vroid|substance|zbrush|maya|3ds max|cinema 4d|canva|figma|clip studio|capcut|vegas pro|kdenlive|shotcut|roblox studio/i],
  ['Jeux', /steam:\/\/|com\.epicgames|minecraft|roblox|valorant|league of legends|fortnite|mario|pokemon|zelda|genshin|overwatch|apex|counter-strike|gta|warframe|\bosu\b|dofus|wakfu|clash|supercell|hearthstone|world of tanks|wargaming|sandbox|rocket league|paladium|jeux?\b|game\b/i],
  ['Internet', /chrome|firefox|edge|opera|brave|vivaldi|tor browser|internet|navigat/i],
  ['Communication', /discord|teams|skype|zoom|slack|whatsapp|telegram|signal\b|messenger|thunderbird|outlook|mail/i],
  ['Développement', /visual studio|vs ?code|python|idle|pycharm|intellij|jetbrains|\bgit\b|node\.js|android studio|notepad\+\+|sublime|cursor|terminal|powershell|claude/i],
  ['Multimédia', /spotify|vlc|deezer|itunes|music|musique|media player|netflix|youtube|twitch|plex|photos|films|video|dvd|\bm6\b|m6\+|molotov|crunchyroll|prime video|disney/i],
  ['Bureautique', /word|excel|powerpoint|office|libreoffice|onenote|acrobat|pdf|notion|obsidian|onedrive|dropbox/i],
  ['Utilitaires', /winrar|7-?zip|ccleaner|nvidia|geforce|amd|radeon|msi|logitech|razer|corsair|steelseries|afterburner|hwmonitor|cpu-?z|gpu-?z|everything|powertoys|settings|paramètres|panneau|control center|antivirus|avast|malwarebytes|corbeille|recycle|explorer|explorateur|uninstall|désinstall|driver|gigabyte|\bgcc\b|signalrgb|jbl|quantum|vpn/i],
];
function guessCategory(name, target, url) {
  // 1. Launchers / clients reconnus par leur nom
  if (LAUNCHER_NAME.test(name)) return 'Launchers';
  // 2. Le nom (plus fiable)
  for (const [cat, re] of RULES) if (re.test(name)) return cat;
  // 3. Raccourci de jeu Steam / Epic (.url) = un vrai jeu
  if (/^(steam|com\.epicgames\.launcher):\/\//i.test(url || '')) return 'Jeux';
  // 4. La cible du raccourci
  if (LAUNCHER_TARGET.test(target || '')) return 'Launchers';
  for (const [cat, re] of RULES) if (re.test(`${target || ''} ${url || ''}`)) return cat;
  return 'Autres';
}

// ---------- Lecture d'un raccourci .url ----------
function parseUrlFile(p) {
  try {
    const txt = fs.readFileSync(p, 'utf8');
    const url = (txt.match(/^URL=(.*)$/m) || [])[1]?.trim();
    const icon = (txt.match(/^IconFile=(.*)$/m) || [])[1]?.trim();
    return { url, icon };
  } catch { return {}; }
}

async function iconFor(file) {
  try {
    // Les .ico / .png sont chargés directement (getFileIcon donnerait l'icône générique "fichier")
    if (/\.(ico|png|jpe?g)$/i.test(file)) {
      const img = nativeImage.createFromPath(file);
      if (!img.isEmpty()) return img.resize({ width: 96, height: 96, quality: 'best' }).toDataURL();
      return null;
    }
    // Icône en grand (256 px) donnée par Windows, sinon la petite icône classique
    try {
      const big = await nativeImage.createThumbnailFromPath(file, { width: 256, height: 256 });
      if (!big.isEmpty()) return big.toDataURL();
    } catch {}
    const img = await app.getFileIcon(file, { size: 'large' });
    if (!img.isEmpty()) return img.toDataURL();
  } catch {}
  return null;
}

async function buildEntry(full, source) {
  const ext = path.extname(full).toLowerCase();
  let name = path.basename(full, path.extname(full));
  let target = '', url = '', args = '', iconSrc = full;

  if (ext === '.lnk') {
    try {
      const s = shell.readShortcutLink(full);
      target = s.target || ''; args = s.args || '';
      if (s.icon && fs.existsSync(s.icon)) iconSrc = s.icon;
      else if (target && fs.existsSync(target)) iconSrc = target;
    } catch {}
    // Raccourci vers un lien (zaap://, googleplaygames://) : Windows ne donne pas de cible, on lit l'URL dans le fichier
    if (!target) { try { url = lnkUrl(fs.readFileSync(full)) || ''; } catch {} }
  } else if (ext === '.url') {
    const u = parseUrlFile(full);
    url = u.url || '';
    if (u.icon && fs.existsSync(u.icon)) iconSrc = u.icon;
  } else {
    target = full;
  }

  let icon = await iconFor(iconSrc);
  if (!icon && target && target !== iconSrc && fs.existsSync(target)) icon = await iconFor(target);
  if (!icon && iconSrc !== full) icon = await iconFor(full);

  // Raccourci sans nom (ex. ".lnk") : on prend le nom du dossier de la cible
  if (!name || name.startsWith('.')) name = target ? path.basename(path.dirname(target)) : 'Sans nom';

  return {
    id: full.toLowerCase(),
    name, path: full, target, url, args, ext, source,
    icon,
    autoCategory: guessCategory(name, target, url),
  };
}

function listDir(dir) {
  try {
    return fs.readdirSync(dir, { withFileTypes: true })
      .filter(d => d.isFile() && EXTENSIONS.includes(path.extname(d.name).toLowerCase()))
      .map(d => path.join(dir, d.name));
  } catch { return []; }
}

async function scan() {
  const data = loadData();
  const desktops = new Set([app.getPath('desktop')]);
  const pub = path.join(process.env.PUBLIC || 'C:\\Users\\Public', 'Desktop');
  desktops.add(pub);
  if (process.env.OneDrive) desktops.add(path.join(process.env.OneDrive, 'Desktop'));
  if (process.env.OneDrive) desktops.add(path.join(process.env.OneDrive, 'Bureau'));

  const files = new Map();
  for (const d of desktops) for (const f of listDir(d)) files.set(f.toLowerCase(), [f, 'bureau']);
  for (const f of data.extraPaths || []) if (fs.existsSync(f)) files.set(f.toLowerCase(), [f, 'ajout']);

  const t0 = Date.now();
  // On n'affiche pas le raccourci du launcher lui-même
  const self = process.execPath.toLowerCase();
  // Les raccourcis et les jeux des autres boutiques (registre, fichiers des launchers) se lisent en parallèle
  const scanErrors = [];
  const [built, others] = await Promise.all([
    Promise.all([...files.values()].map(([f, s]) => buildEntry(f, s))),
    stores.otherStoreGames({ readLnk: (p) => shell.readShortcutLink(p), errors: scanErrors }),
  ]);
  const entries = built.filter((e) => (e.target || '').toLowerCase() !== self);
  // Boutiques : on relie chaque raccourci à sa boutique et on ajoute les jeux installés absents du Bureau
  const steam = stores.steamGames(), epic = stores.epicGames();
  lastScan = { others, steam, epic, errors: scanErrors };
  for (const e of entries) {
    e.store = stores.pickStore(e, steam, epic, others);
    if (!e.store && /dofus|wakfu|waven/i.test(e.name)) e.store = { kind: 'ankama' };
    if (e.store) e.autoCategory = 'Jeux';
    // Raccourci relié à un jeu que son client sait lancer (Battle.net, Riot, GOG…) : on passe par le client,
    // qui fait la mise à jour avant de lancer, comme le dit la fiche du jeu
    e.launchSpec = e.store && e.store.launch && typeof e.store.launch === 'object' ? e.store.launch : null;
    e.artId = stores.artAppid(e.name, e.store);
  }
  const keyOf = (g) => `${g.kind}:${g.appid || g.appName || g.id}`;
  const linked = new Set(entries.map((e) => e.store && keyOf(e.store)).filter(Boolean));
  // Icônes des jeux de boutiques chargées en parallèle (comme celles des raccourcis)
  const unlinked = [...steam, ...epic, ...others].filter((g) => !linked.has(keyOf(g)));
  const icons = await Promise.all(unlinked.map((g) => { const src = g.iconPath || g.exe; return src ? iconFor(src) : null; }));
  unlinked.forEach((g, i) => {
    const base = { id: keyOf(g), name: g.name, target: g.exe || '', args: '', source: 'boutique', icon: icons[i], autoCategory: 'Jeux', store: g, artId: stores.artAppid(g.name, g) };
    if (g.kind === 'steam' || g.kind === 'epic') return entries.push({ ...base, path: g.launch, url: g.launch, ext: '.url' });
    // Autres boutiques : un lien (zaap://…), l'exe du jeu quand son client manque, ou { file, args } lancé par le client / par Windows
    if (typeof g.launch !== 'string') return entries.push({ ...base, path: g.exe || g.dir || '', launchSpec: g.launch, url: '', ext: '' });
    const isUrl = /^[a-z][\w.+-]*:\/\//i.test(g.launch);
    entries.push({ ...base, path: g.launch, launchSpec: null, url: isUrl ? g.launch : '', ext: isUrl ? '.url' : path.extname(g.launch).toLowerCase() });
  });
  launchSpecs = new Map(entries.filter((e) => e.launchSpec).map((e) => [e.id, e.launchSpec]));
  lastEntries = entries;
  if (process.env.LAUNCHER_SNAPSHOT) fs.appendFileSync(process.env.LAUNCHER_SNAPSHOT + '.log', `scan: ${entries.length} entrées en ${Date.now() - t0} ms, ${entries.filter(e => e.icon).length} icônes\n` + (process.env.LAUNCHER_LOGCATS ? entries.map(e => `  ${e.autoCategory.padEnd(14)} ${e.name}`).sort().join('\n') + '\n' : ''));
  // Jours d'ouverture du launcher (pour la série de jours)
  const st = data.stats ||= { days: {}, launches: {} };
  st.days ||= {};
  if (!st.days[today()]) { st.days[today()] = 1; saveData(data); }
  return { entries, meta: data.items, settings: data.settings || {}, stats: st, progress: data.progress || { claimed: {} } };
}

// ---------- Fenêtre ----------
function createWindow() {
  win = new BrowserWindow({
    width: 1320, height: 820, minWidth: 900, minHeight: 600,
    frame: false, backgroundColor: '#07060f', show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, backgroundThrottling: !process.env.LAUNCHER_SNAPSHOT },
  });
  win.loadFile(path.join(__dirname, 'src', 'index.html'));
  win.once('ready-to-show', () => win.show());
  // Mode capture (vérification) : LAUNCHER_SNAPSHOT=chemin.png
  if (process.env.LAUNCHER_SNAPSHOT) {
    win.webContents.on('console-message', (_e, lvl, msg, line, src) => fs.appendFileSync(process.env.LAUNCHER_SNAPSHOT + '.log', `[${lvl}] ${msg} (${src}:${line})\n`));
    win.webContents.on('preload-error', (_e, p, err) => fs.appendFileSync(process.env.LAUNCHER_SNAPSHOT + '.log', `PRELOAD ${err.stack}\n`));
    let loads = 0; // LAUNCHER_SNAPSHOT_LOAD=2 : attendre le 2e chargement (ex. après un changement de langue)
    win.webContents.on('did-finish-load', () => { loads++; fs.appendFileSync(process.env.LAUNCHER_SNAPSHOT + '.log', `load ${loads}\n`); if (loads !== +(process.env.LAUNCHER_SNAPSHOT_LOAD || 1)) return; setTimeout(async () => {
      if (process.env.LAUNCHER_SNAPSHOT_JS) {
        await win.webContents.executeJavaScript(process.env.LAUNCHER_SNAPSHOT_JS).catch((e) => fs.appendFileSync(process.env.LAUNCHER_SNAPSHOT + '.log', `JS ${e}\n`));
        await new Promise((r) => setTimeout(r, +(process.env.LAUNCHER_SNAPSHOT_JS_WAIT || 1500)));
      }
      const img = await win.webContents.capturePage();
      fs.writeFileSync(process.env.LAUNCHER_SNAPSHOT, img.toPNG());
      app.quit();
    }, +(process.env.LAUNCHER_SNAPSHOT_DELAY || 10000)); });
  }
  win.on('maximize', () => win.webContents.send('win:maximized', true));
  win.on('unmaximize', () => win.webContents.send('win:maximized', false));
}

// Dossier de données séparé (tests)
if (process.env.LAUNCHER_USERDATA) app.setPath('userData', process.env.LAUNCHER_USERDATA);

app.whenReady().then(() => {
  createWindow();
  // Raccourci global Ctrl+Alt+Espace pour afficher / cacher le launcher
  globalShortcut.register('CommandOrControl+Alt+Space', () => {
    if (!win) return;
    if (win.isVisible() && win.isFocused()) win.minimize();
    else { win.show(); win.restore(); win.focus(); }
  });
});
app.on('will-quit', () => { stopPlaytime(); globalShortcut.unregisterAll(); });
app.on('window-all-closed', () => app.quit());

// ---------- IPC ----------
ipcMain.handle('scan', scan);

ipcMain.handle('launch', async (_e, file, id) => {
  // Les jeux des boutiques passent par leur lien (steam://, com.epicgames...) : la boutique
  // met le jeu à jour en arrière-plan puis le lance
  let err = '';
  if (file && typeof file === 'object') {
    // Jeu lancé par le client de sa boutique (Battle.net, Riot, GOG…) ou par Windows (Microsoft Store) :
    // on ignore l'objet reçu et on lance la commande que scan() a construite pour cet id
    const spec = launchSpecs.get(id);
    err = spec ? await launchDetached(spec) : 'Lancement inconnu : relance Nova';
  } else if (/^[a-z][\w.+-]*:\/\//i.test(file) && !/^[a-z]:\\/i.test(file)) { try { await shell.openExternal(file); } catch (x) { err = String(x.message || x); } }
  else err = await shell.openPath(file);
  if (err) return { ok: false, error: err };
  const data = loadData();
  const m = data.items[id || String(file.file || file).toLowerCase()] ||= {};
  m.launches = (m.launches || 0) + 1;
  m.lastLaunch = Date.now();
  (m.days ||= {})[today()] = 1;
  const st = data.stats ||= { days: {}, launches: {} };
  st.launches ||= {};
  st.launches[today()] = (st.launches[today()] || 0) + 1;
  saveData(data);
  startPlaytime(id || String(file.file || file).toLowerCase());
  if (data.settings?.minimizeOnLaunch !== false) setTimeout(() => win?.minimize(), 650);
  return { ok: true, meta: m, stats: st };
});

// ---------- Temps de jeu ----------
// Après un lancement, le jeu est surveillé toutes les 20 s (registre Steam ou liste des processus) ; les secondes
// sont écrites toutes les 2 min et à la fin de la partie. Un seul jeu suivi à la fois.
const execOut = (cmd, args) => new Promise((ok, ko) => execFile(cmd, args, { windowsHide: true, timeout: 10000, maxBuffer: 4 * 1024 * 1024 }, (err, out) => (err ? ko(err) : ok(String(out)))));
const PLAY_DEPS = { exists: (p) => { try { return !!p && fs.existsSync(p); } catch { return false; } }, readdir: (d) => fs.readdirSync(d) };
let play = null; // { ctrl, timer }
function stopPlaytime() {
  if (!play) return;
  clearInterval(play.timer);
  play.ctrl.stop();
  play = null;
}
function startPlaytime(id) {
  stopPlaytime();
  const entry = lastEntries.find((e) => e.id === id);
  if (!entry || !playtime.isGame(entry, loadData().items?.[id])) return; // Chrome lancé depuis Nova n'est pas du temps de jeu
  const watch = playtime.watchFor(entry, PLAY_DEPS);
  if (!watch) return;
  const send = (m) => { if (win && !win.isDestroyed()) win.webContents.send('play', m); };
  const ctrl = playtime.createSessionController({ id, watch, exec: execOut, loadData, saveData, today, send });
  const me = play = { ctrl, timer: null };
  me.timer = setInterval(async () => {
    try { await ctrl.tickOnce(); }
    catch (x) { if (process.env.LAUNCHER_SNAPSHOT) fs.appendFileSync(process.env.LAUNCHER_SNAPSHOT + '.log', `play ${x}\n`); }
    if (!ctrl.active) { clearInterval(me.timer); if (play === me) play = null; }
  }, 20000);
}

// ---------- Démarrage avec Windows ----------
const loginOpts = () => ({ path: process.execPath, args: app.isPackaged ? [] : [app.getAppPath()] }); // installé : Nova.exe seul
ipcMain.handle('autostart:get', () => app.getLoginItemSettings(loginOpts()).openAtLogin);
ipcMain.handle('autostart:set', (_e, on) => {
  app.setLoginItemSettings({ ...loginOpts(), openAtLogin: !!on });
  return app.getLoginItemSettings(loginOpts()).openAtLogin;
});

ipcMain.handle('meta:set', (_e, id, patch) => {
  const data = loadData();
  data.items[id] = { ...(data.items[id] || {}), ...patch };
  saveData(data);
  return data.items[id];
});

ipcMain.handle('settings:set', (_e, patch) => {
  const data = loadData();
  data.settings = { ...(data.settings || {}), ...patch };
  saveData(data);
  return data.settings;
});

ipcMain.handle('progress:save', (_e, progress) => {
  const data = loadData();
  data.progress = progress;
  saveData(data);
  return true;
});

ipcMain.handle('reveal', (_e, file) => shell.showItemInFolder(file));

// ---------- Signaler un jeu manquant : rapport de détection anonyme ----------
ipcMain.handle('report:build', async () => {
  let reg = null;
  try { reg = await readRegistry(); } catch {}
  const presence = report.launcherPresence({ reg, deps: PLAY_DEPS, appData: process.env.APPDATA || '', programData: process.env.ProgramData || 'C:\\ProgramData', steamInstalled: stores.steamInstalled() });
  const data = loadData();
  return report.buildReport({
    version: app.getVersion(), osRelease: os.release(), lang: data.settings?.lang === 'en' ? 'en' : 'fr', date: today(), presence,
    others: [...lastScan.steam, ...lastScan.epic, ...lastScan.others], entries: lastEntries, errors: lastScan.errors,
  });
});
ipcMain.handle('open:site', () => shell.openExternal('https://cocogts.itch.io/nova-launcher'));

// ---------- Images des jeux ----------
const artDir = () => path.join(app.getPath('userData'), 'art');
const toDataUrl = (p) => `data:image/${/\.png$/i.test(p) ? 'png' : /\.webp$/i.test(p) ? 'webp' : 'jpeg'};base64,${fs.readFileSync(p).toString('base64')}`;
ipcMain.handle('art:get', async (_e, appid, custom) => {
  const out = appid ? await stores.artFor(appid, artDir(), net).catch(() => ({})) : {};
  if (custom && fs.existsSync(custom)) out.hero = out.cover = toDataUrl(custom);
  return out;
});
ipcMain.handle('art:pick', async (_e, id) => {
  const r = await dialog.showOpenDialog(win, { title: 'Choisir une image pour ce jeu', properties: ['openFile'], filters: [{ name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'webp'] }] });
  if (r.canceled || !r.filePaths[0]) return null;
  fs.mkdirSync(artDir(), { recursive: true });
  const dest = path.join(artDir(), `perso-${Buffer.from(id).toString('hex').slice(-40)}${path.extname(r.filePaths[0]).toLowerCase()}`);
  fs.copyFileSync(r.filePaths[0], dest);
  return dest;
});
// État des mises à jour et installations Steam (relu régulièrement)
ipcMain.handle('stores:status', () => stores.steamGames().map(({ appid, update, updating, installing, pct }) => ({ appid, update, updating, installing, pct })));

// ---------- Installer un jeu ----------
ipcMain.handle('install:info', () => ({ steam: stores.steamInstalled(), free: stores.FREE_GAMES.map(({ key, name, steam, site }) => ({ key, name, steam: steam || null, site: site || null })) }));
ipcMain.handle('install:search', async (_e, q, lang) => {
  const installed = new Set(stores.steamGames().map((g) => g.appid));
  const list = await stores.searchSteam(String(q || '').slice(0, 80), lang, net);
  await Promise.all(list.map(async (i) => { i.installed = installed.has(i.appid); i.cover = (await stores.artFor(i.appid, artDir(), net, ['cover']).catch(() => ({}))).cover || null; }));
  return list;
});
ipcMain.handle('install:cover', async (_e, appid) => (await stores.artFor(appid, artDir(), net, ['cover']).catch(() => ({}))).cover || null);
// Steam ouvre sa fenêtre d'installation (dossier, raccourci...), télécharge, et Nova suit la progression
ipcMain.handle('install:steam', async (_e, appid) => { if (Number.isInteger(appid) && appid > 0) await shell.openExternal(`steam://install/${appid}`); return true; });
// Les jeux hors Steam : on ouvre leur page officielle de téléchargement dans le navigateur
ipcMain.handle('install:site', async (_e, key, lang) => {
  const g = stores.FREE_GAMES.find((x) => x.key === key && x.url);
  if (g) await shell.openExternal(g.url[lang === 'en' ? 'en' : 'fr']);
  return !!g;
});
ipcMain.handle('install:getsteam', () => shell.openExternal('https://store.steampowered.com/about/'));
ipcMain.handle('open:url', (_e, url) => { if (/^(steam|com\.epicgames\.launcher):\/\//i.test(url)) shell.openExternal(url); });

ipcMain.handle('add:dialog', async () => {
  const r = await dialog.showOpenDialog(win, {
    title: 'Ajouter des applications au launcher',
    properties: ['openFile', 'multiSelections'],
    filters: [{ name: 'Applications et raccourcis', extensions: ['exe', 'lnk', 'url', 'bat', 'appref-ms'] }],
  });
  if (r.canceled) return [];
  return addPaths(r.filePaths);
});
ipcMain.handle('add:paths', (_e, paths) => addPaths(paths));
function addPaths(paths) {
  const data = loadData();
  const ok = paths.filter(p => EXTENSIONS.includes(path.extname(p).toLowerCase()));
  data.extraPaths = [...new Set([...(data.extraPaths || []), ...ok])];
  saveData(data);
  return ok;
}
ipcMain.handle('remove:extra', (_e, file) => {
  const data = loadData();
  data.extraPaths = (data.extraPaths || []).filter(p => p.toLowerCase() !== file.toLowerCase());
  saveData(data);
});

ipcMain.on('win:min', () => win.minimize());
ipcMain.on('win:max', () => (win.isMaximized() ? win.unmaximize() : win.maximize()));
ipcMain.on('win:close', () => win.close());
