// Tracer une fonction (lot 27) : lire une écriture tapée au clavier, la
// recette d'un repère, le dessin du repère et de ses courbes.
import { describe, expect, it } from 'vitest'
import {
  ajusterFenetre, coinDepuisAxe, derivee, dessinCourbes, equationDroite, equationVerticale, lettresDe, lire, lireRecette, morceaux,
  nombreEquation, nombreFr, noteTangente, recetteParDefaut, HAUTEUR_REPERE, LARGEUR_REPERE,
} from '../src/courbes/calcul'
import type { LigneAxe, RecetteCourbes, Tangente } from '../src/courbes/calcul'

const vaut = (texte: string, x: number, v: Record<string, number> = {}) => {
  const l = lire(texte)
  if (!l.ok) throw new Error(l.erreur)
  return l.calcul(x, v)
}

describe('lire une écriture', () => {
  it('calcule les fonctions du programme', () => {
    expect(vaut('x^2', 3)).toBe(9)
    expect(vaut('x²', -3)).toBe(9)
    expect(vaut('2x+1', 2)).toBe(5)
    expect(vaut('-x^2', 2)).toBe(-4)
    expect(vaut('1/x', 4)).toBe(0.25)
    expect(vaut('racine(x)', 9)).toBe(3)
    expect(vaut('√x', 16)).toBe(4)
    expect(vaut('sqrt(x+1)', 3)).toBe(2)
    expect(vaut('|x-2|+1', 0)).toBe(3)
    expect(vaut('2|x|', -3)).toBe(6)
    expect(vaut('3(x+1)(x-2)', 0)).toBe(-6)
    expect(vaut('(x+1)(x-1)', 3)).toBe(8)
    expect(vaut('x^3', -2)).toBe(-8)
    expect(vaut('exp(x)', 0)).toBe(1)
    expect(vaut('ln(x)', 1)).toBe(0)
    expect(vaut('0,5x − 1', 4)).toBe(1)
    expect(vaut('2^x', 3)).toBe(8)
    expect(vaut('x^(1/3)', -8)).toBeCloseTo(-2)
  })

  it('fait des autres lettres des curseurs', () => {
    const l = lire('a(x-α)^2+β')
    expect(l.ok && l.lettres).toEqual(['a', 'α', 'β'])
    expect(vaut('a(x-α)^2+β', 3, { a: 1, 'α': 1, 'β': -2 })).toBe(2)
    expect(vaut('ax^2+bx+c', 2, { a: 1, b: -2, c: -3 })).toBe(-3)
    expect(vaut('ax+b', 2, { a: 2, b: -1 })).toBe(3)
    // e est le nombre d'Euler, pas un curseur
    const e = lire('e^x')
    expect(e.ok && e.lettres).toEqual([])
  })

  it('écrit la formule bien écrite', () => {
    const f = (t: string) => { const l = lire(t); return l.ok ? l.latex : l.erreur }
    expect(f('x^2')).toBe('x^{2}')
    expect(f('2x+1')).toBe('2x + 1')
    expect(f('1/x')).toBe('\\dfrac{1}{x}')
    expect(f('racine(x)')).toBe('\\sqrt{x}')
    expect(f('a(x-α)^2+β')).toBe('a(x - \\alpha)^{2} + \\beta')
    expect(f('|x|')).toBe('\\left|x\\right|')
    expect(f('0,5x')).toBe('0{,}5x')
    expect(f('-x^2+3')).toBe('-x^{2} + 3')
  })

  it('dit ce qui ne va pas, sans rien casser', () => {
    for (const t of ['', '2x+', '(x+1', 'x+1)', '2*/x', 'x$', '|x']) {
      const l = lire(t)
      expect(l.ok).toBe(false)
      if (!l.ok) expect(l.erreur.length).toBeGreaterThan(5)
    }
  })
})

describe('la recette', () => {
  it('se relit, et une recette abîmée est refusée', () => {
    const r = recetteParDefaut()
    expect(lireRecette(JSON.parse(JSON.stringify(r)))).toEqual(r)
    expect(lireRecette({ ...r, fenetre: [3, 1, 0, 1] })).toBeNull()
    expect(lireRecette({ ...r, fonctions: [] })).toBeNull()
    expect(lireRecette({ ...r, v: 2 })).toBeNull()
    expect(lireRecette({ ...r, curseurs: { a: 'x' } })).toBeNull()
    expect(lireRecette(null)).toBeNull()
  })
  it('donne les curseurs de toutes les courbes', () => {
    expect(lettresDe({ ...recetteParDefaut(), fonctions: ['ax+b', 'bx^2+c', '2x+'] })).toEqual(['a', 'b', 'c'])
  })
})

