// =============================================================
// LES RELATIFS ET LES FRACTIONS SIMPLES (5e)
// Des questions choisies par le professeur dans un manuel : comparer,
// additionner et soustraire des nombres relatifs, compléter une addition à
// trou, écrire une fraction sous forme décimale, comparer des fractions,
// écrire des fractions égales, prendre une fraction d'un nombre, compléter
// une multiplication à trou, connaître les carrés. Une question du manuel =
// un exercice, qui en garde la forme ; les nombres changent à chaque tirage.
// =============================================================
import { comparer, type Fraction, fraction } from './fractions-et-diviseurs-cinquieme'
import { type Modele, obj, offi } from './lignes-du-programme'
import type { Automatisme, Question } from './outils'
import { choix, ent, frac, nb, pgcd } from './outils'

/** Un nombre de dixièmes qui n'est pas entier */
const dixiemes = (min: number, max: number) => { let d: number; do { d = ent(min, max) } while (d % 10 === 0); return d / 10 }
/** Un relatif à la suite d'un signe : (−6), mais 6 sans parenthèses */
const entre = (x: number) => x < 0 ? `(${nb(x)})` : nb(x)

// ---------- Comparer deux relatifs ----------
/** « −7, c'est 2 de moins que −5 » : on cache le premier nombre ou le
 *  dernier (choix du professeur), jamais « de plus » ou « de moins » */
const ecart = (tirer: () => [number, number]) => (): Question => {
  const [a, b] = tirer(), comparaison = `c'est $${nb(Math.abs(a - b))}$ de ${a < b ? 'moins' : 'plus'} que`
  return Math.random() < 0.5
    ? { enonce: `Compléter : $\\ldots$, ${comparaison} $${nb(b)}$.`, reponse: nb(a) }
    : { enonce: `Compléter : $${nb(a)}$, ${comparaison} $\\ldots$`, reponse: nb(b) }
}
// −7 et −5 ; −19 et −28 ; 27 et −15 ; −3,5 et 2,4
const COMPARAISONS_RELATIFS: Modele[] = [
  ['rel-ecart-negatifs-moins', 'De moins, avec deux nombres négatifs', ecart(() => { const b = -ent(2, 12); return [b - ent(2, 9), b] })],
  ['rel-ecart-negatifs-plus', 'De plus, avec deux nombres négatifs', ecart(() => { const a = -ent(11, 25); return [a, a - ent(3, 15)] })],
  ['rel-ecart-signes-contraires', 'De plus, avec un nombre positif et un nombre négatif', ecart(() => [ent(11, 35), -ent(5, 25)])],
  ['rel-ecart-decimaux', 'De moins, avec des nombres décimaux', ecart(() => [-dixiemes(11, 69), dixiemes(11, 69)])],
]

