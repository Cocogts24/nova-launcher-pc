# Nova Launcher (PC)

**Every game on your Windows PC in one console-style launcher. Free, no account, nothing sent.**
**Tous les jeux de ton PC Windows dans un seul launcher façon console. Gratuit, sans compte, rien n'est envoyé.**

Download / Télécharger : **https://cocogts.itch.io/nova-launcher** (Windows 10/11, 64-bit, 84 MB)

![Nova Launcher home screen](publication/captures/01-accueil.png)

---

## English

Nova gathers every game installed on your PC into one interface and launches it in one click, update included.

- **Finds your games by itself**, even without a Desktop shortcut, by reading the stores' own files: Steam, Epic Games, Riot, Battle.net, Ankama (Dofus, Wakfu), Google Play Games, Microsoft Store, Ubisoft Connect, GOG Galaxy and the EA app.
- **One Play button, update included.** The button goes through the game's store, which updates first, then the game starts.
- **Games only.** Clients and stores are set aside in their own category.
- **Real cover art** for Steam and Epic games, HD icons for the rest, your own picture if you prefer.
- **Install Steam games from Nova**, with a list of popular free games.
- **Playtime per game**, counted on your PC and kept there.
- **Some soul**: a cult film quote at every launch (38 of them), a wheel that picks a game when you can't decide, 10 seasonal and holiday themes.
- **French and English.** Ctrl + Alt + Space brings Nova up from anywhere; type anywhere to search.
- **No account, no ads, no telemetry.** A "Report a missing game" button in Settings prepares an anonymous report that you paste by hand on the itch.io page.

| Game page | The wheel | Christmas theme |
|---|---|---|
| ![Game page](publication/captures/03-fiche-du-jeu.png) | ![The wheel](publication/captures/04-roue-du-hasard.png) | ![Christmas](publication/captures/02-accueil-noel.png) |

### Install

1. Download `Nova-Setup-<version>.exe` from https://cocogts.itch.io/nova-launcher and run it.
2. Windows may show "Windows protected your PC": the installer is not code-signed (a certificate costs a few hundred euros a year). Click **More info**, then **Run anyway**.
3. Choose the folder, done. A Nova Launcher shortcut appears on the Desktop.

Nova never modifies your games: updates and installations are still done by Steam, Epic and the other stores.

### Privacy

Nova collects nothing and sends nothing. To find your games it reads the Desktop shortcuts, the Steam and Epic folders, the Windows list of installed programs and the launchers' own files. Steam cover art is downloaded from Steam and cached on your disk. To count playtime, Nova checks every 20 seconds whether the game you just launched is still running (Windows process list, or the Steam registry), only during a session started from Nova. The missing-game report leaves your PC only if you paste it somewhere yourself.

### How detection works

Each store has a small reader in `stores/`, tested against copies of the real files the client writes (`test/`):

| Store | What Nova reads |
|---|---|
| Steam | `appmanifest_*.acf` in each library folder; registry key for the running game |
| Epic Games | the launcher's manifest folder |
| Riot, Battle.net, Ankama, Ubisoft Connect, GOG Galaxy, EA app, Google Play Games, Microsoft Store | each client's JSON or config files, plus the Windows uninstall registry keys (`reg.exe`, cached 60 s) |
| Desktop shortcuts | `.lnk` files and protocol shortcuts (`steam://`, `zaap://`, `battlenet://`...), merged with the store entries so a game appears once |

---

## Français

Nova range tous les jeux installés sur ton PC dans une seule interface et les lance en un clic, mise à jour comprise.

- **Il trouve tes jeux tout seul**, même sans raccourci sur le Bureau, en lisant les fichiers des boutiques : Steam, Epic Games, Riot, Battle.net, Ankama (Dofus, Wakfu), Google Play Jeux, Microsoft Store, Ubisoft Connect, GOG Galaxy et l'EA app.
- **Un seul bouton Jouer, mise à jour comprise.** Le bouton passe par la boutique du jeu, qui met à jour, puis le jeu démarre.
- **Que des jeux.** Les clients et les boutiques sont rangés à part.
- **Les vraies jaquettes** pour Steam et Epic, des icônes HD pour le reste, ta propre image si tu préfères.
- **Installer des jeux Steam depuis Nova**, avec une liste de jeux gratuits populaires.
- **Ton temps de jeu**, compté sur ton PC et gardé dessus.
- **De l'ambiance** : une réplique de film culte à chaque ouverture (38), une roue qui choisit un jeu quand tu hésites, 10 thèmes de saison et de fêtes.
- **Français et anglais.** Ctrl + Alt + Espace affiche Nova depuis n'importe où ; tape n'importe où pour chercher.
- **Sans compte, sans pub, sans télémétrie.** Le bouton « Signaler un jeu manquant » des Réglages prépare un rapport anonyme que tu colles toi-même sur la page itch.io.

