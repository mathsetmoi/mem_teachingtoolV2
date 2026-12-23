// Les grandeurs de 5e choisies par le professeur dans un manuel
// (src/automatismes/grandeurs-cinquieme.ts) : chaque question est sous sa
// ligne du programme, la réponse se retrouve à partir de la figure ou de la
// conversion, et les mesures changent.
import { describe, expect, it } from 'vitest'
import katex from 'katex'
import { AUTOMATISMES_5E } from '../src/automatismes'
import { GRANDEURS_5E } from '../src/automatismes/grandeurs-cinquieme'
import { objectifsDeExercice } from '../src/objectifs-flash'

const TIRAGES = 80
const q = (id: string) => GRANDEURS_5E.find(a => a.id === id)!.generer()
/** Les longueurs écrites sur la figure, dans l'ordre */
const mesures = (f: string) => [...f.matchAll(/>([\d,]+) (mm|cm|dm|m)<\/text>/g)].map(m => ({ x: Number(m[1].replace(',', '.')), u: m[2] }))
/** La réponse : son nombre (avant π s'il y en a un), son unité et son exposant */
const reponse = (r: string) => {
  const [, n, pi, u, e] = /^([\d{},\\]*?)(\\pi)?\\text\{ (\w+)\}\^(\d)$/.exec(r)!
  return { v: n === '' ? 1 : Number(n.replace(/\\,/g, '').replace('{,}', '.')), pi: !!pi, u, e: Number(e) }
}

