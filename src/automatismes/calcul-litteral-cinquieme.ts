// =============================================================
// LE CALCUL LITTÉRAL (5e)
// Des questions choisies par le professeur dans un manuel : calculer une
// expression par substitution, tester une égalité, développer, réduire,
// résoudre ax = c et x + b = c, produire une formule, écrire une formule de
// tableur, compléter une multiplication à trou. Une question du manuel = un
// exercice, qui en garde la forme ; les nombres changent à chaque tirage.
// =============================================================
import { type Modele, obj, offi } from './lignes-du-programme'
import type { Automatisme, Question } from './outils'
import { choix, ent, frac, grandNb, irreductible, mot, nb, pgcd } from './outils'

/** Deux nombres premiers entre eux, dont le quotient n'est pas entier */
const quotient = (n: [number, number], d: [number, number]): [number, number] => {
  for (;;) { const a = ent(...n), b = ent(...d); if (a % b !== 0) return [a, b] }
}
const LETTRES = ['x', 'a', 'y', 't']

// ---------- Substituer ----------
export const substituer = (expression: string, valeurs: string, resultat: number): Question =>
  ({ enonce: `Calculer $${expression}$ pour ${valeurs}.`, reponse: grandNb(resultat) })
// 3x + 6 pour x = 5 ; 4x − 12 pour x = 10 ; (2a − 0,4) × (10a + 3) pour a = 1,7 ; 7x − 4y pour x = 8 et y = 11
const SUBSTITUTIONS: Modele[] = [
  ['substituer-somme', 'Calculer ax + b', () => {
    const x = choix(LETTRES), a = ent(2, 9), b = ent(2, 15), v = ent(2, 10)
    return substituer(`${a}${x} + ${b}`, `$${x} = ${v}$`, a * v + b)
  }],
  ['substituer-difference', 'Calculer ax − b', () => {
    const x = choix(LETTRES), a = ent(2, 9), v = ent(3, 10), b = ent(2, a * v - 1 > 20 ? 20 : a * v - 1)
    return substituer(`${a}${x} - ${b}`, `$${x} = ${v}$`, a * v - b)
  }],
  ['substituer-decimal', 'Un produit de deux parenthèses, pour un nombre décimal', () => {
    // La valeur u,t est choisie pour que chaque parenthèse tombe juste
    const x = choix(LETTRES), u = ent(1, 3), t = choix([1, 2, 3, 4, 6, 7, 8, 9]), d = 2 * t % 10
    const premier = 2 * u + (2 * t - d) / 10, second = 10 * (u + 1)
    return substituer(`(2${x} - ${nb(d / 10)}) \\times (10${x} + ${10 - t})`, `$${x} = ${nb(u + t / 10)}$`, premier * second)
  }],
  ['substituer-deux-lettres', 'Une expression avec deux lettres', () => {
    for (;;) {
      const a = ent(3, 9), b = ent(2, 6), x = ent(3, 12), y = ent(2, 12)
      if (a !== b && x !== y && a * x - b * y > 0) return substituer(`${a}x - ${b}y`, `$x = ${x}$ et $y = ${y}$`, a * x - b * y)
    }
  }],
]
// x² + 6 pour x = 3 ; 5x² pour x = 2 ; (4x − 18)² pour x = 7 ; 2x³ − 4x² + 7 pour x = 10
const SUBSTITUTIONS_PUISSANCES: Modele[] = [
  ['substituer-carre-plus', 'Un carré plus un nombre', () => {
    const x = choix(LETTRES), v = ent(2, 10), b = ent(2, 15)
    return substituer(`${x}^2 + ${b}`, `$${x} = ${v}$`, v * v + b)
  }],
  ['substituer-fois-carre', 'Un nombre fois un carré', () => {
    const x = choix(LETTRES), a = ent(2, 6), v = choix([2, 3, 4, 5, 10])
    return substituer(`${a}${x}^2`, `$${x} = ${v}$`, a * v * v)
  }],
  ['substituer-carre-parentheses', 'Le carré d’une différence', () => {
    const x = choix(LETTRES), a = ent(2, 6), v = ent(4, 9), r = ent(2, Math.min(12, a * v - 1))
    return a * v === r ? substituer(`(${a}${x})^2`, `$${x} = ${v}$`, r * r) : substituer(`(${a}${x} - ${a * v - r})^2`, `$${x} = ${v}$`, r * r)
  }],
  ['substituer-cube-et-carre', 'Un cube et un carré, pour 10', () => {
    const x = choix(LETTRES), a = ent(2, 5), b = ent(2, 9), c = ent(1, 9)
    return substituer(`${a}${x}^3 - ${b}${x}^2 + ${c}`, `$${x} = 10$`, 1000 * a - 100 * b + c)
  }],
]

