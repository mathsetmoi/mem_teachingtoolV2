// =============================================================
// LES FRACTIONS ET LES DIVISEURS (5e)
// Des questions choisies par le professeur dans un manuel : les critères de
// divisibilité, la division euclidienne, comparer deux fractions, le nombre
// quotient, additionner et soustraire des fractions, prendre la fraction d'un
// nombre, diviser par un nombre décimal. Une question du manuel = un
// exercice, qui en garde la forme ; les nombres changent à chaque tirage.
//
// La divisibilité et la comparaison sont voulues à deux endroits : dans la
// liste officielle des automatismes (OFFI) et sous un objectif
// d'apprentissage (OBJ). Un exercice est soit l'un, soit l'autre
// (`application`) : elles existent donc en deux exemplaires.
// =============================================================
import { rangerSousObjectif } from '../objectifs-flash'
import type { Automatisme, Question } from './outils'
import { choix, ent, etL, frac, grandNb, irreductible, mot, nb, pgcd } from './outils'

type Modele = [id: string, titre: string, generer: () => Question]

/** Une ligne de la liste officielle, par son rang dans le domaine */
const offi = (theme: string, competence: number, programme: string, modeles: Modele[]): Automatisme[] =>
  modeles.map(([id, titre, generer]) => ({ id, titre, theme, programme, competence, generer }))

/** Un objectif d'apprentissage, par son rang dans le domaine ; `suffixe`
 *  distingue l'exemplaire d'une question qui est aussi dans la liste officielle */
const obj = (theme: string, k: number, programme: string, modeles: Modele[], suffixe = ''): Automatisme[] =>
  modeles.map(([nom, titre, generer]) => {
    const id = nom + suffixe
    rangerSousObjectif('5e', id, theme, k)
    return { id, titre, theme, programme, application: true, generer }
  })

/** Deux nombres premiers entre eux, tirés jusqu'à ce que la condition soit remplie */
function fraction(n: [number, number], d: [number, number], garder: (n: number, d: number) => boolean = () => true): [number, number] {
  for (;;) {
    const a = ent(...n), b = ent(...d)
    if (pgcd(a, b) === 1 && garder(a, b)) return [a, b]
  }
}

// ---------- Les critères de divisibilité ----------
const DIVISEURS = [2, 3, 5, 9, 10]
/** La consigne est celle du manuel, mot pour mot : le professeur l'a choisie */
const divisible = (tirer: () => number) => (): Question => {
  const n = tirer()
  return {
    enonce: `Identifie la (ou les) bonne(s) réponse(s). $${grandNb(n)}$ est un multiple de : ${DIVISEURS.map(d => `$${d}$`).join(' • ')}`,
    reponse: mot(etL(DIVISEURS.filter(d => n % d === 0).map(d => `$${d}$`))),
  }
}
// 45 ; 102 ; 450 ; 355
const DIVISIBILITE: Modele[] = [
  ['divisible-3-5-9', 'Divisible par 3, 5 et 9', divisible(() => 45 * (2 * ent(0, 10) + 1))],
  ['divisible-2-3', 'Divisible par 2 et 3', divisible(() => { let n: number; do { n = 6 * ent(17, 160) } while (n % 9 === 0 || n % 5 === 0); return n })],
  ['divisible-tous', 'Divisible par 2, 3, 5, 9 et 10', divisible(() => 90 * ent(2, 30))],
  ['divisible-5', 'Divisible par 5 seulement', divisible(() => { let n: number; do { n = 5 * (2 * ent(10, 99) + 1) } while (n % 3 === 0); return n })],
]

// ---------- Lire une division euclidienne ----------
/** L'égalité a = b × q + r, écrite dans l'ordre du manuel. Le reste n'est
 *  jamais plus petit que l'autre facteur (sauf s'ils sont égaux) : une seule
 *  division est donc possible. */
