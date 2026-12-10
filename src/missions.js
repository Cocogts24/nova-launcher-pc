// =====================================================================
//  Les missions, points et niveaux ont été retirés de Nova.
//  Ce fichier garde seulement les petites fonctions dont le reste a besoin.
//  (Les données déjà enregistrées ne sont pas effacées.)
// =====================================================================
const todayKey = () => dayKey(new Date());
const isGame = (e) => catOf(e) === 'Jeux';
const prog = () => (state.progress ||= { claimed: {} });

function levelInfo() { return { lvl: 99 }; } // toutes les couleurs sont disponibles
function gameMissions() { return []; }
function dailyMissions() { return []; }
function renderLevel() {}
function missionBadge() { return document.createDocumentFragment(); }
function openMissions() {}
function renderMissions() {}
function refreshMissionsUI() { if (typeof renderStats === 'function') renderStats(); }
async function onLaunched() { refreshMissionsUI(); }
function konamiFound() { toast(null, 'Code Konami : mode rétro activé !', false, 'gamepad'); }