// ---------- Tester une égalité ----------
/** La réponse donne le calcul de chaque membre : « vraie » ou « fausse »
 *  sans ce calcul ne suffit pas */
const tester = (egalite: string, x: string, v: number, calculs: [string, number][], droite?: number): Question => {
  const [gauche] = calculs, d = droite ?? calculs[1][1], ecrits = calculs.map(([c, r]) => `$${c} = ${nb(r)}$`).join(' et ')
  const vraie = Math.abs(gauche[1] - d) < 1e-9
  return {
    enonce: `Tester l'égalité $${egalite}$ pour $${x} = ${nb(v)}$.`,
    reponse: mot(`${ecrits} : l'égalité est ${vraie ? 'vraie' : 'fausse'}`),
  }
}
/** 0 une fois sur deux (l'égalité est vraie), sinon un petit écart */
const ecart = () => Math.random() < 0.5 ? 0 : choix([-2, -1, 1, 2])
// 4x + 5 = 29 pour x = 6 ; 7x − 6 = 27 pour x = 3 ; 8y + 6 = 6y + 15 pour y = 5 ; 3 + 4a = 10a − 12 pour a = 2,5
const EGALITES: Modele[] = [
  ['tester-somme', 'Tester ax + b = c', () => {
    const x = choix(LETTRES), a = ent(2, 9), b = ent(3, 12), v = ent(2, 9), c = a * v + b + ecart()
    return tester(`${a}${x} + ${b} = ${c}`, x, v, [[`${a} \\times ${v} + ${b}`, a * v + b]], c)
  }],
  ['tester-difference', 'Tester ax − b = c', () => {
    const x = choix(LETTRES), a = ent(4, 9), b = ent(2, 9), v = ent(3, 9), c = a * v - b + ecart()
    return tester(`${a}${x} - ${b} = ${c}`, x, v, [[`${a} \\times ${v} - ${b}`, a * v - b]], c)
  }],
  ['tester-deux-membres', 'Tester une égalité, la lettre des deux côtés', () => {
    const x = choix(LETTRES), c = ent(2, 7), a = c + ent(1, 3), b = ent(3, 9), v = ent(2, 9), d = (a - c) * v + b + ecart()
    return tester(`${a}${x} + ${b} = ${c}${x} + ${d}`, x, v, [[`${a} \\times ${v} + ${b}`, a * v + b], [`${c} \\times ${v} + ${d}`, c * v + d]])
  }],
  ['tester-decimal', 'Tester une égalité pour un nombre décimal', () => {
    // La différence des coefficients est paire : l'égalité tombe juste sur un nombre et demi
    const x = choix(LETTRES), v = ent(1, 4) + 0.5, a = ent(2, 5), c = a + choix([2, 4, 6]), ab = (c - a) * v
    const b = ent(1, ab - 1), d = Math.max(1, ab - b + ecart())
    return tester(`${b} + ${a}${x} = ${c}${x} - ${d}`, x, v, [[`${b} + ${a} \\times ${nb(v)}`, b + a * v], [`${c} \\times ${nb(v)} - ${d}`, c * v - d]])
  }],
]

