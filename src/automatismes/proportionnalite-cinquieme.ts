// =============================================================
// LA PROPORTIONNALITÉ (5e)
// Des questions choisies par le professeur dans un manuel : une quatrième
// proportionnelle, une fraction ou un pourcentage d'un nombre, le rapport
// entre deux grandeurs, une distance avec une vitesse, une fréquence, une
// échelle, et, à côté, les tables, des longueurs à convertir, une fraction
// d'heure. Une question du manuel = un exercice, qui en garde la forme ; les
// nombres changent à chaque tirage, se calculent de tête, et une seule
// réponse est possible.
// =============================================================
import { chiffres, convertir } from './grandeurs-cinquieme'
import { type Modele, obj, offi } from './lignes-du-programme'
import type { Automatisme, Question } from './outils'
import { choix, ent, frac, grandNb, nb, unite } from './outils'

const pourcent = (p: number) => `${nb(p)}\\,\\%`
const jusqua = <T,>(tirer: () => T, convient: (x: T) => boolean): T => { for (;;) { const x = tirer(); if (convient(x)) return x } }
/** Un prix : 14,30 € mais 15 € */
const euros = (x: number) => unite(Number.isInteger(x) ? nb(x) : x.toFixed(2).replace('.', '{,}'), '€')

// ---------- Calculer une quatrième proportionnelle ----------
/** Un poids et son prix, et l'autre poids */
const prix = (tirer: () => [poids: number, prix: number, autre: number]) => (): Question => {
  const [n, p, m] = tirer(), quoi = choix(['pommes', 'tomates', 'pommes de terre', 'poires', 'carottes', 'cerises', 'courgettes', 'fraises'])
  return { enonce: `$${n}$ kg de ${quoi} coûtent $${p}$ €. Combien coûtent $${m}$ kg de ${quoi} ?`, reponse: euros(p * m / n) }
}
// 6 kg à 9 €, 24 kg ; 4 kg à 10 €, 6 kg ; 10 kg à 11 €, 13 kg ; 7 kg à 10 €, 21 kg
const QUATRIEMES: Modele[] = [
  ['prix-plusieurs-fois', 'Le prix d’un poids 3, 4 ou 5 fois plus grand', prix(() => { const n = 2 * ent(1, 4); return [n, n * choix([1.5, 2.5]), n * ent(3, 5)] })],
  ['prix-une-fois-et-demie', 'Le prix d’un poids une fois et demie plus grand', prix(() => { const n = 2 * ent(2, 5); return [n, jusqua(() => 2 * ent(3, 12), p => p % n > 0), n * 3 / 2] })],
  ['prix-dix-kilos', 'Le prix à partir de 10 kg', prix(() => [10, jusqua(() => ent(11, 39), p => p % 10 > 0), ent(11, 19)])],
  ['prix-sans-l-unite', 'Le prix d’un poids 2 ou 3 fois plus grand, sans passer par 1 kg', prix(() => { const n = choix([3, 6, 7, 9]); return [n, jusqua(() => ent(5, 25), p => p % 3 > 0 && p % n > 0), n * ent(2, 3)] })],
]

