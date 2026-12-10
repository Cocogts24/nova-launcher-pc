// Nova — lecture du registre Windows en une seule passe, via PowerShell qui sort du JSON UTF-8.
// (reg.exe écrit dans la page de code OEM et casse les accents des chemins.)
const { execFile } = require('child_process');

const EMPTY_REGISTRY = Object.freeze({ uninstall: [], ubisoft: [], gog: [], galaxy: null, appx: [] });

// Tout ce dont les boutiques ont besoin, en un seul processus (~1 s)
const PS_SCRIPT = [
  "[Console]::OutputEncoding = [Text.Encoding]::UTF8",
  "$ErrorActionPreference = 'SilentlyContinue'",
  "$u = Get-ItemProperty 'HKLM:\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKCU:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*' | Select-Object PSChildName, DisplayName, Publisher, InstallLocation, DisplayIcon, UninstallString",
  "$ubi = Get-ChildItem 'HKLM:\\SOFTWARE\\WOW6432Node\\Ubisoft\\Launcher\\Installs' | ForEach-Object { [pscustomobject]@{ id = $_.PSChildName; dir = (Get-ItemProperty $_.PSPath).InstallDir } }",
  "$gog = Get-ChildItem 'HKLM:\\SOFTWARE\\WOW6432Node\\GOG.com\\Games' | ForEach-Object { $p = Get-ItemProperty $_.PSPath; [pscustomobject]@{ id = $_.PSChildName; gameName = $p.gameName; path = $p.path; exe = $p.exe; dependsOn = $p.dependsOn } }",
  "$galaxy = (Get-ItemProperty 'HKLM:\\SOFTWARE\\WOW6432Node\\GOG.com\\GalaxyClient\\paths').client",
  "$appx = Get-ChildItem 'HKCU:\\Software\\Classes\\Local Settings\\Software\\Microsoft\\Windows\\CurrentVersion\\AppModel\\Repository\\Packages' | ForEach-Object { [pscustomobject]@{ id = $_.PSChildName; root = (Get-ItemProperty $_.PSPath).PackageRootFolder } }",
  "$o = [pscustomobject]@{ uninstall = @($u); ubisoft = @($ubi); gog = @($gog); galaxy = $galaxy; appx = @($appx) }",
  "ConvertTo-Json -InputObject $o -Compress -Depth 4",
].join('; ');

// PowerShell rend `null` pour une liste vide et un objet seul pour une liste à un élément
const asList = (v) => (Array.isArray(v) ? v : v == null ? [] : [v]);
const str = (v) => (v == null ? '' : String(v));

function parseRegistryJson(text) {
  let j;
  try { j = JSON.parse(String(text || '').replace(/^﻿/, '')); } catch { return EMPTY_REGISTRY; }
  if (!j || typeof j !== 'object') return EMPTY_REGISTRY;
  return {
    uninstall: asList(j.uninstall).filter(Boolean).map((e) => ({
      key: str(e.PSChildName), name: str(e.DisplayName), publisher: str(e.Publisher),
      dir: str(e.InstallLocation), icon: str(e.DisplayIcon), uninstall: str(e.UninstallString),
    })),
    ubisoft: asList(j.ubisoft).filter(Boolean).map((e) => ({ id: str(e.id), dir: str(e.dir) })),
    gog: asList(j.gog).filter(Boolean).map((e) => ({ id: str(e.id), name: str(e.gameName), path: str(e.path), exe: str(e.exe), dependsOn: str(e.dependsOn) })),
    galaxy: j.galaxy ? String(j.galaxy) : null,
    appx: asList(j.appx).filter(Boolean).map((e) => ({ id: str(e.id), root: str(e.root) })),
  };
}

// Une lecture réussie est gardée 60 s : un rescan (ajout d'un raccourci, installation Steam) ne relance pas PowerShell
let cache = null; // { at, value }
const resetRegistryCache = () => { cache = null; };

// exec : injectable pour les tests (signature de child_process.execFile). Un PowerShell qui ne répond pas
// (antivirus, stratégie d'entreprise) est tué après 20 s : Nova affiche alors les jeux sans ces boutiques.
function readRegistry(exec = execFile, { maxAge = 60000, now = Date.now } = {}) {
  if (cache && now() - cache.at < maxAge) return Promise.resolve(cache.value);
  return new Promise((resolve) => {
    exec('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', PS_SCRIPT],
      { maxBuffer: 32e6, windowsHide: true, encoding: 'utf8', timeout: 20000, killSignal: 'SIGKILL' },
      (err, stdout) => {
        if (err && !stdout) return resolve(EMPTY_REGISTRY); // un échec n'est pas mémorisé : le prochain scan réessaie
        const value = parseRegistryJson(stdout || '');
        cache = { at: now(), value };
        resolve(value);
      });
  });
}

module.exports = { parseRegistryJson, readRegistry, resetRegistryCache, EMPTY_REGISTRY, PS_SCRIPT };
