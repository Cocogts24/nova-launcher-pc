// Nova Launcher — interface
const $ = (s, r = document) => r.querySelector(s);
// `api` est exposé globalement par preload.js (window.api)

const CATS = [
  ['Tout', 'squares-four'], ['Favoris', 'star'], ['Jeux', 'game-controller'], ['Launchers', 'rocket-launch'], ['Internet', 'globe'], ['Communication', 'chat-circle'],
  ['Création', 'palette'], ['Développement', 'code'], ['Multimédia', 'music-notes'], ['Bureautique', 'file-text'],
  ['Utilitaires', 'wrench'], ['Autres', 'package'],
];
const ACCENTS = [
  ['#ffc531', '#ff6b3d'], ['#3ddc84', '#2bb5a0'], ['#4da3ff', '#8a7dff'],
  ['#ff4f6d', '#ffb03b'], ['#c77dff', '#ff7ad9'], ['#e9e9ec', '#9aa0aa'],
];

const state = {
  entries: [], meta: {}, settings: {},
  cat: 'Tout', q: '', sort: 'name', view: 'grid',
  heroIdx: 0, heroList: [], heroTimer: null,
  live: null, // { id, seconds } pendant une partie suivie
};

// ---------- Utilitaires ----------
const metaOf = (e) => state.meta[e.id] || {};
const nameOf = (e) => metaOf(e).name || e.name;
const catOf = (e) => metaOf(e).category || e.autoCategory;
const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = t(text); return n; }
function ago(ts) {
  if (!ts) return t('jamais lancé');
  const m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return t("à l'instant");
  if (m < 60) return t('il y a {n} min', { n: m });
  const h = Math.round(m / 60); if (h < 24) return t('il y a {n} h', { n: h });
  const d = Math.round(h / 24); return d === 1 ? t('hier') : t('il y a {n} jours', { n: d });
}

// Couleur dominante d'une icône (moyenne des pixels saturés)
const colorCache = new Map();
function dominant(src) {
  if (!src) return Promise.resolve(null);
  if (colorCache.has(src)) return Promise.resolve(colorCache.get(src));
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = c.height = 24;
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, 24, 24);
      const d = x.getImageData(0, 0, 24, 24).data;
      let r = 0, g = 0, b = 0, w = 0;
      for (let i = 0; i < d.length; i += 4) {
        const a = d[i + 3] / 255; if (a < .5) continue;
        const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
        const sat = mx ? (mx - mn) / mx : 0; const wt = .05 + sat * sat * (mx / 255);
        r += d[i] * wt; g += d[i + 1] * wt; b += d[i + 2] * wt; w += wt;
      }
      let col = null;
      if (w > 0) {
        r /= w; g /= w; b /= w;
        const mx = Math.max(r, g, b) || 1, k = Math.max(1, 200 / mx); // éclaircir un peu
        col = `rgb(${Math.min(255, r * k) | 0}, ${Math.min(255, g * k) | 0}, ${Math.min(255, b * k) | 0})`;
      }
      colorCache.set(src, col); res(col);
    };
    img.onerror = () => res(null);
    img.src = src;
  });
}

// ---------- Sons (WebAudio) ----------
let actx;
function blip(freq = 880, dur = .06, vol = .04, type = 'sine') {
  if (state.settings.sound === false) return;
  try {
    actx ||= new AudioContext();
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.value = freq;
    o.frequency.exponentialRampToValueAtTime(freq * 1.5, actx.currentTime + dur);
    g.gain.value = vol; g.gain.exponentialRampToValueAtTime(.0001, actx.currentTime + dur);
    o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + dur);
  } catch {}
}

// ---------- Filtrage ----------
function visible() {
  const showHidden = state.settings.showHidden;
  let list = state.entries.filter((e) => showHidden || !metaOf(e).hidden);
  if (state.q) {
    const q = norm(state.q);
    list = list.filter((e) => norm(nameOf(e)).includes(q) || norm(catOf(e)).includes(q));
  } else if (state.cat === 'Favoris') list = list.filter((e) => metaOf(e).fav);
  else if (state.cat !== 'Tout') list = list.filter((e) => catOf(e) === state.cat);

  const by = {
    name: (a, b) => nameOf(a).localeCompare(nameOf(b), 'fr'),
    launches: (a, b) => (metaOf(b).launches || 0) - (metaOf(a).launches || 0) || by.name(a, b),
    recent: (a, b) => (metaOf(b).lastLaunch || 0) - (metaOf(a).lastLaunch || 0) || by.name(a, b),
  };
  return list.sort(by[state.sort]);
}

// ---------- Rendu : catégories ----------
function renderCats() {
  const nav = $('#cats'); nav.innerHTML = '';
  const all = state.entries.filter((e) => state.settings.showHidden || !metaOf(e).hidden);
  const extra = [...new Set(all.map(catOf))].filter((c) => !CATS.some(([n]) => n === c));
  const cats = [...CATS, ...extra.map((c) => [c, 'tag'])];
  cats.forEach(([name, icoName], i) => {
    const n = name === 'Tout' ? all.length : name === 'Favoris' ? all.filter((e) => metaOf(e).fav).length : all.filter((e) => catOf(e) === name).length;
    if (n === 0 && !['Tout', 'Favoris', 'Jeux'].includes(name)) return;
    const b = el('button', 'cat' + (state.cat === name && !state.q ? ' on' : ''));
    b.append(ico(icoName, 'ico'), el('span', null, name), el('span', 'n', n));
    b.onclick = () => { state.cat = name; state.q = ''; $('#q').value = ''; blip(660); render(); };
    nav.append(b);
    if (i === 1) nav.append(el('div', 'cat-sep'));
  });
}

// ---------- Rendu : carte ----------
function iconNode(e, cls = '') {
  if (e.icon) { const i = new Image(); i.src = e.icon; i.draggable = false; if (cls) i.className = cls; return i; }
  return el('div', 'fallback', nameOf(e).trim()[0]?.toUpperCase() || '?');
}

