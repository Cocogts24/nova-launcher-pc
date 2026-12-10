// Nova Launcher — barre d'icônes des jeux + page de jeu (style launcher de jeux)

state.page = null; // id du jeu affiché, ou null = accueil

// ---------- Barre d'icônes ----------
function railGames() {
  return games().sort((a, b) =>
    (metaOf(b).fav ? 1 : 0) - (metaOf(a).fav ? 1 : 0) ||
    (metaOf(b).lastLaunch || 0) - (metaOf(a).lastLaunch || 0) ||
    nameOf(a).localeCompare(nameOf(b), 'fr'));
}
function renderRail() {
  const box = $('#rail-games'); box.innerHTML = '';
  railGames().forEach((e, i) => {
    const b = el('button', 'rail-game' + (state.page === e.id ? ' on' : ''));
    b.dataset.tip = nameOf(e); b.style.animationDelay = i * 40 + 'ms';
    b.append(iconNode(e));
    dominant(e.icon).then((col) => col && b.style.setProperty('--c', col));
    b.onclick = () => openGame(e);
    b.oncontextmenu = (ev) => { ev.preventDefault(); openCtx(e, ev.clientX, ev.clientY); };
    box.append(b);
  });
  $('#rail-home').classList.toggle('on', !state.page);
}

// ---------- Navigation ----------
function openGame(e) {
  state.page = e.id;
  const gp = $('#gamepage');
  gp.classList.remove('hidden', 'enter'); void gp.offsetWidth; gp.classList.add('enter');
  renderGamePage(); renderRail(); blip(620, .08, .04, 'triangle');
}
function goHome() {
  if (!state.page) return;
  state.page = null; $('#gamepage').classList.add('hidden'); renderRail();
}
$('#rail-home').onclick = goHome;
$('#q').addEventListener('focus', goHome);
addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && state.page && [...document.querySelectorAll('.modal')].every((m) => m.classList.contains('hidden'))) goHome();
});

// ---------- Page d'un jeu ----------
function renderGamePage() {
  const gp = $('#gamepage');
  const e = state.entries.find((x) => x.id === state.page);
  if (!e) { goHome(); return; }
  const m = metaOf(e);
  const nDays = Object.keys(m.days || {}).length;
  const scroll = gp.querySelector('.gp-scroll')?.scrollTop || 0;
  gp.innerHTML = '';

  // Visuel de fond : l'icône du jeu en grand, floutée, + couleur dominante
  const bg = el('div', 'gp-bg');
  if (e.icon) {
    const blur = new Image(); blur.src = e.icon; blur.className = 'gp-blur';
    const art = new Image(); art.src = e.icon; art.className = 'gp-art';
    bg.append(blur, art);
  }
  bg.append(el('div', 'gp-shade'), el('div', 'gp-stripes'));

  const sc = el('div', 'gp-scroll');
  const head = el('div', 'gp-head');
  const logo = el('div', 'gp-logo'); logo.append(iconNode(e));
  const ht = el('div', 'gp-head-txt');
  const kick = el('div', 'gp-kicker', catOf(e).toUpperCase()); if (m.fav) kick.append(elI('span', 'gp-fav', 'star', 'FAVORI', 'fill'));
  ht.append(kick, el('h1', 'gp-title', nameOf(e).replace(/[®™]/g, '')));
  const chips = el('div', 'gp-chips');
  [['rocket-launch', t(plural(m.launches || 0) ? '{n} lancements' : '{n} lancement', { n: m.launches || 0 })], ['clock', m.lastLaunch ? t('Dernière partie {a}', { a: ago(m.lastLaunch) }) : t('Jamais lancé depuis Nova')],
   ['calendar-dots', t(plural(nDays) ? '{n} jours joués' : '{n} jour joué', { n: nDays })],
   ...(m.playtime > 0 ? [['hourglass', t('{d} de jeu', { d: formatDuration(m.playtime) })]] : []),
   ...(m.lastSession ? [['stopwatch', t('dernière partie : {d}', { d: formatDuration(m.lastSession.seconds) })]] : [])]
    .forEach(([i, t]) => chips.append(elI('span', null, i, t)));
  ht.append(chips);
  head.append(logo, ht);

  sc.append(head);

  // Barre du bas avec le gros bouton JOUER
  const bar = el('div', 'gp-bar');
  const left = el('div', 'gp-bar-left');
  const fav = el('button', 'gp-icon-btn' + (m.fav ? ' on' : '')); fav.append(ico('star', null, m.fav ? 'fill' : 'duotone')); fav.dataset.tip = t(m.fav ? 'Retirer des favoris' : 'Ajouter aux favoris');
  fav.onclick = () => setMeta(e, { fav: !m.fav });
  const dir = el('button', 'gp-icon-btn'); dir.append(ico('folder-open')); dir.dataset.tip = t("Ouvrir l'emplacement"); dir.onclick = () => api.reveal(e.path);
  left.append(fav);
  if (e.store?.kind !== 'msstore') left.append(dir); // le dossier WindowsApps est fermé à l'Explorateur
  const status = el('div', 'gp-status');
  const live = state.live && state.live.id === e.id ? state.live : null;
  if (live) status.append(el('small', null, 'En jeu'), el('b', null, formatDuration(live.seconds)));
  else status.append(el('small', null, 'Prêt quand tu l\'es'), el('b', null, m.lastLaunch ? `On reprend là où tu t'étais arrêté ?` : `Première partie depuis Nova !`));
  const play = el('button', 'gp-play');
  play.innerHTML = `<span>${t('JOUER')}</span>`;
  play.onclick = (ev) => launch(e, play, ev);
  bar.append(left, status, play);

  gp.append(bg, sc, bar);
  sc.scrollTop = scroll;
  dominant(e.icon).then((c) => gp.style.setProperty('--c', c || 'var(--accent)'));
}

// Rafraîchir la page de jeu après un lancement
const _refreshMissionsUI = refreshMissionsUI;
refreshMissionsUI = function () { _refreshMissionsUI(); renderRail(); if (state.page) renderGamePage(); };
