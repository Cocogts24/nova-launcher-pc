// Nova Launcher — thèmes de saison et de fêtes (choisis automatiquement selon la date)

function easter(y) { // dimanche de Pâques (algorithme grégorien)
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  return new Date(y, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1);
}
const md = (d) => (d.getMonth() + 1) * 100 + d.getDate(); // ex. 10 déc. -> 1210

const SEASONS = {
  // ---- Fêtes ----
  noel: {
    name: 'Noël', icon: 'tree-evergreen', accents: ['#ef4444', '#22c55e'], fx: 'snow', deco: ['tree-evergreen', 'present', 'snowman'],
    title: 'Joyeux Noël, joueur !', sub: 'Event saisonnier en cours : loot de Noël tous les jours. Ho ho ho, GG.',
    tagline: 'Joyeuses fêtes. Tous tes jeux sous le sapin.',
    mission: { key: 'xmas', icon: 'gift', title: 'Cadeau de Noël', desc: 'Ouvre ton cadeau : lance un jeu aujourd\'hui', pts: 40 },
    when: (d) => md(d) >= 1201 && md(d) <= 1226,
  },
  nouvelan: {
    name: 'Nouvel An', icon: 'champagne', accents: ['#facc15', '#a855f7'], fx: 'fireworks', deco: ['champagne', 'confetti', 'sparkle'],
    title: 'Bonne année !', sub: 'Nouvelle année, nouvelles parties.',
    tagline: 'Bonne année ! Que tes parties soient légendaires.',
    mission: { key: 'ny', icon: 'champagne', title: 'Résolution du joueur', desc: 'Joue à 2 jeux différents aujourd\'hui', pts: 50, need: 2 },
    when: (d) => md(d) >= 1227 || md(d) <= 106,
  },
  valentin: {
    name: 'Saint-Valentin', icon: 'heart', accents: ['#ec4899', '#f43f5e'], fx: 'hearts', deco: ['heart', 'hand-heart', 'envelope-simple-open'],
    title: 'Joyeuse Saint-Valentin', sub: 'Montre un peu d\'amour à ton jeu préféré : mets-le en favori.',
    tagline: 'Ton vrai amour ? Tes jeux.',
    mission: { key: 'love', icon: 'heart', title: 'Coup de foudre', desc: 'Lance ton jeu favori aujourd\'hui', pts: 40, favOnly: true },
    when: (d) => md(d) >= 207 && md(d) <= 215,
  },
  paques: {
    name: 'Pâques', icon: 'rabbit', accents: ['#a78bfa', '#34d399'], fx: 'eggs', deco: ['egg', 'rabbit', 'flower-tulip'],
    title: 'Joyeuses Pâques !', sub: 'Des œufs sont cachés partout… à toi de jouer !',
    tagline: 'Chasse aux œufs… et aux victoires.',
    mission: { key: 'egg', icon: 'egg-crack', title: 'Chasse aux œufs', desc: 'Lance un jeu aujourd\'hui pour trouver l\'œuf', pts: 40 },
    when: (d) => { const e = easter(d.getFullYear()), diff = (d - e) / 864e5; return diff >= -7 && diff <= 1.99; },
  },
  quatorze: {
    name: '14 Juillet', icon: 'flag-banner', accents: ['#3b82f6', '#ef4444'], fx: 'fireworks', deco: ['flag-banner', 'confetti', 'sparkle'],
    title: 'Bonne fête nationale !', sub: 'Feu d\'artifice sur Nova ce soir.',
    tagline: 'Bleu, blanc, rouge… et GG.',
    mission: { key: 'fr', icon: 'confetti', title: 'Feu d\'artifice', desc: 'Lance un jeu aujourd\'hui', pts: 40 },
    when: (d) => md(d) >= 713 && md(d) <= 714,
  },
  halloween: {
    name: 'Halloween', icon: 'pumpkin-lantern', accents: ['#f97316', '#a855f7'], fx: 'ghosts', deco: ['pumpkin-lantern', 'bat', 'spider-web'],
    title: 'Joyeux Halloween…', sub: 'Les fantômes ont envahi Nova, et les Boos se cachent quand tu les regardes.',
    tagline: 'Des bonbons ou des parties ?',
    mission: { key: 'boo', icon: 'skull', title: 'Des bonbons ou une partie', desc: 'Joue au jeu tiré par la roue', pts: 50, roulette: true },
    when: (d) => md(d) >= 1020 && md(d) <= 1101,
  },
  // ---- Saisons ----
  hiver: { name: 'Hiver', icon: 'snowflake', accents: ['#38bdf8', '#818cf8'], fx: 'snow', deco: ['snowflake', 'cloud-snow'], title: 'Ambiance hiver', sub: 'Winter is coming… reste au chaud, lance une partie.', tagline: 'Il fait froid dehors. Reste au chaud, joue.', when: (d) => md(d) >= 1221 || md(d) <= 319 },
  printemps: { name: 'Printemps', icon: 'flower', accents: ['#f472b6', '#4ade80'], fx: 'petals', deco: ['flower', 'butterfly', 'flower-tulip'], title: 'Le printemps est là', sub: 'Nouvelle saison, nouveau battle pass… mais gratuit. Et la vie trouve toujours un chemin.', tagline: 'Le printemps de tes parties.', when: (d) => md(d) >= 320 && md(d) <= 620 },
  ete: { name: 'Été', icon: 'sun', accents: ['#f59e0b', '#06b6d4'], fx: 'sun', deco: ['sun', 'tree-palm', 'beach-ball'], title: 'C\'est l\'été !', sub: 'Vacances = mode Marathon. N\'oublie pas la crème solaire, Mario.', tagline: 'Vacances = parties illimitées.', when: (d) => md(d) >= 621 && md(d) <= 921 },
  automne: { name: 'Automne', icon: 'leaf', accents: ['#ea580c', '#ca8a04'], fx: 'leaves', deco: ['leaf', 'campfire'], title: 'Douce saison d\'automne', sub: 'Les feuilles tombent comme des PNJ en mode difficile.', tagline: 'Les feuilles tombent. Pas ton rang.', when: (d) => md(d) >= 922 && md(d) <= 1220 },
};
const EVENT_ORDER = ['noel', 'nouvelan', 'valentin', 'paques', 'quatorze', 'halloween', 'hiver', 'printemps', 'ete', 'automne'];

