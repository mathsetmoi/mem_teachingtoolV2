// =============================================================
// EXPRESSIONS, FORMULES ET PROBLÈMES (5e)
// Des questions choisies par le professeur dans un manuel : calculer une
// expression pour une valeur donnée, exprimer un périmètre en fonction de x,
// trouver une formule de tableur, partager et ranger, encadrer une fraction
// par deux entiers, ajouter et soustraire deux fractions, compléter avec les
// diviseurs et les multiples. Une question du manuel = un exercice, qui en
// garde la forme ; les nombres changent à chaque tirage.
//
// Une question n'a qu'une réponse possible : la liste des diviseurs est donc
// donnée en entier, avec un seul trou, et le partage demande soit la part de
// chacun, soit le reste.
// =============================================================
import { carreEtTriangle, carreEvase } from '../figures-perimetres'
import { substituer } from './calcul-litteral-cinquieme'
import { calculer, fraction } from './fractions-et-diviseurs-cinquieme'
import { type Modele, obj, offi } from './lignes-du-programme'
import type { Automatisme, Question } from './outils'
import { choix, ent, frac, nb, pgcd, unite } from './outils'

const LETTRES = ['x', 'a', 'y', 't'], TROU = '\\ldots'

// ---------- Calculer une expression pour une valeur donnée ----------
// 3x + 2 pour x = 7 ; 5x − 12 pour x = 20 ; (x + 9) × 10 pour x = 1,1
const VALEURS: Modele[] = [
  ['valeur-somme', 'Calculer ax + b, pour un petit nombre', () => { const x = choix(LETTRES), a = ent(2, 9), b = ent(1, 9), v = ent(3, 9); return substituer(`${a}${x} + ${b}`, `$${x} = ${v}$`, a * v + b) }],
  ['valeur-difference-dizaines', 'Calculer ax − b, pour des dizaines', () => { const x = choix(LETTRES), a = ent(2, 9), b = ent(11, 19), v = 10 * ent(2, 6); return substituer(`${a}${x} - ${b}`, `$${x} = ${v}$`, a * v - b) }],
  ['valeur-parenthese-fois-dix', 'Une parenthèse fois 10, pour un nombre décimal', () => {
    const x = choix(LETTRES), b = ent(2, 9), v = 10 * ent(1, 4) + ent(1, 9)
    return substituer(`(${x} + ${b}) \\times 10`, `$${x} = ${nb(v / 10)}$`, v + 10 * b)
  }],
]
// 5x² pour x = 2
const VALEUR_CARRE: Modele[] = [
  ['valeur-fois-carre', 'Un nombre fois un carré, pour un petit nombre', () => { const x = choix(LETTRES), a = ent(3, 9), v = ent(2, 5); return substituer(`${a}${x}^2`, `$${x} = ${v}$`, a * v * v) }],
]

// ---------- Exprimer un périmètre en fonction d'une longueur ----------
const perimetre = (x: string, figure: string, coefficient: number, reste: number): Question =>
  ({ enonce: `Exprimer le périmètre de cette figure en fonction de $${x}$.`, figure, reponse: `${coefficient}${x} + ${nb(reste)}` })
const decimal = (t: number) => String(t / 10).replace('.', ',')
const PERIMETRES: Modele[] = [
  ['perimetre-carre-et-triangle', 'Le périmètre d’un carré prolongé par un triangle isocèle', () => {
    const x = choix(LETTRES), c = choix([15, 20, 25, 30, 35, 40, 45, 50])
    return perimetre(x, carreEtTriangle(decimal(c), x, choix([true, false])), 2, 3 * c / 10)
  }],
  ['perimetre-carre-evase', 'Le périmètre d’une figure qui s’évase', () => {
    const x = choix(LETTRES), o = choix([15, 20, 25, 30, 35]), g = ent(5, 9)
    return perimetre(x, carreEvase(x, decimal(o), String(g), choix([true, false])), 3, 2 * o / 10 + g)
  }],
]

// ---------- Trouver une formule de tableur ----------
/** La ligne 1 et la ligne 2 sont remplies : l'élève trouve le lien, puis la
 *  formule de la case A2 */
