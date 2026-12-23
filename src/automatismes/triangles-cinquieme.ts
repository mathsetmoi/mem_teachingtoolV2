// =============================================================
// LES TRIANGLES ET LA DIVISION EUCLIDIENNE (5e)
// Des questions choisies par le professeur dans un manuel : les angles d'un
// triangle, le nom de ses droites particulières, son aire, une longueur ou
// un angle à déduire du codage, et la division euclidienne. Une question du
// manuel = un exercice, qui en garde la forme ; les mesures changent.
// =============================================================
import * as F from '../figures-triangles'
import { type Modele, obj, offi } from './lignes-du-programme'
import type { Automatisme, Question } from './outils'
import { LETTRES, ang, choix, deg, ent, mot, nb, pts, tri, unite } from './outils'

const pileOuFace = () => Math.random() < 0.5
/** Une longueur, comme elle s'écrit sur une figure */
const cm = (x: number) => `${String(Math.round(100 * x) / 100).replace('.', ',')} cm`
const auDixieme = (x: number) => Math.round(10 * x) / 10
const tourne = () => 15 * ent(-2, 2)

// ---------- Les angles d'un triangle ----------
const angle = (noms: string, i: number, figure: string, x: number): Question => ({ enonce: `Combien mesure l'angle $${ang(noms[i])}$ ?`, figure, reponse: deg(x) })
const ANGLES: Modele[] = [
  // 32° et 41°
  ['angle-deux-donnes', 'Le troisième angle d’un triangle dessiné', () => {
    const noms = tri().join(''), a = ent(28, 65), b = ent(28, 65)
    return angle(noms, 2, F.triangleMesures(noms, [a, b], { angles: { 0: `${a}°`, 1: `${b}°`, 2: '?' }, tourne: tourne() }), 180 - a - b)
  }],
  // Isocèle : un angle à la base de 77°
  ['angle-sommet-isocele', 'L’angle au sommet d’un triangle isocèle dessiné', () => {
    const noms = tri().join(''), a = ent(35, 77)
    return angle(noms, 2, F.triangleMesures(noms, [a, a], { angles: { [ent(0, 1)]: `${a}°`, 2: '?' }, codes: [0, 2, 2], tourne: tourne() }), 180 - 2 * a)
  }],
  // Rectangle : un angle aigu de 37°
  ['angle-triangle-rectangle', 'Un angle aigu d’un triangle rectangle dessiné', () => {
    const noms = tri().join(''), a = ent(28, 62)
    return angle(noms, 2, F.triangleMesures(noms, [90, a], { angles: { 1: `${a}°`, 2: '?' }, droit: 0, tourne: tourne() }), 90 - a)
  }],
]

// ---------- Le nom des droites particulières ----------
const droite = (sorte: F.Particuliere) => (): Question => {
  const [A, B, C] = tri(), M = choix(LETTRES.filter(l => ![A, B, C].includes(l)))
  const nommee = sorte === 'mediane' || sorte === 'hauteur' ? `(${A}${M})` : '(d)'
  // Seul le nom de la droite est caché : avec « La droite (AM) est … », « perpendiculaire à (BC) » serait juste aussi
  const [nom, suite] = {
    mediatrice: ['médiatrice', `du segment $[${B}${C}]$`], mediane: ['médiane', `issue de $${A}$`],
    hauteur: ['hauteur', `issue de $${A}$`], bissectrice: ['bissectrice', `de l'angle $${ang(B + A + C)}$`],
  }[sorte]
  return { enonce: `Compléter : « Dans le triangle $${A}${B}${C}$, la droite $${nommee}$ est la … ${suite}. »`, figure: F.droiteParticuliere(sorte, A + B + C, M, 15 * ent(-3, 3), pileOuFace()), reponse: mot(nom) }
}