function card(e, i) {
  const m = metaOf(e);
  const c = el('div', 'card' + (m.hidden ? ' dim' : ''));
  c.tabIndex = 0; c.style.setProperty('--i', Math.min(i, 40)); c.dataset.id = e.id;
  const ic = el('div', 'ic'); ic.append(iconNode(e));
  c.append(ic, el('div', 'lbl', nameOf(e)));
  if (m.fav) { const f = el('div', 'fav'); f.append(ico('star', null, 'fill')); c.append(f); }
  else if (m.launches) c.append(el('div', 'badge', `${m.launches}×`));
  dominant(e.icon).then((col) => col && c.style.setProperty('--c', col));

  c.addEventListener('mousemove', (ev) => {
    if (state.view === 'list') return;
    const r = c.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
    c.style.setProperty('--mx', `${x * 100}%`); c.style.setProperty('--my', `${y * 100}%`);
    c.style.setProperty('--ry', `${(x - .5) * 16}deg`); c.style.setProperty('--rx', `${(.5 - y) * 16}deg`);
  });
  c.addEventListener('mouseenter', () => blip(1200, .03, .015));
  c.addEventListener('mouseleave', () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
  if (catOf(e) === 'Jeux') {
    // Jeu : le clic ouvre sa page (comme dans un launcher de jeux), le bouton ▶ lance directement
    const qp = el('button', 'qplay', '▶'); qp.title = 'Jouer';
    qp.onclick = (ev) => { ev.stopPropagation(); launch(e, c, ev); };
    c.append(qp);
    c.addEventListener('click', () => openGame(e));
  } else c.addEventListener('click', (ev) => launch(e, c, ev));
  c.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') launch(e, c); });
  c.addEventListener('contextmenu', (ev) => { ev.preventDefault(); openCtx(e, ev.clientX, ev.clientY); });
  return c;
}

function renderGrid() {
  const list = visible(); const g = $('#grid');
  g.innerHTML = ''; g.className = 'grid' + (state.view === 'list' ? ' list' : '');
  list.forEach((e, i) => g.append(card(e, i)));
  $('#empty').classList.toggle('hidden', list.length > 0);
  const title = state.q ? `Résultats pour « ${state.q} »` : state.cat === 'Tout' ? 'Toutes tes applis' : state.cat;
  $('#grid-title').lastChild.textContent = `${title}  ·  ${list.length}`;
}

// ---------- Rendu : récents ----------
function renderRecent() {
  const rec = state.entries.filter((e) => metaOf(e).lastLaunch && !metaOf(e).hidden)
    .sort((a, b) => metaOf(b).lastLaunch - metaOf(a).lastLaunch).slice(0, 10);
  $('#recent-wrap').classList.toggle('hidden', rec.length === 0 || !!state.q);
  const r = $('#recent'); r.innerHTML = '';
  rec.forEach((e) => {
    const p = el('button', 'pill'); const t = el('div');
    t.append(el('b', null, nameOf(e)), el('span', null, ago(metaOf(e).lastLaunch)));
    p.append(iconNode(e), t);
    dominant(e.icon).then((col) => col && p.style.setProperty('--c', col));
    p.onclick = (ev) => launch(e, p, ev);
    p.oncontextmenu = (ev) => { ev.preventDefault(); openCtx(e, ev.clientX, ev.clientY); };
    r.append(p);
  });
}

// ---------- Rendu : hero (mise en avant) ----------
function pickHero() {
  let pool = state.entries.filter((e) => !metaOf(e).hidden);
  if (pool.some((e) => catOf(e) === 'Jeux')) pool = pool.filter((e) => catOf(e) === 'Jeux');
  const score = (e) => (metaOf(e).fav ? 50 : 0) + (metaOf(e).launches || 0) * 3 + (catOf(e) === 'Jeux' ? 20 : 0) + (e.icon ? 5 : 0);
  return pool.sort((a, b) => score(b) - score(a)).slice(0, 5);
}
function renderHero() {
  const h = $('#hero');
  if (state.q || !state.heroList.length) { h.classList.add('hidden'); return; }
  h.classList.remove('hidden');
  const e = state.heroList[state.heroIdx % state.heroList.length]; const m = metaOf(e);
  h.innerHTML = '';
  const heroIco = el('div', 'hero-icon'); heroIco.append(iconNode(e));
  if (catOf(e) === 'Jeux') { heroIco.style.cursor = 'pointer'; heroIco.onclick = () => openGame(e); }
  const txt = el('div', 'hero-txt');
  txt.append(m.fav ? elI('div', 'hero-tag', 'star', 'Favori', 'fill') : catOf(e) === 'Jeux' ? elI('div', 'hero-tag', 'bullseye', 'Quête du jour') : elI('div', 'hero-tag', 'scroll-quill', 'Quête annexe'), el('h2', null, nameOf(e)),
    el('p', null, `${catOf(e)} · ${m.launches ? `lancé ${m.launches} fois · ${ago(m.lastLaunch)}` : 'pas encore lancé depuis le launcher'}`));
  const play = el('button', 'play');
  play.append(ico('play', null, 'fill'));
  play.append(catOf(e) === 'Jeux' ? 'JOUER' : 'OUVRIR');
  play.onclick = (ev) => launch(e, play, ev);
  txt.append(play);
  const dots = el('div', 'hero-dots');
  state.heroList.forEach((_, i) => {
    const d = el('button', i === state.heroIdx % state.heroList.length ? 'on' : '');
    d.onclick = () => { state.heroIdx = i; renderHero(); restartHero(); };
    dots.append(d);
  });
  h.append(heroIco, txt, dots);
  dominant(e.icon).then((col) => h.style.setProperty('--c', col || 'var(--accent)'));
}
function restartHero() {
  clearInterval(state.heroTimer);
  state.heroTimer = setInterval(() => { state.heroIdx++; renderHero(); }, 8000);
}

function render() { renderCats(); renderHero(); renderStats(); renderRecent(); renderGrid(); renderRail(); if (state.page) renderGamePage(); }

// ---------- Lancement ----------
async function launch(e, node, ev, fromRoulette) {
  const prevLast = metaOf(e).lastLaunch;
  if (node) {
    const r = node.getBoundingClientRect();
    const rp = el('span', 'ripple'); const size = Math.max(r.width, r.height) * 2.4;
    rp.style.width = rp.style.height = size + 'px';
    rp.style.left = (ev ? ev.clientX - r.left : r.width / 2) + 'px';
    rp.style.top = (ev ? ev.clientY - r.top : r.height / 2) + 'px';
    if (getComputedStyle(node).position === 'static') node.style.position = 'relative';
    node.style.overflow = node.classList.contains('card') ? 'hidden' : node.style.overflow;
    node.append(rp); setTimeout(() => { rp.remove(); if (node.classList.contains('card')) node.style.overflow = ''; }, 800);
    node.classList.remove('launching'); void node.offsetWidth; node.classList.add('launching');
  }
  blip(520, .12, .05, 'triangle'); setTimeout(() => blip(780, .14, .04, 'triangle'), 90);
  const tst = toast(e, catOf(e) === 'Jeux' ? launchLine(nameOf(e)) : t('Ouverture de {j}…', { j: nameOf(e) }), true);
  const res = await api.launch(e.launchSpec || e.path, e.id);
  if (res.ok) { state.meta[e.id] = res.meta; state.stats = res.stats; setTimeout(() => { renderRecent(); renderCats(); renderStats(); onLaunched(e, prevLast, fromRoulette); }, 700); }
  else { tst.lastChild.textContent = t("Impossible d'ouvrir : {e}", { e: res.error }); }
  setTimeout(() => { tst.classList.add('out'); setTimeout(() => tst.remove(), 300); }, 2200);
}

function toast(e, msg, loading, icon) {
  const t = el('div', 'toast');
  if (e) t.append(iconNode(e)); if (loading) t.append(el('div', 'loader'));
  if (icon) t.append(ico(icon, 'toast-ico', 'fill'));
  t.append(el('span', null, msg));
  $('#toasts').append(t);
  if (!loading) setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 2400);
  return t;
}