// ---------- Additionner et soustraire ----------
/** Un calcul dont les termes sont déjà écrits ; la valeur est leur somme */
const calculer = (tirer: () => [string, number]) => (): Question => { const [e, v] = tirer(); return { enonce: `Calculer : $${e}$`, reponse: nb(v) } }
const moins = (a: number, b: number): [string, number] => [`${nb(a)} - ${entre(b)}`, a - b]
const plus = (a: number, b: number): [string, number] => [`${nb(a)} + ${entre(b)}`, a + b]
// 42 − 50 ; 220 − 253 ; 4,2 − 5,6 ; 560 − 423 ; 17,6 − 40,4 ; 180 − 17,4
const DIFFERENCES: Modele[] = [
  ['rel-moins-deux-chiffres', 'Soustraire un nombre plus grand', calculer(() => { const a = ent(21, 79); return moins(a, a + ent(3, 19)) })],
  ['rel-moins-trois-chiffres', 'Soustraire un nombre plus grand, avec trois chiffres', calculer(() => { const a = 10 * ent(11, 69); return moins(a, a + ent(11, 49)) })],
  ['rel-moins-dixiemes', 'Soustraire un décimal plus grand', calculer(() => { const a = dixiemes(11, 69); return moins(a, a + dixiemes(11, 29)) })],
  ['rel-moins-positif', 'Une différence positive de grands nombres', calculer(() => { const b = 100 * ent(1, 6) + 10 * ent(1, 8) + ent(1, 9), a = 10 * ent(Math.ceil(b / 10) + 5, Math.ceil(b / 10) + 25); return moins(a, b) })],
  ['rel-moins-grands-decimaux', 'Soustraire un décimal plus grand, avec trois chiffres', calculer(() => { const a = dixiemes(111, 299); return moins(a, a + dixiemes(111, 299)) })],
  ['rel-entier-moins-decimal', 'Un entier moins un décimal', calculer(() => moins(10 * ent(9, 29), dixiemes(111, 499)))],
]
// −18 + 50 ; 45 + (−65) ; −2,5 + (−5,8) ; −15,7 + (−22)
const SOMMES: Modele[] = [
  ['rel-plus-negatif-d-abord', 'Un négatif plus un positif', calculer(() => { const a = ent(11, 39); return plus(-a, a + ent(11, 45)) })],
  ['rel-plus-negatif-ensuite', 'Un positif plus un négatif', calculer(() => { const a = ent(11, 59); return plus(a, -(a + ent(5, 35))) })],
  ['rel-plus-deux-negatifs', 'La somme de deux décimaux négatifs', calculer(() => plus(-dixiemes(11, 79), -dixiemes(11, 79)))],
  ['rel-plus-negatifs-melanges', 'Un décimal négatif plus un entier négatif', calculer(() => plus(-dixiemes(111, 199), -ent(11, 39)))],
]
// 9 − (−6) ; −15 − (−18) ; 24 − 81 ; −8,5 − 6,4
const DIFFERENCES_RELATIFS: Modele[] = [
  ['rel-moins-negatif', 'Un positif moins un négatif', calculer(() => moins(ent(3, 19), -ent(2, 19)))],
  ['rel-negatif-moins-negatif', 'Un négatif moins un négatif', calculer(() => { const a = ent(5, 25); let b: number; do { b = ent(5, 25) } while (b === a); return moins(-a, -b) })],
  ['rel-moins-plus-grand', 'Soustraire un nombre bien plus grand', calculer(() => { const a = ent(11, 39); return moins(a, a + ent(31, 59)) })],
  ['rel-negatif-moins-positif', 'Un décimal négatif moins un décimal', calculer(() => moins(-dixiemes(11, 99), dixiemes(11, 99)))],
]
// −8 − 7 + 3 ; 120 − (−20) + 50 ; −25 + (−15) − (−6) ; −4,7 − (−2,3) − 6
const ENCHAINEMENTS: Modele[] = [
  ['rel-enchainer-sans-parentheses', 'Enchaîner, sans parenthèses', calculer(() => { const a = ent(2, 15), b = ent(2, 12), c = ent(2, 12); return [`-${a} - ${b} + ${c}`, -a - b + c] })],
  ['rel-enchainer-dizaines', 'Enchaîner, avec des dizaines', calculer(() => { const a = 10 * ent(5, 15), b = 10 * ent(1, 9), c = 10 * ent(1, 9); return [`${a} - (-${b}) + ${c}`, a + b + c] })],
  ['rel-enchainer-parentheses', 'Enchaîner, avec deux parenthèses', calculer(() => { const a = 5 * ent(3, 8), b = 5 * ent(1, 6), c = ent(2, 19); return [`-${a} + (-${b}) - (-${c})`, -a - b + c] })],
  ['rel-enchainer-decimaux', 'Enchaîner, avec des décimaux', calculer(() => { const a = dixiemes(21, 99), b = dixiemes(11, 69), c = ent(2, 9); return [`-${nb(a)} - (-${nb(b)}) - ${c}`, -a + b - c] })],
]
/** a + … = c, le nombre manquant donné par la soustraction c − a */
const additionATrou = (tirer: () => [number, number]) => (): Question => { const [a, x] = tirer(); return { enonce: `Compléter : $${nb(a)} + \\ldots = ${nb(a + x)}$`, reponse: nb(x) } }
// 6 + … = −17 ; −3 + … = 5 ; −6 + … = −15 ; 5,2 + … = −2,3
const ADDITIONS_A_TROU: Modele[] = [
  ['rel-trou-somme-negative', 'Addition à trou : d’un positif à un négatif', additionATrou(() => { const a = ent(2, 15); return [a, -(a + ent(3, 20))] })],
  ['rel-trou-somme-positive', 'Addition à trou : d’un négatif à un positif', additionATrou(() => { const a = ent(2, 15); return [-a, a + ent(2, 15)] })],
  ['rel-trou-deux-negatifs', 'Addition à trou : d’un négatif à un négatif', additionATrou(() => [-ent(2, 15), -ent(3, 15)])],
  ['rel-trou-decimaux', 'Addition à trou avec des décimaux', additionATrou(() => { const a = dixiemes(11, 79); return [a, -(a + dixiemes(11, 59))] })],
]

