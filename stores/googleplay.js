// Nova — jeux Google Play Games : Google crée un raccourci par jeu dans le menu Démarrer (dossier « Google Play Games »)
const path = require('path');
const { lnkUrl } = require('./lnk');

const SUBDIR = path.join('Microsoft', 'Windows', 'Start Menu', 'Programs', 'Google Play Games');

function googleplayGames(deps) {
  const out = [];
  const seen = new Set();
  for (const base of [deps.appData, deps.programData]) {
    if (!base) continue;
    const dir = path.join(base, SUBDIR);
    if (!deps.exists(dir)) continue;
    let names = [];
    try { names = deps.readdir(dir) || []; } catch { continue; }
    for (const n of names) {
      if (!/\.lnk$/i.test(n) || /^google play games\.lnk$/i.test(n)) continue;
      const file = path.join(dir, n);
      let url = null;
      try { url = lnkUrl(deps.readFileBuffer(file)); } catch {}
      if (!url || !/^googleplaygames:\/\/launch\//i.test(url)) continue;
      const id = (url.match(/[?&]id=([\w.]+)/i) || [])[1];
      if (!id || seen.has(id)) continue;
      seen.add(id);
      let icon = null;
      try { icon = (deps.readLnk(file) || {}).icon || null; } catch {}
      // Lien reconstruit plutôt que repris tel quel : dans le .lnk, la longueur de la chaîne suivante peut être collée à l'URL
      const lid = (url.match(/[?&]lid=(\d+)/i) || [])[1], pid = (url.match(/[?&]pid=(\d+)/i) || [])[1];
      const launch = `googleplaygames://launch/?id=${id}` + (lid ? `&lid=${lid}` : '') + (pid ? `&pid=${pid}` : '');
      out.push({
        kind: 'googleplay', id, name: n.replace(/\.lnk$/i, ''), dir: null, exe: null,
        iconPath: icon && deps.exists(icon) ? icon : null,
        launch, match: [id.toLowerCase()],
      });
    }
  }
  return out;
}

module.exports = { googleplayGames };