// ---------- Une fraction ou un pourcentage d'un nombre ----------
const fractionDe = (tirer: () => [n: number, d: number, k: number]) => (): Question => { const [n, d, k] = tirer(); return { enonce: `Calculer $${frac(n, d)}$ de $${d * k}$.`, reponse: nb(n * k) } }
// 2/5 de 30 ; 3/4 de 24 ; 7/10 de 60 ; 2/7 de 56
const FRACTIONS: Modele[] = [
  ['proportion-cinquiemes', 'Des cinquièmes d’un nombre', fractionDe(() => [ent(2, 4), 5, ent(3, 12)])],
  ['proportion-quarts', 'Trois quarts d’un nombre', fractionDe(() => [3, 4, ent(3, 12)])],
  ['proportion-dixiemes', 'Des dixièmes d’un nombre', fractionDe(() => [choix([3, 7, 9]), 10, ent(2, 12)])],
  ['proportion-septiemes', 'Des septièmes d’un nombre', fractionDe(() => [ent(2, 6), 7, ent(3, 9)])],
]
const pourcentageDe = (tirer: () => [p: number, n: number]) => (): Question => { const [p, n] = tirer(); return { enonce: `Calculer $${pourcent(p)}$ de $${n}$.`, reponse: nb(p * n / 100) } }
// 10 % de 45 ; 20 % de 15 ; 30 % de 12 ; 70 % de 400
const POURCENTAGES_SIMPLES: Modele[] = [
  ['pourcentage-dix', '10 % d’un nombre', pourcentageDe(() => [10, chiffres(2)])],
  ['pourcentage-vingt', '20 % d’un multiple de 5', pourcentageDe(() => [20, 5 * ent(2, 19)])],
  ['pourcentage-trente', '30 % ou 40 % d’un nombre', pourcentageDe(() => [choix([30, 40]), choix([11, 12, 13, 14, 15, 21, 22, 23])])],
  ['pourcentage-des-centaines', '60 %, 70 %, 80 % ou 90 % d’un nombre de centaines', pourcentageDe(() => [10 * ent(6, 9), 100 * ent(2, 9)])],
]
// 15 % de 40 ; 7 % de 600 ; 31 % de 80 ; 95 % de 600
const POURCENTAGES: Modele[] = [
  ['pourcentage-quinze', '15 % d’un nombre', pourcentageDe(() => [15, 20 * ent(1, 10)])],
  ['pourcentage-petit', 'Un petit pourcentage d’un nombre de centaines', pourcentageDe(() => [ent(2, 9), 100 * ent(2, 9)])],
  ['pourcentage-dizaines', 'Un pourcentage à deux chiffres d’un nombre de dizaines', pourcentageDe(() => [10 * ent(1, 4) + choix([1, 2]), 10 * ent(2, 9)])],
  ['pourcentage-presque-tout', 'Un pourcentage proche de 100 %', pourcentageDe(() => [choix([95, 98, 99]), 100 * ent(2, 9)])],
]

// ---------- Le rapport entre deux grandeurs ----------
const rapport = (tirer: () => [depart: number, k: number]) => (): Question => { const [a, k] = tirer(); return { enonce: `Compléter : $${nb(a)} \\xrightarrow{\\;\\times\\,\\ldots\\;} ${nb(a * k)}$`, reponse: nb(k) } }
// 5 → 35 ; 200 → 600 ; 70 → 560 ; 1,2 → 4,8
const RAPPORTS: Modele[] = [
  ['rapport-tables', 'Le rapport entre deux entiers des tables', rapport(() => [ent(3, 9), ent(3, 9)])],
  ['rapport-centaines', 'Le rapport entre deux nombres de centaines', rapport(() => { const a = ent(2, 4); return [100 * a, ent(2, 4)] })],
  ['rapport-dizaines', 'Le rapport entre deux nombres de dizaines', rapport(() => [10 * ent(3, 9), ent(4, 9)])],
  ['rapport-decimaux', 'Le rapport entre deux décimaux', rapport(() => [choix([1.1, 1.2, 1.3, 1.5, 2.1, 2.2, 2.5]), ent(2, 4)])],
]

// ---------- Une distance avec une vitesse ----------
/** La durée est donnée en heures et minutes */
const distance = (tirer: () => [vitesse: number, heures: number, minutes: number]) => (): Question => {
  const [v, h, m] = tirer()
  return { enonce: `À la vitesse constante de $${v}$ km/h, quelle distance parcourt-on durant $${h}$ h${m ? ` $${m}$` : ''} ?`, reponse: unite(nb(v * (h + m / 60)), 'km') }
}
// 110 km/h durant 3 h ; 120 km/h durant 1 h 30 ; 80 km/h durant 2 h 15
const VITESSES: Modele[] = [
  ['vitesse-heures', 'La distance en quelques heures', distance(() => [10 * ent(6, 13), ent(2, 4), 0])],
  ['vitesse-demi-heure', 'La distance en 1 h 30 ou 2 h 30', distance(() => [20 * ent(2, 6), ent(1, 2), 30])],
  ['vitesse-quart-d-heure', 'La distance en 2 h 15 ou 1 h 45', distance(() => [20 * ent(2, 6), ent(1, 2), choix([15, 45])])],
]

