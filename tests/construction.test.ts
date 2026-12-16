import { describe, it, expect } from 'vitest'
import { compiler, EXEMPLES, type P, type Geste } from '../src/construction'
import { CM } from '../src/types'

// Le programme de construction : ce qu'il construit doit être juste, et ce
// qu'il ne comprend pas doit être dit (lot 34).
const vide = () => new Map<string, P>()
const points = (texte: string, connus = vide()) => {
  const p = compiler(texte, connus, { x: 0, y: 0 })
  const pts = new Map<string, P>()
  for (const e of p.etapes) for (const g of e.gestes as Geste[]) if (g.k === 'point') pts.set(g.nom, g.p)
  return { ...p, pts }
}
const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y)

describe('le programme de construction', () => {
  it('construit tous les exemples sans rien signaler', () => {
    for (const e of EXEMPLES) expect(compiler(e.texte, vide(), { x: 0, y: 0 }).erreurs, e.nom).toEqual([])
  })

  it('comprend les tournures des énoncés sans rien laisser de côté', () => {
    for (const t of [
      'Trace le segment AB de longueur 6 cm.', 'Trace le segment [AB] mesurant 6cm.', 'Trace un segment [AB] tel que AB = 6 cm.',
      'Trace un segment [AB] de 6 cm de long.', 'Construis un carré ABCD de 4 cm de côté.', 'Construis le triangle équilatéral ABC de 5 cm de côté.',
      'Trace le cercle de centre O, de 2,5 cm de rayon.', '1) Trace un segment [AB] de 6 cm.', 'Construis à la règle un segment [AB] de 6 cm.',
    ]) expect(compiler(t, vide(), { x: 0, y: 0 }).erreurs, t).toEqual([])
  })

  it('refuse une longueur contradictoire au lieu de l\'ignorer', () => {
    const p = compiler('Trace un segment [AB] de 6 cm.\nTrace [AB] de 5 cm.', vide(), { x: 0, y: 0 })
    expect(p.erreurs).toEqual(['[AB] mesure déjà 6 cm : il ne peut pas mesurer aussi 5 cm.'])
    // La même longueur, elle, passe
    expect(compiler('Trace un segment [AB] de 6 cm.\nTrace [AB] de 6 cm.', vide(), { x: 0, y: 0 }).erreurs).toEqual([])
  })

  it('refuse les longueurs nulles', () => {
    for (const t of ['Trace un segment [AB] de 0 cm.', 'Trace le cercle de centre O de rayon 0 cm.', 'Construis un carré ABCD de côté 0 cm.',
      'Construis un triangle ABC tel que AB = 0 cm, AC = 4 cm et BC = 4 cm.', 'Construis un hexagone régulier ABCDEF de côté 0 cm.']) {
      const p = compiler(t, vide(), { x: 0, y: 0 })
      expect(p.etapes, t).toEqual([])
      expect(p.erreurs.length, t).toBe(1)
    }
  })

  it('construit le carré perpendiculairement à une base oblique', () => {
    const A = { x: 0, y: 0 }, B = { x: 3 * CM, y: 4 * CM }        // [AB] de 5 cm, oblique
    const { pts, erreurs } = points('Construis un carré ABCD de côté 5 cm.', new Map([['A', A], ['B', B]]))
    expect(erreurs).toEqual([])
    const C = pts.get('C')!, D = pts.get('D')!
    expect(dist(A, D)).toBeCloseTo(5 * CM); expect(dist(B, C)).toBeCloseTo(5 * CM); expect(dist(C, D)).toBeCloseTo(5 * CM)
    expect((D.x - A.x) * (B.x - A.x) + (D.y - A.y) * (B.y - A.y)).toBeCloseTo(0)   // angle droit en A
  })

  it('laisse choisir le côté du carré', () => {
    const haut = points('Construis un carré ABCD de côté 4 cm.').pts.get('D')!
    const bas = points('Construis un carré ABCD de côté 4 cm au-dessous de [AB].').pts.get('D')!
    expect(haut.y).toBeLessThan(0); expect(bas.y).toBeGreaterThan(0)
    const A = { x: 0, y: 0 }, B = { x: 4 * CM, y: 0 }, E = { x: CM, y: 3 * CM }
    const vers = points('Construis un carré ABCD de côté 4 cm du côté de E.', new Map([['A', A], ['B', B], ['E', E]]))
    expect(vers.erreurs).toEqual([]); expect(vers.pts.get('D')!.y).toBeGreaterThan(0)
  })

  it('place C à la longueur demandée plus loin, après un angle', () => {
    const { pts, erreurs } = points('Trace un segment [AB] de 6 cm.\nTrace un angle BAC de 50°.\nTrace [AC] de 5 cm.\nTrace [BC].')
    expect(erreurs).toEqual([])
    const A = pts.get('A')!, B = pts.get('B')!, C = pts.get('C')!
    expect(dist(A, C)).toBeCloseTo(5 * CM)
    const angle = Math.acos(((B.x - A.x) * (C.x - A.x) + (B.y - A.y) * (C.y - A.y)) / dist(A, B) / dist(A, C)) * 180 / Math.PI
    expect(angle).toBeCloseTo(50)
    // Sans longueur plus loin, C reste au bout du trait, comme avant
    expect(dist(A, points('Trace un segment [AB] de 6 cm.\nTrace un angle BAC de 50°.').pts.get('C')!)).toBeCloseTo(7.5 * CM)
  })

  it('signale le morceau de phrase qu\'il n\'a pas compris', () => {
    const p = compiler('Trace un segment [AB] de 6 cm et place son milieu I.', vide(), { x: 0, y: 0 })
    expect(p.etapes.length).toBe(1)
    expect(p.erreurs).toEqual(['Dans « Trace un segment [AB] de 6 cm et place son milieu I », je n\'ai pas compris « et place son milieu I » : mets chaque consigne sur sa ligne.'])
  })
})