// ---------- Menu contextuel ----------
async function setMeta(e, patch) { state.meta[e.id] = await api.setMeta(e.id, patch); render(); renderMissions(); }
function openCtx(e, x, y) {
  const m = metaOf(e), ctx = $('#ctx'); ctx.innerHTML = '';
  const item = (icoName, label, fn) => { const b = el('button'); b.append(ico(icoName, 'ci'), el('span', null, label)); b.onclick = () => { closeCtx(); fn(); }; ctx.append(b); };
  item('play', catOf(e) === 'Jeux' ? 'Jouer' : 'Ouvrir', () => launch(e, document.querySelector(`.card[data-id="${CSS.escape(e.id)}"]`)));
  item('star', m.fav ? 'Retirer des favoris' : 'Ajouter aux favoris', () => { setMeta(e, { fav: !m.fav }); blip(990); });
  ctx.append(el('hr'));
  item('palette', 'Choisir une image…', () => pickArt(e));
  if (m.customArt) item('wrench', "Remettre l'image d'origine", () => setMeta(e, { customArt: undefined }).then(() => loadArts(true)));
  item('pencil-simple', 'Renommer…', () => ask('Renommer', nameOf(e), [], (v) => setMeta(e, { name: v.trim() || undefined })));
  if (e.store?.kind !== 'msstore') item('folder-open', "Ouvrir l'emplacement", () => api.reveal(e.path)); // WindowsApps est fermé à l'Explorateur
  ctx.append(el('hr'));
  item(m.hidden ? 'eye' : 'eye-slash', m.hidden ? 'Réafficher' : "Ce n'est pas un jeu (masquer)", () => setMeta(e, { hidden: !m.hidden }));
  if (e.source === 'ajout') item('trash', 'Retirer du launcher', async () => { await api.removeExtra(e.path); reload(); });
  ctx.classList.remove('hidden');
  const r = ctx.getBoundingClientRect();
  ctx.style.left = Math.min(x, innerWidth - r.width - 8) + 'px';
  ctx.style.top = Math.min(y, innerHeight - r.height - 8) + 'px';
}
function closeCtx() { $('#ctx').classList.add('hidden'); }
addEventListener('click', (ev) => { if (!ev.target.closest('#ctx')) closeCtx(); });
addEventListener('blur', closeCtx);

function askCategory(e) {
  const cats = [...new Set([...CATS.slice(2).map(([n]) => n), ...state.entries.map(catOf)])];
  ask('Catégorie de « ' + nameOf(e) + ' »', catOf(e), cats, (v) => { if (v.trim()) setMeta(e, { category: v.trim() }); });
}
function ask(title, value, chips, cb) {
  const m = $('#prompt'), inp = $('#prompt-input');
  $('#prompt-title').textContent = t(title); inp.value = value;
  const ch = $('#prompt-chips'); ch.innerHTML = '';
  chips.forEach((c) => { const b = el('button', null, c); b.onclick = () => { inp.value = c; done(true); }; ch.append(b); });
  m.classList.remove('hidden'); setTimeout(() => inp.select(), 30);
  const done = (ok) => { m.classList.add('hidden'); if (ok) cb(inp.value); inp.onkeydown = null; };
  $('#prompt-ok').onclick = () => done(true);
  $('#prompt-cancel').onclick = () => done(false);
  inp.onkeydown = (ev) => { if (ev.key === 'Enter') done(true); if (ev.key === 'Escape') done(false); };
}

// ---------- Réglages ----------
// Drapeaux de courte durée (30 s) pour survivre à un rechargement de la page
function flagSet(k, v = '1') { localStorage.setItem(k, JSON.stringify({ v, at: Date.now() })); }
function flagTake(k) {
  try { const f = JSON.parse(localStorage.getItem(k) || 'null'); localStorage.removeItem(k); return f && Date.now() - f.at < 30000 ? f.v : null; }
  catch { localStorage.removeItem(k); return null; }
}
function applySettings() {
  const s = state.settings;
  const [a1, a2] = ACCENTS[s.accent || 0] || ACCENTS[0];
  document.documentElement.style.setProperty('--accent', a1);
  document.documentElement.style.setProperty('--accent2', a2);
  document.documentElement.style.setProperty('--card', Math.max(140, s.size || 175) + 'px');
  state.view = s.view || 'grid';
  document.querySelectorAll('#view button').forEach((b) => b.classList.toggle('on', b.dataset.view === state.view));
  fx.enabled = s.fx !== false;
  // Langue : si le réglage ne correspond pas à la langue affichée, on recharge la page
  const want = s.lang === 'en' ? 'en' : 'fr';
  if (want !== LANG) {
    localStorage.setItem('nova-lang', want);
    if (!flagTake('nova-lang-sync')) { flagSet('nova-lang-sync'); flagSet('nova-reenter', '1'); location.reload(); return false; }
    LANG = want;
  }
  if (typeof applySeason === 'function') applySeason();
}
async function setSetting(patch) { state.settings = await api.setSettings(patch); applySettings(); }
function openSettings() {
  const s = state.settings, sw = $('#swatches'); sw.innerHTML = '';
  ACCENTS.forEach(([a, b], i) => {
    const btn = el('button', (s.accent || 0) === i ? 'on' : '');
    btn.style.background = `linear-gradient(135deg, ${a}, ${b})`; btn.style.color = a;
    btn.onclick = async () => { await setSetting({ accent: i }); openSettings(); blip(700 + i * 80); };
    sw.append(btn);
  });
  $('#size').value = Math.max(140, s.size || 175);
  $('#opt-min').checked = s.minimizeOnLaunch !== false;
  $('#opt-sound').checked = s.sound !== false;
  $('#opt-fx').checked = s.fx !== false;
  $('#opt-hidden').checked = !!s.showHidden;
  $('#opt-lang').value = s.lang === 'en' ? 'en' : 'fr';
  $('#settings').classList.remove('hidden');
}
$('#btn-settings').onclick = openSettings;
$('#settings-close').onclick = () => $('#settings').classList.add('hidden');
$('#settings').onclick = (ev) => { if (ev.target.id === 'settings') $('#settings').classList.add('hidden'); };
$('#size').oninput = (ev) => document.documentElement.style.setProperty('--card', ev.target.value + 'px');
$('#size').onchange = (ev) => setSetting({ size: +ev.target.value });
$('#opt-min').onchange = (ev) => setSetting({ minimizeOnLaunch: ev.target.checked });
$('#opt-sound').onchange = (ev) => setSetting({ sound: ev.target.checked });
$('#opt-fx').onchange = (ev) => setSetting({ fx: ev.target.checked });
$('#opt-hidden').onchange = async (ev) => { await setSetting({ showHidden: ev.target.checked }); render(); };
$('#btn-report').onclick = async () => {
  $('#settings').classList.add('hidden');
  const ta = $('#report-text'); ta.value = t('Préparation du rapport…'); $('#report').classList.remove('hidden'); // la fenêtre d'abord : le registre peut prendre quelques secondes
  ta.value = t('Jeu manquant ou mal reconnu : ') + '\n\n' + await api.buildReport();
  ta.focus(); ta.setSelectionRange(ta.value.indexOf('\n'), ta.value.indexOf('\n')); ta.scrollTop = 0;
};
$('#report-copy').onclick = async () => { try { await navigator.clipboard.writeText($('#report-text').value); toast(null, t('Rapport copié'), false, 'check-circle'); } catch { $('#report-text').select(); } };
$('#report-itch').onclick = () => api.openSite();
$('#report-close').onclick = () => $('#report').classList.add('hidden');
$('#report').onclick = (ev) => { if (ev.target.id === 'report') $('#report').classList.add('hidden'); };
$('#rescan').onclick = async () => { $('#settings').classList.add('hidden'); await reload(); toast(null, t('{n} jeux trouvés', { n: games().length }), false, 'check-circle'); };
// Changer de langue : on enregistre, puis la page se recharge directement dans Nova (sans écran titre)
$('#opt-lang').onchange = async (ev) => { await api.setSettings({ lang: ev.target.value }); localStorage.setItem('nova-lang', ev.target.value); flagSet('nova-reenter', 'settings'); location.reload(); };

