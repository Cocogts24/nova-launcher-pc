// =====================================================================
//  Nova — accueil façon console
//  Le jeu sélectionné remplit le fond, son nom s'affiche en grand,
//  et une rangée de jeux en tuiles arrondies permet d'en choisir un autre.
// =====================================================================

// Ordre de la rangée : les derniers joués d'abord, puis les favoris, puis le reste
function shelfList() {
  let pool = games();
  if (!pool.length) pool = state.entries.filter((e) => !metaOf(e).hidden);
  return pool.sort((a, b) =>
    (metaOf(b).lastLaunch || 0) - (metaOf(a).lastLaunch || 0) ||
    (metaOf(b).fav ? 1 : 0) - (metaOf(a).fav ? 1 : 0) ||
    nameOf(a).localeCompare(nameOf(b), 'fr'));
}
pickHero = shelfList;
restartHero = function () { clearInterval(state.heroTimer); }; // pas de défilement automatique
renderRecent = function () { $('#recent-wrap').classList.add('hidden'); }; // la rangée remplace « Continuer »

// Phrase d'accueil selon le jeu
function welcomeLine(e) {
  const m = metaOf(e);
  if (m.lastLaunch && Date.now() - m.lastLaunch < 2 * 864e5) return 'Content de te revoir !';
  if (m.lastLaunch) return 'Ça fait un moment… on y retourne ?';
  if (m.fav) return 'Un de tes favoris';
  return catOf(e) === 'Jeux' ? 'Et si on essayait celui-là ?' : 'Prêt quand tu l\'es';
}

renderHero = function () {
  const list = (state.heroList = shelfList());
  const hide = !!state.q || !list.length;
  $('#hero').classList.toggle('hidden', hide);
  $('#shelf').classList.toggle('hidden', hide);
  $('#cz-bg').classList.toggle('dim', hide);
  if (hide) return;
  const e = list.find((x) => x.id === state.selId) || list[0];
  state.selId = e.id;
  paintHero(e); paintShelf(list);
};

function paintHero(e) {
  const m = metaOf(e), h = $('#hero');
  h.innerHTML = '';
  const isGameE = catOf(e) === 'Jeux';
  const info = m.launches
    ? (m.launches === 1 ? t('Dernière partie {a} · lancé 1 fois', { a: ago(m.lastLaunch) }) : t('Dernière partie {a} · lancé {n} fois', { a: ago(m.lastLaunch), n: m.launches }))
    : isGameE ? t('Pas encore lancé depuis Nova') : t(catOf(e));
  const btns = el('div', 'cz-btns');
  const play = el('button', 'cz-play');
  play.append(ico('play', null, 'fill'), document.createTextNode(t(isGameE ? 'Jouer' : 'Ouvrir')));
  play.onclick = (ev) => launch(e, play, ev);
  btns.append(play);
  if (isGameE) {
    const more = el('button', 'cz-ghost');
    more.append(ico('file-text'), document.createTextNode(t('Fiche du jeu')));
    more.onclick = () => openGame(e);
    btns.append(more);
  }
  const fav = el('button', 'cz-round' + (m.fav ? ' on' : ''));
  fav.append(ico('star', null, m.fav ? 'fill' : 'duotone'));
  fav.dataset.tip = t(m.fav ? 'Retirer des favoris' : 'Ajouter aux favoris');
  fav.onclick = () => setMeta(e, { fav: !m.fav });
  btns.append(fav);
  h.append(el('div', 'cz-kick', welcomeLine(e)), el('h2', 'cz-title', nameOf(e).replace(/[®™]/g, '')), el('p', 'cz-info', info), btns);
  h.classList.remove('swap'); void h.offsetWidth; h.classList.add('swap');
  paintBackdrop(e);
}

// Fond : l'icône du jeu en très grand et floutée, dans sa couleur, + l'icône nette qui flotte
function paintBackdrop(e) {
  const bg = $('#cz-bg');
  if (bg.dataset.id === e.id) return;
  bg.dataset.id = e.id;
  const layer = el('div', 'cz-layer');
  if (e.icon) {
    const b = new Image(); b.src = e.icon; b.className = 'cz-blur';
    const a = new Image(); a.src = e.icon; a.className = 'cz-art';
    layer.append(b, a);
  }
  bg.append(layer);
  dominant(e.icon).then((c) => {
    layer.style.setProperty('--c', c || 'var(--accent)');
    document.documentElement.style.setProperty('--sel', c || 'var(--accent)');
  });
  requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add('in')));
  [...bg.children].slice(0, -1).forEach((o) => { o.classList.remove('in'); setTimeout(() => o.remove(), 800); });
}

function paintShelf(list) {
  const s = $('#shelf'), key = list.map((e) => e.id).join('|');
  if (s.dataset.key !== key) {
    s.dataset.key = key; s.innerHTML = '';
    const row = el('div', 'cz-row');
    list.forEach((e, i) => {
      const t = el('button', 'cz-tile');
      t.dataset.id = e.id; t.style.setProperty('--i', Math.min(i, 20));
      t.append(iconNode(e), el('span', 'cz-name', nameOf(e)));
      dominant(e.icon).then((c) => c && t.style.setProperty('--c', c));
      t.onclick = () => selectGame(e);
      t.ondblclick = (ev) => launch(e, t, ev);
      t.oncontextmenu = (ev) => { ev.preventDefault(); openCtx(e, ev.clientX, ev.clientY); };
      row.append(t);
    });
    s.append(row);
  }
  s.querySelectorAll('.cz-tile').forEach((t) => t.classList.toggle('on', t.dataset.id === state.selId));
}

function selectGame(e) {
  if (state.selId === e.id) return;
  state.selId = e.id;
  blip(900, .04, .03);
  paintHero(e); paintShelf(state.heroList);
  document.querySelector(`.cz-tile[data-id="${CSS.escape(e.id)}"]`)?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
}

// Clavier : ← → pour choisir un jeu, Entrée pour le lancer
addEventListener('keydown', (ev) => {
  if (!document.body.classList.contains('entered') || state.page || state.q) return;
  if (ev.target.matches?.('input, select, textarea') || document.activeElement?.classList.contains('card')) return;
  if ([...document.querySelectorAll('.modal')].some((m) => !m.classList.contains('hidden'))) return;
  const list = state.heroList, i = list.findIndex((x) => x.id === state.selId);
  if (i < 0) return;
  if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
    ev.preventDefault();
    const n = list[i + (ev.key === 'ArrowRight' ? 1 : -1)];
    if (n) selectGame(n);
  } else if (ev.key === 'Enter') {
    ev.preventDefault();
    launch(list[i], document.querySelector('.cz-tile.on'));
  }
});

// La pastille de saison se place sous le message d'accueil
document.querySelector('.top').after($('#season-banner'));

// En descendant vers la grille, le fond du jeu s'efface
$('#main').addEventListener('scroll', (ev) => {
  $('#cz-bg').style.opacity = Math.max(0, 1 - ev.target.scrollTop / 420);
}, { passive: true });
