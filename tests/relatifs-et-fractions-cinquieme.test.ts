// Les relatifs et les fractions simples de 5e choisis par le professeur dans
// un manuel (src/automatismes/relatifs-et-fractions-cinquieme.ts) : chaque
// question est sous sa ligne, sa réponse est juste et ses nombres changent.
import { describe, expect, it } from 'vitest'
import katex from 'katex'
import { AUTOMATISMES_5E } from '../src/automatismes'
import { RELATIFS_ET_FRACTIONS_5E } from '../src/automatismes/relatifs-et-fractions-cinquieme'
import { texteEnLatex } from '../src/flash'
import { objectifsDeExercice } from '../src/objectifs-flash'

const TIRAGES = 80
const valeur = (latex: string) => {
  const js = latex.replace(/\{,\}/g, '.').replace(/\\,/g, '').replace(/\\times/g, '*').replace(/\\frac\{(\d+)\}\{(\d+)\}/g, '($1/$2)').replace(/\^/g, '**')
  expect(js).toMatch(/^[\d.+\-*/() ]+$/)
  return new Function(`return ${js}`)() as number
}
const maths = (t: string) => [...t.matchAll(/\$([^$]*)\$/g)].map(m => m[1])
const sous = (theme: string, k: number, application: boolean) => RELATIFS_ET_FRACTIONS_5E.filter(a => a.theme === theme
  && (application ? !!a.application && objectifsDeExercice('5e', a.id)!.ks.join() === String(k) : !a.application && a.competence === k))

describe('les relatifs et les fractions simples de 5e', () => {
  it('une question du manuel = un exercice, sous sa ligne du programme', () => {
    const attendu: [string, number, boolean, number][] = [
      ['Nombres relatifs', 5, true, 4], ['Nombres relatifs', 8, true, 10], ['Nombres relatifs', 6, true, 4], ['Nombres relatifs', 11, true, 4], ['Nombres relatifs', 1, false, 4],
      ['Nombres rationnels', 1, false, 6], ['Nombres rationnels', 5, false, 4], ['Nombres rationnels', 0, true, 4], ['Nombres rationnels', 4, false, 4],
      ['Nombres rationnels', 8, false, 4], ['Nombres rationnels', 2, false, 4], ['Puissances', 1, true, 3], ['Puissances', 4, true, 1],
    ]
    for (const [theme, k, application, n] of attendu) expect(sous(theme, k, application).length, `${theme} ${k}`).toBe(n)
    // 52 questions, dont les 4 comparaisons de fractions en deux exemplaires
    expect(RELATIFS_ET_FRACTIONS_5E.length).toBe(56)
    expect(new Set(AUTOMATISMES_5E.map(a => a.id)).size).toBe(AUTOMATISMES_5E.length)
  })

  it('tout s’écrit en LaTeX, et rien n’est fixe', () => {
    for (const a of RELATIFS_ET_FRACTIONS_5E) {
      const vus = new Set<string>()
      for (let k = 0; k < TIRAGES; k++) {
        const q = a.generer()
        vus.add(q.enonce)
        for (const m of [...maths(q.enonce), q.reponse]) expect(() => katex.renderToString(m, { throwOnError: true }), m).not.toThrow()
        expect(q.enonce + q.reponse).not.toMatch(/NaN|undefined|[+-] -|--/)
      }
      expect(vus.size, a.id).toBeGreaterThan(2)
    }
  })

  it('« c’est 2 de moins que » : on cherche un des deux nombres, au début ou à la fin', () => {
    for (const a of sous('Nombres relatifs', 5, true)) {
      const places = new Set<string>()
      for (let k = 0; k < TIRAGES; k++) {
        const q = a.generer(), [x, ecart, y] = maths(q.enonce)
        places.add(x === '\\ldots' ? 'début' : 'fin')
        const [g, d] = [x, y].map(t => valeur(t === '\\ldots' ? q.reponse : t))
        expect([x, y].filter(t => t === '\\ldots').length).toBe(1)
        expect(g, q.enonce).toBeCloseTo(q.enonce.includes('de moins') ? d - valeur(ecart) : d + valeur(ecart), 9)
        expect(valeur(ecart)).toBeGreaterThan(0)
      }
      expect(places.size, a.id).toBe(2)
    }
  })

  it('les calculs et les égalités à compléter sont justes', () => {
    for (const a of RELATIFS_ET_FRACTIONS_5E) for (let k = 0; k < TIRAGES; k++) {
      const q = a.generer(), [m] = maths(q.enonce)
      if (q.enonce.startsWith('Calculer :')) expect(valeur(q.reponse), q.enonce).toBeCloseTo(valeur(m), 9)
      else if (q.enonce.startsWith('Donner')) expect(valeur(q.reponse), q.enonce).toBeCloseTo(valeur(m), 9)
      else if (/ de \$/.test(q.enonce) && q.enonce.startsWith('Calculer')) expect(valeur(q.reponse), q.enonce).toBeCloseTo(valeur(m) * Number(maths(q.enonce)[1]), 9)
      else if (q.enonce.startsWith('Comparer')) {
        expect(q.enonce).toMatch(/^Comparer les fractions \$.*\$ et \$.*\$\.$/)
        const [, g, signe, d] = /^(\S+) ([<>=]) (\S+)$/.exec(q.reponse)!, ecart = valeur(g) - valeur(d)
        expect([g, d]).toEqual(maths(q.enonce))
        expect(signe).toBe(ecart < 0 ? '<' : ecart > 0 ? '>' : '=')
        expect(ecart, q.enonce).not.toBe(0)
      } else if (q.enonce.startsWith('Compléter : $') && maths(q.enonce).length === 1) {
        for (const r of q.reponse.split(' = ')) {
          // La réponse entre parenthèses, sauf dans une fraction
          const [g, d] = m.replace('\\ldots', m.includes('\\frac') ? r : `(${r})`).split(' = ').map(valeur)
          expect(g, q.enonce).toBeCloseTo(d, 9)
        }
      } else expect(q.enonce).toContain('c\'est')
    }
  })

  it('à l’écran, le signe moins qui suit le texte reste collé à son nombre', () => {
    expect(texteEnLatex('Calculer : $-18 + 50$')).toBe('\\text{Calculer : }{-18 + 50}')
    expect(texteEnLatex('Calculer : $42 - 50$')).toBe('\\text{Calculer : }42 - 50')
  })
})
