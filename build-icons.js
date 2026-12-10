// Génère src/icons.js et src/fonts.css
//  - icônes de jeu : game-icons.net (Lorc, Delapouite & contributeurs) — licence CC BY 3.0
//  - petites icônes d'interface : Phosphor Icons — licence MIT
//  - polices : Teko, Chakra Petch, Press Start 2P (Google Fonts via Fontsource) — licence OFL
// Usage : node build-icons.js
const fs = require('fs');
const path = require('path');
const nm = (...p) => path.join(__dirname, 'node_modules', ...p);

// Icônes Phosphor gardées pour les petits contrôles de fenêtre
const PH = ['minus', 'square', 'x', 'magnifying-glass', 'list', 'squares-four', 'eye', 'eye-slash', 'plus', 'arrow-clockwise', 'arrow-right', 'shuffle', 'code', 'sun-horizon', 'cloud-snow', 'star'];

// Ancien nom -> icône game-icons.net
const ALIAS = {
  'game-controller': 'gamepad', 'rocket-launch': 'rocket', globe: 'globe', 'chat-circle': 'chat-bubble', palette: 'palette',
  'music-notes': 'musical-notes', 'file-text': 'scroll-unfurled', wrench: 'auto-repair', package: 'cardboard-box', tag: 'price-tag',
  sparkle: 'sparkles', gift: 'open-treasure-chest', target: 'bullseye', 'pencil-simple': 'quill-ink', 'folder-open': 'open-folder',
  lock: 'padlock', moon: 'moon', 'moon-stars': 'night-sky', sun: 'sun', fire: 'flame', crown: 'crown', 'dice-five': 'rolling-dices',
  trophy: 'trophy-cup', plant: 'sprout', compass: 'compass', shield: 'shield', 'star-four': 'star-swirl', 'calendar-dots': 'calendar',
  'clock-counter-clockwise': 'hourglass', check: 'check-mark', 'check-circle': 'check-mark', lightbulb: 'light-bulb',
  'chart-line-up': 'progression', clock: 'stopwatch', house: 'house', question: 'help', 'gear-six': 'cog', medal: 'ribbon-medal',
  play: 'play-button', trash: 'trash-can',
  'tree-evergreen': 'pine-tree', snowflake: 'snowflake-1', bell: 'ringing-bell', champagne: 'champagne-cork', confetti: 'firework-rocket',
  heart: 'hearts', 'heart-straight': 'heart-wings', 'envelope-simple-open': 'love-letter', 'hand-heart': 'heart-bottle', egg: 'easter-egg',
  'egg-crack': 'easter-egg', rabbit: 'rabbit', 'flower-tulip': 'flowers', 'flag-banner': 'flying-flag', ghost: 'ghost',
  skull: 'skull-crossed-bones', flower: 'lotus-flower', butterfly: 'butterfly', 'flower-lotus': 'twirly-flower', 'tree-palm': 'palm-tree',
  'beach-ball': 'beach-ball', leaf: 'oak-leaf', campfire: 'campfire',
};
// Icônes de jeu utilisées directement
const GI = [...new Set([...Object.values(ALIAS),
  'pumpkin-lantern', 'bat', 'spider-web', 'snowman', 'present', 'candy-canes', 'maple-leaf', 'sunflower', 'floating-ghost',
  'crossed-swords', 'laurels-trophy', 'star-medal', 'sword-brandish', 'health-potion', 'coins', 'two-coins', 'gem-pendant', 'joystick',
  'console-controller', 'retro-controller', 'game-console', 'alien-skull', 'mushroom-gills', 'checkered-flag', 'podium-winner',
  'achievement', 'upgrade', 'save', 'power-button', 'ticket', 'round-star', 'dice-twenty-faces-twenty', 'treasure-map', 'chest',
  'crystal-ball', 'heart-plus', 'lightning-bow', 'warp-pipe', 'spell-book', 'dragon-head', 'castle', 'sands-of-time', 'firework-rocket',
  'boss-key', 'spiky-explosion', 'skull-crossed-bones', 'swords-emblem', 'battle-gear', 'level-end-flag', 'speedometer', 'person', 'barbute', 'scroll-quill',
])];