### Installation

1. Télécharge `Nova-Setup-<version>.exe` sur https://cocogts.itch.io/nova-launcher et lance-le.
2. Windows peut afficher « Windows a protégé votre ordinateur » : l'installeur n'est pas signé (un certificat coûte plusieurs centaines d'euros par an). Clique sur **Informations complémentaires**, puis **Exécuter quand même**.
3. Choisis le dossier, c'est tout. Un raccourci Nova Launcher apparaît sur le Bureau.

Nova ne modifie jamais tes jeux : les mises à jour et installations restent faites par Steam, Epic et les autres boutiques.

### Vie privée

Nova ne collecte rien et n'envoie rien. Pour retrouver tes jeux, il lit les raccourcis du Bureau, les dossiers de Steam et d'Epic, la liste des programmes installés de Windows et les fichiers des launchers. Les jaquettes Steam sont téléchargées depuis Steam et gardées sur ton disque. Pour compter le temps de jeu, Nova regarde toutes les 20 secondes si le jeu que tu viens de lancer tourne encore (liste des processus Windows, ou registre pour Steam), seulement pendant une partie lancée depuis Nova. Le rapport de jeu manquant ne quitte ton PC que si tu le colles toi-même quelque part.

---

## Development / Développement

```
npm install
npm start        # run Nova from the source
npm test         # 92 automated tests (node --test)
npm run dist     # build dist/Nova-Setup-<version>.exe (electron-builder, NSIS)
```

Requirements: Node.js 20 or later, Windows. The project folder needs a short path (under 260 characters, for example `C:\Users\<you>\Documents\Nova Launcher\launcher`), otherwise NSIS cannot find its files when building the installer.

If `npm install` skips the install scripts (message about `install-scripts`), Electron is not downloaded: run `node node_modules\electron\install.js`, or extract the archive from `%LOCALAPPDATA%\electron\Cache` into `node_modules\electron\dist` and write `electron.exe` into `node_modules\electron\path.txt`.

### Layout / Organisation

- `main.js`, `preload.js` : Electron side (Desktop scan, launching, updates, installation, playtime, report).
- `stores/` : one reader per store (`battlenet.js`, `riot.js`, `ankama.js`, `googleplay.js`, `msstore.js`, `ubisoft.js`, `gog.js`, `ea.js`), `steam-epic.js` (Steam and Epic games, updates, cover art), `registry.js` (Windows registry through `reg.exe`), `lnk.js` (protocol shortcuts), `index.js` (aggregation), `playtime.js` (session tracking), `report.js` (anonymous report).
- `src/` : the interface (HTML, CSS, JS). `i18n.js` holds the English translation, `intro.js` the title screen and film quotes, `seasons.js` the themes.
- `test/` : the test suite, with fixtures copied from each client's real files.
- `tools/` : icon, cover and video-card renderers (`npm run icon`).
- `build/` : application icon.
- `publication/` : itch.io page texts, screenshots, release notes, promotion messages.
- `docs/` : design documents and implementation plans.

### Publishing / Publier

See `publication/ETAPES-ITCH.md` for the itch.io release steps.

---

## Credits and licences / Crédits et licences

- Nova Launcher's code: MIT licence, see [LICENSE](LICENSE).
- Game icons and the Nova logo: Lorc, Delapouite and contributors, [game-icons.net](https://game-icons.net), CC BY 3.0.
- Interface icons: [Phosphor Icons](https://phosphoricons.com), MIT.
- Fonts: Teko, Chakra Petch, Press Start 2P, SIL Open Font License 1.1.
- Built with [Electron](https://www.electronjs.org/).

Full texts in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md). Game cover art belongs to the games' publishers and is downloaded at run time; it is not part of this repository.

The code and texts of Nova were written with the help of an AI, as declared on the itch.io page. The icons, fonts and pictures are made by people; no generated images.