// ---------- Ajout d'applis ----------
$('#btn-add').onclick = async () => { const added = await api.addDialog(); if (added.length) { await markGames(added); await reload(); toast(null, t('{n} jeu(x) ajouté(s)', { n: added.length }), false, 'check-circle'); } };
let dragDepth = 0;
addEventListener('dragenter', (ev) => { ev.preventDefault(); if (++dragDepth === 1) $('#drop').classList.remove('hidden'); });
addEventListener('dragleave', () => { if (--dragDepth <= 0) { dragDepth = 0; $('#drop').classList.add('hidden'); } });
addEventListener('dragover', (ev) => ev.preventDefault());
addEventListener('drop', async (ev) => {
  ev.preventDefault(); dragDepth = 0; $('#drop').classList.add('hidden');
  const paths = [...ev.dataTransfer.files].map((f) => api.pathForFile(f)).filter(Boolean);
  const added = await api.addPaths(paths);
  if (added.length) { await markGames(added); await reload(); toast(null, t('{n} jeu(x) ajouté(s)', { n: added.length }), false, 'check-circle'); blip(880, .2); }
  else toast(null, 'Seuls les .exe, .lnk, .url et .bat sont acceptés');
});

// ---------- Barre d'outils / recherche / clavier ----------
document.querySelectorAll('#sort button').forEach((b) => b.onclick = () => {
  state.sort = b.dataset.sort; document.querySelectorAll('#sort button').forEach((x) => x.classList.toggle('on', x === b)); renderGrid();
});
document.querySelectorAll('#view button').forEach((b) => b.onclick = () => setSetting({ view: b.dataset.view }).then(renderGrid));
$('#q').addEventListener('input', (ev) => { state.q = ev.target.value; renderCats(); renderHero(); renderStats(); renderRecent(); renderGrid(); });

addEventListener('keydown', (ev) => {
  if (!document.body.classList.contains('entered')) return; // écran titre ou scène d'entrée en cours
  const inField = ev.target.matches?.('input, textarea');
  if ((ev.ctrlKey && ev.key.toLowerCase() === 'k')) { ev.preventDefault(); $('#q').focus(); $('#q').select(); return; }
  if (ev.key === 'Escape') { closeCtx(); $('#roulette').classList.add('hidden'); $('#install').classList.add('hidden'); $('#report').classList.add('hidden'); if (state.q) { state.q = ''; $('#q').value = ''; render(); } $('#q').blur(); return; }
  if (inField) {
    if (ev.target.id === 'q' && (ev.key === 'Enter' || ev.key === 'ArrowDown')) { ev.preventDefault(); const f = $('.card'); if (f) { if (ev.key === 'Enter') f.click(); else f.focus(); } }
    return;
  }
  if (['#prompt', '#settings', '#tour', '#roulette', '#install', '#report'].some((m) => !$(m).classList.contains('hidden'))) return;
  if (ev.key.length === 1 && !ev.ctrlKey && !ev.altKey && /\S/.test(ev.key)) { $('#q').focus(); return; }
  // Navigation au clavier dans la grille
  const cur = document.activeElement;
  if (!cur?.classList.contains('card')) return;
  const cards = [...document.querySelectorAll('#grid .card')], i = cards.indexOf(cur);
  const cols = cards.filter((c) => c.offsetTop === cards[0].offsetTop).length || 1;
  const map = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols };
  if (map[ev.key] != null) {
    ev.preventDefault();
    const n = cards[i + map[ev.key]];
    if (n) { n.focus(); n.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); blip(1400, .02, .015); }
    else if (ev.key === 'ArrowUp') $('#q').focus();
  }
  if (ev.key.toLowerCase() === 'f' && ev.shiftKey) { const e = state.entries.find((x) => x.id === cur.dataset.id); e && setMeta(e, { fav: !metaOf(e).fav }); }
});

// ---------- Horloge ----------
function tick() {
  const d = new Date();
  const loc = LANG === 'en' ? 'en-GB' : 'fr-FR';
  $('#clock').textContent = d.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' });
  $('#date').textContent = d.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' });
  const h = d.getHours();
  const [gt, gi] = h < 5 ? ['Encore debout ? Une dernière partie ?', 'night-sky'] : h < 12 ? ['Bonjour ! Bien dormi ?', 'sun-horizon'] : h < 18 ? ['Salut ! Prêt pour une partie ?', 'gamepad'] : ['Bonsoir ! On se détend un peu ?', 'moon'];
  $('#greeting').replaceChildren(document.createTextNode(t(gt) + ' '), ico(gi, 'greet-ico'));
}
tick(); setInterval(tick, 1000 * 15);

