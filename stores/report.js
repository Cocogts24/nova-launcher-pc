// Nova — rapport de détection pour « Signaler un jeu manquant » : texte brut, anonyme, à coller dans les
// commentaires de la page itch.io. Module pur : la présence des launchers est lue par des fonctions injectées.
const path = require('path');

// C:\Users\<nom>\… → C:\Users\…\… (nom avec espaces ou accents, barres dans les deux sens, casse ignorée)
function anonymize(text) {
  return String(text || '').replace(/([a-z]:[\\/]users[\\/])[^\\/\r\n]+/gi, '$1…');
}

// « Camille - Chrome » : un raccourci de profil de navigateur porte le prénom de la personne
const PROFILE_LNK = /^.+ - (Google Chrome|Chrome|Microsoft Edge|Edge|Brave|Firefox|Opera|Vivaldi)$/i;
const scrubName = (n) => (PROFILE_LNK.test(n) ? n.replace(/^.+ - /, '… - ') : n);

const GPG = path.join('Microsoft', 'Windows', 'Start Menu', 'Programs', 'Google Play Games');

// Quels launchers sont installés, d'après les dossiers et le registre que les lecteurs utilisent
function launcherPresence({ reg, deps, appData, programData, steamInstalled }) {
  const has = (p) => { try { return !!deps.exists(p); } catch { return false; } };
  const r = reg || {};
  return {
    steam: !!steamInstalled,
    epic: has('C:\\ProgramData\\Epic\\EpicGamesLauncher\\Data\\Manifests'),
    battlenet: has(path.join(programData, 'Battle.net')),
    riot: has(path.join(programData, 'Riot Games')),
    ankama: has(path.join(appData, 'zaap2')) || has(path.join(appData, 'zaap')),
    googleplay: has(path.join(appData, GPG)) || has(path.join(programData, GPG)),
    ubisoft: (r.ubisoft || []).length > 0,
    gog: !!r.galaxy,
    ea: (r.uninstall || []).some((e) => /^EA app\b/i.test(e.name || '')),
    appx: (r.appx || []).length,
  };
}

const LABELS = [['steam', 'Steam'], ['epic', 'Epic'], ['battlenet', 'Battle.net'], ['riot', 'Riot Games'], ['ankama', 'Ankama Launcher'],
  ['googleplay', 'Google Play Jeux'], ['ubisoft', 'Ubisoft Connect'], ['gog', 'GOG Galaxy'], ['ea', 'EA app']];

function buildReport({ version, osRelease, lang, date, presence = {}, others = [], entries = [], errors = [] }) {
  const lines = [`Nova Launcher ${version} · Windows ${osRelease} · ${lang} · ${date}`, ''];
  lines.push('Launchers détectés :');
  for (const [k, label] of LABELS) lines.push(`- ${label} : ${presence[k] ? 'oui' : 'non'}`);
  lines.push(`- Microsoft Store : ${presence.appx || 0} paquets`, '');
  const games = others.map((g) => `- ${g.kind} : ${g.name}`).sort((a, b) => a.localeCompare(b, 'fr'));
  lines.push('Jeux trouvés par boutique :', ...(games.length ? games : ['(aucun)']), '');
  // les liens web (.url http) ne sont jamais un jeu à détecter, et sont souvent personnels
  const sc = entries.filter((e) => e.source !== 'boutique' && !/^https?:/i.test(e.target || '')).map((e) => `- ${e.autoCategory} : ${scrubName(e.name)}`).sort((a, b) => a.localeCompare(b, 'fr'));
  lines.push('Raccourcis du Bureau :', ...(sc.length ? sc : ['(aucun)']), '');
  lines.push('Erreurs de lecture :', ...(errors.length ? errors.map((e) => `- ${e}`) : ['(aucune)']));
  return anonymize(lines.join('\n'));
}

module.exports = { anonymize, launcherPresence, buildReport };