const lireDivision = (tirer: () => { diviseur: number; quotient: number; reste: number; quotientDAbord?: boolean }) => (): Question => {
  const { diviseur, quotient, reste, quotientDAbord } = tirer(), a = diviseur * quotient + reste
  const produit = quotientDAbord ? `${quotient} \\times ${diviseur}` : `${diviseur} \\times ${quotient}`
  return {
    enonce: `L'égalité $${a} = ${produit} + ${reste}$ traduit une division euclidienne. Laquelle ? Donner son quotient et son reste.`,
    reponse: mot(`$${a}$ divisé par $${diviseur}$ : quotient $${quotient}$, reste $${reste}$`),
  }
}
// 19 = 5 × 3 + 4 ; 29 = 2 × 11 + 7 ; 145 = 12 × 12 + 1 ; 70 = 9 × 7 + 7
const DIVISIONS_EUCLIDIENNES: Modele[] = [
  ['euclidienne-diviseur-premier', 'Lire une division euclidienne, le diviseur écrit en premier', lireDivision(() => { const quotient = ent(2, 5), diviseur = ent(quotient + 2, 9); return { diviseur, quotient, reste: ent(quotient + 1, diviseur - 1) } })],
  ['euclidienne-quotient-premier', 'Lire une division euclidienne, le quotient écrit en premier', lireDivision(() => { const quotient = ent(2, 5), diviseur = ent(8, 15); return { diviseur, quotient, reste: ent(quotient + 1, diviseur - 1), quotientDAbord: true } })],
  ['euclidienne-facteurs-egaux', 'Lire une division euclidienne, le quotient égal au diviseur', lireDivision(() => { const c = ent(5, 12); return { diviseur: c, quotient: c, reste: ent(1, c - 1) } })],
  ['euclidienne-reste-quotient', 'Lire une division euclidienne, le reste égal au quotient', lireDivision(() => { const quotient = ent(3, 8), diviseur = ent(quotient + 1, 9); return { diviseur, quotient, reste: quotient } })],
]

// ---------- Prendre la fraction d'un nombre ----------
const prendre = (tirer: () => { fraction: string; n: number; d: number; nombre: number }) => (): Question => {
  const { fraction: f, n, d, nombre } = tirer()
  return {
    enonce: `Écrire le calcul, puis donner le résultat : ${f} de $${nombre}$.`,
    reponse: `${nombre} \\div ${d}${n > 1 ? ` \\times ${n}` : ''} = ${nb(nombre / d * n)}`,
  }
}
const PLUSIEURS_PARTS: [string, number, number][] = [
  ['les deux tiers', 2, 3], ['les trois quarts', 3, 4], ['les deux cinquièmes', 2, 5], ['les trois cinquièmes', 3, 5],
  ['les quatre cinquièmes', 4, 5], ['les cinq sixièmes', 5, 6], ['les trois dixièmes', 3, 10],
]
// La moitié de 18 ; le tiers de 24 ; le cinquième de 135 ; le dixième de 360 ; les cinq sixièmes de 12
const PARTS: Modele[] = [
  ['part-moitie', 'La moitié d’un nombre', prendre(() => ({ fraction: 'la moitié', n: 1, d: 2, nombre: 2 * ent(6, 49) }))],
  ['part-tiers', 'Le tiers d’un nombre', prendre(() => ({ fraction: 'le tiers', n: 1, d: 3, nombre: 3 * ent(3, 12) }))],
  ['part-cinquieme', 'Le cinquième d’un nombre', prendre(() => ({ fraction: 'le cinquième', n: 1, d: 5, nombre: 5 * ent(11, 30) }))],
  ['part-dixieme', 'Le dixième d’un nombre', prendre(() => ({ fraction: 'le dixième', n: 1, d: 10, nombre: 10 * ent(11, 99) }))],
  ['part-plusieurs', 'Plusieurs parts d’un nombre', prendre(() => { const [f, n, d] = choix(PLUSIEURS_PARTS); return { fraction: f, n, d, nombre: d * ent(2, 9) } })],
]