// ---------- L'aire d'un triangle, avec le pied de la hauteur ----------
const aire = (noms: string, figure: string, x: number): Question => ({ enonce: `Quelle est l'aire du triangle $${noms}$ ?`, figure, reponse: `${unite(nb(x), 'cm')}^2` })
/** Trois sommets, jamais H : c'est le pied de la hauteur */
const sommets = () => { let n: string[]; do { n = pts(3) } while (n.includes('H')); return n.join('') }
const AIRES: Modele[] = [
  // Base 10 cm, hauteur 8 cm
  ['aire-triangle-hauteur-dedans', 'L’aire d’un triangle, la hauteur tracée dedans', () => {
    const noms = sommets(), base = ent(6, 12), h = ent(4, 9)
    return aire(noms, F.triangleAire(noms, base, base * choix([0.32, 0.68]), h, { base: cm(base), h: cm(h) }), base * h / 2)
  }],
  // Base 7 cm, hauteur 3 cm en dehors
  ['aire-triangle-hauteur-prolongee', 'L’aire d’un triangle, le côté prolongé jusqu’à la hauteur', () => {
    const noms = sommets(), base = ent(6, 10), h = ent(3, 6)
    return aire(noms, F.triangleAire(noms, base, base + ent(2, 3), h, { base: cm(base), h: cm(h) }, { retourne: pileOuFace() }), base * h / 2)
  }],
  // Hauteur 4 cm, base en deux morceaux de 2 cm et 3 cm ; 4,5 cm et 5 cm ne servent à rien
  ['aire-triangle-deux-morceaux', 'L’aire d’un triangle, la base en deux morceaux', () => {
    const noms = sommets(), h = ent(4, 7), [a, b] = pileOuFace() ? [ent(2, 3), ent(4, 6)] : [ent(4, 6), ent(2, 3)]
    const cotes: [string, string] = [cm(auDixieme(Math.hypot(a, h))), cm(auDixieme(Math.hypot(b, h)))]
    return aire(noms, F.triangleAire(noms, a + b, a, h, { h: cm(h), morceaux: [cm(a), cm(b)], cotes }, { tourne: 90 + ent(-12, 12), retourne: pileOuFace() }), (a + b) * h / 2)
  }],
  // Base 7 cm, hauteur 5 cm en dehors ; 13 cm et 12 cm ne servent à rien
  ['aire-triangle-base-trop-longue', 'L’aire d’un triangle, deux longueurs en trop', () => {
    const noms = sommets(), [h, total, long] = choix<[number, number, number]>([[5, 12, 13], [6, 8, 10], [9, 12, 15], [8, 15, 17]]), base = total - ent(3, Math.min(5, total - 4))
    return aire(noms, F.triangleAire(noms, base, total, h, { base: cm(base), h: cm(h), total: cm(total), cotes: [cm(long)] }, { retourne: pileOuFace() }), base * h / 2)
  }],
]

// ---------- Une longueur ou un angle à déduire ----------
const LONGUEUR = 'Quelle est la longueur marquée « ? » ?', ANGLE = 'Quelle est la mesure de l\'angle marqué « ? » ?'
/** Un triangle équilatéral codé : un côté donné, on cherche le reste */
const equilateral = (cherche: { cote?: 1 | 2; angle?: 0 | 1 | 2 }) => (): Question => {
  const x = ent(205, 975) / 100, cotes: Record<number, string> = { 0: cm(x) }
  if (cherche.cote) cotes[cherche.cote] = '?'
  const figure = F.triangleMesures(tri().join(''), [60, 60], { cotes, angles: cherche.angle === undefined ? {} : { [cherche.angle]: '?' }, codes: [3, 3, 3], tourne: 60 * ent(0, 5) })
  return cherche.cote ? { enonce: LONGUEUR, figure, reponse: unite(nb(x), 'cm') } : { enonce: ANGLE, figure, reponse: deg(60) }
}
const COTES: Modele[] = [
  // Isocèle : 8 cm et 6 cm, on cherche l'autre côté de 8 cm
  ['deduire-cote-isocele', 'Un côté d’un triangle isocèle codé', () => {
    const l = ent(5, 12), b = Math.max(3, l - ent(1, 3)), a = Math.acos(b / 2 / l) * 180 / Math.PI, donne = ent(1, 2)
    return { enonce: LONGUEUR, figure: F.triangleMesures(tri().join(''), [a, a], { cotes: { 0: cm(b), [donne]: cm(l), [3 - donne]: '?' }, codes: [0, 2, 2] }), reponse: unite(nb(l), 'cm') }
  }],
  ['deduire-cote-equilateral-1', 'Un côté d’un triangle équilatéral codé (1)', equilateral({ cote: 1 })],
  ['deduire-cote-equilateral-2', 'Un côté d’un triangle équilatéral codé (2)', equilateral({ cote: 2 })],
]
const ANGLES_A_DEDUIRE: Modele[] = [
  // 60° et 73° ; le côté de 3,9 cm ne sert à rien
  ['deduire-angle-deux-donnes', 'Un angle à déduire, une longueur en trop', () => {
    const a = ent(45, 75), b = ent(45, 75)
    return { enonce: ANGLE, figure: F.triangleMesures(tri().join(''), [a, b], { angles: { 0: `${a}°`, 1: `${b}°`, 2: '?' }, cotes: { 0: cm(ent(31, 89) / 10) } }), reponse: deg(180 - a - b) }
  }],
  ['deduire-angle-equilateral-1', 'Un angle d’un triangle équilatéral codé (1)', equilateral({ angle: 0 })],
  ['deduire-angle-equilateral-2', 'Un angle d’un triangle équilatéral codé (2)', equilateral({ angle: 1 })],
  ['deduire-angle-equilateral-3', 'Un angle d’un triangle équilatéral codé (3)', equilateral({ angle: 2 })],
]

