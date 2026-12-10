// Nova Launcher — écran titre « PRESS START » et scènes d'entrée (clins d'œil au cinéma)
// Tout est dessiné ici, au canvas : aucune image de film n'est utilisée.

// ---------- Petit moteur de sons (oscillateurs) ----------
const sfx = (() => {
  let ac = null;
  const ctx = () => (ac ||= new (window.AudioContext || window.webkitAudioContext)());
  const on = () => state.settings?.sound !== false;
  function sweep(f0, f1, dur, type = 'sawtooth', vol = .05, delay = 0) {
    if (!on()) return;
    const a = ctx(), t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + .05);
  }
  function noise(dur, vol = .08, delay = 0, freq = 800) {
    if (!on()) return;
    const a = ctx(), t = a.currentTime + delay, n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    src.buffer = buf; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol;
    src.connect(f).connect(g).connect(a.destination); src.start(t);
  }
  return { sweep, noise };
})();

const ease = (p) => p * p * (3 - 2 * p);
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const seg = (p, a, b) => clamp01((p - a) / (b - a)); // progression locale entre a et b

// ---------- Les scènes ----------
const INTRO_SCENES = {
  // 1. Cockpit qui passe en vitesse lumière
  vaisseau: {
    name: 'Vaisseau : saut en vitesse lumière', dur: 3400,
    quote: 'Que la Force soit avec toi.', ref: 'Star Wars (1977) · à bord du Faucon Millenium',
    init(W, H) { this.stars = Array.from({ length: 420 }, () => this.star(true)); },
    star(any) { return { x: (Math.random() * 2 - 1), y: (Math.random() * 2 - 1), z: any ? Math.random() * .9 + .1 : 1 }; },
    sound() { sfx.sweep(60, 420, 2.4, 'sawtooth', .035, .5); sfx.sweep(90, 700, 2.2, 'square', .015, .8); sfx.noise(1.2, .12, 2.6, 2500); },
    draw(x, W, H, p) {
      const cx = W / 2, cy = H * .46, k = Math.max(W, H) * .5;
      const speed = p < .3 ? .004 : .004 + Math.pow(seg(p, .3, .85), 3) * .09;
      const trail = p < .3 ? 1 : 1 + seg(p, .3, .85) * 26;
      x.fillStyle = '#02030a'; x.fillRect(0, 0, W, H);
      for (const s of this.stars) {
        s.z -= speed; if (s.z <= .02) Object.assign(s, this.star(false));
        const sx = cx + (s.x / s.z) * k, sy = cy + (s.y / s.z) * k;
        const z2 = Math.min(1.2, s.z + speed * trail), tx = cx + (s.x / z2) * k, ty = cy + (s.y / z2) * k;
        const b = clamp01(1.2 - s.z);
        x.strokeStyle = `rgba(${200 + b * 55},${215 + b * 40},255,${.35 + b * .65})`; x.lineWidth = 1 + b * 1.6;
        x.beginPath(); x.moveTo(tx, ty); x.lineTo(sx + .5, sy + .5); x.stroke();
      }
      // le cockpit : un pare-brise découpé par des montants
      x.fillStyle = '#0b0c10';
      x.beginPath(); x.rect(0, 0, W, H);
      x.moveTo(W * .08, H * .78); x.lineTo(W * .2, H * .14); x.lineTo(W * .8, H * .14); x.lineTo(W * .92, H * .78); x.closePath();
      x.fill('evenodd');
      x.strokeStyle = '#0b0c10'; x.lineWidth = 16;
      for (const [a, b] of [[[cx, H * .14], [cx - W * .07, H * .78]], [[cx, H * .14], [cx + W * .07, H * .78]], [[W * .2, H * .14], [W * .36, H * .78]], [[W * .8, H * .14], [W * .64, H * .78]]]) {
        x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke();
      }
      // tableau de bord
      x.fillStyle = '#15161c'; x.fillRect(0, H * .78, W, H * .22);
      for (let i = 0; i < 14; i++) {
        const on = Math.floor(p * 30 + i * 7) % 3 !== 0;
        x.fillStyle = on ? ['#ff4f4f', '#ffc531', '#3ddc84', '#4da3ff'][i % 4] : '#2a2c37';
        x.fillRect(W * .12 + i * W * .055, H * .805, W * .03, 8);
      }
      if (p > .82) { x.fillStyle = `rgba(235,245,255,${seg(p, .82, 1)})`; x.fillRect(0, 0, W, H); }
    },
  },

  // 2. Les portes battantes d'un saloon
  saloon: {
    name: 'Saloon : portes battantes', dur: 3600,
    quote: 'Tu vois, le monde se divise en deux catégories…', ref: 'Le Bon, la Brute et le Truand (1966)',
    init() {},
    sound() {
      sfx.sweep(420, 260, .5, 'sawtooth', .025, .7); sfx.sweep(380, 220, .45, 'sawtooth', .02, 1.25); // grincement
      [0, .18, .36].forEach((d) => sfx.sweep(1400, 900, .25, 'triangle', .02, 2.2 + d)); // éperons
    },
    door(x, hx, top, w, h, open, side) {
      // une porte vue en perspective : sa largeur visible diminue quand elle s'ouvre
      const vis = Math.cos(open * Math.PI * .45) * w, grow = Math.sin(open * Math.PI * .45) * h * .08;
      const ex = hx + side * vis;
      x.fillStyle = '#7a4a24'; x.strokeStyle = '#2b170a'; x.lineWidth = 4;
      x.beginPath(); x.moveTo(hx, top); x.lineTo(ex, top - grow); x.lineTo(ex, top + h + grow); x.lineTo(hx, top + h); x.closePath(); x.fill(); x.stroke();
      // lattes
      x.strokeStyle = 'rgba(43,23,10,.7)'; x.lineWidth = 3;
      for (let i = 1; i < 9; i++) {
        const f = i / 9, y1 = top + h * .12 + f * h * .5;
        x.beginPath(); x.moveTo(hx + side * vis * .12, y1); x.lineTo(hx + side * vis * .88, y1 - grow * (1 - f) * .3); x.stroke();
      }
      x.fillStyle = '#9a6233'; x.fillRect(Math.min(hx, ex) + Math.abs(vis) * .1, top + h * .72, Math.abs(vis) * .8, h * .14);
    },
    draw(x, W, H, p) {
      const zoom = 1 + ease(seg(p, .55, 1)) * 1.6, cx = W / 2, cy = H / 2;
      x.save(); x.translate(cx, cy); x.scale(zoom, zoom); x.translate(-cx, -cy);
      // l'intérieur, vu à travers les portes : lumière chaude
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3b1d0c'); g.addColorStop(.6, '#a8562a'); g.addColorStop(1, '#2a1408');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.fillStyle = 'rgba(255,200,120,.25)'; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(W * (.2 + i * .15), H * .25, 18, 0, 6.28); x.fill(); }
      x.fillStyle = '#2a1408'; x.fillRect(W * .25, H * .62, W * .5, H * .08); // le comptoir
      // façade du saloon
      x.fillStyle = '#4a2c16'; x.beginPath(); x.rect(0, 0, W, H); x.rect(cx - W * .19, H * .3, W * .38, H * .7); x.fill('evenodd');
      x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 2;
      for (let y = 0; y < H; y += 26) { x.beginPath(); x.moveTo(0, y); x.lineTo(cx - W * .19, y); x.moveTo(cx + W * .19, y); x.lineTo(W, y); x.stroke(); }
      // enseigne
      x.fillStyle = '#2b170a'; x.fillRect(cx - 190, H * .1, 380, 86); x.fillStyle = '#e9c48a'; x.fillRect(cx - 182, H * .1 + 8, 364, 70);
      x.fillStyle = '#2b170a'; x.font = '600 66px Teko, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('SALOON NOVA', cx, H * .1 + 47);
      // portes : immobiles, puis poussées, puis elles rebondissent
      const t = seg(p, .22, 1), open = t <= 0 ? 0 : Math.min(1, t * 3) * (1 - .35 * Math.sin(t * 14) * Math.exp(-t * 4));
      const top = H * .42, h = H * .36, w = W * .19;
      this.door(x, cx - w, top, w, h, open, 1);
      this.door(x, cx + w, top, w, h, open, -1);
      x.restore();
      // virevoltant qui traverse
      const bx = -80 + seg(p, 0, .7) * (W + 160), by = H * .9 - Math.abs(Math.sin(p * 18)) * 30;
      x.save(); x.translate(bx, by); x.rotate(p * 20); x.strokeStyle = '#8a6a3a'; x.lineWidth = 3;
      for (let i = 0; i < 7; i++) { x.beginPath(); x.ellipse(0, 0, 32, 16 + i * 2, i, 0, 6.28); x.stroke(); }
      x.restore();
      if (p > .85) { x.fillStyle = `rgba(255,230,190,${seg(p, .85, 1)})`; x.fillRect(0, 0, W, H); }
    },
  },

  // 3. La pluie de code vert
  matrix: {
    name: 'Pluie de code : suis le lapin blanc', dur: 3600,
    quote: 'Suis le lapin blanc.', ref: 'Matrix (1999)',
    init(W) { this.cols = Array.from({ length: Math.ceil(W / 18) }, () => ({ y: -Math.random() * 40, v: .4 + Math.random() * .7 })); this.trail = null; },
    sound() { [0, .4, .8, 1.2, 1.6].forEach((d) => sfx.sweep(900 + d * 300, 600, .12, 'square', .012, d)); sfx.sweep(200, 1600, .6, 'sine', .04, 2.7); },
    draw(x, W, H, p) {
      x.fillStyle = 'rgba(0,6,2,.2)'; x.fillRect(0, 0, W, H);
      x.font = '16px "Cascadia Mono", Consolas, monospace'; x.textAlign = 'left'; x.textBaseline = 'top';
      this.cols.forEach((c, i) => {
        const ch = String.fromCharCode(0x30A1 + Math.floor(Math.random() * 90));
        x.fillStyle = '#d8ffe0'; x.fillText(ch, i * 18, c.y * 18);
        x.fillStyle = '#19c94a'; x.fillText(String.fromCharCode(0x30A1 + Math.floor(Math.random() * 90)), i * 18, (c.y - 1) * 18);
        c.y += c.v * (1 + seg(p, .6, 1) * 3); if (c.y * 18 > H && Math.random() > .97) c.y = 0;
      });
      const msg = 'Réveille-toi, joueur…', n = Math.floor(seg(p, .3, .6) * msg.length);
      if (n) {
        x.fillStyle = 'rgba(0,0,0,.75)'; x.fillRect(W / 2 - 320, H / 2 - 50, 640, 100);
        x.fillStyle = '#5dff8a'; x.font = '28px "Press Start 2P", monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText(msg.slice(0, n) + (Math.floor(p * 8) % 2 ? '_' : ' '), W / 2, H / 2);
      }
      if (p > .82) { x.fillStyle = `rgba(210,255,220,${seg(p, .82, 1)})`; x.fillRect(0, 0, W, H); }
    },
  },

  // 4. 88 miles à l'heure
  delorean: {
    name: '88 miles à l\'heure', dur: 3600,
    quote: 'Là où on va, on n\'a pas besoin de route.', ref: 'Retour vers le futur (1985)',
    init() {},
    sound() { sfx.sweep(80, 900, 2.3, 'sawtooth', .03, .2); sfx.noise(.25, .2, 2.5, 6000); sfx.noise(1.2, .15, 2.6, 400); },
    draw(x, W, H, p) {
      const cx = W / 2, hy = H * .55;
      x.fillStyle = '#07070b'; x.fillRect(0, 0, W, H);
      // route de nuit qui défile
      x.fillStyle = '#121218'; x.beginPath(); x.moveTo(cx - 30, hy); x.lineTo(cx + 30, hy); x.lineTo(W * .95, H); x.lineTo(W * .05, H); x.fill();
      const spd = ease(seg(p, 0, .7));
      for (let i = 0; i < 10; i++) {
        const f = ((i / 10) + p * (1 + spd * 8)) % 1, y = hy + (H - hy) * f * f, w = 2 + f * 10;
        x.fillStyle = '#ffd34d'; x.fillRect(cx - w / 2, y, w, 4 + f * 30);
      }
      // compteur numérique
      const mph = Math.min(88, Math.floor(ease(seg(p, .05, .68)) * 88));
      x.fillStyle = '#000'; x.fillRect(cx - 230, H * .16, 460, 170); x.strokeStyle = '#3a3d4a'; x.lineWidth = 4; x.strokeRect(cx - 230, H * .16, 460, 170);
      x.font = '96px "Press Start 2P", monospace'; x.textAlign = 'right'; x.textBaseline = 'middle';
      x.fillStyle = '#2a0d05'; x.fillText('88', cx + 90, H * .16 + 88);
      x.fillStyle = mph >= 88 ? '#fff1c1' : '#ff6a1f'; x.fillText(String(mph).padStart(2, '0'), cx + 90, H * .16 + 88);
      x.font = '22px "Press Start 2P", monospace'; x.textAlign = 'left'; x.fillStyle = '#ff6a1f'; x.fillText('MPH', cx + 110, H * .16 + 118);
      // éclairs puis traînées de feu
      if (p > .66) {
        x.strokeStyle = `rgba(160,210,255,${.5 + Math.random() * .5})`; x.lineWidth = 2;
        for (let k = 0; k < 4; k++) { x.beginPath(); let px = cx, py = H * .7; x.moveTo(px, py); for (let j = 0; j < 8; j++) { px += (Math.random() - .5) * 120; py -= Math.random() * 40; x.lineTo(px, py); } x.stroke(); }
      }
      if (p > .72) {
        const f = seg(p, .72, .95);
        x.strokeStyle = '#ff7a1a'; x.lineWidth = 10;
        for (const off of [-60, 60]) { x.beginPath(); x.moveTo(cx + off, H); x.lineTo(cx + off * .2, H - (H - hy) * f); x.stroke(); }
      }
      if (p > .78) { x.fillStyle = `rgba(255,255,255,${seg(p, .78, .9) * (1 - seg(p, .95, 1) * .2)})`; x.fillRect(0, 0, W, H); }
    },
  },

  // 5. Le mur de briques de la voie 9 ¾
  voie: {
    name: 'Voie 9 ¾ : fonce dans le mur', dur: 3400,
    quote: 'Tu es un sorcier, Harry.', ref: 'Harry Potter à l\'école des sorciers (2001)',
    init() { this.tones = Array.from({ length: 400 }, () => Math.random()); },
    sound() { sfx.sweep(300, 120, .9, 'triangle', .03, 1.2); sfx.sweep(500, 2000, .5, 'sine', .03, 2.3); },
    draw(x, W, H, p) {
      const cx = W / 2, cy = H / 2, z = 1 + Math.pow(ease(seg(p, .4, .9)), 2) * 9;
      x.fillStyle = '#1a0d08'; x.fillRect(0, 0, W, H);
      x.save(); x.translate(cx, cy); x.scale(z, z); x.translate(-cx, -cy);
      const bw = 90, bh = 34; let t = 0;
      for (let r = -1; r * bh < H + bh; r++) for (let c = -1; c * bw < W + bw; c++) {
        const ox = (r % 2) * bw / 2, v = this.tones[(t++) % this.tones.length];
        x.fillStyle = `rgb(${120 + v * 50},${52 + v * 20},${38 + v * 14})`; x.fillRect(c * bw + ox + 3, r * bh + 3, bw - 6, bh - 6);
      }
      // la plaque
      x.fillStyle = '#0f1013'; x.fillRect(cx - 150, cy - 60, 300, 120); x.strokeStyle = '#c9a45c'; x.lineWidth = 4; x.strokeRect(cx - 142, cy - 52, 284, 104);
      x.fillStyle = '#f2efe6'; x.font = '600 72px Teko, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('VOIE 9 ¾', cx, cy + 6);
      x.restore();
      // ondulation quand on traverse
      if (p > .6) { const f = seg(p, .6, .9); x.strokeStyle = `rgba(255,240,210,${.6 * (1 - f)})`; x.lineWidth = 6; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(cx, cy, (f * 1.4 + i * .15) * Math.max(W, H) * .5, 0, 6.28); x.stroke(); } }
      if (p > .82) { x.fillStyle = `rgba(255,250,235,${seg(p, .82, 1)})`; x.fillRect(0, 0, W, H); }
    },
  },

  // 6. Les grandes portes d'un parc à dinosaures
  parc: {
    name: 'Les portes du parc', dur: 3600,
    quote: 'La vie trouve toujours un chemin.', ref: 'Jurassic Park (1993)',
    init(W, H) { this.leaves = Array.from({ length: 40 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 20 + Math.random() * 60 })); },
    sound() { [0, 1.1].forEach((d) => sfx.noise(.5, .18, d + .9, 120)); sfx.sweep(110, 55, 1.6, 'sawtooth', .04, 2.0); }, // pas lourds, rugissement grave
    draw(x, W, H, p) {
      const cx = W / 2, zoom = 1 + ease(seg(p, .55, 1)) * 1.4;
      x.save(); x.translate(cx, H / 2); x.scale(zoom, zoom); x.translate(-cx, -H / 2);
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0e1a14'); g.addColorStop(1, '#1d2b1a'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.fillStyle = '#29402a'; for (const l of this.leaves) { x.beginPath(); x.ellipse(l.x, l.y, l.r, l.r * .5, l.x, 0, 6.28); x.fill(); }
      // piliers et torches
      for (const s of [-1, 1]) {
        const px = cx + s * W * .3;
        x.fillStyle = '#3a3226'; x.fillRect(px - 50, H * .12, 100, H * .88);
        x.fillStyle = '#ffb347'; x.beginPath(); x.ellipse(px, H * .1 - Math.random() * 6, 16, 28, 0, 0, 6.28); x.fill();
      }
      x.fillStyle = '#3a3226'; x.fillRect(cx - W * .3 - 50, H * .12, W * .6 + 100, 70);
      x.fillStyle = '#d9c9a3'; x.font = '600 58px Teko, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('NOVA PARK', cx, H * .12 + 38);
      // les deux grandes portes en bois qui s'ouvrent
      const open = ease(seg(p, .2, .75)), dw = W * .3 - 50, top = H * .12 + 70, dh = H - top;
      for (const s of [-1, 1]) {
        const w = dw * (1 - open * .85), x0 = s < 0 ? cx - dw : cx + dw - w;
        x.fillStyle = '#5a3d22'; x.fillRect(x0, top, w, dh);
        x.strokeStyle = '#2e1e10'; x.lineWidth = 3; for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo(x0 + (w * i) / 6, top); x.lineTo(x0 + (w * i) / 6, H); x.stroke(); }
        x.fillStyle = '#1c130a'; x.fillRect(x0, top + dh * .3, w, 12); x.fillRect(x0, top + dh * .7, w, 12);
      }
      x.restore();
      if (p > .85) { x.fillStyle = `rgba(235,245,225,${seg(p, .85, 1)})`; x.fillRect(0, 0, W, H); }
    },
  },
};

