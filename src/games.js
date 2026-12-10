// =====================================================================
//  Nova — uniquement des jeux : vraies images, mises à jour, installation
// =====================================================================

state.art = {};
state.pendingInstalls = {};

// ---------- Uniquement les jeux ----------
const _visible = visible;
visible = function () { return _visible().filter((e) => catOf(e) === 'Jeux'); };
renderCats = function () { $('#cats').classList.add('hidden'); };
async function markGames(paths) {
  for (const p of paths) state.meta[p.toLowerCase()] = await api.setMeta(p.toLowerCase(), { category: 'Jeux' });
}

// ---------- Images ----------
const artOf = (e) => state.art[e.id] || {};
async function loadArts(force) {
  const list = games().filter((e) => e.artId || metaOf(e).customArt);
  await Promise.all(list.map(async (e) => {
    if (state.art[e.id] && !force) return;
    state.art[e.id] = await api.art(e.artId, metaOf(e).customArt).catch(() => ({}));
  }));
  for (const e of games()) if (!e.artId && !metaOf(e).customArt) delete state.art[e.id];
  $('#cz-bg').dataset.id = ''; $('#shelf').dataset.key = '';
  render();
}
async function pickArt(e) {
  const p = await api.pickArt(e.id);
  if (!p) return;
  await setMeta(e, { customArt: p });
  await loadArts(true);
  toast(e, 'Nouvelle image enregistrée', false);
}

// ---------- Mises à jour / installation : libellés ----------
const storeName = {
  steam: 'Steam', epic: 'Epic Games', ankama: 'Ankama', googleplay: 'Google Play Jeux',
  battlenet: 'Battle.net', riot: 'Riot Games', msstore: 'Microsoft Store', ubisoft: 'Ubisoft Connect', gog: 'GOG Galaxy', ea: 'EA app',
};
const pctOf = (st) => (st.pct != null ? st.pct : null);
function badgeLabel(st) {
  if (!st) return null;
  if (st.installing) return pctOf(st) != null ? t('Installation {p} %', { p: st.pct }) : t('Installation');
  if (!st.update) return null;
  return st.updating && pctOf(st) != null ? t('Mise à jour {p} %', { p: st.pct }) : t('Mise à jour');
}
function updateLabel(e) {
  const st = e.store;
  if (!st) return null;
  if (st.installing) return pctOf(st) != null ? t('Installation en cours · {p} %', { p: st.pct }) : t('Installation en cours');
  if (!st.update) return null;
  return st.updating ? (pctOf(st) != null ? t('Mise à jour en cours · {p} %', { p: st.pct }) : t('Mise à jour en cours')) : t('Mise à jour disponible');
}
const playLabel = (e) => (e.store?.installing ? 'Installation…' : e.store?.update ? 'Mettre à jour et jouer' : 'Jouer');

// Jaquette : l'image du jeu, ou à défaut son icône en grand sur un fond flouté
function coverNode(e) {
  const a = artOf(e), box = el('div', 'cover');
  if (a.cover) { const i = new Image(); i.src = a.cover; i.className = 'cover-img'; i.draggable = false; box.append(i); }
  else {
    box.classList.add('no-art');
    if (e.icon) { const b = new Image(); b.src = e.icon; b.className = 'cover-blur'; box.append(b); }
    const ic = iconNode(e, 'cover-ic'); box.append(ic, el('span', 'cover-name', nameOf(e).replace(/[®™]/g, '')));
  }
  const lab = badgeLabel(e.store);
  if (lab) box.append(elI('span', 'cover-upd' + (e.store.installing ? ' inst' : ''), e.store.installing ? 'hourglass' : 'wrench', lab));
  return box;
}
const _iconNode = iconNode;
iconNode = function (e, cls) {
  if (!e.icon && artOf(e).cover) { const i = new Image(); i.src = artOf(e).cover; i.className = (cls || '') + ' as-icon'; return i; }
  return _iconNode(e, cls);
};

// Un jeu encore en cours d'installation ne peut pas être lancé
const _launch = launch;
launch = function (e, ...rest) {
  if (e?.store?.installing) { toast(e, "Encore en cours d'installation…", false, 'hourglass'); return; }
  return _launch(e, ...rest);
};

