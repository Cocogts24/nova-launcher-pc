// Nova — petits outils partagés par les lecteurs de boutiques

// « C:\Jeux\jeu.exe,0 » ou « "C:\Jeux\jeu.exe" » → « C:\Jeux\jeu.exe »
function stripIcon(displayIcon) {
  const s = String(displayIcon || '').trim().replace(/^"(.*)"$/, '$1').replace(/,-?\d+$/, '').trim();
  return s || null;
}

module.exports = { stripIcon };
