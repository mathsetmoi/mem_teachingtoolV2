// =============================================================
// LES FIGURES DES PÉRIMÈTRES
// Deux figures de manuel dont les côtés égaux sont codés, et dont une seule
// longueur est une lettre : l'élève exprime le périmètre en fonction d'elle.
// L'écriture des longueurs est celle de figures-grandeurs.ts.
// =============================================================
import { ligne, type P, poly, traits } from './figures'
import { assembler, cote, miroir, type Morceau, POINTILLES } from './figures-grandeurs'

/** La lettre s'écrit penchée, comme dans une expression */
const penchee = (m: Morceau): Morceau => ({ ...m, r: `<g font-style="italic">${m.r}</g>` })

/** Un carré de côté `c` prolongé par un triangle isocèle, dont les deux côtés
 *  égaux mesurent `x` */
export function carreEtTriangle(c: string, x: string, retourne = false) {
  const m = miroir(retourne), [A, B, S, C, D]: P[] = [{ x: 0, y: 0 }, { x: 115, y: 0 }, { x: 255, y: 57.5 }, { x: 115, y: 115 }, { x: 0, y: 115 }].map(m)
  const g = m({ x: 100, y: 57.5 })
  const r = poly([A, B, S, C, D]) + ligne(B, C, POINTILLES) + traits(A, B, 1) + traits(C, D, 1) + traits(D, A, 1) + traits(B, S, 2) + traits(S, C, 2)
  return assembler(r, [A, B, S, C, D], [cote(D, A, c, g, 'currentColor', 15), penchee(cote(B, S, x, g, 'currentColor', 15))])
}
/** Trois côtés d'un carré de côté `x`, qui s'évase : deux côtés obliques
 *  égaux `oblique`, et un grand côté `grand` */
export function carreEvase(x: string, oblique: string, grand: string, retourne = false) {
  const m = miroir(retourne), p: P[] = [{ x: 0, y: 0 }, { x: 90, y: 0 }, { x: 185, y: -20 }, { x: 185, y: 110 }, { x: 90, y: 90 }, { x: 0, y: 90 }].map(m)
  const [A, B, H, G, C, D] = p, g = m({ x: 90, y: 45 })
  const r = poly(p) + traits(A, B, 1) + traits(C, D, 1) + traits(D, A, 1) + traits(B, H, 2) + traits(G, C, 2)
  return assembler(r, p, [penchee(cote(D, A, x, g, 'currentColor', 15)), cote(B, H, oblique, g, 'currentColor', 15), cote(H, G, grand, g, 'currentColor', 12)])
}
