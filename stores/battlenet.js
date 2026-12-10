// Nova — jeux Blizzard installés (registre Uninstall, éditeur « Blizzard Entertainment »)
const path = require('path');
const { stripIcon } = require('./util');

const DEFAULT_BNET = 'C:\\Program Files (x86)\\Battle.net\\Battle.net.exe';

// uid (dans l'UninstallString) → code de lancement de Battle.net (--exec="launch CODE")
const BNET_CODES = {
  hs_beta: 'WTCG', wow: 'WoW', prometheus: 'Pro', fenris: 'Fen', diablo3: 'D3', osiris: 'OSI',
  s2: 'S2', s1: 'S1', heroes: 'Hero', w3: 'W3', anbs: 'ANBS', viper: 'VIPR', odin: 'ODIN',
  lazarus: 'LAZR', zeus: 'ZEUS', fore: 'FORE', auks: 'AUKS', wlby: 'WLBY', rtro: 'RTRO',
};

function battlenetGames(reg, deps) {
  const blizzard = (reg.uninstall || []).filter((e) => /^blizzard entertainment$/i.test(e.publisher));
  const client = blizzard.find((e) => /battle\.net/i.test(e.name)); // « Battle.net » ou l'ancien « Blizzard Battle.net »
  const bnetExe = client?.dir ? path.join(client.dir, 'Battle.net.exe') : DEFAULT_BNET;
  const bnet = deps.exists(bnetExe) ? bnetExe : deps.exists(DEFAULT_BNET) ? DEFAULT_BNET : null;

  const out = [];
  for (const e of blizzard) {
    if (e === client || !e.dir || !deps.exists(e.dir)) continue;
    const uid = (e.uninstall.match(/--uid=([\w.-]+)/) || [])[1] || e.key.toLowerCase();
    const exe = stripIcon(e.icon);
    const code = BNET_CODES[uid];
    out.push({
      kind: 'battlenet', id: uid, name: e.name, dir: e.dir, exe, iconPath: exe,
      launch: bnet && code ? { file: bnet, args: [`--exec=launch ${code}`] } : exe,
      match: [uid, uid.replace(/_/g, ''), ...(code ? [code.toLowerCase()] : [])], // ex. un raccourci battlenet://WTCG
    });
  }
  return out;
}

module.exports = { battlenetGames, BNET_CODES };
