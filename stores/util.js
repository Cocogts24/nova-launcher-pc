// Nova — petits outils partagés par les lecteurs de boutiques
const path = require('path');

// Nom comparable : minuscules, sans ®™:, espaces réduits
const norm = (s) => String(s || '').toLowerCase().replace(/[®™:]/g, '').replace(/\s+/g, ' ').trim();

// « C:\Jeux\jeu.exe,0 » ou « "C:\Jeux\jeu.exe" » → « C:\Jeux\jeu.exe »
function stripIcon(displayIcon) {
  const s = String(displayIcon || '').trim().replace(/,-?\d+$/, '').trim().replace(/^"(.*)"$/, '$1').trim();
  return s || null;
}

// Premier .exe d'un dossier (outils et désinstalleurs exclus), en préférant un motif
const NOT_GAME_EXE = /unins|crash|helper|redist|setup|patcher|report|anticheat|eac|vc_|dxsetup/i;
function firstExe(dir, deps, prefer) {
  let names;
  try { names = deps.readdir(dir) || []; } catch { return null; }
  const exes = names.filter((n) => /\.exe$/i.test(n) && !NOT_GAME_EXE.test(n));
  const pick = (prefer && exes.find((n) => prefer.test(n))) || exes[0];
  return pick ? path.join(dir, pick) : null;
}

module.exports = { norm, stripIcon, firstExe };
