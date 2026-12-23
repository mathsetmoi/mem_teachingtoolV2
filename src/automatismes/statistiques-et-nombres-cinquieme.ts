// =============================================================
// LES STATISTIQUES ET LES ÉCRITURES D'UN NOMBRE (5e)
// Des questions choisies par le professeur dans un manuel : calculer une
// fréquence, une moyenne, un effectif manquant, passer d'un décimal à une
// fraction ou à un pourcentage, comparer deux nombres écrits autrement,
// deux fractions, une fraction et un entier, écrire une fraction comme un
// entier plus une fraction, décomposer un entier en produit, calculer avec
// des décimaux. Une question du manuel = un exercice, qui en garde la
// forme ; les nombres changent à chaque tirage.
// =============================================================
import { tableauEffectifs } from '../figures-grandeurs'
import { comparer, type Fraction, fraction } from './fractions-et-diviseurs-cinquieme'
import { type Modele, obj, offi } from './lignes-du-programme'
import type { Automatisme, Question } from './outils'
import { choix, ent, frac, irreductible, melange, nb, pgcd } from './outils'

/** Un nombre de dixièmes qui n'est pas entier */
const dixiemes = (min: number, max: number) => { let d: number; do { d = ent(min, max) } while (d % 10 === 0); return d / 10 }
const pourcent = (p: number) => `${nb(p)}\\,\\%`
const somme = (t: number[]) => t.reduce((s, x) => s + x, 0)
/** Tire jusqu'à ce que le tirage convienne */
const jusqua = <T,>(tirer: () => T, convient: (x: T) => boolean): T => { for (;;) { const x = tirer(); if (convient(x)) return x } }

// ---------- Calculer une fréquence ----------
/** Un effectif total et une part dont la fréquence tombe juste, sans calculatrice */
const effectifs = (totaux: number[]) => jusqua(() => { const total = choix(totaux); return [total, ent(3, total - 3)] }, ([total, n]) => 100 * n % total === 0)
// 25 élèves dont 15 filles ; 30 bonbons dont 6 à la menthe, les autres à la fraise
const FREQUENCES: Modele[] = [
  ['frequence-classe', 'La fréquence d’une partie des élèves d’une classe', () => {
    const [total, n] = effectifs([20, 25, 30]), groupe = choix(['filles', 'garçons', 'demi-pensionnaires', 'externes'])
    return { enonce: `Dans une classe de $${total}$ élèves, il y a $${n}$ ${groupe}. Quelle est la fréquence des ${groupe}, en pourcentage ?`, reponse: pourcent(100 * n / total) }
  }],
  ['frequence-du-reste', 'La fréquence de ce qui reste', () => {
    const [total, n] = effectifs([20, 25, 30, 40, 50]), [a, b] = melange(['à la menthe', 'à la fraise', 'au citron', 'à l’orange', 'au caramel'])
    return { enonce: `Un sachet contient $${total}$ bonbons : $${n}$ sont ${a}, les autres sont ${b}. Quelle est la fréquence des bonbons ${b}, en pourcentage ?`, reponse: pourcent(100 - 100 * n / total) }
  }],
]

