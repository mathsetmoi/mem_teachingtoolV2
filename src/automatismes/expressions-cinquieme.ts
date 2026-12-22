// =============================================================
// LES EXPRESSIONS (5e, Opérations)
// Des questions choisies par le professeur dans un manuel, rangées sous
// les objectifs d'apprentissage d'Opérations : la nature d'une expression
// (OBJ6), les enchaînements d'opérations sans et avec parenthèses (OBJ4 et
// OBJ7), une succession d'opérations en un seul calcul (OBJ5) et la
// distributivité (OBJ8). Une question du manuel = un exercice, qui en garde
// la forme ; les nombres changent à chaque tirage.
// =============================================================
import { rangerSousObjectif } from '../objectifs-flash'
import type { Automatisme, Question } from './outils'
import { choix, ent, grandNb, mot, nb } from './outils'

/** Le rang de chaque objectif dans la liste d'Opérations (OBJ4 est au rang 3) */
const ENCHAINER = 3, TRADUIRE = 4, NOMMER = 5, PRIORITES = 6, DISTRIBUTIVITE = 7

const PHRASES = {
  nature: 'Nommer un calcul, distinguer sommes et produits, termes et facteurs.',
  enchainer: 'Enchainer des opérations. Connaitre et utiliser les priorités opératoires.',
  traduire: 'Traduire une succession donnée d’opérations en une seule expression, avec ou sans parenthèses.',
  distributivite: 'Connaitre et utiliser la distributivité simple sur des exemples numériques.',
}

const exercice = (id: string, titre: string, programme: string, objectifs: number[], generer: () => Question): Automatisme => {
  rangerSousObjectif('5e', id, 'Opérations', objectifs)
  return { id, theme: 'Opérations', titre, programme, application: true, generer }
}

const nature = (id: string, titre: string, tirer: () => [string, string]) => exercice(id, titre, PHRASES.nature, [NOMMER], () => {
  const [expression, reponse] = tirer()
  return { enonce: `Quelle est la nature de l'expression $${expression}$ ?`, reponse: mot(reponse) }
})

const enchainement = (id: string, titre: string, tirer: () => [string, number]) => exercice(id, titre, PHRASES.enchainer, [ENCHAINER, PRIORITES], () => {
  const [expression, valeur] = tirer()
  return { enonce: `Calculer : $${expression}$`, reponse: grandNb(valeur) }
})

const succession = (id: string, titre: string, tirer: () => [string, string, number]) => exercice(id, titre, PHRASES.traduire, [TRADUIRE], () => {
  const [fleches, calcul, valeur] = tirer()
  return { enonce: `Écrire cette succession d'opérations en un seul calcul, puis donner le résultat : $${fleches}$`, reponse: `${calcul} = ${valeur}` }
})

const astucieux = (id: string, titre: string, tirer: () => [string, number]) => exercice(id, titre, PHRASES.distributivite, [DISTRIBUTIVITE], () => {
  const [expression, valeur] = tirer()
  return { enonce: `Calculer astucieusement : $${expression}$`, reponse: grandNb(valeur) }
})

/** Un produit qui se calcule de tête : 17 × 12 = 17 × 10 + 17 × 2 ; 6 × 29 = 6 × 30 − 6 */
const produitAstucieux = (id: string, titre: string, tirer: () => [number, number]) => astucieux(`distributivite-${id}`, titre, () => {
  const [a, b] = tirer()
  return [`${grandNb(a)} \\times ${grandNb(b)}`, a * b]
})