describe('le dessin', () => {
  const r: RecetteCourbes = { ...recetteParDefaut(), fonctions: ['x^2', '2x+1'], fenetre: [-5, 5, -2, 8] }

  it('pose l\'axe des abscisses, d\'où l\'on retrouve le repère déplacé ou agrandi', () => {
    for (const [o, k] of [[{ x: 100, y: 50 }, 1], [{ x: -40, y: 300 }, 1.5]] as const) {
      const d = dessinCourbes(o, r, k)
      const axe = d.lignes.find(l => (l as LigneAxe).axe)!
      const c = coinDepuisAxe(axe.pts[0], axe.pts[1], r)
      expect(c.k).toBeCloseTo(k)
      expect(c.o.x).toBeCloseTo(o.x)
      expect(c.o.y).toBeCloseTo(o.y)
    }
  })

  it('garde les courbes dans le repère', () => {
    const o = { x: 0, y: 0 }
    const d = dessinCourbes(o, r)
    const bleues = d.lignes.filter(l => l.couleur === '#2f6fd6')
    expect(bleues.length).toBeGreaterThan(0)
    for (const l of bleues) for (const p of l.pts) {
      expect(p.x).toBeGreaterThanOrEqual(-0.1); expect(p.x).toBeLessThanOrEqual(LARGEUR_REPERE + 0.1)
      expect(p.y).toBeGreaterThanOrEqual(-0.1); expect(p.y).toBeLessThanOrEqual(HAUTEUR_REPERE + 0.1)
    }
    // Les noms Cf et Cg
    expect(d.etiquettes.filter(e => e.latex?.startsWith('\\mathcal')).length).toBe(2)
  })

  it('coupe 1/x en 0 et ne trace pas √x avant 0', () => {
    const inv = morceaux(x => 1 / x, [-5, 5, -5, 5])
    expect(inv.length).toBe(2)
    const rac = morceaux(Math.sqrt, [-1, 9, -1, 4])
    expect(rac.length).toBe(1)
    expect(rac[0][0].x).toBeGreaterThanOrEqual(0)
  })

  it('pose le point M, ses pointillés et la tangente', () => {
    const d = dessinCourbes({ x: 0, y: 0 }, { ...r, point: true, x0: 1, tangente: true })
    expect(d.points.length).toBe(1)
    expect(d.lignes.filter(l => l.tirets).length).toBe(2)
    expect(d.etiquettes.some(e => e.texte === 'y = 2x − 1')).toBe(true)
  })
})

describe('les petits calculs', () => {
  it('écrit les nombres et les équations comme au tableau', () => {
    expect(nombreFr(2.5)).toBe('2,5')
    expect(nombreFr(-0.333)).toBe('−0,33')
    expect(nombreFr(-0.001)).toBe('0')
    expect(equationDroite(2, -1).texte).toBe('y = 2x − 1')
    expect(equationDroite(-1, 0).texte).toBe('y = −x')
    expect(equationDroite(0, 3).texte).toBe('y = 3')
    expect(equationDroite(1, 0.5).texte).toBe('y = x + 0,5')
  })
  it('n\'a pas de tangente à |x| en 0', () => {
    expect(derivee(Math.abs, 0)).toBeNull()
    expect(derivee(x => x * x, 1)).toBeCloseTo(2, 4)
  })
  it('ajuste la fenêtre aux courbes', () => {
    const w = ajusterFenetre({ ...recetteParDefaut(), fonctions: ['x^2'], fenetre: [-3, 3, -1, 1] })
    expect(w).not.toBeNull()
    expect(w![0]).toBeLessThanOrEqual(-1)
    expect(w![1]).toBeGreaterThanOrEqual(9)
  })
})