// ---------- Développer ----------
const developper = (id: string, titre: string, tirer: (x: string) => [string, string]): Modele => [id, titre, () => {
  const [produit, somme] = tirer(choix(LETTRES))
  return { enonce: `Développer : $${produit}$`, reponse: somme }
}]
const simple = (signe: '+' | '-', k: [number, number], a: [number, number], b: [number, number]) => (x: string): [string, string] => {
  const f = ent(...k), m = ent(...a), n = ent(...b), c = m === 1 ? '' : String(m)
  return [`${f}(${c}${x} ${signe} ${n})`, `${f * m}${x} ${signe} ${f * n}`]
}
// 3(5x + 6) ; 2(x − 1) ; 7(2x − 4) ; 5(3x − 2) ; 4(3x + 9) ; x(x − 1) ; 10(2 − 8x) ; 6x(x + 1)
const DEVELOPPEMENTS: Modele[] = [
  developper('developper-somme', 'Développer une somme', simple('+', [2, 5], [4, 9], [2, 9])),
  developper('developper-x-moins', 'Développer un nombre fois x − a', simple('-', [2, 9], [1, 1], [1, 9])),
  developper('developper-difference', 'Développer une différence', simple('-', [6, 9], [2, 5], [2, 9])),
  developper('developper-difference-bis', 'Développer une différence, avec un petit facteur', simple('-', [2, 5], [2, 9], [2, 9])),
  developper('developper-somme-bis', 'Développer une somme, avec un plus grand nombre', simple('+', [3, 9], [2, 5], [6, 11])),
  developper('developper-lettre', 'Développer la lettre fois une différence', x => { const a = ent(1, 9); return [`${x}(${x} - ${a})`, `${x}^2 - ${a === 1 ? '' : a}${x}`] }),
  developper('developper-nombre-d-abord', 'Développer, le nombre écrit en premier', x => { const k = choix([5, 10]), a = ent(2, 9), b = ent(2, 9); return [`${k}(${a} - ${b}${x})`, `${k * a} - ${k * b}${x}`] }),
  developper('developper-terme', 'Développer un terme en x fois une somme', x => { const k = ent(2, 9), a = ent(1, 9); return [`${k}${x}(${x} + ${a})`, `${k}${x}^2 + ${k * a}${x}`] }),
]

// ---------- Réduire ----------
const reduire = (id: string, titre: string, tirer: (x: string) => [string, string]): Modele => [id, titre, () => {
  const [longue, courte] = tirer(choix(LETTRES))
  return { enonce: `Réduire : $${longue}$`, reponse: courte }
}]
/** Un nombre de dixièmes qui n'est pas entier */
const dixiemes = (min: number, max: number) => { let d: number; do { d = ent(min, max) } while (d % 10 === 0); return d }
// 3x + 2x ; 17x − 5x ; 7,8x − 2,3x ; 15,2x + 18 − 3x ; 25x + 13 − 10x + 24
const REDUCTIONS: Modele[] = [
  reduire('reduire-somme', 'Réduire une somme', x => { const a = ent(2, 9), b = ent(2, 9); return [`${a}${x} + ${b}${x}`, `${a + b}${x}`] }),
  reduire('reduire-difference', 'Réduire une différence', x => { const b = ent(2, 9), r = ent(2, 15); return [`${b + r}${x} - ${b}${x}`, `${r}${x}`] }),
  reduire('reduire-decimaux', 'Réduire une différence de décimaux', x => { const b = dixiemes(11, 49), r = dixiemes(12, 59); return [`${nb((b + r) / 10)}${x} - ${nb(b / 10)}${x}`, `${nb(r / 10)}${x}`] }),
  reduire('reduire-decimal-et-nombre', 'Réduire, avec un nombre entre les termes en x', x => { const a = dixiemes(101, 199), b = ent(2, 8), c = ent(2, 19); return [`${nb(a / 10)}${x} + ${c} - ${b}${x}`, `${nb(a / 10 - b)}${x} + ${c}`] }),
  reduire('reduire-quatre-termes', 'Réduire une expression de quatre termes', x => { const b = ent(5, 15), r = ent(2, 15), c = ent(11, 29), d = ent(11, 29); return [`${b + r}${x} + ${c} - ${b}${x} + ${d}`, `${r}${x} + ${c + d}`] }),
]

// ---------- Résoudre ax = c et x + b = c ----------
const resoudre = (id: string, titre: string, tirer: (x: string) => [string, number]): Modele => [id, titre, () => {
  const x = choix(LETTRES), [equation, solution] = tirer(x)
  return { enonce: `Résoudre : $${equation}$`, reponse: `${x} = ${nb(solution)}` }
}]
const fois = (tirerA: () => number, tirerS: () => number) => (x: string): [string, number] => { const a = tirerA(), s = tirerS(); return [`${nb(a)}${x} = ${nb(a * s)}`, s] }
// x + 25 = 40 ; 0,5x = 9 ; 5x = 35 ; 7x = 63 ; x − 12,13 = 24 ; x − 8 = 0 ; 10x = 46 ; 11x = 121
const EQUATIONS: Modele[] = [
  resoudre('resoudre-plus', 'Résoudre x + b = c', x => { const b = ent(11, 39), s = ent(4, 40); return [`${x} + ${b} = ${s + b}`, s] }),
  resoudre('resoudre-fois-decimal', 'Résoudre ax = c, avec un coefficient décimal', fois(() => choix([0.1, 0.2, 0.5]), () => ent(3, 20))),
  resoudre('resoudre-fois-cinq', 'Résoudre ax = c, avec un petit coefficient', fois(() => ent(2, 5), () => ent(2, 12))),
  resoudre('resoudre-fois-sept', 'Résoudre ax = c, avec un coefficient plus grand', fois(() => ent(6, 9), () => ent(3, 12))),
  resoudre('resoudre-moins-decimal', 'Résoudre x − b = c, avec un nombre décimal', x => { const b = 100 * ent(2, 19) + 10 * ent(0, 9) + ent(1, 9), c = ent(5, 40); return [`${x} - ${nb(b / 100)} = ${c}`, c + b / 100] }),
  resoudre('resoudre-moins-zero', 'Résoudre x − b = 0', x => { const b = ent(2, 30); return [`${x} - ${b} = 0`, b] }),
  resoudre('resoudre-solution-decimale', 'Résoudre 10x = c', fois(() => 10, () => dixiemes(11, 99) / 10)),
  resoudre('resoudre-fois-onze', 'Résoudre ax = c, avec 11 ou 12', fois(() => ent(11, 12), () => ent(2, 12))),
]

