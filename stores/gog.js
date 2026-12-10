// Nova — jeux GOG (registre GOG.com\Games), lancés par GOG Galaxy s'il est installé
const path = require('path');

function gogGames(reg, deps) {
  const galaxy = reg.galaxy ? path.join(reg.galaxy, 'GalaxyClient.exe') : null;
  const viaGalaxy = galaxy && deps.exists(galaxy) ? galaxy : null;
  const out = [];
  for (const g of reg.gog || []) {
    if (!g.id || g.dependsOn || !g.path || !deps.exists(g.path)) continue; // dependsOn : un DLC
    const exe = g.exe ? path.join(g.path, g.exe) : null;
    out.push({
      kind: 'gog', id: g.id, name: g.name || path.basename(g.path), dir: g.path, exe, iconPath: exe,
      launch: viaGalaxy ? { file: viaGalaxy, args: ['/command=runGame', `/gameId=${g.id}`, `/path=${g.path}`] } : exe,
      match: [`/gameid=${g.id}`],
    });
  }
  return out;
}

module.exports = { gogGames };