// ---------- Calculer une moyenne ----------
const moyenne = (tirer: () => number[]) => (): Question => { const t = tirer(); return { enonce: `Calculer la moyenne de : ${t.map(x => `$${nb(x)}$`).join(' • ')}`, reponse: nb(somme(t) / t.length) } }
/** n valeurs, pas toutes égales, dont la somme est un multiple de `diviseur` */
const valeurs = (n: number, tirer: () => number, diviseur: number) => jusqua(() => Array.from({ length: n }, tirer), t => somme(t) % diviseur === 0 && new Set(t).size > 1)
// 3 • 3 • 3 ; 5 • 8 • 5 ; 7 • 4 • 8 • 9 ; 10 • 35 • 75 ; 20 • 70 • 10 • 10 • 40 ; 3,5 • 5,2 • 0,3
const MOYENNES: Modele[] = [
  ['moyenne-valeurs-egales', 'La moyenne de valeurs toutes égales', moyenne(() => { const x = ent(2, 19); return Array.from({ length: ent(3, 4) }, () => x) })],
  ['moyenne-valeur-repetee', 'La moyenne de trois valeurs, dont deux égales', moyenne(() => { const [a, b] = jusqua(() => [ent(2, 15), ent(2, 15)], ([x, y]) => x !== y && (y - x) % 3 === 0); return [a, b, a] })],
  ['moyenne-quatre-valeurs', 'La moyenne de quatre valeurs', moyenne(() => jusqua(() => valeurs(4, () => ent(2, 12), 4), t => new Set(t).size === 4))],
  ['moyenne-trois-grandes', 'La moyenne de trois multiples de 5', moyenne(() => jusqua(() => valeurs(3, () => 5 * ent(1, 18), 15), t => new Set(t).size === 3))],
  ['moyenne-cinq-dizaines', 'La moyenne de cinq dizaines', moyenne(() => valeurs(5, () => 10 * ent(1, 9), 50))],
  ['moyenne-decimaux', 'La moyenne de trois décimaux', moyenne(() => {
    // Une somme entière, multiple de 3 ; une des valeurs est plus petite que 1
    const [a, b, c] = jusqua(() => [ent(11, 69), ent(11, 69), ent(1, 9)], t => somme(t) % 30 === 0 && t.every(x => x % 10 > 0))
    return [a / 10, b / 10, c / 10]
  })],
]

// ---------- Trouver un effectif manquant ----------
/** Le tableau du manuel : trois cases vides, dont une marquée « ? ». Chacune
 *  se trouve seule, sans chercher les deux autres. */
const manquant = (cherche: 'A/E' | 'B/D' | 'B/T') => (): Question => {
  const a = Array.from({ length: 3 }, () => ent(8, 29)), b = Array.from({ length: 3 }, () => ent(8, 35)), t = a.map((x, i) => x + b[i])
  const vides = ['A/E', 'B/D', 'B/T'], caseDe = (c: string, v: number) => c === cherche ? '?' : vides.includes(c) ? '…' : nb(v)
  const ligne = (nom: string, l: number[]) => [nom, ...l.map((v, i) => caseDe(`${nom}/${'CDE'[i]}`, v)), caseDe(`${nom}/T`, somme(l))]
  const reponse = { 'A/E': a[2], 'B/D': b[1], 'B/T': somme(b) }[cherche]
  return { enonce: 'Quel effectif manque à la place du point d\'interrogation ?', figure: tableauEffectifs([['', 'C', 'D', 'E', 'Total'], ligne('A', a), ligne('B', b), ligne('Total', t)]), reponse: nb(reponse) }
}
const MANQUANTS: Modele[] = [
  ['effectif-manquant-ligne', 'Un effectif manquant, avec le total de la ligne', manquant('A/E')],
  ['effectif-manquant-colonne', 'Un effectif manquant, avec le total de la colonne', manquant('B/D')],
  ['effectif-manquant-total', 'Un total manquant', manquant('B/T')],
]

// ---------- Décimal, fraction, pourcentage ----------
const TROU = '\\ldots'
/** Des écritures égales d'un même nombre, dont un pourcentage et une fraction ;
 *  un seul trou (choix du professeur) : le numérateur, le dénominateur ou le
 *  pourcentage. Les autres écritures suffisent à le trouver. */
