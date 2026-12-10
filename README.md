# Nova Launcher

Tous tes jeux au même endroit, dans une interface façon console (Windows 10/11).

## Lancer en développement
```
npm install
npm start
```

## Fabriquer l'installeur Windows
```
npm run dist
```
L'installeur apparaît dans `dist/Nova-Setup-<version>.exe`.

Attention : le dossier du projet doit avoir un chemin court (`C:\Users\<toi>\Documents\Nova Launcher\launcher` convient).
Au-delà de 260 caractères, l'outil NSIS qui fabrique l'installeur ne trouve plus ses fichiers.

Si `npm install` saute les scripts d'installation (message « install-scripts »), Electron n'est pas téléchargé :
lance `node node_modules\electron\install.js`, ou extrais l'archive du cache `%LOCALAPPDATA%\electron\Cache`
dans `node_modules\electron\dist` et écris `electron.exe` dans `node_modules\electron\path.txt`.

## Publier sur itch.io
Voir `publication/ETAPES-ITCH.md`. Les textes de la page sont dans `publication/page-itch.md`,
la couverture dans `publication/cover-630x500.png` et les captures dans `publication/captures/`.

## Organisation
- `main.js`, `preload.js` : partie Electron (scan du Bureau, lancement, mises à jour, installation).
- `stores/` : les boutiques. `steam-epic.js` (jeux Steam et Epic, mises à jour, images), `registry.js` (registre Windows via PowerShell), `lnk.js` (URL d'un raccourci protocole), puis un lecteur par boutique (`battlenet.js`, `riot.js`, `ankama.js`, `googleplay.js`, `msstore.js`, `ubisoft.js`, `gog.js`, `ea.js`) agrégés par `index.js`. `playtime.js` : temps de jeu (surveillance d'une partie lancée depuis Nova, registre Steam ou liste des processus). `report.js` : rapport anonyme pour « Signaler un jeu manquant ». Tests dans `test/` (`npm test`).
- `src/` : l'interface (HTML, CSS, JS). `i18n.js` contient la traduction anglaise, `duration.js` le format des durées (« 1 h 05 »).
- `tools/make-icon.js` et `tools/make-cover.js` : dessinent l'icône et la couverture (`npm run icon`).
- `build/icon.png` : icône de l'application.

## Crédits
Icônes de jeu : Lorc, Delapouite et contributeurs (game-icons.net), CC BY 3.0. Petites icônes : Phosphor Icons, MIT.
Polices : Teko, Chakra Petch, Press Start 2P (OFL).
