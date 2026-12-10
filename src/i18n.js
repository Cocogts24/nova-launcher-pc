// Nova Launcher — langues. Le français est la langue de base : chaque texte français
// a sa traduction anglaise ici. t('texte') renvoie la version de la langue choisie.
let LANG = localStorage.getItem('nova-lang') === 'en' ? 'en' : 'fr';

const I18N = { en: {
  // ---- Fenêtre, barre latérale, accueil ----
  'Réduire': 'Minimise', 'Agrandir': 'Maximise', 'Fermer': 'Close', 'Accueil': 'Home',
  'La roue : à quoi on joue ?': 'The wheel: what are we playing?', 'Pourquoi Nova ?': 'Why Nova?',
  'Ajouter un jeu': 'Add a game', 'Installer un jeu': 'Install a game', 'Réglages': 'Settings',
  'Rechercher un jeu…': 'Search a game…', 'LE SAVIEZ-VOUS ?': 'DID YOU KNOW?', 'Anecdote suivante': 'Next fact',
  'Continuer': 'Continue', 'Tous tes jeux': 'All your games', 'Tous tes jeux  ·  {n}': 'All your games  ·  {n}',
  'Résultats pour « {q} »  ·  {n}': 'Results for "{q}"  ·  {n}',
  'Populaires': 'Popular', 'Récents': 'Recent', 'Grille': 'Grid', 'Liste': 'List',
  'Désolé, ton jeu est dans un autre château.': 'Sorry, your game is in another castle.',
  "Glisse un raccourci ou un .exe dans la fenêtre pour l'ajouter.": 'Drop a shortcut or an .exe onto the window to add it.',
  'Lâche pour ajouter au launcher': 'Drop to add to the launcher',
  'Encore debout ? Une dernière partie ?': 'Still up? One last game?', 'Bonjour ! Bien dormi ?': 'Good morning! Sleep well?',
  'Salut ! Prêt pour une partie ?': 'Hey! Ready to play?', 'Bonsoir ! On se détend un peu ?': 'Good evening! Time to unwind?',
  'jamais lancé': 'never launched', "à l'instant": 'just now', 'il y a {n} min': '{n} min ago', 'il y a {n} h': '{n} h ago',
  'hier': 'yesterday', 'il y a {n} jours': '{n} days ago',
  // ---- Le jeu à la une ----
  'Content de te revoir !': 'Good to see you again!', 'Ça fait un moment… on y retourne ?': "It's been a while… shall we?",
  'Un de tes favoris': 'One of your favourites', 'Et si on essayait celui-là ?': 'How about this one?', "Prêt quand tu l'es": 'Ready when you are',
  'Dernière partie {a} · lancé {n} fois': 'Last played {a} · launched {n} times', 'Dernière partie {a} · lancé 1 fois': 'Last played {a} · launched once', 'Pas encore lancé depuis Nova': 'Not launched from Nova yet',
  'Jouer': 'Play', 'Ouvrir': 'Open', 'JOUER': 'PLAY', 'OUVRIR': 'OPEN', 'Fiche du jeu': 'Game page',
  'Retirer des favoris': 'Remove from favourites', 'Ajouter aux favoris': 'Add to favourites',
  'Mettre à jour et jouer': 'Update and play', 'METTRE À JOUR': 'UPDATE', 'Installation…': 'Installing…', 'INSTALLATION…': 'INSTALLING…',
  ' · via {s}': ' · via {s}', 'Installé avec {s}': 'Installed with {s}', 'La boutique': 'The store',
  'Mise à jour': 'Update', 'Mise à jour {p} %': 'Update {p}%', 'Installation {p} %': 'Installing {p}%', 'Installation': 'Installing',
  'Mise à jour disponible': 'Update available', 'Mise à jour en cours': 'Updating', 'Mise à jour en cours · {p} %': 'Updating · {p}%',
  'Installation en cours': 'Installing', 'Installation en cours · {p} %': 'Installing · {p}%',
  '{s} télécharge la mise à jour, puis le jeu se lance tout seul.': '{s} downloads the update, then the game starts by itself.',
  "S'il y a une mise à jour, {s} la fait avant de lancer le jeu.": 'If there is an update, {s} applies it before starting the game.',
  '{s} télécharge le jeu. Tu pourras jouer dès que ce sera fini.': '{s} is downloading the game. You can play as soon as it is done.',
  '{j} est à jour !': '{j} is up to date!', '{j} est installé !': '{j} is installed!', "Encore en cours d'installation…": 'Still installing…',
  // ---- Fiche du jeu ----
  'JEUX': 'GAMES', 'Jeux': 'Games', 'FAVORI': 'FAVOURITE', '{n} lancement': '{n} launch', '{n} lancements': '{n} launches',
  'Dernière partie {a}': 'Last played {a}', 'Jamais lancé depuis Nova': 'Never launched from Nova',
  '{n} jour joué': '{n} day played', '{n} jours joués': '{n} days played', "Ouvrir l'emplacement": 'Open file location',
  "On reprend là où tu t'étais arrêté ?": 'Pick up where you left off?', 'Première partie depuis Nova !': 'First game from Nova!',
  // ---- Menu, ajout, images ----
  'Choisir une image…': 'Choose a picture…', "Remettre l'image d'origine": 'Restore the original picture', 'Renommer…': 'Rename…', 'Renommer': 'Rename',
  'Réafficher': 'Show again', "Ce n'est pas un jeu (masquer)": 'Not a game (hide)', 'Retirer du launcher': 'Remove from launcher',
  'Nouvelle image enregistrée': 'New picture saved', '{n} jeu(x) ajouté(s)': '{n} game(s) added', '{n} jeux trouvés': '{n} games found',
  'Seuls les .exe, .lnk, .url et .bat sont acceptés': 'Only .exe, .lnk, .url and .bat files are accepted',
  'Ouverture de {j}…': 'Opening {j}…', "Impossible d'ouvrir : {e}": "Couldn't open: {e}",
  // ---- Stats ----
  '{n} jour': '{n} day', '{n} jours': '{n} days', 'de série': 'streak', 'lancement cette semaine': 'launch this week', 'lancements cette semaine': 'launches this week',
  'ton n°1 · {n} lancements': 'your #1 · {n} launches', 'lance un jeu pour élire ton n°1': 'play a game to crown your #1',
  'Signaler un jeu manquant': 'Report a missing game', 'Signaler un jeu manquant ou mal reconnu': 'Report a missing or misdetected game',
  'Ce rapport dit quels launchers et quels jeux Nova a trouvés sur ce PC, sans ton nom ni tes dossiers. Ajoute le nom du jeu qui manque, copie le tout et colle-le dans les commentaires de la page itch.io.': 'This report says which launchers and games Nova found on this PC, without your name or folders. Add the name of the missing game, copy it all and paste it in the comments of the itch.io page.',
  'Ouvrir la page itch.io': 'Open the itch.io page', 'Copier le rapport': 'Copy the report', 'Rapport copié': 'Report copied', 'Préparation du rapport…': 'Preparing the report…', 'Jeu manquant ou mal reconnu : ': 'Missing or misdetected game: ',
  'de jeu cette semaine': 'played this week', '{d} de jeu': '{d} played', 'dernière partie : {d}': 'last session: {d}', 'En jeu': 'Playing',
  // ---- Roue ----
  'ARCADE NOVA': 'NOVA ARCADE', 'La roue du hasard': 'The wheel of fortune', 'Relancer': 'Spin again',
  '{n} jeu sur la roue · 1 tour = 1 crédit (gratuit)': '{n} game on the wheel · 1 spin = 1 credit (free)',
  '{n} jeux sur la roue · 1 tour = 1 crédit (gratuit)': '{n} games on the wheel · 1 spin = 1 credit (free)',
  'Aucun jeu trouvé : ajoute un jeu avec le bouton +.': 'No game found: add one with the + button.',
  'INSERT COIN : appuie sur le bouton ou lance la roue à la main': 'INSERT COIN: press the button or spin the wheel by hand',
  'Rien ne va plus…': 'No more bets…',
  'Coup critique : 20 naturel !': 'Critical hit: natural 20!', 'JACKPOT !': 'JACKPOT!', 'La roue a parlé. Pas de rematch.': 'The wheel has spoken. No rematch.',
  'Le dé est jeté.': 'The die is cast.', 'Quête principale débloquée.': 'Main quest unlocked.', "Choisi par l'Élu… enfin, par la roue.": 'Chosen by the One… well, by the wheel.',
  'Gagnant, gagnant, poulet au dîner !': 'Winner winner chicken dinner!', "C'est super efficace !": "It's super effective!",
  "Le hasard fait bien les choses… ou alors c'est la Force.": "Luck works in mysterious ways… or it's the Force.",
  "Il ne peut en rester qu'un.": 'There can be only one.', 'Bienvenue au club. La première règle : on joue.': 'Welcome to the club. First rule: we play.',
  // ---- Réglages ----
  "Couleur d'accent": 'Accent colour', 'Thème de saison et de fêtes': 'Season and holiday theme', 'Taille des icônes': 'Icon size',
  "Réplique de film à l'entrée": 'Movie quote on entry', 'Langue': 'Language',
  'Ouvrir Nova au démarrage de Windows': 'Open Nova when Windows starts', 'Réduire le launcher quand un jeu démarre': 'Minimise the launcher when a game starts',
  'Effets sonores': 'Sound effects', 'Fond animé (particules)': 'Animated background (particles)', 'Afficher les jeux masqués': 'Show hidden games',
  'Astuce :': 'Tip:', "affiche le launcher de n'importe où.": 'shows the launcher from anywhere.', 'Espace': 'Space',
  'Icônes de jeu : Lorc, Delapouite & contributeurs (game-icons.net), licence CC BY 3.0. Petites icônes : Phosphor Icons, licence MIT. Polices : Teko, Chakra Petch, Press Start 2P (licence OFL).':
    'Game icons: Lorc, Delapouite & contributors (game-icons.net), CC BY 3.0 licence. Small icons: Phosphor Icons, MIT licence. Fonts: Teko, Chakra Petch, Press Start 2P (OFL licence).',
  'Rescanner le Bureau': 'Rescan the Desktop', 'Annuler': 'Cancel', 'Valider': 'OK',
  'Automatique (selon la date)': 'Automatic (by date)', 'Désactivé': 'Off', 'Thème {n} activé': '{n} theme on', 'Thème de saison désactivé': 'Seasonal theme off',
  'Au hasard à chaque ouverture': 'Random each time', 'Aucune (entrer directement)': 'None (go straight in)',
  "Nova s'ouvrira au démarrage de Windows": 'Nova will open when Windows starts', "Nova ne s'ouvrira plus au démarrage": "Nova won't open at startup anymore",
  // ---- Présentation ----
  'Tes jeux, enfin rangés': 'Your games, finally tidy', 'Rapide': 'Fast', 'Ton jeu lancé en 2 secondes': 'Your game running in 2 seconds',
  "Fini d'hésiter": 'No more dithering', 'Tu sais pas à quoi jouer ?': "Don't know what to play?", 'Fait pour toi': 'Made for you', 'Un launcher qui te ressemble': 'A launcher that feels like you',
  'Nova a trouvé <b>{n} jeux</b> sur ton PC et les a réunis au même endroit. Fini de chercher une icône au milieu du bazar.':
    'Nova found <b>{n} games</b> on your PC and gathered them all in one place. No more hunting for an icon in the mess.',
  "De n'importe où, même en plein milieu d'autre chose : <b>Ctrl + Alt + Espace</b>, tu tapes 3 lettres, <b>Entrée</b>. C'est lancé, et Nova se fait discret.":
    "From anywhere, even in the middle of something else: <b>Ctrl + Alt + Space</b>, type 3 letters, <b>Enter</b>. It's running, and Nova gets out of the way.",
  'Lance la <b>roulette Nova</b> : elle tire au sort un jeu parmi tes {n}. Plus besoin de passer 20 minutes à choisir.':
    'Spin the <b>Nova wheel</b>: it picks one of your {n} games at random. No more spending 20 minutes choosing.',
  "Mets tes jeux en <b>favoris</b>, choisis ta <b>couleur</b>, profite des <b>thèmes de fêtes</b> et d'une <b>réplique de film culte</b> à chaque ouverture.":
    'Mark games as <b>favourites</b>, pick your <b>colour</b>, enjoy <b>holiday themes</b> and a <b>cult movie quote</b> every time you open it.',
  'Passer': 'Skip', 'Suivant →': 'Next →', "C'est parti": "Let's go",
  // ---- Écran titre, réplique ----
  'Tous tes jeux. Un seul endroit.': 'All your games. One place.', 'CHARGEMENT…': 'LOADING…', 'Clique ou appuie sur Entrée': 'Click or press Enter',
  'Passer ›': 'Skip ›', 'ASTUCE : ': 'TIP: ',
  // ---- Installer un jeu ----
  "Cherche un jeu : Steam le télécharge et l'installe, et Nova suit la progression ici.": 'Search for a game: Steam downloads and installs it, and Nova tracks the progress here.',
  "Steam n'est pas installé : il faut d'abord l'installer pour télécharger des jeux depuis Nova.": "Steam isn't installed: install it first to download games from Nova.",
  'Nom du jeu…': 'Game name…', 'Jeux gratuits populaires': 'Popular free games', 'Installer': 'Install', 'Installé': 'Installed', 'Gratuit': 'Free',
  'Site officiel': 'Official site', 'Installer Steam': 'Install Steam', 'Recherche…': 'Searching…', 'Aucun résultat': 'No results', 'Recherche impossible (pas de connexion ?)': 'Search failed (no connection?)',
  "Steam prépare l'installation de {j}…": 'Steam is preparing to install {j}…', 'Page de téléchargement de {j} ouverte dans ton navigateur': "{j}'s download page opened in your browser",
  'Via {s}': 'Via {s}', 'Sur Steam': 'On Steam', 'Ouvre la page officielle de téléchargement': 'Opens the official download page',
  // ---- Saisons et fêtes ----
  'Noël': 'Christmas', 'Nouvel An': 'New Year', 'Saint-Valentin': "Valentine's Day", 'Pâques': 'Easter', '14 Juillet': 'Bastille Day',
  'Hiver': 'Winter', 'Printemps': 'Spring', 'Été': 'Summer', 'Automne': 'Autumn',
  'Joyeux Noël, joueur !': 'Merry Christmas, player!', 'Event saisonnier en cours : loot de Noël tous les jours. Ho ho ho, GG.': 'Seasonal event live: Christmas loot every day. Ho ho ho, GG.',
  'Joyeuses fêtes. Tous tes jeux sous le sapin.': 'Happy holidays. All your games under the tree.',
  'Bonne année !': 'Happy New Year!', 'Nouvelle année, nouvelles parties.': 'New year, new games.', 'Bonne année ! Que tes parties soient légendaires.': 'Happy New Year! May your games be legendary.',
  'Joyeuse Saint-Valentin': "Happy Valentine's Day", "Montre un peu d'amour à ton jeu préféré : mets-le en favori.": 'Show your favourite game some love: add it to your favourites.',
  'Ton vrai amour ? Tes jeux.': 'Your true love? Your games.',
  'Joyeuses Pâques !': 'Happy Easter!', 'Des œufs sont cachés partout… à toi de jouer !': 'Eggs are hidden everywhere… your move!', 'Chasse aux œufs… et aux victoires.': 'Egg hunt… and victory hunt.',
  'Bonne fête nationale !': 'Happy Bastille Day!', "Feu d'artifice sur Nova ce soir.": 'Fireworks over Nova tonight.', 'Bleu, blanc, rouge… et GG.': 'Blue, white, red… and GG.',
  'Joyeux Halloween…': 'Happy Halloween…', 'Les fantômes ont envahi Nova, et les Boos se cachent quand tu les regardes.': 'Ghosts have taken over Nova, and the Boos hide when you look at them.',
  'Des bonbons ou des parties ?': 'Trick or play?',
  'Ambiance hiver': 'Winter vibes', 'Winter is coming… reste au chaud, lance une partie.': 'Winter is coming… stay warm, start a game.', 'Il fait froid dehors. Reste au chaud, joue.': "It's cold outside. Stay warm, play.",
  'Le printemps est là': 'Spring is here', 'Nouvelle saison, nouveau battle pass… mais gratuit. Et la vie trouve toujours un chemin.': 'New season, new battle pass… but free. And life finds a way.',
  'Le printemps de tes parties.': 'The spring of your games.',
  "C'est l'été !": "It's summer!", "Vacances = mode Marathon. N'oublie pas la crème solaire, Mario.": "Holidays = Marathon mode. Don't forget the sunscreen, Mario.", 'Vacances = parties illimitées.': 'Holidays = unlimited games.',
  "Douce saison d'automne": 'Sweet autumn season', 'Les feuilles tombent comme des PNJ en mode difficile.': 'Leaves are falling like NPCs on hard mode.', 'Les feuilles tombent. Pas ton rang.': "Leaves fall. Your rank doesn't.",
  // ---- Code Konami ----
  "+30 VIES ! Mode rétro activé (refais le code pour l'enlever)": '+30 LIVES! Retro mode on (enter the code again to turn it off)', 'Mode rétro désactivé': 'Retro mode off',
  'Code Konami : mode rétro activé !': 'Konami code: retro mode on!',
  // ---- Phrases au lancement d'un jeu ----
  'Player 1 ready : {j}': 'Player 1 ready: {j}', 'Un {j} sauvage apparaît !': 'A wild {j} appears!', 'Nouvelle quête acceptée : {j}': 'New quest accepted: {j}',
  "Chargement de {j}… n'éteins pas la console.": "Loading {j}… don't turn off the console.", 'Do a barrel roll ! {j} décolle.': 'Do a barrel roll! {j} is taking off.',
  'Hey, listen ! {j} démarre.': 'Hey, listen! {j} is starting.', 'Wololo… tu es converti à {j}.': 'Wololo… you have been converted to {j}.', 'Rush B ! Direction {j}.': 'Rush B! Heading to {j}.',
  'Loué soit le soleil : {j} est lancé.': 'Praise the sun: {j} is running.', 'Ding ! {j} rejoint la partie.': 'Ding! {j} has joined the game.', 'Insert coin… {j} démarre.': 'Insert coin… {j} is starting.',
  'Préparez-vous au combat : {j} !': 'Prepare for battle: {j}!', 'Respawn dans {j}.': 'Respawning in {j}.', 'Point de sauvegarde atteint. Lancement de {j}.': 'Checkpoint reached. Launching {j}.',
  "Le gâteau est un mensonge, mais {j}, c'est bien réel.": 'The cake is a lie, but {j} is very real.', 'Que la Force soit avec toi dans {j}.': 'May the Force be with you in {j}.',
  "Vers l'infini et au-delà : {j} !": 'To infinity and beyond: {j}!', 'Houston, on a un… non, tout va bien : {j} démarre.': 'Houston, we have a… no, all good: {j} is starting.',
  "I'll be back. Direction {j}.": "I'll be back. Heading to {j}.", 'Il est vivant ! {j} se lance.': "It's alive! {j} is launching.", 'Tu ne passeras pas… sauf dans {j}.': 'You shall not pass… except into {j}.',
  'Moteurs du Faucon Millenium : OK. Cap sur {j}.': 'Millennium Falcon engines: OK. Course set for {j}.', "88 miles à l'heure atteints : {j} arrive.": '88 miles per hour reached: {j} is coming.',
  'Pilule rouge choisie : bienvenue dans {j}.': 'Red pill taken: welcome to {j}.', 'Mon précieuuux… {j}.': 'My precioussss… {j}.',
  // ---- Le saviez-vous : jeux ----
  "Mario s'appelait « Jumpman » dans Donkey Kong, en 1981.": 'Mario was called "Jumpman" in Donkey Kong, in 1981.',
  'Tetris a été créé en 1984 par Alexeï Pajitnov, à Moscou.': 'Tetris was created in 1984 by Alexey Pajitnov, in Moscow.',
  "Le Creeper de Minecraft est né d'une erreur en modélisant… un cochon.": "Minecraft's Creeper was born from a mistake while modelling… a pig.",
  'Le code Konami (↑↑↓↓←→←→BA) apparaît pour la première fois dans Gradius sur NES.': 'The Konami code (↑↑↓↓←→←→BA) first appeared in Gradius on the NES.',
  'Les quatre fantômes de Pac-Man ont chacun leur propre façon de te poursuivre.': "Pac-Man's four ghosts each have their own way of chasing you.",
  "Les combos de Street Fighter II sont nés d'un bug que les développeurs ont gardé.": 'Street Fighter II combos came from a bug the developers decided to keep.',
  "Lara Croft devait au départ s'appeler Laura Cruz.": 'Lara Croft was originally going to be called Laura Cruz.',
  "Sonic a failli s'appeler « Mr. Needlemouse ».": 'Sonic was almost named "Mr. Needlemouse".',
  'Le premier « easter egg » célèbre se cache dans Adventure, sur Atari 2600 (1979).': 'The first famous easter egg hides in Adventure, on the Atari 2600 (1979).',
  'Dans Les Sims, « Sul sul » veut dire bonjour en simlish.': 'In The Sims, "Sul sul" means hello in Simlish.',
  'Doom tourne sur à peu près tout : calculatrices, imprimantes, frigos connectés…': 'Doom runs on just about anything: calculators, printers, smart fridges…',
  "Kirby s'appelait « Popopo » pendant son développement.": 'Kirby was called "Popopo" during development.',
  "Computer Space (1971) est le premier jeu d'arcade vendu dans le commerce.": 'Computer Space (1971) was the first commercially sold arcade game.',
  "Pong (1972) a lancé Atari et l'arcade dans les bars du monde entier.": 'Pong (1972) launched Atari and brought arcades into bars all over the world.',
  'Dans Zelda, « Link » est le lien entre le joueur et le héros.': 'In Zelda, "Link" is the link between the player and the hero.',
  'Le premier Dofus est sorti en 2004, développé par Ankama à Roubaix.': 'The first Dofus came out in 2004, developed by Ankama in Roubaix, France.',
  "Rocket League est la suite d'un jeu au nom improbable : Supersonic Acrobatic Rocket-Powered Battle-Cars.": 'Rocket League is the sequel to a game with an unlikely name: Supersonic Acrobatic Rocket-Powered Battle-Cars.',
  "Hearthstone a été créé chez Blizzard par une toute petite équipe d'une quinzaine de personnes.": 'Hearthstone was created at Blizzard by a tiny team of about fifteen people.',
  'Clash Royale reprend les personnages de Clash of Clans, sorti 4 ans plus tôt.': 'Clash Royale reuses the characters of Clash of Clans, released 4 years earlier.',
  "Pikachu, c'est en gros « pika » (étincelle) + « chu » (le cri de la souris).": 'Pikachu is roughly "pika" (sparkle) + "chu" (the squeak of a mouse).',
  // ---- Le saviez-vous : cinéma ----
  "Le Faucon Millenium a fait le raid de Kessel en moins de 12 parsecs… alors qu'un parsec est une distance, pas une durée.": 'The Millennium Falcon made the Kessel Run in less than 12 parsecs… even though a parsec is a distance, not a time.',
  "Le cri de Chewbacca mélange des sons d'ours, de morse, de lion et de blaireau.": "Chewbacca's roar mixes sounds of bears, walruses, lions and badgers.",
  "Le bourdonnement des sabres laser vient du moteur d'un vieux projecteur de cinéma.": 'The hum of the lightsabers comes from the motor of an old film projector.',
  "Dans Retour vers le futur, la DeLorean doit atteindre 88 miles à l'heure, soit environ 141 km/h.": 'In Back to the Future, the DeLorean has to reach 88 miles per hour, about 141 km/h.',
  'Le code vert de Matrix est fait de caractères japonais… tirés de recettes de sushis.': "The Matrix's green code is made of Japanese characters… taken from sushi recipes.",
  'Le rugissement du T-Rex de Jurassic Park mélange un bébé éléphant, un tigre et un alligator.': "Jurassic Park's T-Rex roar mixes a baby elephant, a tiger and an alligator.",
  "Buzz l'Éclair a failli s'appeler « Lunar Larry ».": 'Buzz Lightyear was almost called "Lunar Larry".',
  "Sur le tournage des Dents de la mer, l'équipe surnommait le requin mécanique « Bruce ».": 'On the set of Jaws, the crew nicknamed the mechanical shark "Bruce".',
  'Gollum a été joué en capture de mouvement par Andy Serkis.': 'Gollum was played in motion capture by Andy Serkis.',
  "Dans Le Seigneur des Anneaux, Viggo Mortensen s'est cassé deux orteils en frappant un casque… et la prise a été gardée.": 'In The Lord of the Rings, Viggo Mortensen broke two toes kicking a helmet… and the take was kept.',
  "À la gare de King's Cross, à Londres, un chariot à moitié enfoncé dans le mur marque la voie 9 ¾.": "At King's Cross station in London, a trolley half-sunk into the wall marks Platform 9¾.",
  'Pour Interstellar, le trou noir a été calculé avec l\'aide du physicien Kip Thorne.': 'For Interstellar, the black hole was computed with help from physicist Kip Thorne.',
  // ---- Répliques de films (version originale) ----
  'Que la Force soit avec toi.': 'May the Force be with you.', 'Star Wars (1977) · à bord du Faucon Millenium': 'Star Wars (1977) · aboard the Millennium Falcon',
  'Tu vois, le monde se divise en deux catégories…': "You see, in this world there's two kinds of people, my friend…", 'Le Bon, la Brute et le Truand (1966)': 'The Good, the Bad and the Ugly (1966)',
  'Suis le lapin blanc.': 'Follow the white rabbit.', 'Matrix (1999)': 'The Matrix (1999)',
  "Là où on va, on n'a pas besoin de route.": "Where we're going, we don't need roads.", 'Retour vers le futur (1985)': 'Back to the Future (1985)',
  'Tu es un sorcier, Harry.': "You're a wizard, Harry.", "Harry Potter à l'école des sorciers (2001)": "Harry Potter and the Philosopher's Stone (2001)",
  'La vie trouve toujours un chemin.': 'Life finds a way.',
  'Parlez, ami, et entrez.': 'Speak, friend, and enter.', "Le Seigneur des Anneaux : la Communauté de l'anneau (2001)": 'The Lord of the Rings: The Fellowship of the Ring (2001)',
  'Des serpents… Pourquoi fallait-il que ce soit des serpents ?': 'Snakes. Why did it have to be snakes?', "Les Aventuriers de l'arche perdue (1981)": 'Raiders of the Lost Ark (1981)',
  'Game over, mec ! Game over !': 'Game over, man! Game over!', 'Aliens, le retour (1986)': 'Aliens (1986)',
  "Vers l'infini et au-delà !": 'To infinity and beyond!', 'Longue vie et prospérité.': 'Live long and prosper.',
  "Je vais lui faire une offre qu'il ne pourra pas refuser.": "I'm gonna make him an offer he can't refuse.", 'Le Parrain (1972)': 'The Godfather (1972)',
  "Louis, je crois que c'est le début d'une belle amitié.": 'Louis, I think this is the beginning of a beautiful friendship.',
  "C'est à moi que tu parles ?": "You talkin' to me?",
  "Toto, j'ai l'impression que nous ne sommes plus au Kansas.": "Toto, I've a feeling we're not in Kansas anymore.", "Le Magicien d'Oz (1939)": 'The Wizard of Oz (1939)',
  'Houston, on a un problème.': 'Houston, we have a problem.',
  'Il va nous falloir un plus gros bateau.': "You're gonna need a bigger boat.", 'Les Dents de la mer (1975)': 'Jaws (1975)',
  'E.T. téléphone maison.': 'E.T. phone home.', "E.T. l'extra-terrestre (1982)": 'E.T. the Extra-Terrestrial (1982)',
  'Je suis le roi du monde !': "I'm the king of the world!",
  'La première règle du Fight Club : on ne parle pas du Fight Club.': 'The first rule of Fight Club is: you do not talk about Fight Club.',
  "La vie, c'est comme une boîte de chocolats.": 'Life is like a box of chocolates.',
  "Les cons, ça ose tout. C'est même à ça qu'on les reconnaît.": "Idiots dare anything. That's actually how you can tell them apart.",
  'Comment est votre blanquette ?': "How's your blanquette?", "OSS 117 : Le Caire, nid d'espions (2006)": 'OSS 117: Cairo, Nest of Spies (2006)',
  "Il s'appelle Juste Leblanc.": 'His name is Juste Leblanc.', 'Le Dîner de cons (1998)': 'The Dinner Game (1998)',
  'Hakuna Matata !': 'Hakuna Matata!', 'Le Roi Lion (1994)': 'The Lion King (1994)',
  "Ce que l'on fait dans la vie résonne dans l'éternité.": 'What we do in life echoes in eternity.',
  'Adrienne !': 'Adrian!', "J'ai besoin de vitesse !": 'I feel the need… the need for speed!',
  'Non. Je suis ton père.': 'No. I am your father.', "L'Empire contre-attaque (1980)": 'The Empire Strikes Back (1980)',
  "Here's Johnny !": "Here's Johnny!", 'Shining (1980)': 'The Shining (1980)',
  'Dis bonjour à mon petit ami !': 'Say hello to my little friend!',
  'Multipass !': 'Multipass!', 'Le Cinquième Élément (1997)': 'The Fifth Element (1997)',
  'Sur un malentendu, ça peut marcher.': 'On a misunderstanding, it might just work.', 'Les Bronzés font du ski (1979)': 'French Fried Vacation 2 (1979)',
  'Qui vous allez appeler ? SOS Fantômes !': 'Who you gonna call? Ghostbusters!', 'SOS Fantômes (1984)': 'Ghostbusters (1984)',
  'Pourquoi tant de sérieux ?': 'Why so serious?',
  'On ne laisse pas Bébé dans un coin.': 'Nobody puts Baby in a corner.',
} };