// ---------- Calculer une fréquence ----------
/** Un effectif total et une part dont le pourcentage est entier */
const part = (totaux: number[], pas = 1) => jusqua(() => { const total = choix(totaux); return [total, ent(3, total - 2)] }, ([total, n]) => 100 * n % (pas * total) === 0)
const frequence = (totaux: number[], pas: number, ecrire: (total: string, n: string) => string) => (): Question => { const [total, n] = part(totaux, pas); return { enonce: ecrire(`$${total}$`, `$${n}$`), reponse: pourcent(100 * n / total) } }
const CLASSES = [20, 25, 30]
// 32 élèves dont 20 filles (62,5 % : ici, des nombres qui tombent juste) ; 24 sur 30 ; 20 sur 25 ; 350 sur 500
const FREQUENCES: Modele[] = [
  ['pourcentage-de-filles', 'Le pourcentage de filles ou de garçons d’une classe', () => { const qui = choix(['filles', 'garçons']); return frequence(CLASSES, 1, (t, n) => `Dans une classe de ${t} élèves, ${n} sont des ${qui}. Quel est le pourcentage de ${qui} ?`)() }],
  ['pourcentage-moyenne', 'Le pourcentage d’élèves qui ont la moyenne', () => { const matiere = choix(['maths', 'français', 'anglais', 'histoire']), d = /^[aeiouh]/.test(matiere) ? 'd\'' : 'de '; return frequence(CLASSES, 1, (t, n) => `À un contrôle ${d}${matiere}, sur ${t} élèves, ${n} ont la moyenne. Quel est le pourcentage d'élèves qui ont la moyenne ?`)() }],
  ['pourcentage-represente', 'Le pourcentage que représente une partie des élèves', () => { const fait = choix(['ont fait leurs devoirs', 'viennent en bus', 'font du sport', 'mangent à la cantine']); return frequence(CLASSES, 1, (t, n) => `${n} élèves sur ${t} ${fait}. Quel pourcentage cela représente-t-il ?`)() }],
  ['pourcentage-college', 'La fréquence d’une partie des élèves d’un collège', () => { const qui = choix(['demi-pensionnaires', 'externes', 'latinistes']); return frequence([200, 300, 400, 500, 600], 10, (t, n) => `Dans un collège de ${t} élèves, ${n} sont ${qui}. À quelle fréquence, en pourcentage, cela correspond-il ?`)() }],
]

// ---------- Une longueur avec une échelle ----------
const MILLE = 1000
/** Le manuel demande des mètres puis des kilomètres : une question pour chacun */
const echelle = (id: string, titre: string, tirer: () => [cm: number, echelle: number]): Modele[] => ([['m', 'mètres', 100], ['km', 'kilomètres', 100 * MILLE]] as const).map(([u, nom, diviseur]) => [`${id}-${u}`, `${titre}, en ${nom}`, () => {
  const [d, e] = tirer()
  return { enonce: `À l'échelle $\\frac{1}{${grandNb(e)}}$, $${d}$ cm sur la carte représente${d > 1 ? 'nt' : ''} combien de ${nom} ?`, reponse: unite(grandNb(d * e / diviseur), u) }
}])
// 1/50 000 et 1 cm ; 1/200 000 et 1 cm ; 1/10 000 et 13 cm
const ECHELLES: Modele[] = [
  ...echelle('echelle-petite', '1 cm sur une carte détaillée', () => [1, choix([20, 25, 30, 40, 50, 60, 80]) * MILLE]),
  ...echelle('echelle-grande', '1 cm sur une carte routière', () => [1, choix([100, 200, 250, 300, 400, 500, 600, 1000]) * MILLE]),
  ...echelle('echelle-plusieurs-cm', 'Plusieurs centimètres', () => [jusqua(() => ent(11, 29), d => d % 10 > 0), 10 * MILLE]),
]

// ---------- Les tables ----------
const table = (a: number, b: number, cache: 0 | 1 | 2): Question => {
  const [x, y, z] = [a, b, a * b].map((v, i) => i === cache ? '\\ldots' : nb(v))
  return { enonce: `Compléter : $${x} \\times ${y} = ${z}$`, reponse: nb([a, b, a * b][cache]) }
}
// 7 × … = 42 ; … × … = 81 (un seul trou : 9 × … = 81) ; 6 × 4 = … ; … × 8 = 32
const lesTables = (prefixe: string): Modele[] => [
  [`${prefixe}-deuxieme-facteur`, 'Trouver le deuxième facteur', () => table(ent(3, 9), ent(3, 9), 1)],
  [`${prefixe}-carre`, 'Trouver un facteur, les deux sont égaux', () => { const a = ent(3, 10); return table(a, a, choix([0, 1])) }],
  [`${prefixe}-produit`, 'Trouver le produit', () => table(ent(3, 9), ent(3, 9), 2)],
  [`${prefixe}-premier-facteur`, 'Trouver le premier facteur', () => table(ent(3, 9), ent(3, 9), 0)],
]

