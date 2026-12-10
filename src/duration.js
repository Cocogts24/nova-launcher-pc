// Nova — format des durées de jeu : « < 1 min », « 12 min », « 1 h 05 », « 12 h 30 ».
// Script partagé : global pour le renderer, module pour les tests Node.
function formatDuration(seconds) {
  const s = Math.max(0, Math.floor(+seconds || 0));
  if (s < 60) return '< 1 min';
  const min = Math.floor(s / 60);
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')}`;
}
if (typeof module !== 'undefined') module.exports = { formatDuration };
