// =============================================================
// LES PUISSANCES ET LES FIGURES (5e)
// Des questions choisies par le professeur dans un manuel : les carrés, les
// puissances simples, les calculs avec des puissances, l'aire du carré et du
// disque, le volume du cube, deux droites sécantes, un triangle isocèle, la
// demi-droite graduée. Une question du manuel = un exercice, qui en garde la
// forme ; les nombres changent à chaque tirage. Là où le manuel propose des
// réponses au choix, la question se pose sans elles.
// =============================================================
import * as F from '../figures'
import { type Modele, obj, offi } from './lignes-du-programme'
import type { Automatisme, Question } from './outils'
import { ang, choix, deg, ent, grandNb, melange, mot, nb, piFois, unite } from './outils'

const calculer = (expression: string, valeur: number): Question => ({ enonce: `Calculer : $${expression}$`, reponse: grandNb(valeur) })
const carree = (v: string, u: string) => `${unite(v, u)}^2`
const cubique = (v: string, u: string) => `${unite(v, u)}^3`

// ---------- Les carrés de 1 à 12 ----------
// 16 ; 64 ; 100 ; 144 ; 25 ; 49 : à eux six, les exercices couvrent 1 à 12
const CARRES: Modele[] = ([
  ['carre-de-16', 'comme 16', [1, 2, 3, 4]], ['carre-de-64', 'comme 64', [6, 7, 8, 9]], ['carre-de-100', 'comme 100', [8, 9, 10]],
  ['carre-de-144', 'comme 144', [10, 11, 12]], ['carre-de-25', 'comme 25', [3, 4, 5]], ['carre-de-49', 'comme 49', [5, 6, 7]],
] as [string, string, number[]][]).map(([id, titre, bases]) => [id, `Écrire un nombre sous la forme d’un carré, ${titre}`, () => {
  const n = choix(bases)
  return { enonce: `Écrire $${n * n}$ sous la forme du carré d'un nombre entier.`, reponse: `${n}^2` }
}])

// ---------- Les puissances simples ----------
const puissance = (bases: number[], e: 2 | 3) => () => { const b = choix(bases); return calculer(`${nb(b)}^${e}`, b ** e) }
// 2³ ; 12² ; 3³ ; 0,7² ; 5³ ; 1,1²
const PUISSANCES: Modele[] = [
  ['puissance-cube-de-2', 'Le cube d’un petit nombre', puissance([1, 2, 3], 3)],
  ['puissance-carre-de-12', 'Le carré d’un nombre entier', puissance([8, 9, 10, 11, 12], 2)],
  ['puissance-cube-de-3', 'Le cube de 3, ou d’un nombre voisin', puissance([2, 3, 4], 3)],
  ['puissance-carre-de-dixiemes', 'Le carré d’un nombre de dixièmes', puissance([0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9], 2)],
  ['puissance-cube-de-5', 'Le cube de 5, ou d’un nombre voisin', puissance([4, 5, 10], 3)],
  ['puissance-carre-un-virgule-un', 'Le carré d’un décimal un peu plus grand que 1', puissance([1.1, 1.2, 1.5], 2)],
]

// ---------- Les calculs avec des puissances ----------
// 2 × 5² + 10 ; (2 × 5)² + 10 ; 230 − 3³ ; (50 − 4 × 10)³
const CALCULS: Modele[] = [
  ['calcul-produit-carre', 'Un nombre fois un carré, plus un nombre', () => {
    const a = ent(2, 4), b = ent(2, 6), c = 10 * ent(1, 5)
    return calculer(`${a} \\times ${b}^2 + ${c}`, a * b * b + c)
  }],
  ['calcul-carre-produit', 'Le carré d’un produit, plus un nombre', () => {
    const [a, b] = choix([[2, 3], [2, 4], [2, 5], [2, 6], [3, 2], [3, 3], [3, 4], [4, 2], [4, 3], [5, 2]]), c = 10 * ent(1, 5)
    return calculer(`(${a} \\times ${b})^2 + ${c}`, (a * b) ** 2 + c)
  }],
  ['calcul-moins-cube', 'Un nombre moins un cube', () => {
    const b = ent(2, 5), n = 10 * ent(13, 29)
    return calculer(`${n} - ${b}^3`, n - b ** 3)
  }],
  ['calcul-cube-parentheses', 'Le cube d’une différence', () => {
    const r = choix([2, 3, 4, 5, 10]), a = ent(2, 6), b = choix([5, 10])
    return calculer(`(${a * b + r} - ${a} \\times ${b})^3`, r ** 3)
  }],
]