// ---------- Convertir des longueurs ----------
// 800 000 cm = … km ; 22,6 km = … cm ; 56,78 m = … mm ; 961 mm = … m
const LONGUEURS: Modele[] = [
  convertir('longueur-cm-km', 'Des centimètres en kilomètres', 'cm', 'km', 0.00001, () => 100000 * ent(1, 9)),
  convertir('longueur-km-cm', 'Des kilomètres en centimètres', 'km', 'cm', 100000, () => chiffres(3) / 10),
  convertir('longueur-m-mm', 'Des mètres en millimètres', 'm', 'mm', 1000, () => chiffres(4) / 100),
  convertir('longueur-mm-m', 'Des millimètres en mètres', 'mm', 'm', 0.001, () => chiffres(3)),
]

// ---------- Une fraction d'heure ----------
const heure = (fractions: [number, number][]) => (): Question => { const [n, d] = choix(fractions); return { enonce: `Compléter : $${frac(n, d)}\\text{ h} = \\ldots\\text{ min}$`, reponse: unite(nb(60 * n / d), 'min') } }
// 3/4 h ; 1/10 h ; 7/10 h ; 2/3 h
const HEURES: Modele[] = [
  ['heure-quarts', 'Des quarts d’heure et des demi-heures', heure([[1, 4], [3, 4], [5, 4], [7, 4], [1, 2], [3, 2]])],
  ['heure-une-part', 'Une part d’heure', heure([[1, 10], [1, 2], [1, 3], [1, 4], [1, 5], [1, 6], [1, 12]])],
  ['heure-dixiemes', 'Des dixièmes et des cinquièmes d’heure', heure([[3, 10], [7, 10], [9, 10], [11, 10], [2, 5], [3, 5], [4, 5]])],
  ['heure-tiers', 'Des tiers et des sixièmes d’heure', heure([[2, 3], [4, 3], [5, 3], [1, 6], [5, 6], [7, 6]])],
]

const PROPORTIONNALITE = 'Proportionnalité', RATIONNELS = 'Nombres rationnels'
const COEFFICIENT = 'Utiliser un coefficient de proportionnalité dans des contextes concrets (prix unitaire, vitesse moyenne, échelle).'
const FRACTION_D_UN_NOMBRE = 'Prendre une fraction simple d’un nombre : le tiers de 18, le quart de 12.'
const TABLES = 'Entretenir la connaissance et l’utilisation des tables de multiplication.'

export const PROPORTIONNALITE_5E: Automatisme[] = [
  ...offi(PROPORTIONNALITE, 1, 'Mobiliser une procédure adaptée : linéarité (addition, multiplication), retour à l’unité.', QUATRIEMES),
  ...offi(RATIONNELS, 8, FRACTION_D_UN_NOMBRE, [...FRACTIONS, ...HEURES]),
  ...offi(RATIONNELS, 9, 'Prendre 1 %, 10 % ou 50 % d’un nombre, en lien avec la proportionnalité.', POURCENTAGES_SIMPLES),
  // Sans contexte concret : une multiplication à trou, et non un coefficient en situation
  ...offi(RATIONNELS, 2, 'Faire vivre le nombre quotient en complétant des multiplications à trou : 3 × … = 7.', RAPPORTS),
  ...obj(PROPORTIONNALITE, 3, COEFFICIENT, [...VITESSES, ...ECHELLES]),
  ...obj(PROPORTIONNALITE, 1, 'Calculer, appliquer des proportions, des pourcentages.', POURCENTAGES),
  ...obj('Statistiques', 1, 'Calculer des effectifs et des fréquences.', FREQUENCES),
  ...offi(RATIONNELS, 0, TABLES, lesTables('table-incomplete')),
  ...offi('Puissances', 0, TABLES, lesTables('table-incomplete-puissances')),
  ...obj('Parallélogrammes', 7, 'Résoudre des problèmes faisant appel à des conversions d’unités de longueur et d’aire.', LONGUEURS),
]
