# Temps de jeu et signalement d'un jeu manquant — design

Approuvé par l'utilisateur le 11 décembre 2026 (« Oui, code-le »).

## Intention

Deux manques relevés après la 1.1.0 :
- Nova compte les lancements et les jours de jeu, pas le temps passé. « 3 h cette semaine sur Dofus » est la
  statistique que les joueurs attendent d'un launcher.
- Les lecteurs Ubisoft, GOG, EA et Riot ne sont testés que sur des fichiers reconstitués. Les retours des
  utilisateurs sont le seul moyen de les fiabiliser, et le devlog 1.1.0 les y invite déjà : il leur faut un
  rapport facile à copier.

## Objectifs / non-objectifs

- Objectif : mesurer la durée des parties lancées depuis Nova, l'afficher sur la fiche du jeu et dans « Ton activité ».
- Objectif : un bouton dans Réglages qui produit un rapport de détection anonyme, à copier dans les commentaires itch.io.
- Non-objectif : surveiller en permanence les jeux lancés hors Nova (possible plus tard).
- Non-objectif : envoyer quoi que ce soit automatiquement. Nova ne collecte rien.
- Anti-objectif : un rapport qui contient le nom d'utilisateur Windows ou des chemins personnels.

## Contraintes

- Electron 33, Node 26, Windows 10/11, aucun module natif.
- Tests `node --test`, un fichier par module, faux systèmes de fichiers et commandes injectées.
- Textes en français avec traduction anglaise dans `src/i18n.js`.
- Pas d'image ni d'icône générée : icônes Phosphor existantes.

## Approches considérées

1. **Liste des processus par `tasklist` toutes les 20 s pendant la partie, Steam par le registre** (retenue).
   0,5 s par contrôle, noms d'exe seulement. Précision ± 20 s.
2. PowerShell `Get-Process` avec chemins complets : plus précis (chemin du jeu), ~1 s par contrôle, démarrage de
   PowerShell à chaque fois. Écartée.
3. Surveillance permanente de tous les jeux : compte aussi les parties hors Nova, mais un contrôle toutes les 20 s
   en continu. Écartée pour l'instant.

## Temps de jeu — décisions

- Suivi uniquement des parties lancées depuis Nova (comme les lancements).
- Après un lancement réussi, le processus principal surveille le jeu :
  - Steam : `reg query HKCU\Software\Valve\Steam\Apps\<appid> /v Running` = 1.
  - Autres : `tasklist /FO CSV /NH`, comparaison avec les noms d'exe candidats du jeu, en minuscules :
    l'exe connu (`store.exe`, cible du raccourci) et, à défaut, les `.exe` du dossier du jeu (`store.dir`,
    deux niveaux) ; les exe de clients/launchers connus sont exclus (ex. `battle.net.exe`, `riotclientservices.exe`).
  - Contrôle toutes les 20 s. Attente du jeu jusqu'à 10 min (mise à jour du client). Fin de session quand le jeu
    est absent deux contrôles de suite. Un seul jeu suivi à la fois : un nouveau lancement remplace la surveillance en cours.
- Données (`launcher-data.json`) :
  - `items[id].playtime` : secondes cumulées ; `items[id].lastSession` : { `at`, `seconds` }.
  - `stats.playtime[AAAA-MM-JJ]` : secondes par jour (cumul de la semaine).
  - Enregistrées à la fin de la session et toutes les 2 min pendant la partie (pas de perte si Nova est fermé).
- Interface :
  - Fiche du jeu : puce « 12 h 30 de jeu » (masquée à 0) et « dernière partie : 45 min » ; pendant la partie,
    le statut de la barre affiche « En jeu · 12 min » (événement `play:tick` du processus principal).
  - Carte « Ton activité » : « 3 h 20 cette semaine » (icône `hourglass`) remplace les « minutes gagnées ».
  - Format : `< 1 min`, `12 min`, `1 h 05`, `12 h 30`.

## Signalement — décisions

- Réglages › bouton « Signaler un jeu manquant ou mal reconnu » (sous « Rescanner le Bureau »).
- Fenêtre (modale) : une phrase d'explication, une zone de texte modifiable préremplie avec le rapport,
  boutons « Copier le rapport » (presse-papiers, confirmation par toast) et « Ouvrir la page itch.io »
  (https://cocogts.itch.io/nova-launcher), « Fermer ».
- Rapport (texte brut) : en-tête « Nova Launcher <version> · Windows <release> · <langue> », date ; launchers
  détectés (présence de Steam, Epic, Battle.net, Riot, Ankama, Google Play Jeux, Ubisoft, GOG, EA, et nombre
  de paquets Store lus) ; jeux trouvés par boutique (`kind: nom`) ; raccourcis du Bureau et leur catégorie
  (`catégorie: nom`) ; erreurs de lecture. Les chemins passent par un anonymiseur : `C:\Users\<nom>` → `C:\Users\…`.
- Construit dans le processus principal à partir du dernier scan (IPC `report:build`), module pur `stores/report.js`.

## Ce qui reste au constructeur

- Découpage en modules : `stores/playtime.js` (machine à états pure, horloge et commandes injectées),
  `stores/report.js` (texte pur), branchement dans `main.js`, `preload.js`, `src/app.js`, `src/gamepage.js`,
  `src/index.html`, `src/i18n.js`, styles.
- Les noms d'exe de clients à exclure et le format exact des durées.