const formes = (tirer: () => { p: number; f: Fraction; ecrire: (pourcentage: string, fraction: string) => string[] }) => (): Question => {
  const { p, f: [n, d], ecrire } = tirer(), cache = ent(0, 2), si = (k: number, t: string | number) => k === cache ? TROU : String(t)
  const e = ecrire(`${si(0, nb(p))}\\,\\%`, `\\frac{${si(1, n)}}{${si(2, d)}}`)
  return { enonce: `Compléter : $${e.join(' = ')}$`, reponse: [pourcent(p), nb(n), nb(d)][cache] }
}
const simplifiee = (n: number, d: number): Fraction => { const g = pgcd(n, d); return [n / g, d / g] }
/** Un nombre de centièmes qui n'est pas un nombre de dixièmes */
const centiemes = (min: number, max: number) => jusqua(() => ent(min, max), n => n % 10 > 0)
// 23/50 = …% = 0,46 ; 7/20 = …% ; 0,86 = …% = …/… ; 0,3 = …% ; 2 = …% = …/… ; 7 % = …
const FORMES: Modele[] = [
  ['formes-cinquantiemes', 'Une fraction, un pourcentage et un décimal', formes(() => { const n = 2 * ent(1, 24) + 1; return { p: 2 * n, f: [n, 50], ecrire: (p, f) => [f, p, nb(n / 50)] } })],
  ['formes-vingtiemes', 'Une fraction et un pourcentage', formes(() => { const [n, d] = fraction([1, 24], [20, 25], (x, y) => x < y && (y === 20 || y === 25)); return { p: 100 * n / d, f: [n, d], ecrire: (p, f) => [f, p] } })],
  ['formes-decimal-tout', 'Un décimal, un pourcentage et une fraction', formes(() => { const n = centiemes(11, 99); return { p: n, f: simplifiee(n, 100), ecrire: (p, f) => [nb(n / 100), p, f] } })],
  ['formes-dixiemes', 'Des dixièmes en pourcentage', () => { const n = ent(1, 9); return { enonce: `Compléter : $${nb(n / 10)} = ${TROU}\\,\\%$`, reponse: pourcent(10 * n) } }],
  ['formes-entier', 'Un entier, un pourcentage et une fraction', formes(() => { const n = ent(1, 9), d = choix([2, 3, 4, 5, 10, 100]); return { p: 100 * n, f: [n * d, d], ecrire: (p, f) => [nb(n), p, f] } })],
  ['formes-petit-pourcentage', 'Un petit pourcentage, une fraction et un décimal', formes(() => { const n = ent(1, 9); return { p: n, f: [n, 100], ecrire: (p, f) => [p, f, nb(n / 100)] } })],
]

// ---------- Comparer deux nombres écrits autrement ----------
/** Un nombre écrit d'une certaine façon, et sa valeur en centièmes */
type Ecrit = [latex: string, centiemes: number]
const comparaison = ([a, x]: Ecrit, [b, y]: Ecrit): Question => ({ enonce: `Comparer $${a}$ et $${b}$.`, reponse: `${a} ${x < y ? '<' : x > y ? '>' : '='} ${b}` })
const enPourcent = (n: number): Ecrit => [pourcent(n), n], enDecimal = (n: number): Ecrit => [nb(n / 100), n]
/** Une fraction de ce dénominateur, pas forcément simplifiée (5/25) */
const enFraction = (n: number, d: number): Ecrit => [`\\frac{${n}}{${d}}`, 100 * n / d]
/** Un écart de 3 à 9 centièmes, dans un sens ou dans l'autre */
const ecart = () => choix([-1, 1]) * ent(3, 9)
// 13 % et 5/25 ; 0,48 et 40 % ; 2/10 et 0,17 ; 46/50 et 90 %
const ECRITS_AUTREMENT: Modele[] = [
  ['comparer-pourcentage-fraction', 'Comparer un pourcentage et une fraction', () => { const f = enFraction(ent(4, 21), 25); return comparaison(enPourcent(f[1] + ecart()), f) }],
  ['comparer-decimal-pourcentage', 'Comparer un décimal et un pourcentage', () => { const p = 10 * ent(2, 8); return comparaison(enDecimal(p + ecart()), enPourcent(p)) }],
  ['comparer-dixiemes-decimal', 'Comparer des dixièmes et un décimal', () => { const f = enFraction(ent(2, 8), 10); return comparaison(f, enDecimal(f[1] + ecart())) }],
  ['comparer-fraction-pourcentage', 'Comparer une fraction et un pourcentage', () => { const p = 10 * ent(2, 9); return comparaison(enFraction(p / 2 + choix([-3, -2, -1, 1, 2, 3]), 50), enPourcent(p)) }],
]

