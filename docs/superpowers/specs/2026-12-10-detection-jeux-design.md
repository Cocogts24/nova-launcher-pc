# Détection des jeux installés sans raccourci — design

Date : 10 décembre 2026. Validé le 10 décembre 2026 (« Oui, code-la »).

## Intention

Quelqu'un qui installe Nova doit voir tous ses jeux dès la première ouverture,
sans dépendre des raccourcis du Bureau. Nova lit déjà Steam et Epic ; il doit
aussi lire Battle.net, Riot, Ankama, Google Play Games, Microsoft Store/Xbox,
Ubisoft, GOG et EA.

## Objectifs / non-objectifs

- Objectif : chaque jeu installé par une de ces boutiques apparaît une seule
  fois, avec un nom lisible, une icône en grand et un bouton Jouer qui passe
  par la boutique (mise à jour d'abord, puis lancement) quand elle le permet.
- Non-objectif : détecter « à l'aveugle » tout programme installé (trop de
  faux jeux). Les jeux hors boutique passent toujours par « Ajouter une appli ».
- Non-objectif : état de mise à jour pour les nouvelles boutiques (Steam seul
  le fournit).

## Où chaque boutique enregistre ses jeux (vérifié sur ce PC)

| Boutique | Source | Lancement |
|---|---|---|
| Battle.net | Registre `Uninstall`, éditeur « Blizzard Entertainment » (sauf Battle.net lui-même) ; `UninstallString` contient `--uid=<uid>` | `Battle.net.exe --exec="launch <CODE>"` si le uid est connu (hs_beta→WTCG, wow→WoW, prometheus→Pro, fenris→Fen, diablo3→D3…), sinon l'exe du jeu |
| Riot | `C:\ProgramData\Riot Games\Metadata\<produit>.<patchline>\*.product_settings.yaml` → `product_install_full_path` existant ; TFT partage le dossier de LoL | `RiotClientServices.exe --launch-product=<p> --launch-patchline=<pl>` (chemin dans `RiotClientInstalls.json`) |
| Ankama | `%APPDATA%\zaap2\games.json` → `gameReleases["<jeu>/<release>/windows"].installLocation` ; sinon `%APPDATA%\zaap\repositories\production\<jeu>\<release>\release.json` | `zaap://Krosmoz/game/<jeu>/<release>/windows?launch` |
| Google Play Games | Raccourcis `.lnk` du dossier « Google Play Games » du menu Démarrer (utilisateur et commun) | le lien `googleplaygames://launch/?id=…` du raccourci |
| Microsoft Store / Xbox | Registre `HKCU\…\AppModel\Repository\Packages\*` → `PackageRootFolder` contenant `MicrosoftGame.config` ; nom dans `DefaultDisplayName`, AppId et logo dans `AppxManifest.xml` | `explorer.exe shell:AppsFolder\<famille>!<AppId>` |
| Ubisoft | Registre `HKLM\…\Ubisoft\Launcher\Installs\<id>\InstallDir` ; nom/icône via `Uninstall\Uplay Install <id>` | `uplay://launch/<id>/0` |
| GOG | Registre `HKLM\…\GOG.com\Games\<id>` (gameName, path, exe, dependsOn vide) | `GalaxyClient.exe /command=runGame /gameId=<id> /path="…"`, sinon l'exe |
| EA | Registre `Uninstall`, éditeur « Electronic Arts » (sauf l'EA app) ; `__Installer\installerdata.xml` pour le contentID | `origin2://game/launch?offerIds=<id>` si trouvé, sinon l'exe |

Le registre est lu une fois par scan, par un seul processus PowerShell qui
sort du JSON en UTF-8 (`Get-ItemProperty` sur les ruches Uninstall, Ubisoft,
GOG et les paquets AppModel). `reg.exe` a été écarté : il écrit dans la page
de code OEM et casse les accents des chemins (« Jérôme » devient `J\x82r\x93me`).

## Fusion avec les raccourcis du Bureau

Un jeu de boutique est « le même » qu'un raccourci du Bureau si le raccourci
pointe dans son dossier d'installation, si son lien contient le même
identifiant (zaap, googleplaygames) ou si les noms normalisés sont égaux. Dans
ce cas on ne l'ajoute pas ; le raccourci reçoit `store` (mention « via X »).
Sinon on ajoute une entrée `source: 'boutique'`, catégorie Jeux.

## Icônes et lancement

- Icône : `iconFor(exe du jeu)` dans main.js (256 px) ou le `.ico/.png`
  fourni par la boutique (Google Play, Microsoft Store, Ankama `shortcut.ico`).
  Epic en profite aussi (`InstallLocation` + `LaunchExecutable`).
- Lancement : `launch` est soit une URL (comme aujourd'hui), soit
  `{ file, args }` que le handler IPC `launch` exécute avec `spawn` détaché.

## Approches considérées

1. **Un lecteur par boutique** (retenue) : fiable, même modèle que Steam/Epic.
2. Scan générique du registre « Uninstall » et du menu Démarrer : rapide à
   écrire, mais plein de faux jeux (outils, trackers, launchers).
3. Seulement les raccourcis du menu Démarrer : ne couvre ni Battle.net ni Riot
   ni le Microsoft Store proprement.

## Tests

`node --test` (Node 26). Les lecteurs sont découpés en fonctions pures
(texte → objets) testées avec de faux fichiers/sorties `reg query` dans
`test/`. Ubisoft, GOG et EA ne sont vérifiés que par ces tests : aucun jeu de
ces boutiques n'est installé ici.

## Laissé au constructeur

Noms exacts des codes Battle.net et des produits Riot, choix de l'exe pour
l'icône quand un dossier en contient plusieurs, et l'ordre des entrées.