// ---------- Fenêtre ----------
$('#w-min').onclick = api.win.min;
$('#w-max').onclick = api.win.max;
$('#w-close').onclick = api.win.close;

// ---------- Fond animé : ciel d'étoiles en pixels (façon jeu 8-bit) ----------
const fx = (() => {
  const cv = $('#bg'), ctx = cv.getContext('2d');
  let W, H, dpr, stars = [], mouse = { x: -999, y: -999 }, t = 0;
  const o = { enabled: true };
  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.imageSmoothingEnabled = false;
    const n = Math.round((W * H) / 9000);
    stars = Array.from({ length: n }, () => { const z = Math.random(); return { x: Math.random() * W, y: Math.random() * H, z, s: z > .9 ? 3 : z > .6 ? 2 : 1, ph: Math.random() * 6.28, ox: 0, oy: 0 }; });
  }
  addEventListener('resize', resize);
  addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
  addEventListener('mouseout', () => { mouse.x = mouse.y = -999; });
  resize();
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  let acc = '#ffc531', accT = 0;
  function frame() {
    t += 1 / 60;
    if (t - accT > 1) { acc = css('--accent') || acc; accT = t; }
    ctx.fillStyle = '#0c0d11'; ctx.fillRect(0, 0, W, H);
    if (o.enabled) {
      for (const p of stars) {
        p.x -= .06 + p.z * .22; if (p.x < -4) { p.x = W + 4; p.y = Math.random() * H; }
        const dx = p.x + p.ox - mouse.x, dy = p.y + p.oy - mouse.y, d = Math.hypot(dx, dy);
        if (d < 110) { p.ox += (dx / d) * (1 - d / 110) * 2; p.oy += (dy / d) * (1 - d / 110) * 2; } // la souris écarte les étoiles
        p.ox *= .94; p.oy *= .94;
        const tw = .35 + .65 * Math.abs(Math.sin(t * (1 + p.z * 2) + p.ph));
        ctx.globalAlpha = (.25 + p.z * .6) * tw;
        ctx.fillStyle = p.s === 3 ? acc : '#e8e6df';
        const x = Math.round(p.x + p.ox), y = Math.round(p.y + p.oy);
        ctx.fillRect(x, y, p.s, p.s);
        if (p.s === 3 && tw > .85) { ctx.fillRect(x - 2, y + 1, 1, 1); ctx.fillRect(x + 4, y + 1, 1, 1); ctx.fillRect(x + 1, y - 2, 1, 1); ctx.fillRect(x + 1, y + 4, 1, 1); } // scintillement en croix
      }
      ctx.globalAlpha = 1;
    }
    requestAnimationFrame(frame);
  }
  frame();
  return o;
})();

// Partie en cours : le processus principal envoie les secondes jouées, puis la fin de la partie
// Pendant la partie, seul le statut de la fiche change : pas de reconstruction (l'animation d'entrée rejouerait toutes les 20 s)
function renderLive() {
  const st = $('#gamepage').querySelector('.gp-status');
  if (st && state.live) st.replaceChildren(el('small', null, 'En jeu'), el('b', null, formatDuration(state.live.seconds)));
}
function onPlayEvent(m) {
  if (m.type === 'tick') { state.live = { id: m.id, seconds: m.seconds }; if (state.page === m.id) renderLive(); return; }
  state.live = null; state.meta[m.id] = m.meta; state.stats = m.stats;
  renderStats(); if (state.page === m.id) renderGamePage();
}
api.onPlay(onPlayEvent);

