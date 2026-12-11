# Décision finale du montage à partir des passages micro (regions.json) : passages gardés, outtakes, écrans forcés,
# sous-titres corrigés. Écrit keep.json, sous-titres-cut.srt (temps de la coupe) et Nova-Launcher-video.srt (temps final).
import json, os, sys, re
D = sys.argv[1]; INTRO = 4.5
PRE, POST, GAP, MOTION, DUR = 0.25, 0.45, 1.2, 9.0, 806.47
R = json.load(open(os.path.join(D, 'regions.json'), encoding='utf-8'))
motion = {int(s): float(v) for s, v in (l.split() for l in open(os.path.join(D, 'motion.txt')))}

# Passages gardés : index -> texte corrigé du sous-titre (None = garder sans sous-titre)
KEEP = {
 0: "Tous mes jeux, un seul endroit, un seul bouton.",
 1: "Nova Launcher range tous les jeux de ton PC dans une seule interface, façon console, et les lance en un clic, mise à jour comprise.",
 2: "Le problème, c'est que les jeux sont éparpillés : Steam, Epic, Riot, chacun son launcher,",
 3: "et chacun avec une icône sur le Bureau.",
 6: "Pour jouer, il faut souvent ouvrir le bon client, attendre la mise à jour, puis seulement lancer le jeu.",
 10: "Le Bureau est un bazar : des icônes de jeux mélangées à Chrome, Discord",
 11: "ou OBS.",
 14: "Les launchers, avec leurs boutiques lourdes, pleines de jeux, pleines de pubs… et chacun ne montre que ses jeux.",
 15: "Tu as déjà ouvert Steam pour te rappeler que le jeu était sur Epic.",
 17: "Ce que fait mon launcher : tu l'installes, tu appuies sur Start, tous tes jeux sont là.",
 21: "Il lit directement Steam, Epic, Riot, Battle.net, Ankama, Google Play Jeux, Microsoft Store, Ubisoft, GOG et EA app.",
 22: "Un jeu installé par Battle.net ou Ankama apparaît, même sans icône sur le Bureau.",
 27: "Les clients et les boutiques sont rangés à part.",
 28: "La grille, c'est jeux uniquement ; les launchers sont dans une autre catégorie.",
 30: "Mon launcher ne contient que des jeux.",
 31: "Pas autre chose.",
 32: "Le bouton Jouer passe par la boutique : elle met à jour, puis le jeu démarre.",
 34: "Des jaquettes officielles pour Steam et Epic, et des icônes HD pour le reste.",
 35: "Tu cherches un jeu Steam, tu cliques Installer, Nova suit le chargement.",
 36: "À chaque ouverture, une réplique de film culte.",
 40: "Tu ne sais pas à quoi jouer ? La roue choisit pour toi.",
 43: "À Noël, il neige. À Halloween, il y a des chauves-souris.",
 53: "Nous avons les langues française et anglaise,",
 54: "toute l'interface, répliques comprises.",
 55: "Ce qui le rend différent : face à Steam, Epic ou Riot, Nova ne remplace aucun d'eux.",
 56: "Il les réunit. Pas de compte, pas de pub, pas de boutique à ouvrir.",
 57: "Face à Playnite ou GOG Galaxy, qui sont des bibliothèques à configurer, avec des extensions et des réglages partout,",
 58: "Nova est prêt tout de suite,",
 59: "ressemble à une console et parle français. Il connaît Ankama : Dofus, Wakfu…",
 60: "ce que presque aucun autre launcher ne fait.",
 61: "L'ambiance : les petites répliques de films, les saisons,",
 62: "l'écran titre.",
 63: "Ce n'est pas un gestionnaire de fichiers, c'est un endroit",
 64: "où on a envie d'être.",
 65: "Rien n'est fait par IA : icônes dessinées par des illustrateurs,",
 66: "polices libres, pas d'images générées.",
 67: "Nova ne collecte rien et n'envoie rien. Il lit ton PC, il ne parle à personne.",
 68: "Ce n'est pas un launcher de plus, c'est celui qui range les autres.",
 69: "Pour qui ?",
 70: "Ceux qui ont des jeux sur plusieurs boutiques, presque tout le monde. Les joueurs de Dofus et Wakfu : Nova est un des rares à voir les jeux Ankama.",
 71: "Ceux qui veulent un Bureau propre et une ouverture de jeu en un clic. Ceux qui aiment l'ambiance console, PS5 ou Xbox, sur PC.",
 72: "Il y a actuellement 10 boutiques et launchers",
 73: "sur Nova Launcher,",
 74: "en partant de Steam",
 75: "jusqu'à l'EA app.",
 77: "Boutiques et launchers lus : Steam, Epic, Riot, Battle.net, Ankama, Google Play, Microsoft Store, Ubisoft Connect,",
 78: "GOG Galaxy, EA app.",
 79: "38 répliques de films, en français et en anglais.",
 80: "72 anecdotes de jeux vidéo et de cinéma.",
 81: "10 thèmes : Noël, Nouvel An, Saint-Valentin, Pâques, 14 Juillet, Halloween,",
 82: "plus les quatre saisons.",
 83: "Deux langues pour l'instant : français et anglais.",
 84: "Son prix ? Gratuit. Pas besoin de compte. Sa taille : environ 84 Mo.",
 85: "Et on peut le faire tourner sur Windows 10 et Windows 11.",
 86: "Le code est en Electron.",
 88: "Si vous comptez installer Nova Launcher, l'avertissement Windows vous le fera savoir :",
 92: "l'installeur n'est pas signé. Une signature coûte plusieurs centaines d'euros par an.",
 93: "Windows affiche « Windows a protégé votre ordinateur » :",
 94: "Informations complémentaires,",
 95: "puis Exécuter quand même.",
 107: "Les jaquettes officielles ne sont là que pour Steam et Epic. Pour les autres, c'est l'icône du jeu en HD,",
 108: "et on peut mettre sa propre image.",
 114: "Le temps de jeu ne compte que les parties lancées depuis Nova,",
 115: "et pas encore les jeux Google Play.",
 121: "Installer un jeu ne marche qu'avec Steam.",
 122: "Les autres boutiques n'ont pas de catalogue ouvert.",
 123: "Pour les gratuits hors Steam, un bouton ouvre le site officiel.",
 124: "C'est un projet perso, en version 1.2, qui évolue avec les retours.",
 125: "Le bouton « Signaler un jeu manquant », dans les Réglages, prépare un rapport à coller.",
}
# bornes imposées (temps d'origine) : 0 commence plus tôt pour le fondu, 125 s'arrête net avant « oh mais mec »
OVERRIDE = {0: (4.3, None), 125: (None, 780.99)}
# Outtakes : prises ratées, jurons, notes à soi-même, bruit (parole ET écran retirés)
DROP = [(27.0, 33.5), (38.8, 50.6), (58.2, 62.8), (79.6, 81.6), (109.5, 133.0), (170.0, 202.6), (210.6, 211.9),
        (296.5, 306.6), (323.5, 328.6), (336.1, 337.4), (350.0, 396.6), (606.9, 612.5), (624.5, 653.5),
        (653.5, 696.0), (703.0, 728.7), (734.0, 760.8), (781.0, 806.5)]