let currentSeason = null;
function pickSeason(d = new Date()) {
  const pref = state.settings.season || 'auto';
  if (pref === 'off') return null;
  if (pref !== 'auto' && SEASONS[pref]) return { id: pref, ...SEASONS[pref] };
  const id = EVENT_ORDER.find((k) => SEASONS[k].when(d));
  return id ? { id, ...SEASONS[id] } : null;
}

function applySeason() {
  currentSeason = pickSeason();
  document.body.className = document.body.className.replace(/\bseason-\S+/g, '').trim();
  const banner = $('#season-banner');
  if (!currentSeason) { banner.classList.add('hidden'); seasonFx.set(null); return; }
  const S = currentSeason;
  document.body.classList.add('season-' + S.id);
  document.documentElement.style.setProperty('--accent', S.accents[0]);
  document.documentElement.style.setProperty('--accent2', S.accents[1]);
  document.documentElement.style.setProperty('--season-icon', iconUrl(S.icon));
  document.documentElement.style.setProperty('--season-icon-2', iconUrl(S.deco[1] || S.icon));
  // bannière d'accueil
  banner.innerHTML = '';
  const deco = el('div', 'sb-deco'); S.deco.forEach((x, i) => { const s = ico(x, 'sb-ico'); s.style.animationDelay = i * .4 + 's'; deco.append(s); });
  const tx = el('div', 'sb-txt'); tx.append(el('small', null, S.name), el('b', null, S.title), el('span', null, S.sub));
  banner.append(deco, tx);
  banner.classList.remove('hidden');
  $('.splash-tag').textContent = t(S.tagline);
  seasonFx.set(S.fx);
}