// ---------- Grille en jaquettes ----------
renderGrid = function () {
  const list = visible(), g = $('#grid');
  g.innerHTML = ''; g.className = 'grid covers';
  list.forEach((e, i) => {
    const c = card(e, i);
    c.querySelector('.ic')?.replaceWith(coverNode(e));
    g.append(c);
  });
  $('#empty').classList.toggle('hidden', list.length > 0);
  $('#grid-title').lastChild.textContent = state.q ? t('Résultats pour « {q} »  ·  {n}', { q: state.q, n: list.length }) : t('Tous tes jeux  ·  {n}', { n: list.length });
};

// ---------- Accueil : image du jeu en fond, logo officiel ----------
const _paintHero = paintHero;
paintHero = function (e) {
  _paintHero(e);
  const h = $('#hero'), a = artOf(e);
  if (a.logo) { const l = new Image(); l.src = a.logo; l.className = 'cz-logo'; l.alt = nameOf(e); h.querySelector('.cz-title')?.replaceWith(l); }
  const up = updateLabel(e);
  if (up) h.querySelector('.cz-info')?.before(elI('div', 'cz-upd' + (e.store.updating || e.store.installing ? ' busy' : ''), e.store.installing ? 'hourglass' : 'wrench', up));
  const play = h.querySelector('.cz-play');
  if (play) { play.lastChild.textContent = t(playLabel(e)); play.disabled = !!e.store?.installing; }
  if (e.store && storeName[e.store.kind]) h.querySelector('.cz-info').textContent += t(' · via {s}', { s: storeName[e.store.kind] });
};
const _paintBackdrop = paintBackdrop;
paintBackdrop = function (e) {
  const a = artOf(e);
  if (!a.hero) return _paintBackdrop(e);
  const bg = $('#cz-bg');
  if (bg.dataset.id === e.id) return;
  bg.dataset.id = e.id;
  const layer = el('div', 'cz-layer photo');
  const i = new Image(); i.src = a.hero; i.className = 'cz-hero'; layer.append(i);
  bg.append(layer);
  dominant(a.cover || e.icon).then((c) => document.documentElement.style.setProperty('--sel', c || 'var(--accent)'));
  requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add('in')));
  [...bg.children].slice(0, -1).forEach((o) => { o.classList.remove('in'); setTimeout(() => o.remove(), 800); });
};
const _paintShelf = paintShelf;
paintShelf = function (list) {
  _paintShelf(list);
  $('#shelf').querySelectorAll('.cz-tile:not(.done)').forEach((t) => {
    const e = list.find((x) => x.id === t.dataset.id); t.classList.add('done');
    if (!e) return;
    const a = artOf(e);
    if (a.cover) { t.classList.add('has-cover'); t.querySelector('img, .fallback')?.replaceWith(Object.assign(new Image(), { src: a.cover, className: 'tile-cover', draggable: false })); }
    if (e.store?.update || e.store?.installing) t.append(el('span', 'tile-upd' + (e.store.installing ? ' inst' : '')));
  });
};