// ---------- Carré, disque et cube ----------
// Un carré de côté 7 cm, de côté 1,1 km ; un disque de rayon 10 cm, de diamètre 24 cm
const AIRES_CARRES: Modele[] = [
  ['aire-carre-entier', 'L’aire d’un carré de côté entier', () => {
    const c = ent(2, 12), u = choix(['mm', 'cm', 'dm', 'm'])
    return { enonce: `Quelle est l'aire d'un carré de côté $${c}$ ${u} ?`, reponse: carree(nb(c * c), u) }
  }],
  ['aire-carre-decimal', 'L’aire d’un carré de côté décimal', () => {
    const c = choix([0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.1, 1.2]), u = choix(['m', 'km'])
    return { enonce: `Quelle est l'aire d'un carré de côté $${nb(c)}$ ${u} ?`, reponse: carree(nb(c * c), u) }
  }],
]
const AIRES_DISQUES: Modele[] = [
  ['aire-disque-rayon', 'L’aire d’un disque, son rayon donné', () => {
    const r = ent(2, 12), u = choix(['cm', 'm'])
    return { enonce: `Quelle est l'aire d'un disque de rayon $${r}$ ${u} ? (valeur exacte)`, reponse: carree(piFois(r * r), u) }
  }],
  ['aire-disque-diametre', 'L’aire d’un disque, son diamètre donné', () => {
    const r = ent(2, 12), u = choix(['cm', 'm'])
    return { enonce: `Quelle est l'aire d'un disque de diamètre $${2 * r}$ ${u} ? (valeur exacte)`, reponse: carree(piFois(r * r), u) }
  }],
]
// Un cube d'arête 1 cm, d'arête 3 mm ; l'arête d'un cube de volume 8 cm³
const volume = (aretes: number[]) => () => {
  const a = choix(aretes), u = choix(['mm', 'cm', 'dm', 'm'])
  return { enonce: `Quel est le volume d'un cube d'arête $${a}$ ${u} ?`, reponse: cubique(grandNb(a ** 3), u) }
}
const VOLUMES: Modele[] = [
  ['volume-cube-un', 'Le volume d’un cube d’arête 1 ou 10', volume([1, 10])],
  ['volume-cube-trois', 'Le volume d’un cube', volume([2, 3, 4, 5])],
  ['arete-cube', 'L’arête d’un cube, son volume donné', () => {
    const a = choix([1, 2, 3, 4, 5, 10]), u = choix(['mm', 'cm', 'dm', 'm'])
    return { enonce: `Quelle est l'arête d'un cube de volume $${cubique(grandNb(a ** 3), u)}$ ?`, reponse: unite(nb(a), u) }
  }],
]

// ---------- Deux droites sécantes ----------
/** Cinq noms de points : A et B sur une droite, C et D sur l'autre, E à
 *  l'intersection. L'angle AED est aigu, l'angle AEC est obtus. */
const secantes = () => {
  const debut = choix(['A', 'F', 'K', 'P', 'R']).charCodeAt(0)
  const [A, B, C, D, E] = melange([0, 1, 2, 3, 4].map(i => String.fromCharCode(debut + i)))
  return { A, B, C, D, E, figure: F.droitesSecantes([A, B, C, D, E], ent(40, 70), ent(15, 40)) }
}
/** Un angle, ses deux côtés écrits dans un ordre ou dans l'autre */
const angle = (x: string, s: string, y: string) => `$${ang(Math.random() < 0.5 ? x + s + y : y + s + x)}$`
const SECANTES: Modele[] = [
  ['secantes-nature', 'La nature d’un angle, sur deux droites sécantes', () => {
    const { A, B, C, D, E, figure } = secantes()
    const [x, y, nature] = choix([[A, C, 'obtus'], [D, B, 'obtus'], [A, D, 'aigu'], [C, B, 'aigu'], [A, B, 'plat'], [C, D, 'plat']])
    return { enonce: `Quelle est la nature de l'angle ${angle(x, E, y)} ?`, figure, reponse: mot(`un angle ${nature}`) }
  }],
  ['secantes-opposes', 'Deux angles opposés par le sommet, sur deux droites sécantes', () => {
    const { A, B, C, D, E, figure } = secantes()
    const [p, q] = melange(choix([[[D, B], [C, A]], [[D, A], [C, B]]]))
    return { enonce: `Comment sont les angles ${angle(p[0], E, p[1])} et ${angle(q[0], E, q[1])} ?`, figure, reponse: mot('opposés par le sommet (donc égaux)') }
  }],
  ['secantes-supplementaires', 'Deux angles supplémentaires, sur deux droites sécantes', () => {
    const { A, B, C, D, E, figure } = secantes()
    const [p, q] = melange(choix([[[D, A], [A, C]], [[A, C], [C, B]], [[C, B], [B, D]], [[B, D], [D, A]]]))
    return { enonce: `Comment sont les angles ${angle(p[0], E, p[1])} et ${angle(q[0], E, q[1])} ?`, figure, reponse: mot('supplémentaires (et adjacents)') }
  }],
]

