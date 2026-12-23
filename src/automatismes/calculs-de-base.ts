// =============================================================
// LES CALCULS DE BASE (5e et 4e)
// Des questions choisies par le professeur dans un manuel : les tables,
// multiplier et diviser par 10, 100 ou 1 000, les produits en lien avec
// les tables (5e) et les additions répétées (4e). Une question du manuel
// = un exercice, qui en garde la forme (« un nombre à une décimale fois
// 100 ») ; les nombres, eux, changent à chaque tirage.
// =============================================================
import type { Automatisme } from './outils'
import { choix, ent, frac, grandNb, irreductible, mille, nb } from './outils'

const TABLES = 'Entretenir la connaissance et l’utilisation des tables de multiplication.'
const PAR_DIX = 'Multiplier et diviser par 10, 100, 1 000.'
const PRODUITS = 'Calculer des produits en lien avec les tables : 0,6 × 7 ; 40 × 0,03.'
const ITEREE = 'La multiplication comme addition itérée : 3 + 3 + 3 + 3 = 4 × 3.'

/** Un entier de deux chiffres qui ne finit pas par 0 : ses dixièmes ou
 *  ses millièmes gardent ainsi tous leurs chiffres */
const deuxChiffres = () => 10 * ent(1, 9) + ent(1, 9)
const troisChiffres = () => 100 * ent(1, 9) + 10 * ent(0, 9) + ent(1, 9)

/** Une table par question : celle de 4, de 5, de 8, de 2, de 9 et de 6.
 *  Le professeur les veut dans deux domaines, d'où le préfixe de l'id. */
const lesTables = (prefixe: string, theme: string, programme: string): Automatisme[] => [4, 5, 8, 2, 9, 6].map(a => ({
  id: `${prefixe}-${a}`, theme, titre: `La table de ${a}`, programme, competence: 0,
  generer() {
    const b = ent(2, 9)
    return { enonce: `Calculer : $${a} \\times ${b}$`, reponse: nb(a * b) }
  },
}))

/** Multiplier (ou diviser) par k un nombre d'une forme donnée */
const parDix = (id: string, titre: string, signe: '×' | '÷', k: number, tirer: () => number): Automatisme => ({
  id, theme: 'Opérations', titre, programme: PAR_DIX, competence: 4,
  generer() {
    const x = tirer()
    return signe === '×'
      ? { enonce: `Calculer : $${nb(x)} \\times ${mille(k)}$`, reponse: nb(x * k) }
      : { enonce: `Calculer : $${nb(x)} \\div ${mille(k)}$`, reponse: nb(x / k) }
  },
})

/** « 1 200 = 1,2 × … » : le nombre qui manque est 10, 100 ou 1 000 (ou le
 *  résultat) */
const aCompleter = (id: string, titre: string, tirer: (k: number) => [string, number]): Automatisme => ({
  id, theme: 'Opérations', titre, programme: PAR_DIX, competence: 4,
  generer() {
    const [egalite, reponse] = tirer(choix([10, 100, 1000]))
    return { enonce: `Compléter : $${egalite}$`, reponse: grandNb(reponse) }
  },
})

const petitFacteur = () => ent(2, 9)
const onzeOuDouze = () => ent(11, 12)
/** Un produit de la table, dont les facteurs sont multipliés par ka et kb ;
 *  `tirerA` et `tirerB` vont chercher les facteurs jusqu'à la table de 12 */
const produit = (id: string, titre: string, ka: number, kb: number, tirerA = petitFacteur, tirerB = petitFacteur): Automatisme => ({
  id, theme: 'Opérations', titre, programme: PRODUITS, competence: 3,
  generer() {
    const a = tirerA(), b = tirerB()
    return { enonce: `Calculer : $${nb(a * ka)} \\times ${nb(b * kb)}$`, reponse: grandNb(a * b * ka * kb) }
  },
})

