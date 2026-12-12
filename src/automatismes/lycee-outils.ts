// =============================================================
// LES OUTILS D'ÉCRITURE DU LYCÉE
// Polynômes, facteurs, intervalles, ensembles de solutions : lycee.ts et les
// fichiers de contenu de 1re (premiere-second-degre.ts…) s'en servent ;
// ils sont à part pour que ces fichiers n'aient pas à importer lycee.ts.
// =============================================================
import { irreductible, nb } from './outils'

/** Un polynôme, ses coefficients du plus haut degré au plus bas :
 *  [2, −3, 1] donne 2x^2 - 3x + 1 (sans « 1x », sans « + 0 ») */
export function polynome(coefs: number[], v = 'x'): string {
  const deg = coefs.length - 1
  let r = ''
  coefs.forEach((c, i) => {
    if (c === 0) return
    const k = deg - i, a = Math.abs(c)
    const corps = k === 0 ? nb(a) : (a === 1 ? '' : nb(a)) + v + (k > 1 ? `^${k}` : '')
    r += r === '' ? (c < 0 ? '-' : '') + corps : (c < 0 ? ' - ' : ' + ') + corps
  })
  return r || '0'
}
/** (ax + b), entre parenthèses */
export const facteur = (a: number, b: number, v = 'x') => `(${polynome([a, b], v)})`
/** Un intervalle : [a ; b], ]−∞ ; b[… (fa, fb : crochets fermés) */
export const intervalle = (a: string, b: string, fa: boolean, fb: boolean) => `${fa ? '[' : ']'}${a}\\,;\\,${b}${fb ? ']' : '['}`
/** Les solutions d'une équation, sans « S = » ni accolades : −2 ; 3
 *  (choix du professeur, 30 novembre puis 12 décembre 2026) ; s'il n'y en
 *  a aucune, on l'écrit en toutes lettres */
export const solutions = (vals: string[]) => vals.length ? vals.join('\\,;\\,') : '\\text{aucune solution}'
/** L'ancien nom, gardé : il écrit désormais la même chose */
export const ensemble = solutions
export const pct = (x: number) => `${nb(x)}\\,\\%`
export const fracDec = (n: number, d: number) => irreductible(n, d)