// ---------- Produire une formule ----------
const formule = (id: string, titre: string, tirer: (n: string) => [string, string]): Modele => [id, titre, () => {
  const n = choix(['n', 'm', 'x', 'a']), [quoi, reponse] = tirer(n)
  return { enonce: `Écrire en fonction de $${n}$ : ${quoi}.`, reponse }
}]
// La somme du double de n et de 3 ; l'entier qui suit n ; la somme de l'entier n et de l'entier
// situé juste avant ; le produit de l'entier m et de l'entier situé juste après
const FORMULES: Modele[] = [
  formule('formule-somme-double', 'La somme du double (du triple…) et d’un nombre', n => {
    const [mult, k] = choix<[string, number]>([['double', 2], ['triple', 3], ['quadruple', 4]]), b = ent(2, 12)
    return [`la somme du ${mult} de $${n}$ et de $${b}$`, `${k}${n} + ${b}`]
  }),
  formule('formule-entier-voisin', 'L’entier qui suit, l’entier qui précède', n => choix([[`l'entier qui suit $${n}$`, `${n} + 1`], [`l'entier qui précède $${n}$`, `${n} - 1`]])),
  formule('formule-somme-consecutifs', 'La somme de deux entiers qui se suivent', n => choix([
    [`la somme de l'entier $${n}$ et de l'entier situé juste avant`, `${n} + (${n} - 1) = 2${n} - 1`],
    [`la somme de l'entier $${n}$ et de l'entier situé juste après`, `${n} + (${n} + 1) = 2${n} + 1`],
  ])),
  formule('formule-produit-consecutifs', 'Le produit de deux entiers qui se suivent', n => choix([
    [`le produit de l'entier $${n}$ et de l'entier situé juste après`, `${n}(${n} + 1)`],
    [`le produit de l'entier $${n}$ et de l'entier situé juste avant`, `${n}(${n} - 1)`],
  ])),
]

// ---------- Une formule de tableur ----------
/** La feuille du manuel : les valeurs de x en ligne 1, l'expression en ligne 2 */
const feuille = (expression: string) => {
  const valeurs: number[] = []
  while (valeurs.length < 3) { const v = ent(2, 12); if (!valeurs.includes(v)) valeurs.push(v) }
  return `\\begin{array}{|c|c|c|c|c|}\\hline & \\text{A} & \\text{B} & \\text{C} & \\text{D} \\\\ \\hline 1 & x & ${valeurs.sort((a, b) => a - b).join(' & ')} \\\\ \\hline 2 & ${expression} & & & \\\\ \\hline\\end{array}`
}
const tableur = (id: string, titre: string, tirer: () => [string, string]): Modele => [id, titre, () => {
  const [expression, reponse] = tirer()
  return { enonce: `Quelle formule écrire dans la case B2, pour pouvoir l'étirer en C2 et D2 ? $\\quad ${feuille(expression)}$`, reponse: `\\texttt{${reponse}}` }
}]
// 2x ; 3x + 6
const TABLEUR: Modele[] = [
  tableur('tableur-produit', 'Une formule de tableur pour ax', () => { const a = ent(2, 9); return [`${a}x`, `=${a}*B1`] }),
  tableur('tableur-somme', 'Une formule de tableur pour ax + b', () => { const a = ent(2, 9), b = ent(2, 12); return [`${a}x + ${b}`, `=${a}*B1+${b}`] }),
]

