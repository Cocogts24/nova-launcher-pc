// Image de couverture pour la page itch.io (630 x 500) : publication/cover-630x500.png
// Usage : npx electron tools/make-cover.js
const { app, BrowserWindow } = require('electron');
const fs = require('fs'), path = require('path');
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 630, height: 500, show: false });
  await win.loadFile(path.join(__dirname, 'cover.html'));
  let url = null;
  for (let i = 0; i < 50 && !url; i++) { url = await win.webContents.executeJavaScript('window.COVER || null'); if (!url) await new Promise((r) => setTimeout(r, 100)); }
  if (!url) { console.error('la couverture ne s\'est pas dessinée'); app.exit(1); return; }
  const out = path.join(__dirname, '..', 'publication', 'cover-630x500.png');
  fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
  console.log('couverture écrite :', out);
  app.quit();
});