// ---------- Fiche du jeu ----------
const _renderGamePage = renderGamePage;
renderGamePage = function () {
  _renderGamePage();
  const e = state.entries.find((x) => x.id === state.page), gp = $('#gamepage');
  if (!e) return;
  const a = artOf(e), st = e.store, sn = st && storeName[st.kind];
  if (a.hero) { const bg = gp.querySelector('.gp-bg'); bg.querySelectorAll('img').forEach((i) => i.remove()); const i = new Image(); i.src = a.hero; i.className = 'gp-hero'; bg.prepend(i); gp.classList.add('photo'); }
  if (a.cover) gp.querySelector('.gp-logo').replaceChildren(Object.assign(new Image(), { src: a.cover, className: 'gp-cover' }));
  if (a.logo) { const l = new Image(); l.src = a.logo; l.className = 'gp-logo-img'; gp.querySelector('.gp-title')?.replaceWith(l); }
  const up = updateLabel(e);
  if (sn) gp.querySelector('.gp-chips').append(elI('span', null, 'cardboard-box', t('Installé avec {s}', { s: sn })));
  const status = gp.querySelector('.gp-status');
  if (st?.installing) status.replaceChildren(el('small', null, up), el('b', null, t('{s} télécharge le jeu. Tu pourras jouer dès que ce sera fini.', { s: sn || t('La boutique') })));
  else if (up) status.replaceChildren(el('small', null, up), el('b', null, t('{s} télécharge la mise à jour, puis le jeu se lance tout seul.', { s: sn || t('La boutique') })));
  else if (st?.kind && st.kind !== 'steam' && !(state.live && state.live.id === e.id)) status.replaceChildren(el('small', null, "Prêt quand tu l'es"), el('b', null, t("S'il y a une mise à jour, {s} la fait avant de lancer le jeu.", { s: sn }))); // pendant la partie, gamepage.js affiche « En jeu »
  const play = gp.querySelector('.gp-play');
  play.innerHTML = `<span>${st?.installing ? t('INSTALLATION…') : st?.update ? t('METTRE À JOUR') : t('JOUER')}</span>`;
  play.disabled = !!st?.installing;
};

// ---------- Suivi des mises à jour et des installations Steam ----------
function refreshProgress(e) {
  const lab = badgeLabel(e.store);
  const b = document.querySelector(`.card[data-id="${CSS.escape(e.id)}"] .cover-upd span:last-child`); if (b && lab) b.textContent = lab;
  if (state.selId === e.id) { const u = $('#hero .cz-upd span:last-child'); if (u) u.textContent = updateLabel(e); }
  if (state.page === e.id) renderGamePage();
}
async function pollUpdates() {
  const list = await api.storeStatus().catch(() => []);
  const known = new Set(state.entries.filter((x) => x.store?.kind === 'steam').map((x) => x.store.appid));
  for (const id of Object.keys(state.pendingInstalls)) {
    if (list.some((s) => s.appid === +id) || Date.now() - state.pendingInstalls[id].at > 15 * 60e3) delete state.pendingInstalls[id];
  }
  if (list.some((s) => !known.has(s.appid))) { await reload(); return; } // un nouveau jeu vient d'apparaître (installation lancée)
  let full = false;
  for (const s of list) {
    const e = state.entries.find((x) => x.store?.kind === 'steam' && x.store.appid === s.appid);
    if (!e) continue;
    const was = { ...e.store };
    if (was.update === s.update && was.updating === s.updating && was.installing === s.installing && was.pct === s.pct) continue;
    Object.assign(e.store, s);
    const onlyPct = was.update === s.update && was.updating === s.updating && was.installing === s.installing;
    if (onlyPct) { refreshProgress(e); continue; }
    full = true;
    if (was.installing && !s.installing) { toast(e, t('{j} est installé !', { j: nameOf(e) }), false, 'check-circle'); confetti(); [660, 880, 1100].forEach((f, i) => setTimeout(() => blip(f, .18, .06, 'triangle'), i * 110)); }
    else if (was.update && !s.update) toast(e, t('{j} est à jour !', { j: nameOf(e) }), false, 'check-circle');
  }
  if (full) { $('#cz-bg').dataset.id = ''; $('#shelf').dataset.key = ''; render(); }
}
setInterval(pollUpdates, 6000);

