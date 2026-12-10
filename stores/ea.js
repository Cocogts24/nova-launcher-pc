// Nova — jeux de l'EA app (registre Uninstall, éditeur « Electronic Arts »), lancés par l'EA app via leur contentID
const path = require('path');
const { stripIcon, firstExe } = require('./util');

// Le client lui-même et ses outils (anticheat, service de fond) ont aussi « Electronic Arts » pour éditeur
const NOT_GAMES = /^(ea app|ea desktop|origin|ea anticheat|ea anti-cheat|ea background service)\b/i;

function eaGames(reg, deps) {
  const out = [];
  for (const e of reg.uninstall || []) {
    if (!/^electronic arts$/i.test(e.publisher) || NOT_GAMES.test(e.name) || !e.dir || !deps.exists(e.dir)) continue;
    const manifest = path.join(e.dir, '__Installer', 'installerdata.xml');
    let contentId = null;
    if (deps.exists(manifest)) {
      try { contentId = (String(deps.readFile(manifest)).match(/<contentID>\s*([^<\s]+)\s*<\/contentID>/i) || [])[1] || null; } catch {}
    }
    const exe = stripIcon(e.icon) || firstExe(e.dir, deps);
    out.push({
      kind: 'ea', id: contentId || e.key, name: e.name, dir: e.dir, exe, iconPath: exe,
      launch: contentId ? `origin2://game/launch?offerIds=${contentId}&autoDownload=1` : exe,
      match: contentId ? [`offerids=${contentId.toLowerCase()}`] : [],
    });
  }
  return out;
}

module.exports = { eaGames };