const relier = (id: string, titre: string, tirer: () => { valeurs: () => number; f: (v: number) => number; formule: string }): Modele => [id, titre, () => {
  const { valeurs, f, formule } = tirer(), l: number[] = []
  while (l.length < 4) { const v = valeurs(); if (!l.includes(v)) l.push(v) }
  l.sort((a, b) => a - b)
  const ligne = (t: number[]) => t.map(nb).join(' & ')
  return {
    enonce: `La ligne 2 varie en fonction de la ligne 1. Quelle formule écrire dans la case A2, pour pouvoir l'étirer en B2, C2 et D2 ? $\\quad \\begin{array}{|c|c|c|c|c|}\\hline & \\text{A} & \\text{B} & \\text{C} & \\text{D} \\\\ \\hline 1 & ${ligne(l)} \\\\ \\hline 2 & ${ligne(l.map(f))} \\\\ \\hline\\end{array}$`,
    reponse: formule,
  }
}]
const code = (t: string) => `\\texttt{${t}}`
// 5 → 6, 7 → 8… ; 4 → 12, 7 → 21… ; 10 → 5, 18 → 9, 45 → 22,5 ; 2 → 4, 3 → 9…
const FORMULES_DE_TABLEUR: Modele[] = [
  relier('tableur-trouver-ajouter', 'Trouver une formule de tableur : ajouter un nombre', () => { const b = ent(1, 9); return { valeurs: () => ent(2, 25), f: v => v + b, formule: code(`=A1+${b}`) } }),
  relier('tableur-trouver-multiplier', 'Trouver une formule de tableur : multiplier par un nombre', () => { const a = ent(3, 9); return { valeurs: () => choix([ent(2, 12), ent(2, 12), 100, 101]), f: v => a * v, formule: code(`=${a}*A1`) } }),
  relier('tableur-trouver-diviser', 'Trouver une formule de tableur : diviser par un nombre', () => { const d = choix([2, 5, 10]); return { valeurs: () => d * ent(2, 12) + choix([0, 0, d === 2 ? 1 : 5]), f: v => v / d, formule: code(`=A1/${d}`) } }),
  relier('tableur-trouver-carre', 'Trouver une formule de tableur : le carré', () => ({ valeurs: () => ent(2, 12), f: v => v * v, formule: `${code('=A1*A1')}\\text{ ou }${code('=A1\\text{\\textasciicircum}2')}` })),
]

// ---------- Partager et ranger ----------
const PRENOMS = ['Tom', 'Lina', 'Sacha', 'Inès', 'Noé', 'Camille', 'Adam', 'Jade']
const EN_LETTRES = ['deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit']
const partager = (question: (objets: string) => string, reponse: (q: number, r: number) => number) => (): Question => {
  const k = ent(0, 6), n = k + 3, q = ent(3, 9), r = ent(1, n - 1), objets = choix(['bonbons', 'biscuits', 'jetons', 'crayons'])
  return { enonce: `${choix(PRENOMS)} et ${EN_LETTRES[k]} camarades se partagent équitablement $${n * q + r}$ ${objets}. ${question(objets)}`, reponse: unite(nb(reponse(q, r)), reponse(q, r) === 1 ? objets.slice(0, -1) : objets) }
}
// Tom et quatre camarades se partagent équitablement 42 bonbons
const PARTAGES: Modele[] = [
  ['partage-part', 'La part de chacun dans un partage', partager(o => `Combien chacun aura-t-il de ${o} ?`, q => q)],
  ['partage-reste', 'Le reste dans un partage', partager(o => `Combien restera-t-il de ${o} ?`, (_, r) => r)],
]
/** Deux façons de ranger, et le plus petit effectif qui convient aux deux */
const RANGS: [number, number, number][] = [[3, 2, 6], [2, 5, 10], [3, 4, 12], [4, 6, 12], [2, 7, 14], [3, 5, 15], [6, 9, 18], [4, 5, 20], [6, 8, 24], [5, 6, 30]]
// On peut ranger les élèves d'un groupe de moins de 10 élèves par 3 et par 2
const RANGEMENTS: Modele[] = [
  ['groupe-par-deux-nombres', 'Un groupe qu’on peut ranger de deux façons', () => {
    // Le groupe a moins du double de cet effectif : il n'y a qu'une réponse
    const [a, b, n] = choix(RANGS), max = 5 * ent(Math.floor(n / 5) + 1, Math.floor(2 * n / 5)), [p, s] = choix([[a, b], [b, a]])
    return { enonce: `On peut ranger les élèves d'un groupe de moins de $${max}$ élèves par $${p}$ et par $${s}$. Combien y a-t-il d'élèves dans ce groupe ?`, reponse: unite(nb(n), 'élèves') }
  }],
]

