// Nova — fichier de données (launcher-data.json) : lecture tolérante, écriture atomique.
// Un fichier illisible (tronqué par un plantage, par exemple) n'est jamais écrasé en silence : il est
// mis de côté sous un nom daté, et Nova repart des valeurs par défaut.
const fs = require('fs');
const path = require('path');

function readDataFile(file, defaults) {
  let raw;
  try { raw = fs.readFileSync(file, 'utf8'); } catch { return defaults(); } // absent : premier lancement
  try { return JSON.parse(raw); }
  catch {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    try { fs.copyFileSync(file, file.replace(/\.json$/i, '') + `.illisible-${stamp}.json`); } catch {}
    return defaults();
  }
}

// Écrit dans un fichier temporaire puis le renomme : un plantage en pleine écriture laisse l'ancien fichier intact
function writeDataFile(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, file);
}

module.exports = { readDataFile, writeDataFile };
