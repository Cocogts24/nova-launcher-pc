// Nova — lancement détaché d'un programme avec ses arguments : client d'une boutique (Battle.net, Riot, GOG…)
// ou explorer.exe pour une application du Microsoft Store. Rend '' si le programme a démarré, sinon le message d'erreur.
const { spawn } = require('child_process');

function isLaunchSpec(spec) {
  return !!spec && typeof spec === 'object' && typeof spec.file === 'string' && spec.file.length > 0
    && Array.isArray(spec.args) && spec.args.every((a) => typeof a === 'string');
}

function launchDetached(spec, opts = {}) {
  if (!isLaunchSpec(spec)) return Promise.resolve('Commande de lancement invalide');
  return new Promise((done) => {
    try {
      const child = spawn(spec.file, spec.args, { detached: true, stdio: 'ignore', windowsHide: false, ...opts });
      child.once('spawn', () => { child.unref(); done(''); });
      child.once('error', (x) => done(String(x.message || x))); // ex. ENOENT : programme introuvable
    } catch (x) { done(String(x.message || x)); }
  });
}

module.exports = { isLaunchSpec, launchDetached };