# Moments d'écran à garder entiers
FORCE = [(93.0, 107.5), (147.8, 169.6), (240.5, 268.0), (274.5, 292.0), (306.8, 323.0), (334.5, 349.5), (406.5, 418.0)]

def dropped(a, b): return any(a < y and b > x for x, y in DROP)
iv = []
for i, txt in KEEP.items():
    r = R[i]; s, e = r['s'], r['e']
    os_, oe = OVERRIDE.get(i, (None, None))
    a = os_ if os_ is not None else max(0, s - PRE)
    b = oe if oe is not None else min(DUR, e + POST)
    iv.append([a, b])
iv += [[max(0, s - 0.4), min(DUR, s + 1.6)] for s, v in motion.items() if v >= MOTION and not dropped(s - 0.4, s + 1.6)]
iv += [list(f) for f in FORCE]
iv.sort()
keep = []
for a, b in iv:
    if keep and a - keep[-1][1] <= GAP: keep[-1][1] = max(keep[-1][1], b)
    else: keep.append([a, b])
clean = []
for a, b in keep:
    segs = [[a, b]]
    for x, y in DROP:
        nxt = []
        for p, q in segs:
            if y <= p or x >= q: nxt.append([p, q])
            else:
                if p < x: nxt.append([p, x])
                if y < q: nxt.append([y, q])
        segs = nxt
    clean += [[round(p, 2), round(q, 2)] for p, q in segs if q - p >= 0.5]
