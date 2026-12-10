// Nova Launcher — clins d'œil au jeu vidéo (tous genres, toutes époques)
// Chargé avant app.js : uniquement des données et de petites fonctions.

// Anecdotes vraies, affichées comme les « astuces » des écrans de chargement
const GAME_TRIVIA = [
  'Mario s\'appelait « Jumpman » dans Donkey Kong, en 1981.',
  'Tetris a été créé en 1984 par Alexeï Pajitnov, à Moscou.',
  'Le Creeper de Minecraft est né d\'une erreur en modélisant… un cochon.',
  'Le code Konami (↑↑↓↓←→←→BA) apparaît pour la première fois dans Gradius sur NES.',
  'Les quatre fantômes de Pac-Man ont chacun leur propre façon de te poursuivre.',
  'Les combos de Street Fighter II sont nés d\'un bug que les développeurs ont gardé.',
  'Lara Croft devait au départ s\'appeler Laura Cruz.',
  'Sonic a failli s\'appeler « Mr. Needlemouse ».',
  'Le premier « easter egg » célèbre se cache dans Adventure, sur Atari 2600 (1979).',
  'Dans Les Sims, « Sul sul » veut dire bonjour en simlish.',
  'Doom tourne sur à peu près tout : calculatrices, imprimantes, frigos connectés…',
  'Kirby s\'appelait « Popopo » pendant son développement.',
  'Computer Space (1971) est le premier jeu d\'arcade vendu dans le commerce.',
  'Pong (1972) a lancé Atari et l\'arcade dans les bars du monde entier.',
  'Dans Zelda, « Link » est le lien entre le joueur et le héros.',
  'Le premier Dofus est sorti en 2004, développé par Ankama à Roubaix.',
  'Rocket League est la suite d\'un jeu au nom improbable : Supersonic Acrobatic Rocket-Powered Battle-Cars.',
  'Hearthstone a été créé chez Blizzard par une toute petite équipe d\'une quinzaine de personnes.',
  'Clash Royale reprend les personnages de Clash of Clans, sorti 4 ans plus tôt.',
  'Pikachu, c\'est en gros « pika » (étincelle) + « chu » (le cri de la souris).',
];

// Anecdotes de cinéma (toutes vraies)
const MOVIE_TRIVIA = [
  'Le Faucon Millenium a fait le raid de Kessel en moins de 12 parsecs… alors qu\'un parsec est une distance, pas une durée.',
  'Le cri de Chewbacca mélange des sons d\'ours, de morse, de lion et de blaireau.',
  'Le bourdonnement des sabres laser vient du moteur d\'un vieux projecteur de cinéma.',
  'Dans Retour vers le futur, la DeLorean doit atteindre 88 miles à l\'heure, soit environ 141 km/h.',
  'Le code vert de Matrix est fait de caractères japonais… tirés de recettes de sushis.',
  'Le rugissement du T-Rex de Jurassic Park mélange un bébé éléphant, un tigre et un alligator.',
  'Buzz l\'Éclair a failli s\'appeler « Lunar Larry ».',
  'Sur le tournage des Dents de la mer, l\'équipe surnommait le requin mécanique « Bruce ».',
  'Gollum a été joué en capture de mouvement par Andy Serkis.',
  'Dans Le Seigneur des Anneaux, Viggo Mortensen s\'est cassé deux orteils en frappant un casque… et la prise a été gardée.',
  'À la gare de King\'s Cross, à Londres, un chariot à moitié enfoncé dans le mur marque la voie 9 ¾.',
  'Pour Interstellar, le trou noir a été calculé avec l\'aide du physicien Kip Thorne.',
];
const TRIVIA = [...GAME_TRIVIA, ...MOVIE_TRIVIA].sort(() => Math.random() - .5);