// ---------- Comparer deux fractions ----------
/** Une fraction simple plus petite que 1 et une autre, de dénominateur k fois plus grand, toute proche */
const proches = (tirerD: () => number, tirerK: () => number) => (): [Fraction, Fraction] => {
  for (;;) {
    const d = tirerD(), n = ent(1, d - 1), k = tirerK(), m = n * k + choix([-3, -2, -1, 1, 2, 3])
    if (pgcd(n, d) === 1 && m > 0 && m < d * k && pgcd(m, d * k) === 1) return [[m, d * k], [n, d]]
  }
}
// 17/30 et 2/3 ; 5/9 et 13/27 ; 4/9 et 3/5 ; 5/6 et 7/8
const DEUX_FRACTIONS: Modele[] = [
  ['comparer-denominateur-dix-fois', 'Comparer deux fractions, un dénominateur 10 fois plus grand', comparer(proches(() => ent(3, 7), () => 10))],
  ['comparer-denominateur-triple', 'Comparer deux fractions, un dénominateur 3 fois plus grand', comparer(proches(() => ent(5, 11), () => 3))],
  ['comparer-autour-un-demi', 'Comparer une fraction plus petite qu’un demi et une plus grande', comparer(() => {
    // n/(2n + 1), juste en dessous d'un demi, et m/(2m − 1), juste au-dessus
    const n = ent(2, 7), m = jusqua(() => ent(2, 7), x => x !== n && x !== n + 1)
    return [[n, 2 * n + 1], [m, 2 * m - 1]]
  })],
  ['comparer-presque-un', 'Comparer deux fractions à une part de 1', comparer(() => { const [a, b] = jusqua(() => [ent(3, 12), ent(3, 12)], ([x, y]) => x !== y); return [[a - 1, a], [b - 1, b]] })],
]

// ---------- Comparer une fraction et un entier ----------
const aUnEntier = (tirer: () => [number, number, number]) => (): Question => { const [n, d, e] = tirer(); return comparaison([`\\frac{${n}}{${d}}`, n / d], [nb(e), e]) }
/** n/d à une ou deux parts de l'entier e */
const presDe = (d: number, e: number): [number, number, number] => [d * e + choix([-1, 1]) * ent(1, Math.min(2, d - 1)), d, e]
// 17/5 et 3 ; 7/8 et 1 ; 26/4 et 7 ; 72/9 et 8
const FRACTION_ET_ENTIER: Modele[] = [
  ['comparer-fraction-entier', 'Comparer une fraction et un entier', aUnEntier(() => presDe(ent(3, 7), ent(2, 6)))],
  ['comparer-fraction-un', 'Comparer une fraction et 1', aUnEntier(() => presDe(ent(5, 12), 1))],
  ['comparer-quarts-entier', 'Comparer un nombre pair de quarts et un entier', aUnEntier(() => { const e = ent(3, 9); return [4 * e + choix([-2, 2]), 4, e] })],
  ['comparer-fraction-entiere', 'Comparer un quotient des tables et un entier', aUnEntier(() => { const d = ent(3, 9), e = ent(3, 9); return [d * e, d, e] })],
]

// ---------- Un entier plus une fraction ----------
/** Pas de « Compléter … + … » (choix du professeur) : une seule réponse est possible */
const entierPlusFraction = (tirer: () => [number, number]) => (): Question => {
  const [n, d] = tirer(), e = Math.floor(n / d), r = n - e * d, simple = pgcd(r, d) > 1 ? ` = ${e} + ${irreductible(r, d)}` : ''
  return { enonce: `Écrire $\\frac{${n}}{${d}}$ sous la forme d'un entier et d'une fraction inférieure à 1.`, reponse: `${e} + \\frac{${r}}{${d}}${simple}` }
}
// 14/5 ; 37/10 ; 31/7 ; 60/8
const ENTIER_PLUS_FRACTION: Modele[] = [
  ['entier-plus-fraction-cinquiemes', 'Des tiers, des quarts ou des cinquièmes', entierPlusFraction(() => fraction([7, 24], [3, 5], (n, d) => n > 2 * d))],
  ['entier-plus-fraction-dixiemes', 'Des dixièmes', entierPlusFraction(() => fraction([11, 99], [10, 10]))],
  ['entier-plus-fraction-septiemes', 'Des sixièmes, des septièmes ou des neuvièmes', entierPlusFraction(() => fraction([20, 69], [6, 9], (n, d) => d !== 8 && n > 3 * d))],
  ['entier-plus-fraction-a-simplifier', 'Une fraction qui se simplifie', entierPlusFraction(() => { const d = choix([6, 8, 9]); return [jusqua(() => ent(3 * d, 9 * d), n => n % d > 0 && pgcd(n, d) > 1), d] })],
]