// ---------- Mission spéciale de l'événement (ajoutée aux missions du jour) ----------
function seasonMission() {
  const S = currentSeason; if (!S?.mission) return null;
  const x = S.mission, d = todayKey(), id = `season:${S.id}:${d}`;
  const played = games().filter((e) => (metaOf(e).days || {})[d]);
  let cur = played.length, max = x.need || 1;
  if (x.favOnly) cur = played.filter((e) => metaOf(e).fav).length;
  if (x.roulette) cur = (prog().rouletteDays || {})[d] ? 1 : 0;
  return { ...x, title: `${x.title} (${S.name})`, id, kind: 'auto', special: true, cur: Math.min(cur, max), max, state: prog().claimed[id] ? 'done' : cur >= max ? 'claim' : 'todo' };
}

// ---------- Particules de saison : dessinées avec les tracés des icônes Phosphor ----------
const seasonFx = (() => {
  const cv = el('canvas'); cv.id = 'season-fx'; document.body.insertBefore(cv, document.querySelector('.grain'));
  const x = cv.getContext('2d'); let W, H, kind = null, parts = [], bursts = [], mouse = { x: -999, y: -999 }, raf;
  // icônes et couleurs de chaque ambiance
  const FX = {
    snow:   { icons: ['snowflake'], cols: ['#ffffff', '#e0f2fe', '#bae6fd'], n: 70, size: [8, 22], vy: [.4, 1.3], alpha: .8, dots: 90 },
    leaves: { icons: ['leaf'], cols: ['#ea580c', '#c2410c', '#ca8a04', '#a16207', '#dc2626'], n: 34, size: [14, 28], vy: [.5, 1.3], alpha: .8 },
    petals: { icons: ['flower', 'flower-lotus', 'butterfly'], cols: ['#f9a8d4', '#f472b6', '#fbcfe8', '#c4b5fd'], n: 30, size: [12, 26], vy: [.4, 1], alpha: .75 },
    hearts: { icons: ['heart', 'heart-straight'], cols: ['#f472b6', '#ec4899', '#f43f5e', '#fda4af'], n: 30, size: [12, 26], vy: [.4, 1], alpha: .75 },
    eggs:   { icons: ['egg', 'flower-tulip'], cols: ['#c4b5fd', '#86efac', '#fde68a', '#f9a8d4', '#7dd3fc'], n: 26, size: [14, 26], vy: [.4, 1], alpha: .8 },
    ghosts: { icons: ['ghost', 'ghost', 'skull'], cols: ['#ffffff', '#e9d5ff', '#fed7aa'], n: 22, size: [16, 34], vy: [-.7, -.25], alpha: .35, up: true },
    sun:    { icons: ['sparkle', 'star-four'], cols: ['#fde68a', '#fbbf24', '#ffffff'], n: 26, size: [8, 18], vy: [-.5, -.15], alpha: .5, up: true, twinkle: true },
    fireworks: { icons: ['star-four'], cols: ['#fde68a'], n: 0, size: [6, 12], vy: [0, 0], alpha: .5 },
  };
  const rnd = (a, b) => a + Math.random() * (b - a), pick = (l) => l[Math.floor(Math.random() * l.length)];
  function resize() { const dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; x.setTransform(dpr, 0, 0, dpr, 0, 0); }
  addEventListener('resize', resize); resize();
  addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
  function spawn(c, edge, dot) {
    const p = { x: Math.random() * W, y: edge ? (c.up ? H + 30 : -30) : Math.random() * H, rot: Math.random() * 6, vr: (Math.random() - .5) * .025, ph: Math.random() * 6 };
    p.dot = dot; p.size = dot ? rnd(1, 3) : rnd(...c.size); p.vy = dot ? rnd(.5, 1.4) : rnd(...c.vy); p.icon = pick(c.icons); p.col = pick(c.cols);
    return p;
  }
  function set(k) {
    kind = k; parts = []; bursts = []; cancelAnimationFrame(raf);
    if (!k) { x.clearRect(0, 0, W, H); return; }
    const c = FX[k];
    for (let i = 0; i < c.n; i++) parts.push(spawn(c, false, false));
    for (let i = 0; i < (c.dots || 0); i++) parts.push(spawn(c, false, true));
    loop();
  }
  function firework() {
    const cx = W * (.15 + Math.random() * .7), cy = H * (.12 + Math.random() * .35), hue = Math.floor(Math.random() * 360), sparks = [];
    for (let i = 0; i < 70; i++) { const a = Math.random() * Math.PI * 2, v = 1 + Math.random() * 3.5; sparks.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1 }); }
    bursts.push({ hue, sparks });
  }
  function drawIcon(name, px, py, size, rot, col, alpha) {
    x.save(); x.translate(px, py); x.rotate(rot); x.scale(size / 256, size / 256); x.translate(-128, -128);
    x.globalAlpha = alpha; x.fillStyle = col;
    for (const p of iconPaths(name)) x.fill(p);
    x.restore();
  }
  function loop() {
    x.clearRect(0, 0, W, H);
    const c = FX[kind];
    if (kind === 'fireworks') {
      if (Math.random() < .025 && bursts.length < 4) firework();
      bursts.forEach((b) => b.sparks.forEach((s) => {
        s.x += s.vx; s.y += s.vy; s.vy += .035; s.vx *= .985; s.life -= .012;
        if (s.life > 0) { x.globalAlpha = 1; x.fillStyle = `hsla(${b.hue},100%,65%,${s.life})`; x.beginPath(); x.arc(s.x, s.y, 1.8, 0, 6.283); x.fill(); }
      }));
      bursts = bursts.filter((b) => b.sparks.some((s) => s.life > 0));
    }
    for (const p of parts) {
      p.ph += .02; p.rot += p.vr;
      const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
      if (d2 < 120 * 120) { const f = (1 - Math.sqrt(d2) / 120) * 1.5; p.x += (dx / 120) * f; p.y += (dy / 120) * f; } // la souris repousse les particules
      p.x += Math.sin(p.ph) * (p.dot ? .4 : .7); p.y += p.vy;
      if (p.y > H + 40 || p.y < -40 || p.x < -40 || p.x > W + 40) Object.assign(p, spawn(c, true, p.dot));
      if (p.dot) { x.globalAlpha = .5 + p.size / 6; x.fillStyle = '#fff'; x.beginPath(); x.arc(p.x, p.y, p.size, 0, 6.283); x.fill(); continue; }
      const a = c.twinkle ? c.alpha * (.5 + Math.sin(p.ph * 3) * .5) : c.alpha;
      drawIcon(p.icon, p.x, p.y, p.size, c.up ? Math.sin(p.ph) * .2 : p.rot, p.col, a);
    }
    x.globalAlpha = 1;
    raf = requestAnimationFrame(loop);
  }
  return { set };
})();

// ---------- Réglage : choisir son thème ----------
(() => {
  const sel = $('#opt-season');
  [['auto', 'Automatique (selon la date)'], ['off', 'Désactivé'], ...EVENT_ORDER.map((k) => [k, SEASONS[k].name])]
    .forEach(([v, t]) => { const o = el('option', null, t); o.value = v; sel.append(o); });
  sel.onchange = async () => { await setSetting({ season: sel.value }); render(); toast(null, currentSeason ? t('Thème {n} activé', { n: t(currentSeason.name) }) : 'Thème de saison désactivé', false, currentSeason ? currentSeason.icon : 'check-circle'); };
  const _open = $('#btn-settings').onclick;
  $('#btn-settings').onclick = async () => { await _open(); sel.value = state.settings.season || 'auto'; };
})();