// ---------- Le nombre quotient ----------
const TROU = '\\ldots', FRACTION = '\\frac{\\ldots}{\\ldots}'
const completer = (egalite: string, reponse: string): Question => ({ enonce: `Compléter : $${egalite}$`, reponse })
const dansLaTable = (min: number, max: number) => () => { const a = ent(min, max), q = ent(3, 9); return completer(`${a} \\times ${TROU} = ${a * q}`, nb(q)) }
/** La fraction c/a, et sa forme simplifiée quand il y en a une */
const enFraction = (c: number, a: number) => pgcd(c, a) === 1 ? frac(c, a) : `${frac(c, a)} = ${irreductible(c, a)}`
// 5 × … = 45 ; 7 × … = 63 ; 2 × … = 3 ; 9 × … = 72 ; 8 × …/… = 18 ; 12 × …/… = 21 ; 7 × …/… = 30 ; …/… × 17 = 33
const QUOTIENTS: Modele[] = [
  ['multiplication-a-trou-5', 'Le facteur manquant, dans les tables de 2 à 5', dansLaTable(2, 5)],
  ['multiplication-a-trou-7', 'Le facteur manquant, dans les tables de 6 à 8', dansLaTable(6, 8)],
  ['multiplication-a-trou-demi', 'Le facteur manquant n’est pas entier', () => { const [c, a] = choix([[1, 2], [3, 2], [5, 2], [7, 2], [9, 2], [1, 4], [3, 4], [5, 4], [2, 5], [3, 5], [4, 5], [6, 5]]); return completer(`${a} \\times ${TROU} = ${c}`, `${frac(c, a)} = ${nb(c / a)}`) }],
  ['multiplication-a-trou-9', 'Le facteur manquant, dans les tables de 8 à 11', dansLaTable(8, 11)],
  ['fraction-a-trou-8', 'La fraction manquante, qui se simplifie', () => { for (;;) { const [c, a] = quotient([9, 30], [4, 9]); if (pgcd(c, a) > 1) return completer(`${a} \\times ${FRACTION} = ${c}`, enFraction(c, a)) } }],
  ['fraction-a-trou-12', 'La fraction manquante, avec un nombre plus grand que 10', () => { const [c, a] = quotient([13, 40], [12, 15]); return completer(`${a} \\times ${FRACTION} = ${c}`, enFraction(c, a)) }],
  ['fraction-a-trou-7', 'La fraction manquante', () => { for (;;) { const [c, a] = quotient([10, 40], [3, 9]); if (pgcd(c, a) === 1) return completer(`${a} \\times ${FRACTION} = ${c}`, enFraction(c, a)) } }],
  ['fraction-a-trou-d-abord', 'La fraction manquante, écrite en premier', () => { const [c, a] = quotient([18, 40], [11, 19]); return completer(`${FRACTION} \\times ${a} = ${c}`, enFraction(c, a)) }],
]

const LITTERAL = 'Calcul littéral et algébrique'

export const CALCUL_LITTERAL_5E: Automatisme[] = [
  ...obj(LITTERAL, 1, 'Calculer la valeur d’une expression littérale par substitution.', SUBSTITUTIONS),
  ...obj(LITTERAL, 2, 'Tester si une égalité comportant une variable est vraie ou fausse.', EGALITES),
  ...obj(LITTERAL, 4, 'Exploiter k(a + b) = ka + kb ou k(a − b) = ka − kb pour développer une expression littérale.', DEVELOPPEMENTS),
  ...obj(LITTERAL, 5, 'Réduire une expression littérale de la forme ax + b, où a et b sont des nombres décimaux.', REDUCTIONS),
  ...obj(LITTERAL, 11, 'Résoudre des équations du type ax = c ou x + b = c par les opérations inverses.', EQUATIONS),
  ...obj('Puissances', 5, 'Calculer la valeur d’une expression littérale contenant une puissance simple.', SUBSTITUTIONS_PUISSANCES),
  ...obj(LITTERAL, 0, 'Produire des formules : double, triple, successeur, prédécesseur.', FORMULES),
  ...obj(LITTERAL, 8, 'Formuler des conjectures en s’appuyant sur un tableur.', TABLEUR),
  ...offi('Nombres rationnels', 2, 'Faire vivre le nombre quotient en complétant des multiplications à trou : 3 × … = 7.', QUOTIENTS),
]
