# Mettre Nova en ligne sur itch.io — étapes

Il faut un compte itch.io (gratuit) : https://itch.io/register

1. Connecte-toi, puis va sur https://itch.io/game/new (menu « Upload new project »).
2. **Title** : Nova Launcher. **Project URL** : nova-launcher (ou ce que tu veux).
3. **Classification** : Tool. **Kind of project** : Downloadable.
4. **Pricing** : « No payments » (gratuit).
5. **Uploads** : clique sur « Upload files » et choisis `dist/Nova-Setup-1.0.0.exe`
   (environ 100 Mo). Coche **Windows** à côté du fichier, et coche « This file will be played in the browser » : NON (laisse décoché).
6. **Description** : colle le texte du fichier `page-itch.md` (section Description).
7. **Cover image** : `publication/cover-630x500.png`.
8. **Screenshots** : ajoute les images du dossier `publication/captures`.
9. **Genre / Tags** : launcher, games, windows, utility, free.
10. **Visibility & access** : « Public », puis **Save & view page**.

Après publication, le lien sera du type https://TON-PSEUDO.itch.io/nova-launcher

## Mettre à jour plus tard
1. Change le numéro de version dans `package.json` (par exemple 1.0.1).
2. Lance `npm run dist` : le nouvel installeur apparaît dans `dist/`.
3. Sur itch.io, page du projet › Edit › Uploads : remplace le fichier.

## Publié le 10 décembre 2026

- Page publique : https://cocogts.itch.io/nova-launcher
- Page d'édition : https://itch.io/game/edit/5570459
- Fichier en ligne : Nova-Setup-1.0.0.exe (version 1.0.0, logo « spiky-explosion » de game-icons.net)
- Pour une mise à jour : reconstruire l'installeur (`npm run dist`, depuis un chemin court), puis sur la page d'édition
  supprimer l'ancien fichier, « Upload files » avec le nouveau, cocher Windows, enregistrer.
- Le projet vit maintenant dans `Documents\Nova Launcher\launcher` (chemin court : `npm run dist` y marche directement).

## Mise à jour 1.1.0 (10 décembre 2026)

- Fichier en ligne : Nova-Setup-1.1.0.exe (détection des jeux installés sans raccourci : Battle.net, Riot, Ankama, Google Play Jeux, Microsoft Store, Ubisoft, GOG, EA).
- L'ancien Nova-Setup-1.0.0.exe a été **supprimé** de la page (bouton « Delete file », suppression définitive, confirmée par une case à cocher dans la boîte de dialogue itch.io). Seul Nova-Setup-1.1.0.exe reste en ligne.
- Description de la page : section « Nouveau dans la version 1.1 » (FR et EN) et paragraphe « Vie privée » mis à jour, textes dans `page-itch.md`.
- Marche à suivre qui a fonctionné : envoyer le nouveau fichier avec « Upload files » (il s'ajoute sous l'ancien), cocher Windows dessus, masquer ou supprimer l'ancien, Save, puis vérifier la page publique en navigation privée.

## Devlog 1.1.0 (10 décembre 2026)

- Publié : https://cocogts.itch.io/nova-launcher/devlog/1849408/version-110-nova-trouve-tes-jeux-mme-sans-raccourci
- Texte dans `devlog-1.1.0.md`. Type « Mise à jour ou annonce générale », langues French + English, commentaires activés.
- Pour un prochain devlog : page du projet › « New devlog » (https://itch.io/dashboard/game/5570459/new-devlog), titre, type de publication, texte, langues, cocher « Publié », Enregistrer.

## Mise à jour 1.2.0 (11 décembre 2026)

- Installeur construit : `dist/Nova-Setup-1.2.0.exe` (temps de jeu, bouton « Signaler un jeu manquant », écriture atomique des données). Copie sur le Bureau pour l'envoi.
- Textes : section « Nouveau dans la version 1.2 » (FR et EN) et paragraphe « Vie privée » dans `page-itch.md` ; devlog dans `devlog-1.2.0.md`.
- Même marche à suivre que la 1.1 : « Upload files » avec le nouveau fichier, cocher Windows, supprimer l'ancien (case de confirmation), mettre la description à jour, Save, vérifier la page publique sans être connecté, puis publier le devlog.

## Publié 1.2.0 (11 décembre 2026)

- Fichier en ligne : Nova-Setup-1.2.0.exe, coché Windows. L'ancien 1.1.0 a disparu de la liste au moment de l'envoi (itch.io l'a remplacé), rien à supprimer.
- Description : sections « Nouveau dans la version 1.2 » (FR et EN), nom du fichier et paragraphe « Vie privée » mis à jour dans l'éditeur (zone de texte `game[description]` + couche Redactor), puis Save. Page publique vérifiée sans connexion.
- Devlog publié : https://cocogts.itch.io/nova-launcher/devlog/1849896/version-120-ton-temps-de-jeu-et-un-bouton-pour-signaler-un-jeu-manquant (texte dans `devlog-1.2.0.md`, type « Mise à jour ou annonce générale », langues fr + en, commentaires activés).

## Annonce sur le forum itch.io (11 décembre 2026)

Sujet posté dans Community > Release Announcements : https://itch.io/t/7699876/nova-launcher-12-a-free-console-style-launcher-for-every-game-on-your-windows-pc
Le texte est la section 4 de `messages-promo.md`. Les réponses aux commentaires se font sur cette page du forum.

## Code source (11 décembre 2026)

Le code est public sur https://github.com/Cocogts24/nova-launcher-pc (licence MIT). La page itch.io le mentionne dans les sections « Le code est ouvert » et « Open source ».

## Article dev.to (11 décembre 2026)

https://dev.to/cocogts24/i-built-a-console-style-game-launcher-for-windows-that-reads-10-stores-without-any-api-31c1

Attention : la traduction automatique de Chrome casse l'éditeur dev.to (il refuse d'enregistrer). Mettre dev.to en « Ne jamais traduire ce site » avant d'écrire.

## Fiche AlternativeTo (11 décembre 2026)

Soumise sous le nom « Nova Launcher for PC », en attente de relecture par AlternativeTo (file normale, délai inconnu). Suivi : https://alternativeto.net/my-submissions/ . Tags : game-launcher, game-library-management, gaming-utility, steam. Licence MIT, code source renseigné.