// Phrases affichées quand on lance un jeu ({j} = nom du jeu)
const LAUNCH_LINES = [
  'Player 1 ready : {j}',
  'Un {j} sauvage apparaît !',
  'Nouvelle quête acceptée : {j}',
  'Chargement de {j}… n\'éteins pas la console.',
  'Do a barrel roll ! {j} décolle.',
  'Hey, listen ! {j} démarre.',
  'Wololo… tu es converti à {j}.',
  'Rush B ! Direction {j}.',
  'Loué soit le soleil : {j} est lancé.',
  'Ding ! {j} rejoint la partie.',
  'Insert coin… {j} démarre.',
  'Préparez-vous au combat : {j} !',
  'Respawn dans {j}.',
  'Point de sauvegarde atteint. Lancement de {j}.',
  'Le gâteau est un mensonge, mais {j}, c\'est bien réel.',
  'Que la Force soit avec toi dans {j}.',
  'Vers l\'infini et au-delà : {j} !',
  'Houston, on a un… non, tout va bien : {j} démarre.',
  'I\'ll be back. Direction {j}.',
  'Il est vivant ! {j} se lance.',
  'Tu ne passeras pas… sauf dans {j}.',
  'Moteurs du Faucon Millenium : OK. Cap sur {j}.',
  '88 miles à l\'heure atteints : {j} arrive.',
  'Pilule rouge choisie : bienvenue dans {j}.',
  'Mon précieuuux… {j}.',
];

// La roue : ce qu'elle annonce quand elle s'arrête
const WHEEL_LINES = [
  'Coup critique : 20 naturel !',
  'JACKPOT !',
  'La roue a parlé. Pas de rematch.',
  'Le dé est jeté.',
  'Quête principale débloquée.',
  'Choisi par l\'Élu… enfin, par la roue.',
  'Gagnant, gagnant, poulet au dîner !',
  'C\'est super efficace !',
  'Le hasard fait bien les choses… ou alors c\'est la Force.',
  'Il ne peut en rester qu\'un.',
  'Bienvenue au club. La première règle : on joue.',
];

// Petites phrases un peu partout
const EMPTY_LINES = [
  'Désolé, ton appli est dans un autre château.',
  'Coffre vide. Reviens après le prochain patch.',
  'Rien ici… même pas un PNJ.',
  'Ce ne sont pas les applis que vous recherchez.',
];
const pickOne = (list) => list[Math.floor(Math.random() * list.length)];
const launchLine = (name) => t(pickOne(LAUNCH_LINES)).replace('{j}', name);

// Code Konami : ↑ ↑ ↓ ↓ ← → ← → B A
(() => {
  const SEQ = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let pos = 0;
  addEventListener('keydown', (ev) => {
    const k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
    pos = k === SEQ[pos] ? pos + 1 : (k === SEQ[0] ? 1 : 0);
    if (pos < SEQ.length) return;
    pos = 0; ev.preventDefault();
    document.body.classList.toggle('crt');
    const on = document.body.classList.contains('crt');
    if (typeof confetti === 'function') confetti(innerWidth / 2, innerHeight / 2);
    if (typeof blip === 'function') [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, .12, .05, 'square'), i * 90));
    if (typeof toast === 'function') toast(null, on ? '+30 VIES ! Mode rétro activé (refais le code pour l\'enlever)' : 'Mode rétro désactivé', false, 'retro-controller');
    if (on && typeof konamiFound === 'function') konamiFound();
  });
})();

// Bandeau « Le saviez-vous ? » sur l'accueil + astuce de l'écran de chargement
(() => {
  let i = 0;
  const tip = document.getElementById('splash-tip');
  if (tip) tip.textContent = t('ASTUCE : ') + t(TRIVIA[(i + 7) % TRIVIA.length]);
  const txt = document.getElementById('tip-text');
  if (!txt) return;
  const show = () => { txt.classList.remove('in'); void txt.offsetWidth; txt.textContent = t(TRIVIA[i % TRIVIA.length]); txt.classList.add('in'); };
  show();
  let timer = setInterval(() => { i++; show(); }, 12000);
  document.getElementById('tip-next').onclick = () => { i++; show(); clearInterval(timer); timer = setInterval(() => { i++; show(); }, 12000); };
})();