// Lot 30 : des courbes mathématiquement justes. Les 11 contrôles de
// l'analyse externe (4 témoins, 7 écarts), puis les nôtres.
describe('des courbes justes (lot 30)', () => {
  const expression = (texte: string) => {
    const e = lire(texte)
    if (!e.ok) throw new Error(e.erreur)
    return { f: (x: number) => e.calcul(x, {}), tex: e.latex, tangente: (x: number) => e.tangente(x, {}) }
  }
  const pente = (texte: string, x: number) => derivee(expression(texte).f, x)
  const fenetre = recetteParDefaut().fenetre

  it('les témoins de l\'analyse', () => {
    expect(Math.abs(pente('x^2', 1)! - 2)).toBeLessThan(1e-7)
    expect(pente('|x|', 0)).toBeNull()
    expect(expression('2(3)x').f(2)).toBe(12)
    const [p, ...autres] = morceaux(expression('100x-101').f, fenetre)
    expect(autres.length).toBe(0)
    expect(p[0].x < 1.01 && p[p.length - 1].x > 1.01).toBe(true)
  })

  it('les 7 écarts de l\'analyse', () => {
    expect(pente('x^(1/3)', 0)).toBeNull()
    expect(pente('0,001|x|', 0)).toBeNull()
    const p = morceaux(expression('1/(100x-101)').f, fenetre)
    expect(p.some(b => b.every(a => a.x < 1.01))).toBe(true)
    expect(p.some(b => b.every(a => a.x > 1.01))).toBe(true)
    expect(p.every(b => b.every(a => a.x < 1.01) || b.every(a => a.x > 1.01))).toBe(true)
    expect(expression('2(3)x').tex.replace(/\s/g, '')).not.toBe('23x')
    expect(expression('sin(2πx)').tex).not.toMatch(/\\pix\b/)
    expect(expression('αx+β').tex).not.toMatch(/\\alphax\b/)
    expect(expression('0,0000001x').tex.replace(/\s/g, '')).not.toBe('0x')
  })

  it('écrit les formules sans rien coller ni arrondir', () => {
    expect(expression('2(3)x').tex).toBe('2 \\times 3x')
    expect(expression('2πx').tex).toBe('2\\pi x')
    expect(expression('πx').tex).toBe('\\pi x')
    expect(expression('sin(2πx)').tex).toBe('\\sin(2\\pi x)')
    expect(expression('αx+β').tex).toBe('\\alpha x + \\beta')
    expect(expression('0,0000001x').tex).toBe('10^{-7}x')
    expect(expression('0,00000025x').tex).toBe('2{,}5 \\times 10^{-7}x')
    expect(expression('0,0000025x').tex).toBe('0{,}0000025x')
    expect(expression('0,123456x').tex).toBe('0{,}123456x')
    expect(expression('2*(1/x)').tex).toBe('2 \\times \\dfrac{1}{x}')
    // Ce qui allait déjà bien ne change pas
    expect(expression('3(x+1)(x-2)').tex).toBe('3(x + 1)(x - 2)')
    expect(expression('2√x').tex).toBe('2\\sqrt{x}')
    expect(expression('a(x-α)^2+β').tex).toBe('a(x - \\alpha)^{2} + \\beta')
  })

  it('lit la tangente exacte sur l\'écriture', () => {
    const droite = (t: string, x: number) => {
      const r = expression(t).tangente(x)
      if (r.genre !== 'droite') throw new Error(`${t} en ${x} : ${r.genre}`)
      return r
    }
    expect(droite('x^2', 1)).toMatchObject({ m: 2, p: -1, approchee: false })
    expect(droite('x/3', 1).m).toBeCloseTo(1 / 3, 12)
    expect(droite('x^3-3x', 1).m).toBe(0)
    expect(droite('1/x', 2).m).toBe(-0.25)
    expect(droite('racine(x)', 4).m).toBe(0.25)
    expect(droite('exp(x)', 0)).toMatchObject({ m: 1, p: 1 })
    expect(droite('ln(x)', 1)).toMatchObject({ m: 1, p: -1 })
    expect(droite('sin(x)', 0).m).toBe(1)
    expect(droite('x^(1/3)', -8).m).toBeCloseTo(1 / 12, 12)
    expect(droite('2^x', 0).m).toBeCloseTo(Math.LN2, 12)
    // Des fonctions qui ne sont dérivables qu'en se compensant
    expect(droite('|x|^2', 0).m).toBe(0)
    expect(droite('x|x|', 0).m).toBe(0)
    expect(droite('x·√x', 0).m).toBe(0)
    expect(droite('cos(|x|)', 0).m).toBe(0)
    // Avec un curseur
    const l = lire('a(x-α)^2+β')
    const t = l.ok ? l.tangente(2, { a: 1, 'α': 1, 'β': -2 }) : null
    expect(t).toMatchObject({ genre: 'droite', m: 2, p: -5 })
  })

  it('reconnaît les angles et les tangentes verticales', () => {
    const genre = (t: string, x: number) => expression(t).tangente(x).genre
    expect(genre('|x|', 0)).toBe('aucune')
    expect(genre('0,001|x|', 0)).toBe('aucune')
    expect(genre('x+|x|/1000', 0)).toBe('aucune')
    expect(genre('|x-2|+1', 2)).toBe('aucune')
    expect(genre('x^(2/3)', 0)).toBe('aucune')
    expect(genre('x^(1/3)', 0)).toBe('verticale')
    expect(genre('-x^(1/3)', 0)).toBe('verticale')
    expect(genre('racine(x)', 0)).toBe('verticale')
    expect(genre('1/x', 0)).toBe('aucune')
    expect(genre('racine(x)', -1)).toBe('aucune')
  })

  it('écrit l\'équation exacte quand elle l\'est, avec ≈ sinon', () => {
    const eq = (t: string, x: number) => {
      const r: Tangente = expression(t).tangente(x)
      return r.genre === 'droite' ? equationDroite(r.m, r.p, r.approchee) : r.genre === 'verticale' ? equationVerticale(r.a) : null
    }
    expect(eq('x/3', 0)?.texte).toBe('y = (1/3)x')
    expect(eq('x/3', 0)?.latex).toBe('y = \\frac{1}{3}x')
    expect(eq('x^2', 0.5)?.texte).toBe('y = x − 0,25')
    expect(eq('x^2/3', 1)?.texte).toBe('y = (2/3)x − 1/3')
    expect(eq('racine(x)', 2)?.texte).toBe('y ≈ 0,35x + 0,71')
    expect(eq('racine(x)', 2)?.latex).toBe('y \\approx 0{,}35x + 0{,}71')
    expect(eq('x^(1/3)', 0)?.texte).toBe('x = 0')
    expect(eq('0,001x^2', 1)?.texte).toBe('y = 0,002x − 0,001')
    expect(eq('0,0001x^2', 1)?.texte).toBe('y ≈ 0,0002x − 0,0001')
    expect(nombreEquation(1 / 3)).toMatchObject({ texte: '1/3', exact: true })
    expect(nombreEquation(-5 / 6)).toMatchObject({ texte: '−5/6', exact: true })
    expect(nombreEquation(0.125)).toMatchObject({ texte: '0,125', exact: true })
    expect(nombreEquation(Math.SQRT2)).toMatchObject({ texte: '1,41', exact: false })
  })

  it('le dessin : tangente verticale, et pas de tangente à un angle', () => {
    const r = { ...recetteParDefaut(), fenetre: [-3, 3, -2, 2] as [number, number, number, number], tangente: true, x0: 0 }
    const v = dessinCourbes({ x: 0, y: 0 }, { ...r, fonctions: ['x^(1/3)'] })
    expect(v.etiquettes.some(e => e.texte === 'x = 0')).toBe(true)
    const orange = v.lignes.filter(l => l.couleur === '#d9822b')
    expect(orange.length).toBe(1)
    expect(orange[0].pts[0].x).toBeCloseTo(orange[0].pts[1].x)
    const a = dessinCourbes({ x: 0, y: 0 }, { ...r, fonctions: ['0,001|x|'] })
    expect(a.lignes.some(l => l.couleur === '#d9822b')).toBe(false)
    expect(a.etiquettes.some(e => e.texte.startsWith('y'))).toBe(false)
    expect(noteTangente({ ...r, fonctions: ['0,001|x|'] })).toMatch(/Pas de tangente/)
    expect(noteTangente({ ...r, fonctions: ['x^2'] })).toBe('')
    expect(noteTangente({ ...r, fonctions: ['1/x'] })).toMatch(/Pas de point M/)
  })

  it('ne relie jamais deux branches à travers une asymptote', () => {
    const coupe = (t: string, w: [number, number, number, number], pole: number) => {
      const p = morceaux(expression(t).f, w)
      expect(p.every(b => b.every(a => a.x < pole) || b.every(a => a.x > pole))).toBe(true)
      return p
    }
    // 1/(10x − 1) : l'asymptote x = 0,1 tombe entre deux points calculés
    const p = coupe('1/(10x-1)', [-5, 5, -2, 8], 0.1)
    // Chaque branche va jusqu'au bord de la fenêtre, près de l'asymptote
    const gauche = p.filter(b => b[0].x < 0.1).pop()!, droite = p.find(b => b[0].x > 0.1)!
    expect(gauche[gauche.length - 1].y).toBe(-2)
    expect(droite[0].y).toBe(8)
    // (1/(10x − 1) vaut −2 en x = 0,05 et 8 en x = 0,1125)
    expect(gauche[gauche.length - 1].x).toBeCloseTo(0.05, 3)
    expect(droite[0].x).toBeCloseTo(0.1125, 3)
    coupe('1/(100x-101)', [-5, 5, -2, 8], 1.01)
    coupe('tan(x)', [-5, 5, -5, 5], Math.PI / 2)
    coupe('1/(x-0,3)', [-1, 1, -50, 50], 0.3)
    // Les droites raides et les courbes continues restent d'un seul morceau
    for (const t of ['100x-101', '1000x', 'x^3', 'exp(x)', 'sin(10x)'])
      expect(morceaux(expression(t).f, [-5, 5, -1e6, 1e6]).length).toBe(1)
    expect(morceaux(expression('100x-101').f, [-5, 5, -2, 8]).length).toBe(1)
  })
})
