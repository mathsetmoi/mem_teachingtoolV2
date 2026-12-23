// La proportionnalité de 5e, choisie par le professeur dans un manuel
// (src/automatismes/proportionnalite-cinquieme.ts) : chaque question est sous
// sa ligne du programme, n'a qu'un trou, et la réponse, recalculée à partir de
// l'énoncé, est juste.
import { describe, expect, it } from 'vitest'
import katex from 'katex'
import { AUTOMATISMES_5E } from '../src/automatismes'
import { PROPORTIONNALITE_5E as TOUT } from '../src/automatismes/proportionnalite-cinquieme'
import { objectifsDeExercice } from '../src/objectifs-flash'

const TIRAGES = 80
const maths = (t: string) => [...t.matchAll(/\$([^$]*)\$/g)].map(m => m[1])
/** Tous les nombres d'un texte, dans l'ordre (12{,}5 ; 50\,000) */
const nombres = (t: string) => [...t.replace(/(\d)\\,(?=\d)/g, '$1').replace(/\{,\}/g, '.').matchAll(/\d+(?:\.\d+)?/g)].map(m => Number(m[0]))
const pour = (r: RegExp, f: (n: number[], reponse: number, q: { enonce: string; reponse: string }, id: string) => void) => {
  const l = TOUT.filter(a => r.test(a.id)); expect(l.length, String(r)).toBeGreaterThan(0)
  for (const a of l) for (let k = 0; k < TIRAGES; k++) { const x = a.generer(); f(nombres(x.enonce), nombres(x.reponse)[0], x, a.id) }
}

describe('la proportionnalité (5e)', () => {
  it('une question du manuel = un exercice, sous sa ligne du programme', () => {
    const offi: [RegExp, number, string, number][] = [
      [/^prix-/, 4, 'Proportionnalité', 1], [/^(proportion|heure)-/, 8, 'Nombres rationnels', 8],
      [/^pourcentage-(dix|vingt|trente|des-centaines)$/, 4, 'Nombres rationnels', 9],
      [/^rapport-/, 4, 'Nombres rationnels', 2],
      [/^table-incomplete-(?!puissances)/, 4, 'Nombres rationnels', 0], [/^table-incomplete-puissances-/, 4, 'Puissances', 0],
    ]
    for (const [r, n, theme, c] of offi) {
      const l = TOUT.filter(a => r.test(a.id))
      expect(l.length, String(r)).toBe(n)
      for (const a of l) expect([a.theme, a.competence, !!a.application], a.id).toEqual([theme, c, false])
    }
    const objectifs: [RegExp, number, string, number][] = [
      [/^(vitesse|echelle)-/, 9, 'Proportionnalité', 3], [/^pourcentage-(quinze|petit|dizaines|presque-tout)$/, 4, 'Proportionnalité', 1],
      [/^pourcentage-(de-filles|moyenne|represente|college)$/, 4, 'Statistiques', 1], [/^longueur-/, 4, 'Parallélogrammes', 7],
    ]
    for (const [r, n, theme, k] of objectifs) {
      const l = TOUT.filter(a => r.test(a.id))
      expect(l.length, String(r)).toBe(n)
      for (const a of l) { expect(a.theme).toBe(theme); expect(objectifsDeExercice('5e', a.id)!.ks, a.id).toEqual([k]) }
    }
    // 45 questions, dont les 4 des tables aux deux endroits
    expect(TOUT.length).toBe(49)
    expect(new Set(AUTOMATISMES_5E.map(a => a.id)).size).toBe(AUTOMATISMES_5E.length)
  })

  it('tout s’écrit en LaTeX, rien n’est fixe, jamais deux trous', () => {
    for (const a of TOUT) {
      const vus = new Set<string>()
      for (let k = 0; k < TIRAGES; k++) {
        const x = a.generer()
        vus.add(x.enonce)
        for (const m of [...maths(x.enonce), x.reponse]) expect(() => katex.renderToString(m, { throwOnError: true }), m).not.toThrow()
        expect(x.enonce + x.reponse).not.toMatch(/NaN|undefined|Infinity/)
        expect(x.enonce.split('\\ldots').length, x.enonce).toBe(x.enonce.startsWith('Compléter') || x.enonce.startsWith('Convertir') ? 2 : 1)
      }
      expect(vus.size, a.id).toBeGreaterThan(5)
    }
  }, 30000)

  it('les prix, les distances et les échelles sont justes', () => {
    pour(/^prix-/, ([n, p, m], r, x) => {
      expect(r, x.enonce).toBeCloseTo(p * m / n, 9)
      expect(m).toBeGreaterThan(n)
      expect(x.reponse).toMatch(/^\d+(\{,\}\d\d)?\\text\{ €\}$/)
    })
    pour(/^vitesse-/, ([v, h, m = 0], r, x) => { expect(r, x.enonce).toBeCloseTo(v * (h + m / 60), 9); expect(Number.isInteger(r)).toBe(true) })
    pour(/^echelle-/, ([, e, d], r, x, id) => {
      expect(r, x.enonce).toBeCloseTo(d * e / (id.endsWith('-km') ? 100000 : 100), 9)
      expect(x.reponse).toContain(id.endsWith('-km') ? '{ km}' : '{ m}')
    })
    pour(/^rapport-/, ([a, b], r, x) => expect(a * r, x.enonce).toBeCloseTo(b, 9))
  })

  it('les fractions, les pourcentages et les durées sont justes', () => {
    pour(/^proportion-/, ([n, d, t], r, x) => expect(r, x.enonce).toBeCloseTo(n * t / d, 9))
    pour(/^pourcentage-(dix|vingt|trente|des-centaines|quinze|petit|dizaines|presque-tout)$/, ([p, t], r, x) => expect(r, x.enonce).toBeCloseTo(p * t / 100, 9))
    pour(/^pourcentage-(de-filles|moyenne|represente|college)$/, (n, r, x) => {
      const [part, total] = [Math.min(...n), Math.max(...n)]
      expect(r, x.enonce).toBeCloseTo(100 * part / total, 9)
      expect(x.reponse).toMatch(/^\d+\\,\\%$/)
    })
    pour(/^heure-/, ([n, d], r, x) => { expect(r, x.enonce).toBeCloseTo(60 * n / d, 9); expect(Number.isInteger(r)).toBe(true) })
  })

  it('les tables et les conversions sont justes', () => {
    pour(/^table-/, (_, r, x) => {
      const [a, b, c] = nombres(x.enonce.replace('\\ldots', String(r)))
      expect(a * b, x.enonce).toBe(c)
    })
    const EN_MM = { mm: 1, cm: 10, m: 1000, km: 1000000 } as Record<string, number>
    pour(/^longueur-/, ([v], r, x, id) => { const [, de, vers] = id.split('-'); expect(r * EN_MM[vers] / (v * EN_MM[de]), x.enonce).toBeCloseTo(1, 9) })
  })
})