// ---------- 6 scènes de plus ----------
Object.assign(INTRO_SCENES, {
  // 7. Vision rouge d'un cyborg
  terminator: {
    name: 'Vision de cyborg', dur: 3600,
    quote: 'I\'ll be back.', ref: 'Terminator (1984)',
    init() {},
    sound() { [0, .35, .7, 1.05, 1.4, 1.75].forEach((d) => sfx.sweep(1200, 1150, .07, 'square', .02, .3 + d)); sfx.sweep(300, 60, 1, 'sawtooth', .04, 2.6); },
    draw(x, W, H, p) {
      x.fillStyle = '#1c0000'; x.fillRect(0, 0, W, H);
      x.fillStyle = 'rgba(255,40,40,.06)'; for (let y = 0; y < H; y += 4) x.fillRect(0, y, W, 1);
      // silhouette du Bureau vue en infrarouge
      x.fillStyle = '#5a0c0c'; x.fillRect(W * .52, H * .34, W * .3, H * .34); x.fillStyle = '#7a1414'; x.fillRect(W * .54, H * .37, W * .26, H * .26);
      x.fillRect(W * .64, H * .68, W * .06, H * .08); x.fillRect(W * .58, H * .76, W * .18, 10);
      // réticule qui cherche puis verrouille
      const lock = seg(p, .25, .6), tx = W * .67 + Math.sin(p * 9) * 140 * (1 - lock), ty = H * .5 + Math.cos(p * 7) * 90 * (1 - lock);
      x.strokeStyle = '#ff5252'; x.lineWidth = 2; const r = 70 - lock * 20;
      x.strokeRect(tx - r, ty - r, r * 2, r * 2); x.beginPath(); x.moveTo(tx - r - 30, ty); x.lineTo(tx + r + 30, ty); x.moveTo(tx, ty - r - 30); x.lineTo(tx, ty + r + 30); x.stroke();
      // texte d'analyse qui s'écrit
      const lines = ['ANALYSE EN COURS...', 'CIBLE : JOUEUR 1', 'MENACE : AUCUNE', 'ARMES : MANETTE, CLAVIER', 'ACTION : OUVRIR NOVA'];
      x.font = '20px "Cascadia Mono", Consolas, monospace'; x.textAlign = 'left'; x.textBaseline = 'top'; x.fillStyle = '#ff8a8a';
      const chars = Math.floor(seg(p, .05, .8) * lines.join('').length); let used = 0;
      lines.forEach((l, i) => { const n = Math.max(0, Math.min(l.length, chars - used)); used += l.length; x.fillText(l.slice(0, n), W * .07, H * .2 + i * 34); });
      if (lock >= 1) { x.font = '24px "Press Start 2P", monospace'; x.fillStyle = Math.floor(p * 10) % 2 ? '#ff5252' : '#fff'; x.fillText('VERROUILLÉ', tx - 110, ty + r + 40); }
      if (p > .82) { x.fillStyle = `rgba(255,90,90,${seg(p, .82, 1)})`; x.fillRect(0, 0, W, H); }
    },
  },

  // 8. Une porte de pierre qui s'illumine
  moria: {
    name: 'La porte de pierre', dur: 4000,
    quote: 'Parlez, ami, et entrez.', ref: 'Le Seigneur des Anneaux : la Communauté de l\'anneau (2001)',
    init(W, H) { this.cracks = Array.from({ length: 60 }, () => [Math.random() * W, Math.random() * H, (Math.random() - .5) * 80, (Math.random() - .5) * 80]); },
    sound() { [523, 659, 784, 1046].forEach((f, i) => sfx.sweep(f, f * 1.01, 1.6, 'sine', .02, .4 + i * .35)); sfx.noise(1.4, .12, 2.4, 200); },
    draw(x, W, H, p) {
      const cx = W / 2, base = H * .92, pw = W * .17, top = H * .2, zoom = 1 + ease(seg(p, .7, 1)) * 2;
      x.save(); x.translate(cx, H * .55); x.scale(zoom, zoom); x.translate(-cx, -H * .55);
      x.fillStyle = '#23262c'; x.fillRect(0, 0, W, H);
      x.strokeStyle = '#181a1f'; x.lineWidth = 2; for (const [a, b, c, d] of this.cracks) { x.beginPath(); x.moveTo(a, b); x.lineTo(a + c, b + d); x.stroke(); }
      // les battants s'écartent
      const open = ease(seg(p, .55, .85)) * pw;
      x.fillStyle = '#050506'; x.fillRect(cx - pw, top + pw, pw * 2, base - top - pw); x.beginPath(); x.arc(cx, top + pw, pw, Math.PI, 0); x.fill();
      x.fillStyle = '#2b2e35'; x.fillRect(cx - pw - open, top + pw, pw, base - top - pw); x.fillRect(cx + open, top + pw, pw, base - top - pw);
      // le dessin argenté apparaît trait par trait
      const draw = seg(p, .05, .5); x.strokeStyle = '#dfe8ff'; x.lineWidth = 3; x.shadowColor = '#9fb8ff'; x.shadowBlur = 14;
      const path = new Path2D(); path.moveTo(cx - pw, base); path.lineTo(cx - pw, top + pw); path.arc(cx, top + pw, pw, Math.PI, 0); path.lineTo(cx + pw, base);
      x.setLineDash([2400]); x.lineDashOffset = 2400 * (1 - draw); x.stroke(path); x.setLineDash([]);
      if (draw > .6) { // étoile au sommet
        x.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, rr = i % 2 ? 10 : 26; x.lineTo(cx + Math.cos(a) * rr, top + pw * .55 + Math.sin(a) * rr); } x.closePath(); x.stroke();
        x.font = '600 34px Teko, sans-serif'; x.textAlign = 'center'; x.fillStyle = `rgba(223,232,255,${seg(draw, .6, 1)})`; x.fillText('PARLEZ, AMI, ET ENTREZ', cx, top + pw * 1.25);
      }
      x.shadowBlur = 0; x.restore();
      if (p > .85) { x.fillStyle = `rgba(0,0,0,${seg(p, .85, 1)})`; x.fillRect(0, 0, W, H); }
    },
  },

  // 9. Le temple, la grosse boule et les serpents
  temple: {
    name: 'Le temple piégé', dur: 3800,
    quote: 'Des serpents… Pourquoi fallait-il que ce soit des serpents ?', ref: 'Les Aventuriers de l\'arche perdue (1981)',
    init() {},
    sound() { sfx.noise(1.8, .2, 1.4, 160); sfx.sweep(70, 40, 1.8, 'sawtooth', .04, 1.4); },
    draw(x, W, H, p) {
      const cx = W / 2, cy = H * .48;
      x.fillStyle = '#120c07'; x.fillRect(0, 0, W, H);
      // couloir en perspective
      for (let i = 9; i >= 0; i--) {
        const f = Math.pow(.72, i), w = W * .9 * f, h = H * .9 * f;
        x.fillStyle = i % 2 ? '#3a2716' : '#4a331d'; x.fillRect(cx - w / 2, cy - h / 2, w, h);
        x.fillStyle = '#120c07'; x.fillRect(cx - w * .42, cy - h * .42, w * .84, h * .84);
      }
      // torches
      for (const s of [-1, 1]) { const fl = 18 + Math.random() * 8; x.fillStyle = '#ffb347'; x.beginPath(); x.ellipse(cx + s * W * .36, H * .3, 12, fl, 0, 0, 6.28); x.fill(); x.fillStyle = '#5a3b1e'; x.fillRect(cx + s * W * .36 - 5, H * .3 + 12, 10, 50); }
      // la boule arrive
      if (p > .35) {
        const g = Math.pow(seg(p, .35, .95), 2.2), r = 20 + g * H * .9, by = cy + g * H * .25;
        x.fillStyle = '#6b5a45'; x.beginPath(); x.arc(cx, by, r, 0, 6.28); x.fill();
        x.fillStyle = '#54462f'; x.beginPath(); x.arc(cx + r * .15, by + r * .1, r * .85, 0, 6.28); x.fill();
        x.strokeStyle = '#3c3122'; x.lineWidth = 3 + g * 6; for (let k = 0; k < 4; k++) { const a = p * 14 + k * 1.6; x.beginPath(); x.arc(cx, by, r * .7, a, a + .6); x.stroke(); }
      }
      // serpents au sol
      x.strokeStyle = '#4f7d2a'; x.lineWidth = 9; x.lineCap = 'round';
      for (let k = 0; k < 4; k++) { const sx = W * (.12 + k * .24), sy = H * .9 + (k % 2) * 20; x.beginPath(); for (let i = 0; i <= 20; i++) { const xx = sx + i * 7, yy = sy + Math.sin(i * .7 + p * 18 + k) * 8; i ? x.lineTo(xx, yy) : x.moveTo(xx, yy); } x.stroke(); }
      x.lineCap = 'butt';
      if (p > .9) { x.fillStyle = `rgba(0,0,0,${seg(p, .9, 1)})`; x.fillRect(0, 0, W, H); }
    },
  },

  // 10. Le détecteur de mouvement
  tracker: {
    name: 'Le détecteur de mouvement', dur: 3800,
    quote: 'Game over, mec ! Game over !', ref: 'Aliens, le retour (1986)',
    init() { this.blips = Array.from({ length: 5 }, () => ({ a: -Math.PI / 2 + (Math.random() - .5) * 1.4, d: .8 + Math.random() * .2 })); },
    sound() { for (let i = 0; i < 9; i++) sfx.sweep(1000 + i * 60, 1000 + i * 60, .09, 'sine', .04, .2 + i * (.36 - i * .025)); sfx.noise(.8, .15, 3.0, 3000); },
    draw(x, W, H, p) {
      const cx = W / 2, cy = H * .8, R = Math.min(W, H) * .62;
      x.fillStyle = '#020a04'; x.fillRect(0, 0, W, H);
      x.strokeStyle = 'rgba(80,255,140,.35)'; x.lineWidth = 2;
      for (let k = 1; k <= 4; k++) { x.beginPath(); x.arc(cx, cy, (R * k) / 4, Math.PI, 0); x.stroke(); }
      x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx - R, cy); x.moveTo(cx, cy); x.lineTo(cx + R, cy); x.moveTo(cx, cy); x.lineTo(cx, cy - R); x.stroke();
      // balayage
      const sw = (p * 6) % 1, ra = R * sw; x.strokeStyle = `rgba(120,255,170,${1 - sw})`; x.lineWidth = 3; x.beginPath(); x.arc(cx, cy, ra, Math.PI, 0); x.stroke();
      // les points se rapprochent
      const close = ease(seg(p, .05, .85));
      x.fillStyle = '#b8ffd0';
      for (const b of this.blips) { const d = b.d * (1 - close * .92), bx = cx + Math.cos(b.a) * R * d, by = cy + Math.sin(b.a) * R * d; x.beginPath(); x.arc(bx, by, 9, 0, 6.28); x.fill(); }
      const m = Math.max(0, Math.round(20 * (1 - close)));
      x.font = '40px "Press Start 2P", monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#7dffaa'; x.fillText(`${String(m).padStart(2, '0')} M`, cx, H * .14);
      x.font = '14px "Press Start 2P", monospace'; x.fillText('DÉTECTEUR DE MOUVEMENT', cx, H * .22);
      if (p > .8) { for (let i = 0; i < 300; i++) { x.fillStyle = Math.random() > .5 ? '#cfffdf' : '#000'; x.fillRect(Math.random() * W, Math.random() * H, 4, 4); } }
      if (p > .9) { x.fillStyle = `rgba(220,255,230,${seg(p, .9, 1)})`; x.fillRect(0, 0, W, H); }
    },
  },

  // 11. La fusée dans un ciel à nuages
  fusee: {
    name: 'Décollage de la fusée', dur: 3600,
    quote: 'Vers l\'infini et au-delà !', ref: 'Toy Story (1995)',
    init(W, H) { this.clouds = Array.from({ length: 14 }, (_, i) => ({ x: (i % 5) * W * .23 + (Math.floor(i / 5) % 2) * W * .11, y: Math.floor(i / 5) * H * .3 + H * .08, s: .8 + Math.random() * .5 })); },
    sound() { [0, .55, 1.1].forEach((d) => sfx.sweep(660, 660, .15, 'square', .03, .2 + d)); sfx.sweep(1320, 1320, .3, 'square', .03, 1.75); sfx.noise(1.6, .14, 1.9, 900); },
    cloud(x, cx, cy, s) { x.fillStyle = '#fff'; for (const [dx, dy, r] of [[0, 0, 34], [36, -14, 40], [76, 0, 32], [40, 14, 34]]) { x.beginPath(); x.arc(cx + dx * s, cy + dy * s, r * s, 0, 6.28); x.fill(); } },
    draw(x, W, H, p) {
      const lift = ease(seg(p, .55, 1)) * H * 1.3, cx = W / 2;
      x.fillStyle = '#4fa3e8'; x.fillRect(0, 0, W, H);
      for (const c of this.clouds) this.cloud(x, c.x, c.y + lift * .6, c.s);
      // compte à rebours
      const n = 3 - Math.floor(seg(p, .05, .55) * 3);
      if (p < .55) { x.font = '160px "Press Start 2P", monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffd23f'; x.strokeStyle = '#1b3a6b'; x.lineWidth = 10; x.strokeText(String(n), cx, H * .35); x.fillText(String(n), cx, H * .35); }
      // la fusée jouet
      const ry = H * .62 - lift, shake = p > .5 && p < .6 ? (Math.random() - .5) * 6 : 0;
      x.save(); x.translate(cx + shake, ry);
      if (p > .52) { x.fillStyle = '#ffb02e'; x.beginPath(); x.moveTo(-26, 110); x.lineTo(0, 110 + 60 + Math.random() * 50); x.lineTo(26, 110); x.fill(); x.fillStyle = '#fff3c4'; x.beginPath(); x.moveTo(-12, 110); x.lineTo(0, 140 + Math.random() * 20); x.lineTo(12, 110); x.fill(); }
      x.fillStyle = '#e63946'; x.beginPath(); x.moveTo(-40, 70); x.lineTo(-70, 115); x.lineTo(-40, 110); x.fill(); x.beginPath(); x.moveTo(40, 70); x.lineTo(70, 115); x.lineTo(40, 110); x.fill();
      x.fillStyle = '#f1f1f1'; x.beginPath(); x.moveTo(0, -110); x.quadraticCurveTo(48, -60, 40, 110); x.lineTo(-40, 110); x.quadraticCurveTo(-48, -60, 0, -110); x.fill();
      x.strokeStyle = '#1b3a6b'; x.lineWidth = 5; x.stroke();
      x.fillStyle = '#e63946'; x.beginPath(); x.moveTo(0, -110); x.quadraticCurveTo(30, -80, 33, -50); x.lineTo(-33, -50); x.quadraticCurveTo(-30, -80, 0, -110); x.fill();
      x.fillStyle = '#6fc3ff'; x.beginPath(); x.arc(0, -5, 18, 0, 6.28); x.fill(); x.stroke();
      x.restore();
      if (p > .88) { x.fillStyle = `rgba(255,255,255,${seg(p, .88, 1)})`; x.fillRect(0, 0, W, H); }
    },
  },

  // 12. La téléportation
  teleport: {
    name: 'Téléportation à bord', dur: 3800,
    quote: 'Longue vie et prospérité.', ref: 'Star Trek',
    init() { this.sp = Array.from({ length: 260 }, () => ({ x: Math.random(), y: Math.random(), ph: Math.random() * 6.28 })); },
    sound() { sfx.sweep(400, 1600, 2.4, 'sine', .03, .3); sfx.sweep(800, 3200, 2.4, 'sine', .015, .4); },
    draw(x, W, H, p) {
      const cx = W / 2;
      x.fillStyle = '#0c0f1a'; x.fillRect(0, 0, W, H);
      // la salle : panneaux muraux et plots lumineux au sol
      x.fillStyle = '#151a2b'; for (let i = 0; i < 8; i++) x.fillRect(W * (.06 + i * .115), H * .1, W * .09, H * .55);
      x.fillStyle = '#d98b2b'; for (let i = 0; i < 8; i++) x.fillRect(W * (.06 + i * .115), H * .12, W * .09, 6);
      x.fillStyle = '#1c2236'; x.fillRect(0, H * .68, W, H * .32);
      for (const dx of [-.22, 0, .22]) { x.fillStyle = '#2c3552'; x.beginPath(); x.ellipse(cx + dx * W, H * .78, 90, 24, 0, 0, 6.28); x.fill(); x.fillStyle = `rgba(190,220,255,${.3 + seg(p, .1, .5) * .6})`; x.beginPath(); x.ellipse(cx + dx * W, H * .78, 70, 16, 0, 0, 6.28); x.fill(); }
      // colonne de scintillements qui forme une silhouette
      const form = seg(p, .15, .75), bw = 90, top = H * .22, bot = H * .76;
      for (const s of this.sp) {
        const yy = top + s.y * (bot - top), xx = cx + (s.x - .5) * bw * (yy < top + 80 ? .6 : 1);
        const a = Math.abs(Math.sin(p * 30 + s.ph)) * (1 - form * .5);
        x.fillStyle = `rgba(220,235,255,${a})`; x.fillRect(xx, yy, 3, 3);
      }
      if (form > 0) {
        x.fillStyle = `rgba(200,220,255,${form * .9})`;
        x.beginPath(); x.arc(cx, top + 40, 28, 0, 6.28); x.fill();
        x.fillRect(cx - 38, top + 74, 76, (bot - top - 74) * .55); x.fillRect(cx - 34, top + 74 + (bot - top - 74) * .55, 30, (bot - top - 74) * .45); x.fillRect(cx + 4, top + 74 + (bot - top - 74) * .55, 30, (bot - top - 74) * .45);
      }
      if (p > .85) { x.fillStyle = `rgba(230,240,255,${seg(p, .85, 1)})`; x.fillRect(0, 0, W, H); }
    },
  },
});

