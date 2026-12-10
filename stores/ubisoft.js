// Nova — jeux Ubisoft Connect (registre Ubisoft\Launcher\Installs, détails dans « Uplay Install <id> »)
const path = require('path');
const { stripIcon, firstExe } = require('./util');

function ubisoftGames(reg, deps) {
  const out = [];
  for (const { id, dir: rawDir } of reg.ubisoft || []) {
    const dir = String(rawDir || '').replace(/[\\/]+$/, '');
    if (!id || !dir || !deps.exists(dir)) continue;
    const info = (reg.uninstall || []).find((e) => e.key === `Uplay Install ${id}`);
    const exe = (info && stripIcon(info.icon)) || firstExe(dir, deps);
    out.push({
      kind: 'ubisoft', id, name: (info && info.name) || path.basename(dir), dir, exe, iconPath: exe,
      launch: `uplay://launch/${id}/0`,
      match: [`uplay://launch/${id}`],
    });
  }
  return out;
}

module.exports = { ubisoftGames };
