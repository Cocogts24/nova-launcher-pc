# Montage de la vidéo de présentation (11 décembre 2026)

## Fichiers

- Source : `C:\Users\Jean Dupont\Videos\2026-12-11 16-42-20.mp4` (prise OBS de 13 min 26 s, 1280×720, 30 i/s). Les quatre
  autres enregistrements du même jour sont des essais ; aucun n'a été modifié.
- Résultat : `C:\Users\Jean Dupont\Videos\Nova Launcher - montage\`
  - `Nova Launcher - video.mp4` : sans sous-titres incrustés (à envoyer sur YouTube avec le `.srt` à côté) ;
  - `Nova Launcher - video (sous-titres).mp4` : mêmes images, sous-titres incrustés ;
  - `Nova Launcher - video.srt` : sous-titres corrigés à la main, calés sur la vidéo finale (carton d'intro compris).
- Cartons : `carton-intro.png`, `carton-outro.png` (dessinés par `tools/make-video-cards.js`, même style que la couverture itch.io).

## Ce qui a été fait

1. Transcription locale de la voix (faster-whisper, modèle small, sur ce PC : rien n'est envoyé) passage par passage, entre
   deux silences du micro, pour avoir le texte et les temps de chaque phrase.
2. Coupes : prises ratées, jurons, notes à soi-même (« montre-le dans la vidéo », « on reprend, 3, 2, 1 »), silences et
   temps morts retirés. Quand une phrase a été dite plusieurs fois, c'est la dernière prise complète qui est gardée.
   Les moments d'écran sont gardés entiers : ouverture de Nova, fiche de jeu, fenêtre Installer, réplique de film, roue,
   thèmes Noël et Halloween, passage en anglais. 13 min 26 s → 6 min 03 s de prise, 33 coupes.
3. Son : passe-haut à 80 Hz, normalisation en deux passes à −16 LUFS (niveau YouTube), pas de réduction de bruit
   (elle mangeait la voix, qui est enregistrée bas).
4. Image : passage en 1920×1080 (YouTube donne un meilleur débit en 1080p), carton d'intro 4,5 s, image figée puis
   fondu en fin de prise, carton de fin 7 s avec le lien itch.io.

## Refaire le montage (autre prise, autres coupes)

Les scripts sont dans `outils/` et travaillent dans un dossier de travail :
`chunked.py` (transcription par passage) → `montage3.py` (liste des passages gardés, texte des sous-titres, plages
à retirer, plages d'écran forcées) → `assemble.py` (coupe, mesure du son, rendu final). Il faut Python avec
`faster-whisper` (`pip install faster-whisper`) et ffmpeg (ici le paquet npm `@ffmpeg-installer/ffmpeg`).
Pour changer une coupe : modifier `KEEP`, `DROP` ou `FORCE` dans `montage3.py`, relancer, puis `assemble.py`.