// ---------- Comparer deux fractions ----------
type Fraction = [number, number]
const comparer = (tirer: () => [Fraction, Fraction]) => (): Question => {
  const [p, q] = Math.random() < 0.5 ? tirer() : tirer().reverse() as [Fraction, Fraction]
  const ecart = p[0] * q[1] - q[0] * p[1], a = frac(...p), b = frac(...q)
  return { enonce: `Comparer les fractions $${a}$ et $${b}$.`, reponse: `${a} ${ecart < 0 ? '<' : ecart > 0 ? '>' : '='} ${b}` }
}
// 3/5 et 4/3 ; 5/6 et 3/7 ; 5/2 et 29/12 ; 5/3 et 35/21
const COMPARAISONS: Modele[] = [
  ['comparer-a-un', 'Comparer deux fractions, de part et d’autre de 1', comparer(() => [fraction([2, 8], [3, 9], (n, d) => n < d), fraction([3, 9], [2, 8], (n, d) => n > d)])],
  ['comparer-a-un-demi', 'Comparer deux fractions, de part et d’autre d’un demi', comparer(() => [fraction([2, 8], [3, 9], (n, d) => n < d && 2 * n > d), fraction([1, 4], [5, 9], (n, d) => 2 * n < d)])],
  ['comparer-denominateur-multiple', 'Comparer deux fractions, un dénominateur multiple de l’autre', comparer(() => {
    for (;;) {
      const [n, d] = fraction([2, 9], [2, 5]), k = ent(3, 6), m = n * k + choix([-2, -1, 1, 2])
      if (pgcd(m, d * k) === 1) return [[n, d], [m, d * k]]
    }
  })],
  ['comparer-fractions-egales', 'Comparer deux fractions égales', comparer(() => { const [n, d] = fraction([2, 9], [2, 9]), k = ent(3, 9); return [[n, d], [n * k, d * k]] })],
]

// ---------- Le nombre quotient ----------
const completer = (tirer: () => [string, string]) => (): Question => {
  const [egalite, reponse] = tirer()
  return { enonce: `Compléter : $${egalite}$`, reponse }
}
// 5 × 8/5 = … ; 9/13 × … = 9 ; 7 × … = 3 ; 11 × … = 4
const QUOTIENTS: Modele[] = [
  ['quotient-produit', 'Un nombre fois son quotient', completer(() => { const [n, d] = fraction([2, 11], [3, 9]); return [`${d} \\times ${frac(n, d)} = \\ldots`, nb(n)] })],
  ['quotient-denominateur', 'Par quoi multiplier une fraction pour obtenir son numérateur', completer(() => { const [n, d] = fraction([2, 11], [3, 15], (a, b) => a !== b); return [`${frac(n, d)} \\times \\ldots = ${n}`, nb(d)] })],
  ['quotient-facteur', 'Le facteur manquant est une fraction', completer(() => { const [n, d] = fraction([2, 8], [3, 9], (a, b) => a < b); return [`${d} \\times \\ldots = ${n}`, frac(n, d)] })],
  ['quotient-facteur-grand', 'Le facteur manquant, avec un nombre plus grand que 10', completer(() => { const [n, d] = fraction([2, 9], [11, 19]); return [`${d} \\times \\ldots = ${n}`, frac(n, d)] })],
]

// ---------- Additionner et soustraire ----------
const calculer = (signe: '+' | '-', tirer: () => [Fraction, Fraction]) => (): Question => {
  const [[a, b], [c, d]] = tirer()
  return { enonce: `Calculer et simplifier si possible : $${frac(a, b)} ${signe} ${frac(c, d)}$`, reponse: irreductible(signe === '+' ? a * d + c * b : a * d - c * b, b * d) }
}
/** Deux dénominateurs qui ont un diviseur commun, sans être multiples l'un de l'autre */
const DENOMINATEURS: Fraction[] = [[4, 6], [6, 9], [6, 8], [6, 10], [4, 10], [10, 15], [8, 12]]
const premierAvec = (d: number, min: number, max: number) => fraction([min, max], [d, d])
const etrangers = (b: number, d: number) => pgcd(b, d) === 1
// 4/5 + 7/5 ; 7/3 + 7/12
const SOMMES_SIMPLES: Modele[] = [
  ['somme-meme-denominateur', 'Ajouter deux fractions de même dénominateur', calculer('+', () => { const d = ent(3, 9); return [premierAvec(d, 2, 9), premierAvec(d, 2, 9)] })],
  ['somme-denominateur-multiple', 'Ajouter deux fractions, un dénominateur multiple de l’autre', calculer('+', () => { const d = ent(2, 5); return [premierAvec(d, 1, 9), premierAvec(d * ent(2, 4), 1, 11)] })],
]
// 5/4 − 5/6 ; 11/7 − 4/3 ; 3/10 + 8/15 ; 6/5 − 4/7
const SOMMES_QUELCONQUES: Modele[] = [
  ['difference-meme-numerateur', 'Soustraire deux fractions de même numérateur', calculer('-', () => { const [b, d] = choix(DENOMINATEURS); const n = choix([1, 5, 7, 11].filter(x => etrangers(x, b) && etrangers(x, d))); return [[n, b], [n, d]] })],
  ['difference-plus-grandes-que-un', 'Soustraire deux fractions plus grandes que 1', calculer('-', () => {
    for (;;) {
      const p = fraction([4, 15], [3, 8], (n, d) => n > d && n < 3 * d), q = fraction([3, 9], [2, 7], (n, d) => n > d)
      if (etrangers(p[1], q[1]) && p[0] * q[1] > q[0] * p[1]) return [p, q]
    }
  })],
  ['somme-denominateurs-quelconques', 'Ajouter deux fractions de dénominateurs quelconques', calculer('+', () => { const [b, d] = choix(DENOMINATEURS); return [premierAvec(b, 1, b - 1), premierAvec(d, 1, d - 1)] })],
  ['difference-autour-de-un', 'Soustraire une fraction plus petite que 1 d’une fraction plus grande que 1', calculer('-', () => {
    for (;;) {
      const p = fraction([3, 9], [2, 7], (n, d) => n > d && n < 2 * d), q = fraction([2, 7], [3, 8], (n, d) => n < d)
      if (etrangers(p[1], q[1])) return [p, q]
    }
  })],
]