// ---------- Installer un jeu ----------
const inst = { info: null, seq: 0, timer: null };
async function openInstall() {
  $('#install').classList.remove('hidden');
  const q = $('#install-q'); q.value = ''; $('#install-results').innerHTML = '';
  setTimeout(() => q.focus(), 30);
  inst.info ||= await api.installInfo().catch(() => ({ steam: false, free: [] }));
  const hint = $('#install-hint');
  hint.replaceChildren(el('span', null, inst.info.steam ? "Cherche un jeu : Steam le télécharge et l'installe, et Nova suit la progression ici." : "Steam n'est pas installé : il faut d'abord l'installer pour télécharger des jeux depuis Nova."));
  if (!inst.info.steam) { const b = el('button', 'btn inst-steam', 'Installer Steam'); b.onclick = () => api.getSteam(); hint.append(b); }
  renderFree();
}
function priceLabel(p) {
  if (!p) return t('Gratuit');
  const v = (p.cents / 100).toFixed(2), cur = p.currency === 'EUR' ? '€' : p.currency;
  return LANG === 'en' ? `${cur}${v}` : `${v.replace('.', ',')} ${cur}`;
}
function coverBox(cover, name) {
  const c = el('div', 'inst-cover');
  if (cover) { const i = new Image(); i.src = cover; i.draggable = false; c.append(i); }
  else c.append(el('span', 'inst-letter', name.trim()[0]?.toUpperCase() || '?'));
  return c;
}
function installState(appid) {
  const e = state.entries.find((x) => x.store?.kind === 'steam' && x.store.appid === appid);
  if (e) return e.store.installing ? 'installing' : 'installed';
  return state.pendingInstalls[appid] ? 'installing' : null;
}
function installButton(appid, name, cover) {
  const st = installState(appid);
  const b = el('button', 'btn' + (st ? ' ghost' : ''), st === 'installed' ? 'Installé' : st === 'installing' ? 'Installation…' : 'Installer');
  b.disabled = !!st || !inst.info?.steam;
  b.onclick = () => startInstall(appid, name, cover);
  return b;
}
function resultRow(r) {
  const row = el('div', 'inst-row');
  const txt = el('div', 'inst-txt'); txt.append(el('b', null, r.name), el('span', 'inst-price' + (r.price ? '' : ' free'), priceLabel(r.price)));
  row.append(coverBox(r.cover, r.name), txt, installButton(r.appid, r.name, r.cover));
  return row;
}
async function searchInstall() {
  const q = $('#install-q').value.trim(), box = $('#install-results'), seq = ++inst.seq;
  if (q.length < 2) { box.innerHTML = ''; return; }
  box.replaceChildren(el('p', 'muted inst-msg', 'Recherche…'));
  let list;
  try { list = await api.installSearch(q, LANG); }
  catch { if (seq === inst.seq) box.replaceChildren(el('p', 'muted inst-msg', 'Recherche impossible (pas de connexion ?)')); return; }
  if (seq !== inst.seq) return;
  box.innerHTML = '';
  if (!list.length) { box.append(el('p', 'muted inst-msg', 'Aucun résultat')); return; }
  list.forEach((r) => box.append(resultRow(r)));
}
function renderFree() {
  const box = $('#install-free'); box.innerHTML = '';
  (inst.info?.free || []).forEach((g) => {
    const card = el('div', 'inst-free');
    const cov = coverBox(null, g.name); card.append(cov);
    if (g.steam) api.installCover(g.steam).then((c) => { if (c) cov.replaceChildren(Object.assign(new Image(), { src: c, draggable: false })); });
    card.append(el('b', null, g.name), el('small', null, g.steam ? 'Sur Steam' : t('Via {s}', { s: g.site })));
    if (g.steam) card.append(installButton(g.steam, g.name, null));
    else {
      const b = el('button', 'btn ghost', 'Site officiel'); b.dataset.tip = t('Ouvre la page officielle de téléchargement');
      b.onclick = async () => { await api.installSite(g.key, LANG); toast(null, t('Page de téléchargement de {j} ouverte dans ton navigateur', { j: g.name }), false, 'globe'); };
      card.append(b);
    }
    box.append(card);
  });
}
async function startInstall(appid, name, cover) {
  await api.installSteam(appid);
  state.pendingInstalls[appid] = { name, cover, at: Date.now() };
  blip(660, .15, .05, 'triangle'); setTimeout(() => blip(990, .18, .05, 'triangle'), 100);
  toast(null, t("Steam prépare l'installation de {j}…", { j: name }), false, 'chest');
  $('#install').classList.add('hidden');
}
$('#btn-install').onclick = openInstall;
$('#install-close').onclick = () => $('#install').classList.add('hidden');
$('#install').onclick = (ev) => { if (ev.target.id === 'install') $('#install').classList.add('hidden'); };
$('#install-q').addEventListener('input', () => { clearTimeout(inst.timer); inst.timer = setTimeout(searchInstall, 450); });
$('#install-q').addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { clearTimeout(inst.timer); searchInstall(); } });