// ---------- Encadrer une fraction par deux entiers ----------
/** Les deux entiers manquent (un seul trou serait trop facile) ;
 *  « consécutifs » dans la consigne fait qu'il n'y a qu'une réponse */
const encadrer = (tirer: () => [number, number]) => (): Question => {
  const [n, d] = tirer(), e = Math.floor(n / d)
  return { enonce: `Compléter avec deux entiers consécutifs : $${TROU} < ${frac(n, d)} < ${TROU}$`, reponse: `${e} < ${frac(n, d)} < ${e + 1}` }
}
// 7/3 ; 9/5 ; 17/4 ; 32/6
const ENCADREMENTS: Modele[] = [
  ['encadrer-tiers', 'Encadrer des demis ou des tiers', encadrer(() => fraction([5, 20], [2, 3]))],
  ['encadrer-cinquiemes', 'Encadrer une fraction entre 1 et 3', encadrer(() => fraction([6, 26], [5, 9], (n, d) => n > d && n < 3 * d))],
  ['encadrer-quarts', 'Encadrer des quarts ou des cinquièmes', encadrer(() => fraction([13, 39], [4, 5]))],
  ['encadrer-simplifiable', 'Encadrer une fraction qui se simplifie', encadrer(() => { for (;;) { const d = choix([4, 6, 8, 9, 10]), n = ent(2 * d + 1, 8 * d); if (n % d && pgcd(n, d) > 1) return [n, d] } })],
]

// ---------- Ajouter et soustraire deux fractions ----------
// 3/5 + 4/5 ; 1 + 2/3 ; 5 − 3/4 ; 10/9 − 7/18
const FRACTIONS_SIMPLES: Modele[] = [
  ['fractions-meme-denominateur', 'Ajouter deux fractions de même dénominateur, plus petites que 1', calculer('+', () => { const d = ent(5, 9); return [fraction([2, d - 1], [d, d]), fraction([2, d - 1], [d, d])] })],
  ['fractions-un-plus', 'Ajouter 1 et une fraction', calculer('+', () => [[1, 1], fraction([1, 8], [2, 9], (n, d) => n < d)])],
  ['fractions-entier-moins', 'Soustraire une fraction à un entier', calculer('-', () => [[ent(2, 9), 1], fraction([1, 5], [2, 6], (n, d) => n < d)])],
  ['fractions-difference-double', 'Soustraire deux fractions, un dénominateur multiple de l’autre', calculer('-', () => {
    for (;;) { const p = fraction([4, 12], [3, 9]), k = ent(2, 3), q = fraction([3, 17], [k * p[1], k * p[1]]); if (p[1] * k <= 20 && p[0] * k > q[0]) return [p, q] }
  })],
]
/** Deux fractions dont les dénominateurs, premiers entre eux, sont l'un dans
 *  `b` et l'autre dans `d` ; pour une différence, la première est la plus grande */
const deuxFractions = (b: number[], d: number[], difference: boolean) => (): [[number, number], [number, number]] => {
  for (;;) {
    const p = choix(b), q = choix(d); if (pgcd(p, q) !== 1) continue
    const f = fraction([1, 2 * p], [p, p]), g = fraction([2, 2 * q], [q, q])
    if (!difference || f[0] * q > g[0] * p) return [f, g]
  }
}
// 3/2 + 2/5 ; 7/4 − 5/3 ; 3/4 + 5/9 ; 10/9 − 7/8
const FRACTIONS_QUELCONQUES: Modele[] = [
  ['fractions-somme-petits-denominateurs', 'Ajouter deux fractions, avec de petits dénominateurs', calculer('+', deuxFractions([2, 3], [3, 4, 5], false))],
  ['fractions-difference-petits-denominateurs', 'Soustraire deux fractions, avec de petits dénominateurs', calculer('-', deuxFractions([3, 4, 5], [2, 3, 4], true))],
  ['fractions-somme-grands-denominateurs', 'Ajouter deux fractions, avec un plus grand dénominateur', calculer('+', deuxFractions([4, 5], [7, 9], false))],
  ['fractions-difference-grands-denominateurs', 'Soustraire deux fractions, avec de grands dénominateurs', calculer('-', deuxFractions([7, 9], [8, 10], true))],
]