// ---------- Écrire une fraction sous forme décimale ----------
const decimale = (fractions: Fraction[]) => (): Question => { const [n, d] = choix(fractions); return { enonce: `Donner l'écriture décimale de $${frac(n, d)}$.`, reponse: nb(n / d) } }
// 1/2 ; 3/2 ; 1/4 ; 5/4 ; 1/10 ; 7/10
const DECIMALES: Modele[] = [
  ['decimale-un-demi', 'Un demi, deux demis…', decimale([[1, 2], [2, 2], [4, 2], [6, 2]])],
  ['decimale-demis', 'Des demis, plus que 1', decimale([[3, 2], [5, 2], [7, 2], [9, 2]])],
  ['decimale-quarts', 'Un quart, deux quarts…', decimale([[1, 4], [2, 4], [3, 4]])],
  ['decimale-quarts-grands', 'Des quarts, plus que 1', decimale([[5, 4], [6, 4], [7, 4], [9, 4]])],
  ['decimale-un-dixieme', 'Un dixième, un centième…', decimale([[1, 10], [1, 100], [1, 1000]])],
  ['decimale-dixiemes', 'Des dixièmes', decimale([2, 3, 4, 6, 7, 8, 9, 11, 13, 17].map(n => [n, 10] as Fraction))],
]

// ---------- Comparer des fractions ----------
// 2/5 et 7/5 ; 8/5 et 8/9 ; 13/3 et 7/2 ; 3/4 et 7/9
const COMPARAISONS_FRACTIONS: Modele[] = [
  ['comparer-meme-denominateur', 'Comparer deux fractions de même dénominateur', comparer(() => { const [n, d] = fraction([1, 9], [5, 11]); for (;;) { const m = ent(1, 12); if (m !== n && pgcd(m, d) === 1) return [[n, d], [m, d]] } })],
  ['comparer-meme-numerateur', 'Comparer deux fractions de même numérateur', comparer(() => { const [n, d] = fraction([2, 11], [3, 13]); for (;;) { const e = ent(3, 13); if (e !== d && pgcd(n, e) === 1) return [[n, d], [n, e]] } })],
  ['comparer-plus-que-un', 'Comparer deux fractions plus grandes que 1', comparer(() => {
    for (;;) {
      const p = fraction([7, 19], [2, 5], (n, d) => n > 2 * d), q = fraction([5, 15], [2, 5], (n, d) => n > 2 * d)
      if (p[1] !== q[1] && Math.floor(p[0] / p[1]) !== Math.floor(q[0] / q[1])) return [p, q]
    }
  })],
  ['comparer-moins-que-un', 'Comparer deux fractions plus petites que 1', comparer(() => {
    for (;;) {
      const p = fraction([1, 5], [2, 6], (n, d) => n < d), q = fraction([2, 9], [5, 12], (n, d) => n < d)
      if (p[1] !== q[1] && p[0] !== q[0]) return [p, q]
    }
  })],
]

// ---------- Écrire des fractions égales ----------
const egales = (tirer: () => { de: Fraction; vers: Fraction; cache: 0 | 1 }) => (): Question => {
  const { de, vers, cache } = tirer(), [n, d] = vers.map((x, i) => i === cache ? '\\ldots' : String(x))
  return { enonce: `Compléter : $\\frac{${de[0]}}{${de[1]}} = \\frac{${n}}{${d}}$`, reponse: String(vers[cache]) }
}
const agrandir = (f: Fraction, k: number): Fraction => [f[0] * k, f[1] * k]
// 2/5 = …/15 ; 7/8 = 28/… ; 64/20 = 32/… ; 5/3 = …/27
const EGALES: Modele[] = [
  ['egales-numerateur', 'Trouver le numérateur', egales(() => { const de = fraction([1, 7], [3, 9], (n, d) => n < d); return { de, vers: agrandir(de, ent(2, 5)), cache: 0 } })],
  ['egales-denominateur', 'Trouver le dénominateur', egales(() => { const de = fraction([3, 9], [4, 9]); return { de, vers: agrandir(de, ent(3, 6)), cache: 1 } })],
  ['egales-simplifier', 'Trouver le dénominateur, avec des nombres plus petits', egales(() => { const vers: Fraction = [2 * ent(6, 16), 2 * ent(3, 10)]; return vers[0] === vers[1] ? { de: agrandir([vers[0] + 2, vers[1]], 2), vers: [vers[0] + 2, vers[1]], cache: 1 } : { de: agrandir(vers, 2), vers, cache: 1 } })],
  ['egales-numerateur-grand', 'Trouver le numérateur, avec un plus grand facteur', egales(() => { const de = fraction([4, 9], [2, 7], (n, d) => n > d); return { de, vers: agrandir(de, ent(6, 9)), cache: 0 } })],
]

// ---------- Prendre une fraction d'un nombre ----------
const prendre = (tirer: () => Fraction, facteurs: [number, number]) => (): Question => { const [n, d] = tirer(), k = ent(...facteurs); return { enonce: `Calculer $${frac(n, d)}$ de $${d * k}$.`, reponse: nb(n * k) } }
// 2/3 de 18 ; 3/7 de 21 ; 3/4 de 24 ; 4/5 de 45
const PARTS: Modele[] = [
  ['fraction-de-tiers', 'Deux tiers d’un nombre', prendre(() => [2, 3], [2, 12])],
  ['fraction-de-septiemes', 'Des septièmes d’un nombre', prendre(() => [ent(2, 6), 7], [2, 9])],
  ['fraction-de-quarts', 'Trois quarts d’un nombre', prendre(() => [3, 4], [2, 12])],
  ['fraction-de-cinquiemes', 'Des cinquièmes d’un nombre', prendre(() => [ent(2, 4), 5], [3, 12])],
]