keep = clean
cutdur = sum(b - a for a, b in keep)
json.dump(keep, open(os.path.join(D, 'keep.json'), 'w'), indent=0)
print(f"passages gardés : {len(keep)} | durée de la coupe : {cutdur:.1f} s ({cutdur/60:.1f} min) | coupes : {len(keep)-1}")
# vérification : chaque passage gardé est-il bien dans la coupe ?
def remap(t):
    acc = 0.0
    for a, b in keep:
        if t < a: return None
        if t <= b: return acc + (t - a)
        acc += b - a
    return None
for i in KEEP:
    r = R[i]; a = OVERRIDE.get(i, (None, None))[0] or r['s']; b = OVERRIDE.get(i, (None, None))[1] or r['e']
    if remap(a + 0.05) is None or remap(b - 0.05) is None: print(f"ATTENTION : passage {i} [{r['s']}-{r['e']}] hors coupe")

# Sous-titres : découpe en cartes <= 84 caractères (2 lignes de 42), temps répartis au prorata
def chunks(text):
    parts = re.split(r'(?<=[,;:.…?!])\s+', text)
    out, cur = [], ''
    for p in parts:
        if cur and len(cur) + 1 + len(p) > 84: out.append(cur); cur = p
        else: cur = (cur + ' ' + p).strip()
    if cur: out.append(cur)
    return out
def wrap(t):
    if len(t) <= 50: return t
    mid = len(t) // 2; best = None
    for k, ch in enumerate(t):
        if ch == ' ' and (best is None or abs(k - mid) < abs(best - mid)): best = k
    return t if best is None else t[:best] + '\n' + t[best+1:]
def fmt(t):
    h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f"{h:02d}:{m:02d}:{s:06.3f}".replace('.', ',')
cues = []
for i, txt in KEEP.items():
    if not txt: continue
    r = R[i]; s = max(r['words'][0]['s'], OVERRIDE.get(i, (None, None))[0] or 0) if r['words'] else r['s']
    e = min(r['words'][-1]['e'], OVERRIDE.get(i, (None, None))[1] or DUR) if r['words'] else r['e']
    cs, ce = remap(s), remap(e)
    if cs is None or ce is None: continue
    cl = chunks(txt); total = sum(len(c) for c in cl); t = cs
    for c in cl:
        d = (ce - cs) * len(c) / total
        cues.append([t, t + d, wrap(c)]); t += d
cues.sort()
for k in range(len(cues)):
    a, b, _ = cues[k]
    if b - a < 1.0: cues[k][1] = a + 1.0
    if k + 1 < len(cues) and cues[k][1] > cues[k+1][0] - 0.05: cues[k][1] = max(a + 0.5, cues[k+1][0] - 0.05)
for name, off in (('sous-titres-cut.srt', 0.0), ('Nova-Launcher-video.srt', INTRO)):
    with open(os.path.join(D, name), 'w', encoding='utf-8') as f:
        for n, (a, b, t) in enumerate(cues, 1): f.write(f"{n}\n{fmt(a+off)} --> {fmt(b+off)}\n{t}\n\n")
print(f"sous-titres : {len(cues)} cartes")
print("coupe (origine) :", ' '.join(f"{a:.1f}-{b:.1f}" for a, b in keep))
