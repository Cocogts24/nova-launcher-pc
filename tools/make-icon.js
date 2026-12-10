// Icône de Nova à partir d'une icône dessinée par les auteurs de game-icons.net (CC BY 3.0),
// posée sur un carré arrondi sombre. Rien n'est dessiné par une IA.
// Usage : npx electron tools/make-icon.js [nom-icone] [sortie.png]
//         npx electron tools/make-icon.js --preview a,b,c,d sortie.png   (planche de comparaison)
const { app, BrowserWindow } = require('electron');
const fs = require('fs'), path = require('path');
const ICONS = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'node_modules', '@iconify-json', 'game-icons', 'icons.json'), 'utf8')).icons;
const pathOf = (name) => { const b = ICONS[name]?.body; if (!b) throw new Error('icône inconnue : ' + name); return b.match(/d="([^"]+)"/)[1]; };
const args = process.argv.slice(2).filter((a) => !a.startsWith('--inspect'));
const preview = args[0] === '--preview';
const names = preview ? args[1].split(',') : [args[0] || 'star-prominences'];
const out = preview ? args[2] : (args[1] || path.join(__dirname, '..', 'build', 'icon.png'));

const html = `<!DOCTYPE html><html><body style="margin:0;background:transparent"><script>
const NAMES = ${JSON.stringify(names)}, PATHS = ${JSON.stringify(names.map(pathOf))}, PREVIEW = ${preview};
function tile(x, ox, oy, S, p) {
  const rr = (x0, y0, w, h, r) => { x.beginPath(); x.moveTo(x0 + r, y0); x.arcTo(x0 + w, y0, x0 + w, y0 + h, r); x.arcTo(x0 + w, y0 + h, x0, y0 + h, r); x.arcTo(x0, y0 + h, x0, y0, r); x.arcTo(x0, y0, x0 + w, y0, r); x.closePath(); };
  const g = x.createLinearGradient(ox, oy, ox + S, oy + S); g.addColorStop(0, '#232743'); g.addColorStop(1, '#0b0d16');
  rr(ox, oy, S, S, S * .22); x.fillStyle = g; x.fill();
  const k = (S * .66) / 512, m = (S - 512 * k) / 2;
  x.save(); x.translate(ox + m, oy + m); x.scale(k, k);
  const gd = x.createLinearGradient(0, 0, 0, 512); gd.addColorStop(0, '#ffe066'); gd.addColorStop(.6, '#ffb800'); gd.addColorStop(1, '#ff7a3d');
  x.shadowColor = 'rgba(255,196,0,.55)'; x.shadowBlur = S * .08; x.fillStyle = gd; x.fill(new Path2D(p)); x.restore();
}
const c = document.createElement('canvas'), x = c.getContext('2d');
if (!PREVIEW) { c.width = c.height = 512; tile(x, 0, 0, 512, PATHS[0]); }
else {
  const S = 220, pad = 30; c.width = NAMES.length * (S + pad) + pad; c.height = S + 2 * pad + 40;
  x.fillStyle = '#f4f1ea'; x.fillRect(0, 0, c.width, c.height);
  NAMES.forEach((n, i) => { const ox = pad + i * (S + pad); tile(x, ox, pad, S, PATHS[i]); x.fillStyle = '#222'; x.font = 'bold 20px sans-serif'; x.textAlign = 'center'; x.fillText(String.fromCharCode(65 + i) + ' · ' + n, ox + S / 2, pad + S + 30); });
}
window.OUT = c.toDataURL('image/png');
</script></body></html>`;
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 600, height: 600, show: false, transparent: true, frame: false });
  await win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
  const url = await win.webContents.executeJavaScript('window.OUT');
  fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
  console.log('écrit :', out);
  app.quit();
});