export const CALCULS_DE_BASE_5E: Automatisme[] = [
  ...lesTables('table-rationnels', 'Nombres rationnels', TABLES),
  ...lesTables('table-puissances', 'Puissances', 'Entretenir les tables de multiplication.'),
  // 42 ÷ 100 ; 3,5 × 100 ; 2,5 ÷ 1 000 ; 0,06 × 10 ; 6,8 ÷ 10 ; 0,081 × 1 000
  parDix('entier-divise-100', 'Diviser un entier par 100', '÷', 100, deuxChiffres),
  parDix('dixiemes-fois-100', 'Multiplier par 100 un nombre à une décimale', '×', 100, () => deuxChiffres() / 10),
  parDix('dixiemes-divise-1000', 'Diviser par 1 000 un nombre à une décimale', '÷', 1000, () => deuxChiffres() / 10),
  parDix('centiemes-fois-10', 'Multiplier des centièmes par 10', '×', 10, () => ent(1, 9) / 100),
  parDix('dixiemes-divise-10', 'Diviser par 10 un nombre à une décimale', '÷', 10, () => deuxChiffres() / 10),
  parDix('milliemes-fois-1000', 'Multiplier des millièmes par 1 000', '×', 1000, () => deuxChiffres() / 1000),
  // 5,42 × 100 ; 5,24 ÷ 10 ; 618 ÷ 100 ; 3,97 × 10
  parDix('deux-decimales-fois-100', 'Multiplier par 100 un nombre à deux décimales', '×', 100, () => troisChiffres() / 100),
  parDix('deux-decimales-divise-10', 'Diviser par 10 un nombre à deux décimales', '÷', 10, () => troisChiffres() / 100),
  parDix('centaines-divise-100', 'Diviser par 100 un entier de trois chiffres', '÷', 100, troisChiffres),
  parDix('deux-decimales-fois-10', 'Multiplier par 10 un nombre à deux décimales', '×', 10, () => troisChiffres() / 100),
  // Du même exercice : 37 ÷ 100 ; 0,057 × 1 000
  parDix('entier-divise-100-bis', 'Diviser par 100 un entier de deux chiffres', '÷', 100, deuxChiffres),
  parDix('milliemes-fois-1000-bis', 'Multiplier par 1 000 un nombre à trois décimales', '×', 1000, () => deuxChiffres() / 1000),
  // 1 200 = 1,2 × … ; 33 = 330 ÷ … ; 2,38 × … = 2 380 ; 121 ÷ 100 = … ; 528 = 52 800 ÷ … ; 1 000 ÷ … = 10
  aCompleter('completer-dixiemes-fois', 'Par combien multiplier un nombre à une décimale', k => { const x = deuxChiffres() / 10; return [`${grandNb(x * k)} = ${nb(x)} \\times \\ldots`, k] }),
  aCompleter('completer-deux-chiffres-divise', 'Par combien diviser pour trouver un entier de deux chiffres', k => { const n = deuxChiffres(); return [`${n} = ${grandNb(n * k)} \\div \\ldots`, k] }),
  aCompleter('completer-deux-decimales-fois', 'Par combien multiplier un nombre à deux décimales', k => { const x = troisChiffres() / 100; return [`${nb(x)} \\times \\ldots = ${grandNb(x * k)}`, k] }),
  aCompleter('completer-quotient', 'Le quotient d’un entier par 10, 100 ou 1 000', k => { const n = troisChiffres(); return [`${n} \\div ${mille(k)} = \\ldots`, n / k] }),
  aCompleter('completer-trois-chiffres-divise', 'Par combien diviser pour trouver un entier de trois chiffres', k => { const n = troisChiffres(); return [`${n} = ${grandNb(n * k)} \\div \\ldots`, k] }),
  aCompleter('completer-puissance-de-dix', 'Diviser 1 000 par un nombre à trouver', k => { const r = choix([1, 10, 100]); return [`${grandNb(r * k)} \\div \\ldots = ${r}`, k] }),
  // 0,8 × 4 ; 6 × 0,07 ; 20 × 0,05 ; 0,9 × 0,8
  produit('produit-dixiemes-entier', 'Des dixièmes fois un entier', 0.1, 1),
  produit('produit-entier-centiemes', 'Un entier fois des centièmes', 1, 0.01),
  produit('produit-dizaines-centiemes', 'Des dizaines fois des centièmes', 10, 0.01),
  produit('produit-dixiemes-dixiemes', 'Des dixièmes fois des dixièmes', 0.1, 0.1),
  // 0,7 × 70 ; 12 × 0,02 ; 20 × 90 ; 0,02 × 700 ; 0,3 × 80 ; 1,2 × 120
  produit('produit-dixiemes-dizaines', 'Des dixièmes fois des dizaines, comme 0,7 × 70', 0.1, 10),
  produit('produit-douze-centiemes', '11 ou 12 fois des centièmes', 1, 0.01, onzeOuDouze),
  produit('produit-dizaines-dizaines', 'Des dizaines fois des dizaines', 10, 10),
  produit('produit-centiemes-centaines', 'Des centièmes fois des centaines', 0.01, 100),
  produit('produit-dixiemes-dizaines-bis', 'Des dixièmes fois des dizaines, comme 0,3 × 80', 0.1, 10),
  produit('produit-douze-douze', 'Avec la table de 11 ou de 12, comme 1,2 × 120', 0.1, 10, onzeOuDouze, onzeOuDouze),
]

const RELATIFS = 'Opérations sur les nombres relatifs'
const repeter = (terme: string, n: number) => Array(n).fill(terme).join(' + ')

export const ADDITIONS_REPETEES_4E: Automatisme[] = [
  {
    // 3 + 3 + 3 + 3 + 3 = … × …
    id: '4e-addition-repetee-entiers', theme: RELATIFS, titre: 'Une addition répétée d’entiers', programme: ITEREE, competence: 5,
    generer() {
      const n = ent(3, 6)
      let b: number
      do { b = ent(2, 9) } while (b === n)
      return { enonce: `Compléter : $${repeter(String(b), n)} = \\ldots \\times \\ldots$`, reponse: `${n} \\times ${b}` }
    },
  },
  {
    // 3 × 1/2 = … + … + … = …/2
    id: '4e-produit-en-addition', theme: RELATIFS, titre: 'Un entier fois une fraction, en addition répétée', programme: ITEREE, competence: 5,
    generer() {
      const n = ent(3, 5), d = choix([2, 3, 4, 5, 7])
      return {
        enonce: `Compléter : $${n} \\times ${frac(1, d)} = ${repeter('\\ldots', n)} = \\frac{\\ldots}{${d}}$`,
        reponse: `${repeter(frac(1, d), n)} = ${frac(n, d)}`,
      }
    },
  },
  {
    // 1/4 + 1/4 + 1/4 + 1/4 = … × … = …
    id: '4e-addition-repetee-fractions', theme: RELATIFS, titre: 'Une addition répétée de fractions', programme: ITEREE, competence: 5,
    generer() {
      const n = ent(3, 5), d = ent(2, 5)
      return {
        enonce: `Compléter : $${repeter(frac(1, d), n)} = \\ldots \\times \\ldots = \\ldots$`,
        reponse: `${n} \\times ${frac(1, d)} = ${irreductible(n, d)}`,
      }
    },
  },
]