describe('les grandeurs de 5e', () => {
  it('une question du manuel = un exercice, sous sa ligne du programme', () => {
    const attendu: [RegExp, number, string, number][] = [
      [/^longueur-/, 4, 'Parallélogrammes', 7], [/^aire-.*-obj$/, 6, 'Parallélogrammes', 7], [/^aire-triangle-/, 3, 'Triangles', 3],
      [/^disque-/, 4, 'Représentation de l’espace', 4], [/^cylindre-/, 4, 'Représentation de l’espace', 4], [/^prisme-/, 4, 'Représentation de l’espace', 2],
      [/^volume-.*-obj$/, 4, 'Représentation de l’espace', 3], [/^capacite-|^volume-(m3-l|dm3-l)$/, 8, 'Représentation de l’espace', 3],
    ]
    for (const [r, n, theme, k] of attendu) {
      const liste = GRANDEURS_5E.filter(a => r.test(a.id))
      expect(liste.length, String(r)).toBe(n)
      for (const a of liste) { expect(a.theme).toBe(theme); expect(objectifsDeExercice('5e', a.id)!.ks, a.id).toEqual([k]) }
    }
    expect(GRANDEURS_5E.filter(a => a.theme === 'Puissances' && a.competence === 1 && !a.application).length).toBe(10)
    // 37 questions, dont 10 en deux exemplaires
    expect(GRANDEURS_5E.length).toBe(47)
    expect(new Set(AUTOMATISMES_5E.map(a => a.id)).size).toBe(AUTOMATISMES_5E.length)
  })

  it('tout s’écrit en LaTeX, et rien n’est fixe', () => {
    for (const a of GRANDEURS_5E) {
      const vus = new Set<string>()
      for (let k = 0; k < TIRAGES; k++) {
        const x = a.generer()
        vus.add(x.enonce + mesures(x.figure ?? '').map(m => m.x + m.u).join())
        for (const m of [...[...x.enonce.matchAll(/\$([^$]*)\$/g)].map(t => t[1]), x.reponse]) expect(() => katex.renderToString(m, { throwOnError: true }), m).not.toThrow()
        expect(x.enonce + (x.figure ?? '') + x.reponse).not.toMatch(/NaN|undefined|Infinity/)
      }
      expect(vus.size, a.id).toBeGreaterThan(5)
    }
  }, 30000)

  it('les conversions sont justes', () => {
    // Tout en mètres, m² ou m³ (1 L = 1 dm³)
    const METRES: Record<string, number> = { mm: 1e-3, cm: 1e-2, dm: 1e-1, m: 1, dam: 10, km: 1000 }, LITRES: Record<string, number> = { L: 1e-3, cL: 1e-5, mL: 1e-6 }
    const enBase = (t: string) => {
      const [, n, u, e] = /^([\d{},\\]+)\\text\{ (\w+)\}(?:\^(\d))?$/.exec(t)!
      return { v: Number(n.replace(/\\,/g, '').replace('{,}', '.')) * (LITRES[u] ?? METRES[u] ** Number(e ?? 1)), sorte: LITRES[u] ? 3 : Number(e ?? 1) }
    }
    for (const a of GRANDEURS_5E.filter(x => x.generer().enonce.startsWith('Convertir'))) for (let k = 0; k < TIRAGES; k++) {
      const x = a.generer(), [de, vers] = /^Convertir : \$(.*)\$$/.exec(x.enonce)![1].split(' = '), d = enBase(de), r = enBase(x.reponse)
      expect(x.reponse.endsWith(vers.replace('\\ldots', ''))).toBe(true)
      expect(r.sorte).toBe(d.sorte)
      expect(r.v / d.v, x.enonce).toBeCloseTo(1, 9)
    }
  })

  it('l’aire d’un triangle se retrouve avec les longueurs de la figure', () => {
    for (let k = 0; k < TIRAGES; k++) {
      const [a, b, c] = mesures(q('aire-triangle-rectangle').figure!)
      expect(a.x ** 2 + b.x ** 2).toBe(c.x ** 2)
      const t1 = q('aire-triangle-rectangle'), m1 = mesures(t1.figure!), r1 = reponse(t1.reponse)
      expect(r1).toMatchObject({ v: m1[0].x * m1[1].x / 2, u: m1[0].u, e: 2 })

      const t2 = q('aire-triangle-partage'), [haut, bas, , , h] = mesures(t2.figure!)
      expect(reponse(t2.reponse)).toMatchObject({ v: (haut.x + bas.x) * h.x / 2, u: 'cm', e: 2 })

      const t3 = q('aire-triangle-hauteur-dehors'), [base, dehors, h3, long] = mesures(t3.figure!)
      expect(reponse(t3.reponse)).toMatchObject({ v: base.x * h3.x / 2, u: 'cm', e: 2 })
      expect([base.u, dehors.u, h3.u, long.u]).toEqual(['cm', 'mm', 'cm', 'mm'])
      expect((base.x + dehors.x / 10) ** 2 + h3.x ** 2).toBeCloseTo((long.x / 10) ** 2, 9)
    }
  })

  it('les disques et les cylindres : la valeur exacte, avec π', () => {
    for (let k = 0; k < TIRAGES; k++) {
      for (const a of GRANDEURS_5E.filter(x => x.id.startsWith('disque-'))) {
        const x = a.generer(), [m] = mesures(x.figure!), r = a.id.includes('diametre') ? m.x / 2 : m.x, rep = reponse(x.reponse)
        expect(x.enonce).toContain('(valeur exacte)')
        expect(rep).toMatchObject({ pi: true, u: m.u, e: 2 })
        expect(rep.v).toBeCloseTo(r * r, 9)
      }
      for (const a of GRANDEURS_5E.filter(x => x.id.startsWith('cylindre-'))) {
        const x = a.generer(), [b, h] = mesures(x.figure!), r = a.id.includes('diametre') ? b.x / 2 : b.x
        expect(x.enonce).toContain('(valeur exacte)')
        expect(reponse(x.reponse)).toMatchObject({ v: r * r * h.x, pi: true, u: h.u, e: 3 })
      }
    }
  })

  it('le volume d’un prisme droit : la base fois la hauteur', () => {
    for (let k = 0; k < TIRAGES; k++) {
      const c = q('prisme-cube'), [a] = mesures(c.figure!)
      expect(reponse(c.reponse)).toMatchObject({ v: a.x ** 3, u: a.u, e: 3 })
      for (const [id, part] of [['prisme-pave', 1], ['prisme-triangle-rectangle', 0.5], ['prisme-triangle-hauteur', 0.5]] as [string, number][]) {
        const x = q(id), [l, m, n] = mesures(x.figure!)
        expect(reponse(x.reponse), id).toMatchObject({ v: l.x * m.x * n.x * part, u: l.u, e: 3 })
      }
    }
  })
})
