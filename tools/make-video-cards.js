// Cartons 1920x1080 pour les vidéos (intro, fin) : publication/video/carton-*.png
// Usage : npx electron tools/make-video-cards.js
const { app, BrowserWindow } = require('electron');
const fs = require('fs'), path = require('path');
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 1920, height: 1080, show: false });
  await win.loadFile(path.join(__dirname, 'video-cards.html'));
  let cards = null;
  for (let i = 0; i < 80 && !cards; i++) { cards = await win.webContents.executeJavaScript('window.CARDS || null'); if (!cards) await new Promise((r) => setTimeout(r, 100)); }
  if (!cards) { console.error('les cartons ne se sont pas dessinés'); app.exit(1); return; }
  const dir = path.join(__dirname, '..', 'publication', 'video');
  fs.mkdirSync(dir, { recursive: true });
  for (const [k, url] of Object.entries(cards)) fs.writeFileSync(path.join(dir, `carton-${k}.png`), Buffer.from(url.split(',')[1], 'base64'));
  console.log('cartons écrits :', Object.keys(cards).join(', '));
  app.quit();
});