// ---------- Diviser par un nombre décimal ----------
/** Un quotient entier, qu'on divise par un nombre de `rang` décimales (10 ou 100) */
const diviser = (tirer: () => [quotient: number, chiffre: number, rang: number]) => (): Question => {
  const [q, c, rang] = tirer()
  return { enonce: `Calculer : $${grandNb(q * c / rang)} \\div ${nb(c / rang)}$`, reponse: nb(q) }
}
// 2,4 ÷ 0,6 ; 3,5 ÷ 0,7 ; 60 ÷ 0,2 ; 2 ÷ 0,05 ; 1,2 ÷ 0,04 ; 6,4 ÷ 0,8
const DIVISIONS: Modele[] = [
  ['diviser-par-six-dixiemes', 'Diviser par 0,6', diviser(() => [ent(2, 9), 6, 10])],
  ['diviser-par-sept-dixiemes', 'Diviser par 0,7', diviser(() => [ent(2, 9), 7, 10])],
  ['diviser-dizaines-dixiemes', 'Diviser des dizaines par des dixièmes', diviser(() => { const c = choix([2, 4, 5]); return [10 * ent(1, 9) * 10 / c, c, 10] })],
  ['diviser-entier-centiemes', 'Diviser un entier par des centièmes', diviser(() => { const c = choix([2, 4, 5]); return [ent(1, 9) * 100 / c, c, 100] })],
  ['diviser-dixiemes-centiemes', 'Diviser des dixièmes par des centièmes', diviser(() => [10 * ent(2, 9), ent(2, 9), 100])],
  ['diviser-par-huit-dixiemes', 'Diviser par 0,8', diviser(() => [ent(2, 9), 8, 10])],
]

const RATIONNELS = 'Nombres rationnels', OPERATIONS = 'Opérations'

export const FRACTIONS_ET_DIVISEURS_5E: Automatisme[] = [
  ...offi(OPERATIONS, 0, 'Mobiliser les critères de divisibilité par 2, 5 et 10 ; connaître ceux par 3 et par 9.', DIVISIBILITE),
  ...obj(OPERATIONS, 9, 'Connaitre les critères de divisibilité par 3 et par 9.', DIVISIBILITE, '-obj'),
  ...offi(OPERATIONS, 1, 'Déterminer le quotient et le reste dans une division euclidienne : 17 = 3 × 5 + 2.', DIVISIONS_EUCLIDIENNES),
  ...offi(RATIONNELS, 8, 'Prendre une fraction simple d’un nombre : le tiers de 18, le quart de 12.', PARTS),
  ...offi(RATIONNELS, 5, 'Comparer deux fractions.', COMPARAISONS),
  ...obj(RATIONNELS, 0, 'Comparer des fractions.', COMPARAISONS, '-obj'),
  ...offi(RATIONNELS, 2, 'Faire vivre le nombre quotient en complétant des multiplications à trou : 3 × … = 7.', QUOTIENTS),
  ...offi(RATIONNELS, 7, 'Additionner et soustraire des fractions simples : 3/5 + 4/5 ; 1 – 2/3 ; 4/7 – 2/21.', SOMMES_SIMPLES),
  ...obj(RATIONNELS, 1, 'Additionner et soustraire des fractions de dénominateurs quelconques.', SOMMES_QUELCONQUES),
  ...obj(OPERATIONS, 2, 'Diviser par un nombre décimal.', DIVISIONS),
]