// ---------- Un triangle isocèle ----------
const ISOCELE: Modele[] = [['angle-triangle-isocele', 'Un angle à la base d’un triangle isocèle codé', () => {
  const debut = choix(['A', 'F', 'K', 'R']).charCodeAt(0)
  const [S, G, D] = melange([0, 1, 2].map(i => String.fromCharCode(debut + i))), s = 10 * ent(4, 12)
  return {
    enonce: `Combien mesure l'angle ${Math.random() < 0.5 ? angle(S, G, D) : angle(S, D, G)} ?`,
    figure: F.triangleIsoceleAngle([S, G, D], s, ent(0, 11) * 30), reponse: deg((180 - s) / 2),
  }
}]]

// ---------- La demi-droite graduée ----------
/** Quatre points sur une demi-droite où seuls 0 et 1 sont écrits : A avant 1,
 *  B et C entre 1 et 2, D après 2. On demande l'abscisse de l'un d'eux. */
const abscisse = (quel: 'A' | 'B' | 'D') => (): Question => {
  const parts = choix([4, 5]), b = ent(1, parts - 1)
  const rangs = { A: ent(1, parts - 1), B: parts + b, C: parts + ent(b + 1, parts), D: 2 * parts + ent(1, parts - 1) }
  const points = Object.entries(rangs).map(([lettre, k]) => ({ x: k / parts, lettre }))
  return { enonce: `Quelle est l'abscisse du point $${quel}$ ?`, figure: F.droiteGradueePoints(0, 3, parts, points, k => k < 2 ? String(k) : ''), reponse: nb(rangs[quel] / parts) }
}
const DEMI_DROITE: Modele[] = [
  ['demi-droite-avant-un', 'L’abscisse d’un point entre 0 et 1', abscisse('A')],
  ['demi-droite-apres-un', 'L’abscisse d’un point entre 1 et 2', abscisse('B')],
  ['demi-droite-apres-deux', 'L’abscisse d’un point entre 2 et 3', abscisse('D')],
]

const ESPACE = 'Représentation de l’espace'

export const PUISSANCES_ET_FIGURES_5E: Automatisme[] = [
  ...obj('Puissances', [1, 3], 'Connaitre les carrés des entiers de 0 à 12. Savoir écrire un nombre sous la forme d’une puissance 2 ou 3.', CARRES),
  ...obj('Puissances', 0, 'Découvrir la notion de puissance d’un nombre dans le cas du carré et du cube.', PUISSANCES),
  ...obj('Puissances', 4, 'Calculer des expressions contenant des puissances simples, additions, soustractions et produits.', CALCULS),
  ...obj('Puissances', 0, 'Découvrir la notion de puissance d’un nombre dans le cas du carré et du cube.', AIRES_CARRES),
  ...obj(ESPACE, 4, 'Calculer l’aire du disque.', AIRES_DISQUES),
  ...obj(ESPACE, 2, 'Calculer le volume du cube.', VOLUMES),
  ...offi('Angles', 0, 'Reconnaître et citer sur une configuration géométrique des angles : plat, aigu, obtus ; opposés par le sommet, adjacents, supplémentaires.', SECANTES),
  ...offi('Triangles', 1, 'Connaître la somme des angles d’un triangle ; calculer le troisième angle.', ISOCELE),
  ...offi('Repérage', 1, 'Repérer un nombre décimal sur une demi-droite graduée.', DEMI_DROITE),
]