// Traduit un texte (et remplace les {variables})
// Pluriel : le français met le singulier à 0, l'anglais le pluriel
const plural = (n) => (LANG === 'en' ? n !== 1 : n > 1);
function t(s, vars) {
  let out = LANG === 'en' && typeof s === 'string' && I18N.en[s] != null ? I18N.en[s] : s;
  if (vars && typeof out === 'string') for (const k in vars) out = out.split('{' + k + '}').join(vars[k]);
  return out;
}

// Traduit les textes écrits en dur dans index.html
function translateDom(root = document.body) {
  if (LANG !== 'en') return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), nodes = [];
  let n; while ((n = walker.nextNode())) nodes.push(n);
  for (const node of nodes) {
    if (['SCRIPT', 'STYLE'].includes(node.parentNode?.nodeName)) continue;
    const raw = node.nodeValue, key = raw.trim();
    if (key && I18N.en[key]) node.nodeValue = raw.replace(key, I18N.en[key]);
  }
  for (const attr of ['placeholder', 'title', 'data-tip', 'aria-label'])
    root.querySelectorAll(`[${attr}]`).forEach((e) => { const tr = I18N.en[(e.getAttribute(attr) || '').trim()]; if (tr) e.setAttribute(attr, tr); });
}
document.documentElement.lang = LANG;
translateDom();