const ph = {};
const inner = (f) => fs.readFileSync(f, 'utf8').replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').trim();
for (const n of PH) {
  const d = nm('@phosphor-icons', 'core', 'assets', 'duotone', `${n}-duotone.svg`), f = nm('@phosphor-icons', 'core', 'assets', 'fill', `${n}-fill.svg`);
  ph[n] = { d: inner(d), f: inner(f) };
}
const set = JSON.parse(fs.readFileSync(nm('@iconify-json', 'game-icons', 'icons.json'), 'utf8'));
const gi = {};
for (const n of GI) {
  const i = set.icons[n] || set.icons[set.aliases?.[n]?.parent];
  if (!i) throw new Error('Icône game-icons introuvable : ' + n);
  gi[n] = i.body.replace(/ fill="currentColor"/g, '');
}

const js = `// Icônes : game-icons.net (Lorc, Delapouite & contributeurs, licence CC BY 3.0)
//          et Phosphor Icons (licence MIT) pour les petits contrôles.
// Fichier généré par build-icons.js : ne pas modifier à la main.
const PH_ICONS = ${JSON.stringify(ph)};
const GI_ICONS = ${JSON.stringify(gi)};
const ICON_ALIAS = ${JSON.stringify(ALIAS)};
function _icon(name) {
  const g = GI_ICONS[ICON_ALIAS[name] || name];
  if (g) return { vb: 512, d: g, f: g };
  const p = PH_ICONS[name];
  return p ? { vb: 256, d: p.d, f: p.f } : null;
}
// Crée une icône : ico('trophy') ou ico('star', 'classe', 'fill')
function ico(name, cls, weight = 'duotone') {
  const s = document.createElement('span');
  s.className = 'ph' + (cls ? ' ' + cls : '');
  const i = _icon(name);
  s.innerHTML = i ? '<svg viewBox="0 0 ' + i.vb + ' ' + i.vb + '" fill="currentColor" aria-hidden="true">' + (weight === 'fill' ? i.f : i.d) + '</svg>' : '';
  return s;
}
function elI(tag, cls, name, text, weight) {
  const n = document.createElement(tag); if (cls) n.className = cls;
  n.append(ico(name, null, weight));
  if (text != null) { const t = document.createElement('span'); t.textContent = text; n.append(t); }
  return n;
}
// Tracés pour dessiner une icône sur un canvas (ramenés à un carré de 256)
const _paths = new Map();
function iconPaths(name) {
  if (!_paths.has(name)) {
    const i = _icon(name), k = i ? 256 / i.vb : 1, m = new DOMMatrix().scale(k, k);
    _paths.set(name, [...((i && i.f) || '').matchAll(/ d="([^"]+)"/g)].map((x) => { const p = new Path2D(); p.addPath(new Path2D(x[1]), m); return p; }));
  }
  return _paths.get(name);
}
function iconUrl(name, weight = 'fill') {
  const i = _icon(name); if (!i) return 'none';
  return 'url("data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + i.vb + ' ' + i.vb + '" fill="black">' + (weight === 'fill' ? i.f : i.d) + '</svg>') + '")';
}
function hydrateIcons(root = document) {
  root.querySelectorAll('[data-ico]').forEach((n) => { if (!n.querySelector(':scope > .ph')) n.prepend(ico(n.dataset.ico, null, n.dataset.icoWeight)); });
}
`;
fs.writeFileSync(path.join(__dirname, 'src', 'icons.js'), js);

// Polices copiées dans src/fonts
const fdir = path.join(__dirname, 'src', 'fonts'); fs.mkdirSync(fdir, { recursive: true });
const FONTS = [['Teko', 'teko', [400, 500, 600, 700]], ['Chakra Petch', 'chakra-petch', [400, 500, 600, 700]], ['Press Start 2P', 'press-start-2p', [400]]];
let css = '/* Polices libres (SIL Open Font License) : Teko, Chakra Petch, Press Start 2P */\n';
for (const [fam, id, ws] of FONTS) for (const w of ws) {
  const f = `${id}-latin-${w}-normal.woff2`;
  fs.copyFileSync(nm('@fontsource', id, 'files', f), path.join(fdir, f));
  css += `@font-face { font-family: "${fam}"; font-weight: ${w}; font-style: normal; font-display: block; src: url("fonts/${f}") format("woff2"); }\n`;
}
fs.writeFileSync(path.join(__dirname, 'src', 'fonts.css'), css);
console.log(`icons.js : ${Object.keys(gi).length} icônes de jeu + ${PH.length} Phosphor, ${Math.round(js.length / 1024)} Ko ; ${FONTS.length} polices`);