// ---------- La division euclidienne ----------
const division = (id: string, titre: string, tirer: () => [diviseur: number, quotient: number, reste: number]): Modele => [id, titre, () => {
  const [d, q, r] = tirer()
  return { enonce: `Effectuer la division euclidienne de $${d * q + r}$ par $${d}$.`, reponse: `§quotient $${q}$, reste $${r}$` }
}]
const avecReste = (d: number, q: number): [number, number, number] => [d, q, ent(1, d - 1)]
const DIVISIONS: Modele[] = [
  division('division-petite', 'Une division euclidienne par 3 ou 4', () => avecReste(choix([3, 4]), ent(2, 6))), // 11 par 4
  division('division-par-5', 'Une division euclidienne par 5', () => avecReste(5, ent(4, 11))), // 42 par 5
  division('division-tables', 'Une division euclidienne par 6, 7, 8 ou 9', () => avecReste(choix([6, 7, 8, 9]), ent(4, 9))), // 61 par 7
  division('division-par-10', 'Une division euclidienne par 10', () => avecReste(10, ent(3, 24))), // 53 par 10
  division('division-reste-nul', 'Une division euclidienne qui tombe juste', () => [ent(4, 9), ent(4, 9), 0]), // 48 par 6
  division('division-grand-quotient', 'Une division euclidienne, un quotient à deux chiffres', () => avecReste(choix([2, 3, 4]), ent(11, 24))), // 35 par 3
]

const TRIANGLES = 'Triangles', SOMME = 'Connaitre la somme des angles d’un triangle, calculer le 3e angle d’un triangle connaissant les mesures des deux autres.'

export const TRIANGLES_5E: Automatisme[] = [
  ...offi(TRIANGLES, 1, SOMME, [...ANGLES, ...ANGLES_A_DEDUIRE]),
  ...obj(TRIANGLES, 0, 'Connaitre la somme des angles d’un triangle.', ANGLES, '-obj'),
  ...offi(TRIANGLES, 2, 'Connaitre la notion de médiatrice, de cercle circonscrit.', [['droite-mediatrice', 'Nommer une droite : la médiatrice', droite('mediatrice')]]),
  ...obj(TRIANGLES, 6, 'Définir et tracer les médianes dans un triangle.', [['droite-mediane', 'Nommer une droite : la médiane', droite('mediane')]]),
  ...obj(TRIANGLES, 4, 'Définir et tracer les hauteurs dans un triangle.', [['droite-hauteur', 'Nommer une droite : la hauteur', droite('hauteur')]]),
  ...offi('Angles', 2, 'Reconnaitre une bissectrice.', [['droite-bissectrice', 'Nommer une droite : la bissectrice', droite('bissectrice')]]),
  ...obj(TRIANGLES, 3, 'Calculer l’aire d’un triangle.', AIRES),
  ...offi(TRIANGLES, 0, 'Reconnaitre un triangle isocèle, équilatéral ou rectangle à partir d’un schéma codé.', COTES),
  ...offi('Opérations', 1, 'Déterminer le quotient et le reste dans une division euclidienne.', DIVISIONS),
]