// ---------- Démarrage ----------
async function reload() {
  const r = await api.scan();
  state.entries = r.entries; state.meta = r.meta || {}; state.settings = r.settings || {}; state.stats = r.stats || {}; state.progress = r.progress || { claimed: {} };
  await domReady; // tous les scripts doivent être chargés avant d'appliquer les réglages et de dessiner
  if (applySettings() === false) { await new Promise(() => {}); } // la page se recharge : on ne va pas plus loin
  state.heroList = pickHero(); state.heroIdx = 0;
  render(); restartHero(); loadArts();
}
// Intro animée, puis présentation au tout premier lancement
const bootStart = Date.now();
const domReady = new Promise((r) => (document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', r) : r()));
hydrateIcons();
// L'écran titre attend qu'on appuie sur START (voir intro.js), puis joue la scène d'entrée
reload().then(() => {
  const re = flagTake('nova-reenter');
  if (re) { // retour après un changement de langue : on entre directement, sans écran titre
    intro.ready = true; intro.playing = true; $('#splash').classList.add('out'); finishIntro();
    if (re === 'settings') setTimeout(() => $('#btn-settings').click(), 350);
  } else setTimeout(() => introReady(), Math.max(0, 1200 - (Date.now() - bootStart)));
}).catch((e) => console.error('Démarrage impossible :', e));
function afterEntered() {
  document.body.classList.add('entered');
  if (!state.settings.toured) setTimeout(openTour, 500);
}

// =====================================================================
//  Nouveautés : intro, stats, roulette, présentation « Pourquoi Nova ? »
// =====================================================================
const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return dayKey(d); };
const games = () => state.entries.filter((e) => catOf(e) === 'Jeux' && !metaOf(e).hidden);

// ---------- Carte « Ton activité » ----------
function renderStats() {
  const s = state.stats || {}, days = s.days || {}, launches = s.launches || {};
  let streak = 0; while (days[daysAgo(streak)]) streak++;
  const week = [6, 5, 4, 3, 2, 1, 0].map((n) => !!days[daysAgo(n)]);
  const weekLaunches = [0, 1, 2, 3, 4, 5, 6].reduce((t, n) => t + (launches[daysAgo(n)] || 0), 0);
  const top = state.entries.filter((e) => metaOf(e).launches).sort((a, b) => metaOf(b).launches - metaOf(a).launches)[0];
  const weekPlay = [0, 1, 2, 3, 4, 5, 6].reduce((t, n) => t + ((s.playtime || {})[daysAgo(n)] || 0), 0);

  const box = $('#stats'); box.innerHTML = '';
  box.classList.toggle('hidden', !!state.q);
  const stat = (cls, icon, big, small, extra) => {
    const d = el('div', 'stat ' + cls), si = el('div', 'si'), t = el('div');
    typeof icon === 'string' ? si.append(ico(icon, null, 'fill')) : si.append(icon);
    t.append(el('b', null, big), el('span', null, small)); if (extra) t.append(extra);
    d.append(si, t); box.append(d); return d;
  };
  const wk = el('div', 'week'); week.forEach((on) => wk.append(el('i', on ? 'on' : '')));
  stat('fire', 'fire', t(plural(streak) ? '{n} jours' : '{n} jour', { n: streak }), 'de série', wk);
  stat('', 'rocket-launch', weekLaunches, weekLaunches > 1 ? 'lancements cette semaine' : 'lancement cette semaine');
  if (top) { const c = stat('', iconNode(top), nameOf(top), t('ton n°1 · {n} lancements', { n: metaOf(top).launches })); dominant(top.icon).then((col) => col && c.querySelector('.si').style.setProperty('background', col.replace('rgb', 'rgba').replace(')', ', .25)'))); }
  else stat('', 'crown', '—', 'lance un jeu pour élire ton n°1');
  stat('', 'hourglass', formatDuration(weekPlay), 'de jeu cette semaine');
}

// ---------- Confettis ----------
function confetti(x = innerWidth / 2, y = innerHeight / 2) {
  const cols = [getComputedStyle(document.documentElement).getPropertyValue('--accent'), getComputedStyle(document.documentElement).getPropertyValue('--accent2'), '#facc15', '#fff', '#f472b6'];
  for (let i = 0; i < 70; i++) {
    const c = el('div', 'confetti'); c.style.background = cols[i % cols.length]; c.style.left = x + 'px'; c.style.top = y + 'px';
    document.body.append(c);
    const a = Math.random() * Math.PI * 2, v = 160 + Math.random() * 320;
    c.animate([
      { transform: 'translate(0,0) rotate(0)', opacity: 1 },
      { transform: `translate(${Math.cos(a) * v}px, ${Math.sin(a) * v + 260}px) rotate(${Math.random() * 900}deg)`, opacity: 0 },
    ], { duration: 1200 + Math.random() * 700, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => c.remove();
  }
}

// ---------- La roue (jeux uniquement, launchers exclus) ----------
const roul = { winner: null, spinning: false, rot: 0, segs: [], imgs: new Map(), cols: new Map(), winIdx: -1, t: 0 };
const WHEEL_PALETTE = ['#e4473c', '#f6c445', '#2f9e8f', '#3d6fb6', '#f08a24', '#8e5bb5', '#e8e2d0', '#4caf50'];
function roulPool() { return games(); }
function shuffle(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

function prepareWheel() {
  const pool = roulPool();
  roul.segs = shuffle(pool).slice(0, 12);
  roul.winIdx = -1;
  roul.segs.forEach((e, i) => {
    if (e.icon && !roul.imgs.has(e.id)) { const im = new Image(); im.onload = drawWheel; im.src = e.icon; roul.imgs.set(e.id, im); }
    if (!roul.cols.has(e.id)) { roul.cols.set(e.id, WHEEL_PALETTE[i % WHEEL_PALETTE.length]); dominant(e.icon).then((c) => { if (c) { roul.cols.set(e.id, c); drawWheel(); } }); }
  });
  $('#wheel-sub').textContent = t(pool.length > 1 ? '{n} jeux sur la roue · 1 tour = 1 crédit (gratuit)' : '{n} jeu sur la roue · 1 tour = 1 crédit (gratuit)', { n: pool.length });
}

// Roue de fête foraine : couleurs franches, contours noirs, picots et ampoules
const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
function segColor(i, n) {
  let k = i % WHEEL_PALETTE.length;
  if (i === n - 1 && k === 0 && n > 1) k = 2; // jamais deux couleurs identiques côte à côte
  return WHEEL_PALETTE[k];
}
function drawWheel() {
  const cv = $('#wheel'); if (!cv) return;
  const S = 500, dpr = Math.min(devicePixelRatio || 1, 2);
  if (cv.width !== S * dpr) { cv.width = cv.height = S * dpr; cv.style.width = cv.style.height = S + 'px'; }
  const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, S, S);
  const c = S / 2, R = S / 2 - 34, n = roul.segs.length, a = (Math.PI * 2) / Math.max(n, 1);
  // cadre extérieur
  x.beginPath(); x.arc(c, c, R + 30, 0, Math.PI * 2); x.fillStyle = '#111216'; x.fill();
  x.beginPath(); x.arc(c, c, R + 24, 0, Math.PI * 2); x.fillStyle = '#7a1e1a'; x.fill();
  x.lineWidth = 3; x.strokeStyle = '#111216'; x.stroke();
  x.beginPath(); x.arc(c, c, R + 4, 0, Math.PI * 2); x.fillStyle = '#111216'; x.fill();
  if (!n) return;
  // segments
  for (let i = 0; i < n; i++) {
    const e = roul.segs[i], col = segColor(i, n), s0 = roul.rot + i * a, s1 = s0 + a;
    const win = roul.winIdx === i, dim = roul.winIdx >= 0 && !win;
    x.beginPath(); x.moveTo(c, c); x.arc(c, c, R, s0, s1); x.closePath();
    x.fillStyle = col; x.fill();
    // bande plus sombre sur le bord (relief façon peinture)
    x.save(); x.clip(); x.beginPath(); x.arc(c, c, R, 0, Math.PI * 2); x.arc(c, c, R - 14, 0, Math.PI * 2, true);
    x.fillStyle = 'rgba(0,0,0,.22)'; x.fill('evenodd'); x.restore();
    if (win && Math.floor(roul.t * 5) % 2) { x.beginPath(); x.moveTo(c, c); x.arc(c, c, R, s0, s1); x.closePath(); x.fillStyle = 'rgba(255,255,255,.45)'; x.fill(); }
    if (dim) { x.beginPath(); x.moveTo(c, c); x.arc(c, c, R, s0, s1); x.closePath(); x.fillStyle = 'rgba(12,13,17,.55)'; x.fill(); }
    // séparateur noir
    x.beginPath(); x.moveTo(c, c); x.lineTo(c + Math.cos(s0) * R, c + Math.sin(s0) * R); x.strokeStyle = '#111216'; x.lineWidth = 4; x.stroke();
    // icône du jeu sur une plaque
    const mid = s0 + a / 2, im = roul.imgs.get(e.id), size = Math.min(38, R * a * .45);
    x.save(); x.translate(c, c); x.rotate(mid); x.translate(R * .8, 0); x.rotate(Math.PI / 2);
    const pad = 6, w = size + pad * 2;
    x.fillStyle = '#f4efe1'; x.strokeStyle = '#111216'; x.lineWidth = 3;
    x.beginPath(); x.roundRect(-w / 2, -w / 2, w, w, 7); x.fill(); x.stroke();
    if (im?.complete && im.naturalWidth) x.drawImage(im, -size / 2, -size / 2, size, size);
    x.restore();
    // nom du jeu, lu depuis le centre
    if (n <= 12) {
      x.save(); x.translate(c, c); x.rotate(mid);
      x.textAlign = 'right'; x.textBaseline = 'middle';
      x.fillStyle = lum(col) > .6 ? '#15161b' : '#fff';
      const label = nameOf(e).replace(/[®™]/g, '').replace(/\s+[\d.]+$/, '').toUpperCase();
      const room = R * .64 - 64; // entre le bouton SPIN et la plaque
      let fs = 19; do { x.font = `600 ${fs}px Teko, "Chakra Petch", sans-serif`; } while (x.measureText(label).width > room && --fs > 11);
      let txt = label; while (x.measureText(txt).width > room && txt.length > 3) txt = txt.slice(0, -2) + '.';
      x.fillText(txt, R * .64, 1);
      x.restore();
    }
  }
  x.beginPath(); x.arc(c, c, R, 0, Math.PI * 2); x.lineWidth = 4; x.strokeStyle = '#111216'; x.stroke();
  // picots sur le bord (contre lesquels claque le pointeur)
  for (let i = 0; i < n; i++) {
    const ang = roul.rot + i * a, px = c + Math.cos(ang) * (R - 7), py = c + Math.sin(ang) * (R - 7);
    x.beginPath(); x.arc(px, py, 5, 0, Math.PI * 2); x.fillStyle = '#d9d4c5'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#111216'; x.stroke();
  }
  // ampoules du cadre : elles chassent pendant le tour, clignotent pour le gagnant
  const bulbs = 28;
  for (let k = 0; k < bulbs; k++) {
    const ang = (k / bulbs) * Math.PI * 2;
    const on = roul.spinning ? (k + Math.floor(roul.t * 16)) % 3 === 0 : roul.winIdx >= 0 ? Math.floor(roul.t * 5) % 2 === k % 2 : (k + Math.floor(roul.t * 3)) % 2 === 0;
    const bx = c + Math.cos(ang) * (R + 14), by = c + Math.sin(ang) * (R + 14);
    x.beginPath(); x.arc(bx, by, 5.5, 0, Math.PI * 2); x.fillStyle = on ? '#ffe9a8' : '#4a2420'; x.fill();
    x.lineWidth = 2; x.strokeStyle = '#111216'; x.stroke();
    if (on) { x.fillStyle = '#fff'; x.fillRect(bx - 2, by - 3, 2, 2); }
  }
}

function animateIdle() {
  if ($('#roulette').classList.contains('hidden')) return;
  roul.t += 1 / 60;
  if (!roul.spinning && roul.winIdx < 0) roul.rot += 0.0025; // la roue tourne doucement en attendant
  drawWheel(); requestAnimationFrame(animateIdle);
}

function openRoulette() {
  $('#roulette').classList.remove('hidden');
  prepareWheel();
  const res = $('#roul-result'); res.className = 'roul-result'; res.innerHTML = '';
  $('#roul-play').disabled = true;
  if (!roul.segs.length) res.textContent = t('Aucun jeu trouvé : ajoute un jeu avec le bouton +.');
  else res.append(el('small', 'blink', 'INSERT COIN : appuie sur le bouton ou lance la roue à la main'));
  requestAnimationFrame(animateIdle);
}

function spin(power = 1) {
  if (roul.spinning || !roul.segs.length) return;
  if (roul.winIdx >= 0) prepareWheel(); // nouveau tirage
  const n = roul.segs.length, a = (Math.PI * 2) / n;
  const w = Math.floor(Math.random() * n); roul.winner = roul.segs[w];
  roul.spinning = true; roul.winIdx = -1; $('#roul-play').disabled = true;
  const res = $('#roul-result'); res.className = 'roul-result'; res.replaceChildren(el('small', null, 'Rien ne va plus…'));
  const start = roul.rot, jitter = (Math.random() - .5) * a * .7;
  const want = -Math.PI / 2 - (w + .5) * a + jitter;
  const delta = (((want - start) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const total = delta + Math.PI * 2 * Math.round(6 + 3 * power), dur = 5200 + 900 * power, t0 = performance.now();
  let lastSeg = -1;
  const step = (now) => {
    const p = Math.min(1, (now - t0) / dur), ease = 1 - Math.pow(1 - p, 4);
    roul.rot = start + total * ease;
    const seg = Math.floor(((((-Math.PI / 2 - roul.rot) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / a);
    if (seg !== lastSeg) {
      lastSeg = seg; blip(1300 + Math.random() * 300, .025, .035, 'square');
      const ptr = $('#wheel-pointer'); ptr.classList.remove('flick'); void ptr.offsetWidth; ptr.classList.add('flick');
    }
    if (p < 1) return requestAnimationFrame(step);
    roul.spinning = false; roul.winIdx = w;
    res.innerHTML = ''; res.className = 'roul-result pop';
    const ic = el('div', 'res-ic'); ic.append(iconNode(roul.winner));
    const t = el('div'); t.append(el('b', null, nameOf(roul.winner)),
      el('small', null, pickOne(WHEEL_LINES)));
    res.append(ic, t);
    $('#roul-play').disabled = false;
    [660, 880, 1100].forEach((f, i) => setTimeout(() => blip(f, .18, .06, 'triangle'), i * 110));
    const r = $('#wheel').getBoundingClientRect(); confetti(r.left + r.width / 2, r.top + r.height / 2);
  };
  requestAnimationFrame(step);
}

// Lancer la roue à la souris (glisser puis lâcher)
(() => {
  const cv = $('#wheel'); let drag = null;
  const angleAt = (ev) => { const r = cv.getBoundingClientRect(); return Math.atan2(ev.clientY - (r.top + r.height / 2), ev.clientX - (r.left + r.width / 2)); };
  cv.addEventListener('pointerdown', (ev) => { if (roul.spinning) return; cv.setPointerCapture(ev.pointerId); drag = { last: angleAt(ev), t: performance.now(), v: 0 }; roul.winIdx = -1; });
  cv.addEventListener('pointermove', (ev) => {
    if (!drag) return;
    const ang = angleAt(ev); let d = ang - drag.last; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
    const now = performance.now(); roul.rot += d; drag.v = d / Math.max(1, now - drag.t); drag.last = ang; drag.t = now;
  });
  cv.addEventListener('pointerup', () => { if (!drag) return; const v = Math.abs(drag.v); drag = null; if (v > .004) spin(Math.min(2, v * 120)); });
})();

$('#wheel-hub').onclick = () => spin();
$('#btn-dice').onclick = openRoulette;
$('#roul-spin').onclick = () => spin();
$('#roul-close').onclick = () => $('#roulette').classList.add('hidden');
$('#roulette').onclick = (ev) => { if (ev.target.id === 'roulette') $('#roulette').classList.add('hidden'); };
$('#roul-play').onclick = () => { $('#roulette').classList.add('hidden'); launch(roul.winner, null, null, true); };


// ---------- Présentation « Pourquoi Nova ? » ----------
const tour = { i: 0 };
function buildTour() {
  const all = state.entries.filter((e) => !metaOf(e).hidden), nG = games().length;
  const slides = [
    { kick: t('Pourquoi Nova ?'), title: t('Tes jeux, enfin rangés'), visual: 'cloud',
      text: t('Nova a trouvé <b>{n} jeux</b> sur ton PC et les a réunis au même endroit. Fini de chercher une icône au milieu du bazar.', { n: nG }) },
    { kick: t('Rapide'), title: t('Ton jeu lancé en 2 secondes'), visual: 'keys',
      text: t("De n'importe où, même en plein milieu d'autre chose : <b>Ctrl + Alt + Espace</b>, tu tapes 3 lettres, <b>Entrée</b>. C'est lancé, et Nova se fait discret.") },
    { kick: t("Fini d'hésiter"), title: t('Tu sais pas à quoi jouer ?'), visual: 'dice',
      text: t('Lance la <b>roulette Nova</b> : elle tire au sort un jeu parmi tes {n}. Plus besoin de passer 20 minutes à choisir.', { n: nG || all.length }) },
    { kick: t('Fait pour toi'), title: t('Un launcher qui te ressemble'), visual: 'perso',
      text: t("Mets tes jeux en <b>favoris</b>, choisis ta <b>couleur</b>, profite des <b>thèmes de fêtes</b> et d'une <b>réplique de film culte</b> à chaque ouverture.") },
  ];
  const box = $('#tour-slides'); box.innerHTML = '';
  const dots = $('#tour-dots'); dots.innerHTML = '';
  slides.forEach((s, i) => {
    const sl = el('div', 'slide'), v = el('div', 'slide-visual'), st = el('div', 'slide-txt');
    if (s.visual === 'cloud') {
      const cloud = el('div', 'cloud'); const n = el('div', 'big-num', nG || all.length); v.append(cloud, n);
      games().filter((e) => e.icon).slice(0, 24).forEach((e) => { const im = new Image(); im.src = e.icon; cloud.append(im); });
    } else if (s.visual === 'keys') {
      v.innerHTML = `<div class="keys"><div class="key">Ctrl</div>+<div class="key">Alt</div>+<div class="key">${t('Espace')}</div></div>`;
    } else if (s.visual === 'dice') { const d = el('div', 'big-dice'); d.append(ico('dice-five')); v.append(d); }
    else { const p = el('div', 'perso'); ['palette', 'star', 'snowflake'].forEach((n) => { const b = el('div', 'bubble'); b.append(ico(n)); p.append(b); }); v.append(p); }
    st.innerHTML = `<div class="kick">${s.kick}</div><h3>${s.title}</h3><p>${s.text}</p>`;
    if (i === slides.length - 1) {
      const lab = el('label', 'toggle'); lab.style.cssText = 'justify-content:center;margin-top:16px';
      lab.innerHTML = `<input type="checkbox" id="tour-auto" /><span></span>${t('Ouvrir Nova au démarrage de Windows')}`;
      st.append(lab);
    }
    sl.append(v, st); box.append(sl); dots.append(el('i'));
  });
  api.getAutostart().then((on) => { const c = $('#tour-auto'); if (c) c.checked = on; });
  $('#tour-auto').onchange = (ev) => api.setAutostart(ev.target.checked);
}
function scatterCloud(arrange) {
  const cloud = $('.cloud'); if (!cloud) return;
  const imgs = [...cloud.children], W = cloud.clientWidth, H = cloud.clientHeight;
  imgs.forEach((im, k) => {
    if (!arrange) { im.style.left = Math.random() * (W - 44) + 'px'; im.style.top = Math.random() * (H - 44) + 'px'; im.style.transform = `rotate(${(Math.random() - .5) * 70}deg)`; im.style.opacity = .9; }
    else {
      // rangement en anneau autour du nombre
      const a = (k / imgs.length) * Math.PI * 2 - Math.PI / 2, rx = Math.min(W / 2 - 40, 300), ry = H / 2 - 36;
      im.style.left = W / 2 - 22 + Math.cos(a) * rx + 'px'; im.style.top = H / 2 - 22 + Math.sin(a) * ry + 'px';
      im.style.transform = 'rotate(0)'; im.style.opacity = 1; im.style.transitionDelay = k * 25 + 'ms';
    }
  });
}
function showSlide(i) {
  const slides = [...document.querySelectorAll('.slide')];
  tour.i = Math.max(0, Math.min(i, slides.length - 1));
  slides.forEach((s, k) => { s.classList.toggle('on', k === tour.i); s.classList.toggle('past', k < tour.i); });
  document.querySelectorAll('#tour-dots i').forEach((d, k) => d.classList.toggle('on', k === tour.i));
  const last = tour.i === slides.length - 1;
  $('#tour-next').textContent = last ? t("C'est parti") : t('Suivant →');
  $('#tour-skip').classList.toggle('hidden', last);
  if (tour.i === 0) { scatterCloud(false); setTimeout(() => scatterCloud(true), 450); }
  blip(700 + tour.i * 120, .06, .03);
}
function openTour() { buildTour(); $('#tour').classList.remove('hidden'); requestAnimationFrame(() => showSlide(0)); }
async function closeTour() {
  $('#tour').classList.add('hidden');
  if (!state.settings.toured) { await setSetting({ toured: true }); confetti(); }
}
$('#btn-why').onclick = openTour;
$('#tour-skip').onclick = closeTour;
$('#tour-next').onclick = () => (tour.i >= document.querySelectorAll('.slide').length - 1 ? closeTour() : showSlide(tour.i + 1));
addEventListener('keydown', (ev) => {
  if ($('#tour').classList.contains('hidden')) return;
  if (ev.key === 'ArrowRight') showSlide(tour.i + 1);
  if (ev.key === 'ArrowLeft') showSlide(tour.i - 1);
  if (ev.key === 'Escape') closeTour();
}, true);

// ---------- Réglage « démarrer avec Windows » ----------
const _openSettings = openSettings;
$('#btn-settings').onclick = async () => { _openSettings(); $('#opt-auto').checked = await api.getAutostart(); };
$('#opt-auto').onchange = async (ev) => { const on = await api.setAutostart(ev.target.checked); toast(null, on ? 'Nova s\'ouvrira au démarrage de Windows' : 'Nova ne s\'ouvrira plus au démarrage', false, 'check-circle'); };