// ---------- Compléter une multiplication à trou ----------
/** Le quotient en fraction, et aussi en décimal quand il s'arrête */
const multiplication = (a: number, min: number, max: number) => (): Question => {
  let c: number
  do { c = ent(min, max) } while (pgcd(a, c) > 1)
  return { enonce: `Compléter : $${a} \\times \\ldots = ${c}$`, reponse: a === 2 || a === 5 ? `${frac(c, a)} = ${nb(c / a)}` : frac(c, a) }
}
// 2 × … = 3 ; 5 × … = 12 ; 7 × … = 15 ; 3 × … = 4
const MULTIPLICATIONS: Modele[] = [2, 5, 7, 3].map(a => [`multiplication-incomplete-${a}`, `Le nombre qui, multiplié par ${a}, donne un nombre hors de la table`, multiplication(a, a === 3 || a === 2 ? 1 : a + 1, a === 2 ? 15 : a === 3 ? 20 : 5 * a)])

// ---------- Les carrés de 1 à 12 ----------
const carre = (bases: [number, number], cache: 'racine' | 'carre') => (): Question => {
  const n = ent(...bases)
  return cache === 'carre' ? { enonce: `Compléter : $${n}^2 = \\ldots$`, reponse: nb(n * n) } : { enonce: `Compléter : $${n * n} = \\ldots^2$`, reponse: nb(n) }
}
// 7² = … ; 64 = … ; 11² = … ; 5² + 12² = …
const CARRES: Modele[] = [
  ['carres-petit', 'Le carré d’un nombre de 1 à 9', carre([1, 9], 'carre')],
  ['carres-racine', 'Reconnaître un carré', carre([2, 12], 'racine')],
  ['carres-grand', 'Le carré d’un nombre de 9 à 12', carre([9, 12], 'carre')],
]
const SOMMES_DE_CARRES: Modele[] = [
  ['carres-somme', 'La somme de deux carrés', () => { const a = ent(2, 9), b = ent(a + 1, 12); return { enonce: `Compléter : $${a}^2 + ${b}^2 = \\ldots$`, reponse: nb(a * a + b * b) } }],
]

const RELATIFS = 'Nombres relatifs', RATIONNELS = 'Nombres rationnels'

export const RELATIFS_ET_FRACTIONS_5E: Automatisme[] = [
  ...obj(RELATIFS, 5, 'Comparer des nombres décimaux relatifs.', COMPARAISONS_RELATIFS),
  ...obj(RELATIFS, 8, 'Soustraire deux nombres décimaux relatifs.', DIFFERENCES),
  ...obj(RELATIFS, 6, 'Additionner deux nombres décimaux relatifs.', SOMMES),
  ...obj(RELATIFS, 8, 'Soustraire deux nombres décimaux relatifs.', DIFFERENCES_RELATIFS),
  ...obj(RELATIFS, 11, 'Enchaîner additions et soustractions de décimaux relatifs.', ENCHAINEMENTS),
  ...offi(RELATIFS, 1, 'Pour compléter une addition à trou, on utilise une soustraction : 2 + … = 7 se complète en calculant 7 – 2.', ADDITIONS_A_TROU),
  ...offi(RATIONNELS, 1, 'Entretenir l’écriture décimale des fractions simples : 1/2 ; 1/4 ; 3/2 ; 1/10.', DECIMALES),
  ...offi(RATIONNELS, 5, 'Comparer deux fractions.', COMPARAISONS_FRACTIONS),
  ...obj(RATIONNELS, 0, 'Comparer des fractions.', COMPARAISONS_FRACTIONS, '-obj'),
  ...offi(RATIONNELS, 4, 'Reconnaître des fractions égales : 2/3 = …/15.', EGALES),
  ...offi(RATIONNELS, 8, 'Prendre une fraction simple d’un nombre : le tiers de 18, le quart de 12.', PARTS),
  ...offi(RATIONNELS, 2, 'Faire vivre le nombre quotient en complétant des multiplications à trou : 3 × … = 7.', MULTIPLICATIONS),
  ...obj('Puissances', 1, 'Connaitre les carrés des entiers de 0 à 12.', CARRES),
  ...obj('Puissances', 4, 'Calculer des expressions contenant des puissances simples, additions, soustractions et produits.', SOMMES_DE_CARRES),
]