// ---------- Décomposer un entier en produit ----------
/** Un seul trou (choix du professeur) : l'un des deux facteurs est donné */
const decomposer = (tirer: () => [number, number]) => (): Question => {
  const [a, b] = melange(tirer()), devant = Math.random() < 0.5
  return { enonce: `Compléter : $${a * b} = ${devant ? `${TROU} \\times ${b}` : `${a} \\times ${TROU}`}$`, reponse: nb(devant ? a : b) }
}
// 28 ; 35 ; 51 ; 93
const DECOMPOSITIONS: Modele[] = [
  ['decomposer-pair', 'Décomposer un nombre pair des tables', decomposer(() => [choix([2, 4, 6, 8]), ent(3, 9)])],
  ['decomposer-impair', 'Décomposer un nombre impair des tables', decomposer(() => [choix([3, 5, 7, 9]), choix([3, 5, 7, 9])])],
  ['decomposer-hors-tables', 'Décomposer un nombre hors des tables', decomposer(() => [3, choix([13, 14, 16, 17, 18, 19])])],
  ['decomposer-grand', 'Décomposer un nombre dont on voit le tiers', decomposer(() => [3, choix([21, 22, 23, 31, 32, 33])])],
]

// ---------- Calculer avec des décimaux ----------
const calculer = (tirer: () => [string, number]) => (): Question => { const [e, v] = tirer(); return { enonce: `Calculer : $${e}$`, reponse: nb(v) } }
// 7,56 + 3,4 ; 17 − 2,3
const SOMMES_DECIMALES: Modele[] = [
  ['decimaux-somme', 'Ajouter deux décimaux qui n’ont pas autant de chiffres', calculer(() => { const a = centiemes(211, 989) / 100, b = dixiemes(11, 79); return [`${nb(a)} + ${nb(b)}`, a + b] })],
  ['decimaux-entier-moins', 'Un entier moins un décimal', calculer(() => { const a = ent(11, 29), b = dixiemes(11, 89); return [`${a} - ${nb(b)}`, a - b] })],
]
// 8,2 × 3 ; 1,5 ÷ 2
const PRODUITS_DECIMAUX: Modele[] = [
  ['decimaux-fois-entier', 'Multiplier un décimal par un entier', calculer(() => { const a = dixiemes(21, 94), k = ent(2, 5); return [`${nb(a)} \\times ${k}`, a * k] })],
  ['decimaux-moitie', 'Diviser un décimal par 2', calculer(() => { const a = (2 * ent(2, 24) + 1) / 10; return [`${nb(a)} \\div 2`, a / 2] })],
]

const STATISTIQUES = 'Statistiques', RATIONNELS = 'Nombres rationnels', OPERATIONS = 'Opérations'
const DE_MULTIPLES_FORMES = 'Écrire un même nombre sous de multiples formes : 1,2 = 12/10 = 6/5 = 1 + 1/5 = 120 %.'

export const STATISTIQUES_ET_NOMBRES_5E: Automatisme[] = [
  ...obj(STATISTIQUES, 1, 'Calculer des effectifs et des fréquences.', [...FREQUENCES, ...MANQUANTS]),
  ...obj(STATISTIQUES, 5, 'Calculer et interpréter la moyenne simple d’une série de données.', MOYENNES),
  ...offi(RATIONNELS, 10, DE_MULTIPLES_FORMES, [...FORMES, ...ECRITS_AUTREMENT]),
  ...offi(RATIONNELS, 5, 'Comparer deux fractions.', [...DEUX_FRACTIONS, ...FRACTION_ET_ENTIER]),
  ...obj(RATIONNELS, 0, 'Comparer des fractions.', [...DEUX_FRACTIONS, ...FRACTION_ET_ENTIER], '-obj'),
  ...offi(RATIONNELS, 6, 'Écrire une fraction comme la somme d’un entier et d’une fraction inférieure à 1 : 17/5 = 3 + 2/5.', ENTIER_PLUS_FRACTION),
  ...offi(OPERATIONS, 2, 'Factoriser des nombres entiers décomposables en produit de deux nombres différents de 1 : 21 = 3 × 7.', DECOMPOSITIONS),
  ...offi(OPERATIONS, 5, 'Additionner et soustraire des décimaux : 2,7 + 1,4 ; 3,4 − 0,8.', SOMMES_DECIMALES),
  ...obj(OPERATIONS, 0, 'Additionner, soustraire, multiplier et diviser, et contrôler la vraisemblance de son résultat.', PRODUITS_DECIMAUX),
]