export const EXPRESSIONS_5E: Automatisme[] = [
  // 5 + 3 × 7 ; (11 + 8) × 17 ; 13 ÷ 5 − 1 ; 13 × (5 − 1)
  nature('nature-somme', 'Nature : une somme', () => [`${ent(2, 19)} + ${ent(2, 9)} \\times ${ent(2, 9)}`, 'une somme']),
  nature('nature-produit-somme', 'Nature : un produit, la somme d’abord', () => [`(${ent(2, 19)} + ${ent(2, 9)}) \\times ${ent(2, 19)}`, 'un produit']),
  nature('nature-difference', 'Nature : une différence', () => { const b = ent(2, 9); return [`${b * ent(3, 9)} \\div ${b} - ${ent(1, 2)}`, 'une différence'] }),
  nature('nature-produit-difference', 'Nature : un produit, la différence d’abord', () => { const c = ent(1, 5); return [`${ent(3, 19)} \\times (${c + ent(2, 9)} - ${c})`, 'un produit'] }),

  // Sans parenthèses : 4 + 6 × 5 ; 45 − 5 × 3 − 2 × 2 ; 42 ÷ 2 + 9 × 3 ; 7,8 − 7 ÷ 2
  enchainement('sans-parentheses-somme', 'Une somme et un produit', () => {
    const a = ent(2, 19), b = ent(2, 9), c = ent(2, 9)
    return [`${a} + ${b} \\times ${c}`, a + b * c]
  }),
  enchainement('sans-parentheses-deux-produits', 'Soustraire deux produits', () => {
    const b = ent(2, 6), c = ent(2, 6), d = ent(2, 5), e = ent(2, 5), reste = ent(5, 30)
    return [`${reste + b * c + d * e} - ${b} \\times ${c} - ${d} \\times ${e}`, reste]
  }),
  enchainement('sans-parentheses-quotient-produit', 'Un quotient plus un produit', () => {
    const b = ent(2, 5), q = ent(6, 21), c = ent(2, 9), d = ent(2, 9)
    return [`${b * q} \\div ${b} + ${c} \\times ${d}`, q + c * d]
  }),
  enchainement('sans-parentheses-decimal', 'Un décimal moins un quotient', () => {
    const n = choix([3, 5, 7, 9]), moitie = 5 * n
    let dixiemes: number
    do { dixiemes = moitie + ent(2, 40) } while (dixiemes % 5 === 0)
    return [`${nb(dixiemes / 10)} - ${n} \\div 2`, (dixiemes - moitie) / 10]
  }),
  // 33 − 4 × 7 + 2 × 8 ; 4,3 + 2,5 × 4 − 0,4 ; 18 − 56 ÷ 8 × 2
  enchainement('sans-parentheses-moins-plus', 'Soustraire un produit, puis en ajouter un', () => {
    const b = ent(2, 6), c = ent(3, 8), d = ent(2, 5), e = ent(2, 9), reste = ent(2, 15)
    return [`${reste + b * c} - ${b} \\times ${c} + ${d} \\times ${e}`, reste + d * e]
  }),
  enchainement('sans-parentheses-decimaux', 'Un produit entre deux décimaux', () => {
    const [x, k] = choix([[2.5, 4], [1.5, 4], [2.5, 2], [1.5, 2], [3.5, 2], [0.5, 8]])
    const retire = ent(1, 8), a = 10 * ent(1, 9) + ent(retire + 1, 9)
    return [`${nb(a / 10)} + ${nb(x)} \\times ${k} - ${nb(retire / 10)}`, (a - retire) / 10 + x * k]
  }),
  enchainement('sans-parentheses-gauche-droite', 'Diviser puis multiplier, de gauche à droite', () => {
    const b = ent(3, 9), q = ent(3, 9), c = ent(2, 3), reste = ent(1, 12)
    return [`${reste + q * c} - ${b * q} \\div ${b} \\times ${c}`, reste]
  }),
  // Du même exercice : 6 + 4 × 5 ; 35 ÷ 7 + 6 × 8 ; 9,56 − 11 ÷ 2
  enchainement('sans-parentheses-somme-bis', 'Ajouter un produit à un nombre', () => {
    const a = ent(2, 19), b = ent(2, 9), c = ent(2, 9)
    return [`${a} + ${b} \\times ${c}`, a + b * c]
  }),
  enchainement('sans-parentheses-quotient-table', 'Un quotient de la table, plus un produit', () => {
    const b = ent(3, 9), q = ent(3, 9), c = ent(3, 9), d = ent(3, 9)
    return [`${b * q} \\div ${b} + ${c} \\times ${d}`, q + c * d]
  }),
  enchainement('sans-parentheses-centiemes', 'Un nombre à deux décimales moins un quotient', () => {
    const n = choix([3, 5, 7, 9, 11, 13]), moitie = 50 * n
    let centiemes: number
    do { centiemes = moitie + ent(11, 450) } while (centiemes % 10 === 0)
    return [`${nb(centiemes / 100)} - ${n} \\div 2`, (centiemes - moitie) / 100]
  }),

  // Avec parenthèses : (14 + 11) × 2 ; (62 − 12) ÷ 5 ; (300 + 2 × 50) × 4 ; (3,3 + 3,7) × (15 − 5)
  enchainement('avec-parentheses-somme', 'Une somme, puis un produit', () => {
    const a = ent(11, 29), b = ent(11, 19), c = ent(2, 5)
    return [`(${a} + ${b}) \\times ${c}`, (a + b) * c]
  }),
  enchainement('avec-parentheses-difference', 'Une différence, puis un quotient', () => {
    const c = ent(2, 9), q = ent(3, 12), b = ent(11, 29)
    return [`(${c * q + b} - ${b}) \\div ${c}`, q]
  }),
  enchainement('avec-parentheses-priorite', 'Une priorité dans les parenthèses', () => {
    const a = 100 * ent(2, 6), c = ent(2, 5)
    const [k, d] = choix([[2, 50], [4, 25], [5, 20], [4, 50], [5, 40], [10, 20]])
    return [`(${a} + ${k} \\times ${d}) \\times ${c}`, (a + k * d) * c]
  }),
  enchainement('avec-parentheses-deux', 'Le produit de deux parenthèses', () => {
    const s = ent(4, 9), x = 10 * ent(1, s - 2) + ent(1, 9), b = ent(3, 9), d = choix([5, 10])
    return [`(${nb(x / 10)} + ${nb(s - x / 10)}) \\times (${b + d} - ${b})`, s * d]
  }),

  // Avec ou sans : 5 × (8 + 2) − 3 ; 5 × 8 + 2 − 3 ; 9 × 7 + 5 × 2 ;
  // 9 × (7 + 5 × 2) ; 9 × (7 + 5) × 2 ; (9 × 7 + 5) × 2
  enchainement('parentheses-ou-non-1', 'Un produit par une somme, moins un nombre', () => {
    const a = ent(3, 9), b = ent(2, 8), c = ent(1, 10 - b), d = ent(2, 8)
    return [`${a} \\times (${b} + ${c}) - ${d}`, a * (b + c) - d]
  }),
  enchainement('parentheses-ou-non-2', 'Un produit, plus un nombre, moins un nombre', () => {
    const a = ent(3, 9), b = ent(3, 9), c = ent(2, 5), d = ent(2, 9)
    return [`${a} \\times ${b} + ${c} - ${d}`, a * b + c - d]
  }),
  enchainement('parentheses-ou-non-3', 'La somme de deux produits', () => {
    const a = ent(3, 9), b = ent(3, 9), c = ent(3, 9), d = ent(2, 5)
    return [`${a} \\times ${b} + ${c} \\times ${d}`, a * b + c * d]
  }),
  enchainement('parentheses-ou-non-4', 'Un nombre fois une somme qui contient un produit', () => {
    const a = ent(2, 9), c = ent(2, 5), d = ent(2, 4), b = ent(2, 9)
    return [`${a} \\times (${b} + ${c} \\times ${d})`, a * (b + c * d)]
  }),
  enchainement('parentheses-ou-non-5', 'Une somme entre deux facteurs', () => {
    const a = ent(2, 9), b = ent(2, 7), c = ent(2, 5), d = choix([2, 3, 5, 10])
    return [`${a} \\times (${b} + ${c}) \\times ${d}`, a * (b + c) * d]
  }),
  enchainement('parentheses-ou-non-6', 'Un produit et une somme entre parenthèses, puis un produit', () => {
    const a = ent(3, 9), b = ent(3, 9), c = ent(2, 9), d = ent(2, 3)
    return [`(${a} \\times ${b} + ${c}) \\times ${d}`, (a * b + c) * d]
  }),

  // 5 —×3→ … —+4→ … ; 7 —+10→ … —×2→ …
  succession('succession-produit-somme', 'Multiplier, puis ajouter', () => {
    const x = ent(2, 12), a = ent(2, 9), b = ent(2, 12)
    return [`${x} \\xrightarrow{\\times ${a}} \\ldots \\xrightarrow{+ ${b}} \\ldots`, `${x} \\times ${a} + ${b}`, x * a + b]
  }),
  succession('succession-somme-produit', 'Ajouter, puis multiplier', () => {
    const x = ent(2, 12), a = ent(3, 13), b = ent(2, 5)
    return [`${x} \\xrightarrow{+ ${a}} \\ldots \\xrightarrow{\\times ${b}} \\ldots`, `(${x} + ${a}) \\times ${b}`, (x + a) * b]
  }),

  // 7 × 105 ; 15 × 99 ; 22 × 1 002 ; 8 × 48 ; 6 × 113 + 4 × 113 ; 106 × 32 − 6 × 32
  astucieux('distributivite-100-plus', 'Multiplier par un peu plus que 100', () => {
    const k = ent(3, 9), n = 100 + ent(2, 9)
    return [`${k} \\times ${n}`, k * n]
  }),
  astucieux('distributivite-99', 'Multiplier par 99', () => {
    const k = ent(11, 29)
    return [`${k} \\times 99`, k * 99]
  }),
  astucieux('distributivite-1000-plus', 'Multiplier par un peu plus que 1 000', () => {
    const k = ent(11, 29), n = 1000 + ent(2, 4)
    return [`${k} \\times ${grandNb(n)}`, k * n]
  }),
  astucieux('distributivite-dizaine-moins', 'Multiplier par un peu moins qu’une dizaine', () => {
    const k = ent(3, 9), n = 10 * ent(3, 6) - ent(1, 2)
    return [`${k} \\times ${n}`, k * n]
  }),
  astucieux('distributivite-facteur-somme', 'Un facteur commun dans une somme', () => {
    const a = ent(2, 8), n = ent(101, 139)
    return [`${a} \\times ${n} + ${10 - a} \\times ${n}`, 10 * n]
  }),
  astucieux('distributivite-facteur-difference', 'Un facteur commun dans une différence', () => {
    const b = ent(2, 9), n = ent(12, 49)
    return [`${100 + b} \\times ${n} - ${b} \\times ${n}`, 100 * n]
  }),
  // 103 × 12 ; 99 × 21 ; 1,01 × 19 ; 1,5 × 0,6 + 1,5 × 0,4 ; 22 × 17 + 22 × 13 ; 9,1 × 1,8 + 9,1 × 8,2
  astucieux('distributivite-100-plus-dizaine', 'Un peu plus que 100, fois un nombre de deux chiffres', () => {
    const n = 100 + ent(1, 5), k = ent(11, 19)
    return [`${n} \\times ${k}`, n * k]
  }),
  astucieux('distributivite-99-premier', '99 fois un nombre', () => {
    const n = choix([98, 99]), k = ent(11, 31)
    return [`${n} \\times ${k}`, n * k]
  }),
  astucieux('distributivite-un-et-centiemes', 'Un peu plus que 1, fois un nombre', () => {
    const n = 100 + ent(1, 3), k = ent(11, 29)
    return [`${nb(n / 100)} \\times ${k}`, n * k / 100]
  }),
  astucieux('distributivite-facteur-decimal-un', 'Un facteur commun décimal, une somme égale à 1', () => {
    const x = 10 * ent(1, 9) + ent(1, 9), a = ent(1, 9)
    return [`${nb(x / 10)} \\times ${nb(a / 10)} + ${nb(x / 10)} \\times ${nb((10 - a) / 10)}`, x / 10]
  }),
  astucieux('distributivite-facteur-dizaines', 'Un facteur commun, une somme de dizaines', () => {
    const n = ent(11, 32), s = 10 * ent(2, 4), a = ent(11, s - 1)
    return [`${n} \\times ${a} + ${n} \\times ${s - a}`, n * s]
  }),
  astucieux('distributivite-facteur-decimal-dix', 'Un facteur commun décimal, une somme égale à 10', () => {
    const x = 10 * ent(1, 9) + ent(1, 9), a = 10 * ent(1, 8) + ent(1, 9)
    return [`${nb(x / 10)} \\times ${nb(a / 10)} + ${nb(x / 10)} \\times ${nb((100 - a) / 10)}`, x]
  }),
  // Multiplier par 11, 12 et 13 : 11 × 200 ; 17 × 12 ; 12 × 150 ; 30 × 13 ; 11 × 1 002 ; 400 × 11 ; 13 × 500 ; 80 × 12
  produitAstucieux('fois-11-centaines', '11 fois des centaines', () => [11, 100 * ent(2, 9)]),
  produitAstucieux('fois-12', 'Un nombre de deux chiffres fois 12', () => [ent(13, 25), 12]),
  produitAstucieux('fois-12-cinquantaines', '12 fois 150, 250…', () => [12, 50 * choix([3, 5, 7, 9, 11, 13])]),
  produitAstucieux('fois-13-dizaines', 'Des dizaines fois 13', () => [10 * ent(2, 9), 13]),
  produitAstucieux('fois-11-mille', '11 fois un peu plus que 1 000', () => [11, 1000 + ent(1, 9)]),
  produitAstucieux('fois-11-centaines-d-abord', 'Des centaines fois 11', () => [100 * ent(2, 9), 11]),
  produitAstucieux('fois-13-centaines', '13 fois des centaines', () => [13, 100 * ent(2, 7)]),
  produitAstucieux('fois-12-dizaines', 'Des dizaines fois 12', () => [10 * ent(3, 9), 12]),
  // Multiplier par 9, 19 et 29 : 9 × 150 ; 10 × 301 ; 9 × 34 ; 600 × 19 ; 19 × 300 ; 21 × 9 ; 6 × 29 ; 29 × 40
  produitAstucieux('fois-9-cinquantaines', '9 fois 150, 250…', () => [9, 50 * choix([3, 5, 7, 9, 11, 13])]),
  produitAstucieux('fois-10-centaines', '10 fois un peu plus que des centaines', () => [10, 100 * ent(2, 9) + ent(1, 9)]),
  produitAstucieux('fois-9', '9 fois un nombre de deux chiffres', () => [9, 10 * ent(2, 6) + ent(1, 6)]),
  produitAstucieux('fois-19-centaines-d-abord', 'Des centaines fois 19', () => [100 * ent(2, 9), 19]),
  produitAstucieux('fois-19-centaines', '19 fois des centaines', () => [19, 100 * ent(2, 9)]),
  produitAstucieux('fois-9-d-abord', 'Un nombre de deux chiffres fois 9', () => [10 * ent(2, 9) + ent(1, 2), 9]),
  produitAstucieux('fois-29', 'Un petit nombre fois 29', () => [ent(3, 9), 29]),
  produitAstucieux('fois-29-dizaines', '29 fois des dizaines', () => [29, 10 * ent(2, 9)]),
]