// ---------- Diviseurs et multiples ----------
const diviseurs = (n: number) => Array.from({ length: n }, (_, i) => i + 1).filter(d => n % d === 0)
/** La liste complète, rangée, avec un seul trou, jamais au bord */
const listeATrou = (n: number): [string[], number] => {
  const l = diviseurs(n), k = ent(1, l.length - 2)
  return [l.map((d, i) => `$${i === k ? TROU : d}$`), l[k]]
}
// 24 est un … de 6 ; les diviseurs de 35 ; 40 est un multiple de… ; 50 est un … de 300
const DIVISEURS_ET_MULTIPLES: Modele[] = [
  ['mot-multiple', 'Compléter : le mot « multiple »', () => { const d = ent(3, 12); return { enonce: `Compléter : $${d * ent(2, 9)}$ est un $${TROU}$ de $${d}$.`, reponse: '§multiple' } }],
  ['liste-des-diviseurs', 'Le diviseur qui manque', () => {
    const n = choix([6, 8, 10, 14, 15, 21, 22, 27, 33, 35, 55]), [l, r] = listeATrou(n)
    return { enonce: `Compléter : les diviseurs de $${n}$ sont ${l.slice(0, -1).join(', ')} et ${l[l.length - 1]}.`, reponse: nb(r) }
  }],
  ['multiple-de-chacun', 'Un multiple de tous ses diviseurs', () => {
    const n = choix([24, 30, 40, 42, 54, 56]), [l, r] = listeATrou(n), de = l.map(x => `de ${x}`)
    return { enonce: `Compléter avec le diviseur qui manque : $${n}$ est un multiple ${de.slice(0, -1).join(', ')} et ${de[de.length - 1]}.`, reponse: nb(r) }
  }],
  ['mot-diviseur', 'Compléter : le mot « diviseur »', () => { const d = choix([ent(3, 12), 10 * ent(2, 9)]); return { enonce: `Compléter : $${d}$ est un $${TROU}$ de $${d * ent(2, 9)}$.`, reponse: '§diviseur' } }],
]

const LITTERAL = 'Calcul littéral et algébrique', OPERATIONS = 'Opérations', RATIONNELS = 'Nombres rationnels'

export const EXPRESSIONS_ET_PROBLEMES_5E: Automatisme[] = [
  ...obj(LITTERAL, 1, 'Calculer la valeur d’une expression littérale par substitution.', VALEURS),
  ...obj('Puissances', 5, 'Calculer la valeur d’une expression littérale contenant une puissance simple.', VALEUR_CARRE),
  ...obj(LITTERAL, 0, 'Produire des formules : aire, périmètre.', PERIMETRES),
  ...obj(LITTERAL, 8, 'Formuler des conjectures en s’appuyant sur un tableur.', FORMULES_DE_TABLEUR),
  ...obj(OPERATIONS, 0, 'Additionner, soustraire, multiplier et diviser pour résoudre des problèmes.', PARTAGES),
  ...obj(OPERATIONS, 8, 'Utiliser les notions de multiples et diviseurs.', [...RANGEMENTS, ...DIVISEURS_ET_MULTIPLES]),
  ...obj(RATIONNELS, 0, 'Comparer des fractions.', ENCADREMENTS),
  ...offi(RATIONNELS, 7, 'Additionner et soustraire des fractions simples : 3/5 + 4/5 ; 1 – 2/3 ; 4/7 – 2/21.', FRACTIONS_SIMPLES),
  ...obj(RATIONNELS, 1, 'Additionner et soustraire des fractions de dénominateurs quelconques.', FRACTIONS_QUELCONQUES),
]