// ---------- Autres répliques de films cultes (affichées seules, sans scène) ----------
Object.assign(INTRO_SCENES, {
  parrain: { name: "Le Parrain", quote: "Je vais lui faire une offre qu'il ne pourra pas refuser.", ref: "Le Parrain (1972)" },
  casablanca: { name: "Casablanca", quote: "Louis, je crois que c'est le début d'une belle amitié.", ref: "Casablanca (1942)" },
  taxidriver: { name: "Taxi Driver", quote: "C'est à moi que tu parles ?", ref: "Taxi Driver (1976)" },
  oz: { name: "Le Magicien d'Oz", quote: "Toto, j'ai l'impression que nous ne sommes plus au Kansas.", ref: "Le Magicien d'Oz (1939)" },
  apollo13: { name: "Apollo 13", quote: "Houston, on a un problème.", ref: "Apollo 13 (1995)" },
  dents: { name: "Les Dents de la mer", quote: "Il va nous falloir un plus gros bateau.", ref: "Les Dents de la mer (1975)" },
  et: { name: "E.T. l'extra-terrestre", quote: "E.T. téléphone maison.", ref: "E.T. l'extra-terrestre (1982)" },
  titanic: { name: "Titanic", quote: "Je suis le roi du monde !", ref: "Titanic (1997)" },
  fightclub: { name: "Fight Club", quote: "La première règle du Fight Club : on ne parle pas du Fight Club.", ref: "Fight Club (1999)" },
  gump: { name: "Forrest Gump", quote: "La vie, c'est comme une boîte de chocolats.", ref: "Forrest Gump (1994)" },
  tontons: { name: "Les Tontons flingueurs", quote: "Les cons, ça ose tout. C'est même à ça qu'on les reconnaît.", ref: "Les Tontons flingueurs (1963)" },
  oss: { name: "OSS 117 : Le Caire, nid d'espions", quote: "Comment est votre blanquette ?", ref: "OSS 117 : Le Caire, nid d'espions (2006)" },
  diner: { name: "Le Dîner de cons", quote: "Il s'appelle Juste Leblanc.", ref: "Le Dîner de cons (1998)" },
  roilion: { name: "Le Roi Lion", quote: "Hakuna Matata !", ref: "Le Roi Lion (1994)" },
  pulp: { name: "Pulp Fiction", quote: "Royale with cheese.", ref: "Pulp Fiction (1994)" },
  gladiator: { name: "Gladiator", quote: "Ce que l'on fait dans la vie résonne dans l'éternité.", ref: "Gladiator (2000)" },
  rocky: { name: "Rocky", quote: "Adrienne !", ref: "Rocky (1976)" },
  topgun: { name: "Top Gun", quote: "J'ai besoin de vitesse !", ref: "Top Gun (1986)" },
  empire: { name: "L'Empire contre-attaque", quote: "Non. Je suis ton père.", ref: "L'Empire contre-attaque (1980)" },
  shining: { name: "Shining", quote: "Here's Johnny !", ref: "Shining (1980)" },
  scarface: { name: "Scarface", quote: "Dis bonjour à mon petit ami !", ref: "Scarface (1983)" },
  cinquieme: { name: "Le Cinquième Élément", quote: "Multipass !", ref: "Le Cinquième Élément (1997)" },
  bronzes: { name: "Les Bronzés font du ski", quote: "Sur un malentendu, ça peut marcher.", ref: "Les Bronzés font du ski (1979)" },
  ghostbusters: { name: "SOS Fantômes", quote: "Qui vous allez appeler ? SOS Fantômes !", ref: "SOS Fantômes (1984)" },
  darkknight: { name: "The Dark Knight", quote: "Pourquoi tant de sérieux ?", ref: "The Dark Knight (2008)" },
  dirty: { name: "Dirty Dancing", quote: "On ne laisse pas Bébé dans un coin.", ref: "Dirty Dancing (1987)" },
});

