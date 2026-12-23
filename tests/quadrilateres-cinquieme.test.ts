// Les quadrilatères de 5e choisis par le professeur dans un manuel
// (src/automatismes/quadrilateres-cinquieme.ts) : chaque question est sous sa
// ligne du programme, et la réponse se retrouve à partir de la figure.
import { describe, expect, it } from 'vitest'
import katex from 'katex'
import { AUTOMATISMES_5E } from '../src/automatismes'
import { QUADRILATERES_5E } from '../src/automatismes/quadrilateres-cinquieme'
import { objectifsDeExercice } from '../src/objectifs-flash'

const TIRAGES = 80
const q = (id: string) => QUADRILATERES_5E.find(a => a.id === id)!.generer()
/** Les longueurs écrites sur la figure, dans l'ordre, et la longueur cherchée */
const mesures = (f: string) => [...f.matchAll(/>([\d,]+) (?:cm|m)<\/text>/g)].map(m => Number(m[1].replace(',', '.')))
/** La réponse sous la forme a + bπ, dans son unité */
const reponse = (r: string) => {
  const [, corps, exposant] = /^\(?(.*?)\)?\\text\{ c?m\}(?:\^(\d))?$/.exec(r)!
  let nombre = 0, pi = 0
  for (const t of corps.replace(/\{,\}/g, '.').replace(/\\,/g, '').replace(/ /g, '').match(/[+-]?[^+-]+/g)!) {
    if (t.endsWith('\\pi')) { const k = t.slice(0, -3); pi += k === '' || k === '+' ? 1 : k === '-' ? -1 : Number(k) } else nombre += Number(t)
  }
  return { nombre, pi, exposant: Number(exposant ?? 1) }
}

describe('les quadrilatères de 5e', () => {
  it('une question du manuel = un exercice, sous sa ligne du programme', () => {
    const attendu: [RegExp, number, number][] = [[/^codage-.*-obj$/, 2, 3], [/^aire-/, 3, 6], [/^complexe-/, 5, 6], [/^longueur-/, 4, 2], [/^rectangle-/, 5, 5]]
    for (const [r, n, k] of attendu) {
      const liste = QUADRILATERES_5E.filter(a => r.test(a.id))
      expect(liste.length, String(r)).toBe(n)
      for (const a of liste) { expect(a.theme).toBe('Parallélogrammes'); expect(objectifsDeExercice('5e', a.id)!.ks, a.id).toEqual([k]) }
    }
    expect(QUADRILATERES_5E.filter(a => a.competence === 1 && !a.application).map(a => a.id)).toEqual(['codage-rectangle', 'codage-losange'])
    expect(QUADRILATERES_5E.length).toBe(21)
    expect(new Set(AUTOMATISMES_5E.map(a => a.id)).size).toBe(AUTOMATISMES_5E.length)
  })

  it('tout s’écrit en LaTeX, et rien n’est fixe', () => {
    for (const a of QUADRILATERES_5E) {
      const vus = new Set<string>()
      for (let k = 0; k < TIRAGES; k++) {
        const x = a.generer()
        vus.add(x.enonce + mesures(x.figure!).join())
        const maths = [...x.enonce.matchAll(/\$([^$]*)\$/g)].map(t => t[1])
        for (const m of x.reponse.startsWith('§') ? maths : [...maths, x.reponse]) expect(() => katex.renderToString(m, { throwOnError: true }), m).not.toThrow()
        expect(x.enonce + x.figure + x.reponse).not.toMatch(/NaN|undefined|Infinity/)
      }
      expect(vus.size, a.id).toBeGreaterThan(5)
    }
  })

  it('la nature : un angle droit codé pour le losange, jamais pour le rectangle', () => {
    for (let k = 0; k < TIRAGES; k++) {
      expect(q('codage-rectangle').reponse).toBe('§un rectangle')
      expect(q('codage-losange').reponse).toBe('§un losange')
      expect((q('codage-losange').figure!.match(/<path/g) ?? []).length).toBeGreaterThan((q('codage-rectangle').figure!.match(/<path/g) ?? []).length)
    }
  })

  it('l’aire d’un parallélogramme : la base et sa hauteur, pas l’autre côté', () => {
    for (let k = 0; k < TIRAGES; k++) for (const a of QUADRILATERES_5E.filter(x => x.id.startsWith('aire-'))) {
      const x = a.generer(), [base, cote, h] = mesures(x.figure!), r = reponse(x.reponse)
      expect(r.nombre, a.id).toBeCloseTo(base * h, 9)
      expect(r).toMatchObject({ pi: 0, exposant: 2 })
      expect(cote).toBeGreaterThan(h)
    }
  })

  it('l’aire d’une figure complexe, en valeur exacte', () => {
    for (let k = 0; k < TIRAGES; k++) {
      const lire = (id: string) => { const x = q(id); return { m: mesures(x.figure!), r: reponse(x.reponse), exacte: x.enonce.includes('(valeur exacte)') } }
      const a = lire('complexe-demi-disques')
      expect(a.m[0]).toBe(a.m[1])
      expect(a).toMatchObject({ r: { nombre: a.m[0] ** 2 / 2, pi: (a.m[0] / 2) ** 2, exposant: 2 }, exacte: true })
      const b = lire('complexe-disque-enleve'), [base, h, rayon] = b.m
      expect(b).toMatchObject({ r: { nombre: base * h, pi: -(rayon ** 2) }, exacte: true })
      expect(2 * rayon).toBeLessThan(Math.min(base, h))
      const c = lire('complexe-triangle-ajoute')
      expect(c).toMatchObject({ r: { nombre: c.m[0] * c.m[2] + c.m[1] * c.m[2] / 2, pi: 0 }, exacte: false })
      const d = lire('complexe-carre-enleve')
      expect(d).toMatchObject({ r: { nombre: -2 * d.m[0] ** 2, pi: d.m[0] ** 2 }, exacte: true })
      const e = lire('complexe-deux-parallelogrammes')
      expect(e).toMatchObject({ r: { nombre: e.m[0] * (e.m[1] + e.m[2]), pi: 0 }, exacte: false })
    }
  })

  it('une seule longueur cherchée, égale à la bonne longueur donnée', () => {
    const lue: Record<string, number> = { 'longueur-cote-oppose-1': 0, 'longueur-cote-oppose-2': 1, 'longueur-demi-diagonale-1': 0, 'longueur-demi-diagonale-2': 1, 'rectangle-cote-1': 0, 'rectangle-cote-2': 1, 'rectangle-demi-diagonale-1': 2, 'rectangle-demi-diagonale-2': 2, 'rectangle-demi-diagonale-3': 2 }
    for (let k = 0; k < TIRAGES; k++) for (const [id, rang] of Object.entries(lue)) {
      const x = q(id), m = mesures(x.figure!)
      expect(x.figure!.match(/>\?<\/text>/g)?.length, id).toBe(1)
      expect(reponse(x.reponse), id).toEqual({ nombre: m[rang], pi: 0, exposant: 1 })
      if (id.startsWith('rectangle-')) expect(m[0] ** 2 + m[1] ** 2).toBe((2 * m[2]) ** 2)
    }
  })
})