// ---------- Déroulement : écran titre -> scène -> launcher ----------
const intro = { ready: false, playing: false, raf: 0, scene: null };

function pickScene() {
  const choice = state.settings.intro || 'random';
  if (choice !== 'random') return INTRO_SCENES[choice] ? choice : null;
  const keys = Object.keys(INTRO_SCENES), last = localStorage.getItem('nova-last-intro');
  const pool = keys.filter((k) => k !== last), k = pool[Math.floor(Math.random() * pool.length)];
  localStorage.setItem('nova-last-intro', k);
  return k;
}

// Appelé par app.js quand le scan est fini : le bouton START devient actif
function introReady() {
  intro.ready = true;
  const b = $('#press-start'); b.disabled = false; b.classList.add('go');
  b.focus();
}

function finishIntro() {
  if (!intro.playing) return;
  intro.playing = false; cancelAnimationFrame(intro.raf); clearTimeout(intro.raf);
  const box = $('#intro'); box.classList.add('out');
  setTimeout(() => { box.classList.add('hidden'); box.classList.remove('out'); }, 600);
  afterEntered();
}

function enterNova() {
  if (!intro.ready || intro.playing || document.body.classList.contains('entered')) return;
  blip(440, .12, .05, 'square'); setTimeout(() => blip(880, .2, .05, 'square'), 110);
  const key = pickScene();
  $('#splash').classList.add('out');
  if (!key) { intro.playing = true; finishIntro(); return; }
  const S = INTRO_SCENES[key], box = $('#intro'), cv = $('#intro-cv'), x = cv.getContext('2d');
  const dpr = Math.min(devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight;
  cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; x.setTransform(dpr, 0, 0, dpr, 0, 0);
  box.querySelector('b').textContent = t(S.quote); box.querySelector('small').textContent = t(S.ref);
  // On garde seulement la réplique et le film : écran noir, texte au centre
  box.classList.add('quote-only'); box.classList.remove('hidden'); intro.playing = true; intro.scene = key;
  x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
  sfx.sweep(220, 220, 1.2, 'sine', .03, .25);
  intro.raf = setTimeout(() => intro.playing && finishIntro(), 3400);
}

// Pour les tests : affiche une scène figée à un instant donné (0 à 1)
function previewScene(key, p) {
  const S = INTRO_SCENES[key], box = $('#intro'), cv = $('#intro-cv'), x = cv.getContext('2d'), W = innerWidth, H = innerHeight;
  cv.width = W; cv.height = H; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  box.querySelector('b').textContent = t(S.quote); box.querySelector('small').textContent = t(S.ref);
  box.classList.remove('hidden'); $('#splash').classList.add('out'); S.init(W, H);
  for (let i = 0; i <= 40; i++) S.draw(x, W, H, (p * i) / 40); // quelques images pour remplir les traînées
}

$('#press-start').onclick = enterNova;
$('#intro-skip').onclick = finishIntro;
addEventListener('keydown', (ev) => {
  if (document.body.classList.contains('entered')) return;
  if (intro.playing && (ev.key === 'Escape' || ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); finishIntro(); return; }
  if (!intro.playing && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); enterNova(); }
});

// ---------- Réglage : quelle scène d'entrée ----------
(() => {
  const sel = $('#opt-intro');
  [['random', 'Au hasard à chaque ouverture'], ...Object.entries(INTRO_SCENES).map(([k, s]) => [k, t(s.ref).split(' · ')[0]]), ['none', 'Aucune (entrer directement)']]
    .forEach(([v, t]) => { const o = el('option', null, t); o.value = v; sel.append(o); });
  const sync = () => { sel.value = state.settings.intro || 'random'; };
  $('#btn-settings').addEventListener('click', sync);
  sel.onchange = () => setSetting({ intro: sel.value });
})();
