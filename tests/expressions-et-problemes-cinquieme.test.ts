// Expressions, formules et problèmes de 5e, choisis par le professeur dans un
// manuel (src/automatismes/expressions-et-problemes-cinquieme.ts) : chaque
// question est sous sa ligne du programme, n'a qu'un trou (deux pour encadrer), et la réponse,
// recalculée à partir de l'énoncé, est juste et unique.
import { describe, expect, it } from 'vitest'
import katex from 'katex'
import { AUTOMATISMES_5E } from '../src/automatismes'
import { EXPRESSIONS_ET_PROBLEMES_5E as TOUT } from '../src/automatismes/expressions-et-problemes-cinquieme'
import { objectifsDeExercice } from '../src/objectifs-flash'

const TIRAGES = 80
const maths = (t: string) => [...t.matchAll(/\$([^$]*)\$/g)].map(m => m[1])
const propre = (t: string) => t.replace(/(\d)\\,(?=\d)/g, '$1').replace(/\{,\}/g, '.')
const nombres = (t: string) => [...propre(t).matchAll(/\d+(?:\.\d+)?/g)].map(m => Number(m[0]))
const pour = (r: RegExp, f: (n: number[], reponse: number, q: { enonce: string; reponse: string; figure?: string }, id: string) => void) => {
  const l = TOUT.filter(a => r.test(a.id)); expect(l.length, String(r)).toBeGreaterThan(0)
  for (const a of l) for (let k = 0; k < TIRAGES; k++) { const x = a.generer(); f(nombres(x.enonce), nombres(x.reponse)[0], x, a.id) }
}
/** La valeur d'un entier ou d'une fraction écrits en LaTeX */
const valeur = (t: string) => { const n = nombres(t); return t.includes('frac') ? n[0] / n[1] : n[0] }

describe('expressions, formules et problèmes (5e)', () => {
  it('une question du manuel = un exercice, sous sa ligne du programme', () => {
    const lignes: [RegExp, number, string, number, boolean][] = [
      [/^valeur-(?!fois)/, 3, 'Calcul littéral et algébrique', 1, true], [/^valeur-fois-carre$/, 1, 'Puissances', 5, true],
      [/^perimetre-/, 2, 'Calcul littéral et algébrique', 0, true], [/^tableur-/, 4, 'Calcul littéral et algébrique', 8, true],
      [/^partage-/, 2, 'Opérations', 0, true], [/^(groupe|mot|liste|multiple)-/, 5, 'Opérations', 8, true],
      [/^encadrer-/, 4, 'Nombres rationnels', 0, true], [/^fractions-(?!(somme|difference)-(petits|grands))/, 4, 'Nombres rationnels', 7, false],
      [/^fractions-(somme|difference)-(petits|grands)/, 4, 'Nombres rationnels', 1, true],
    ]
    for (const [r, n, theme, k, objectif] of lignes) {
      const l = TOUT.filter(a => r.test(a.id))
      expect(l.length, String(r)).toBe(n)
      for (const a of l) {
        expect([a.theme, !!a.application], a.id).toEqual([theme, objectif])
        if (objectif) expect(objectifsDeExercice('5e', a.id)!.ks, a.id).toEqual([k]); else expect(a.competence, a.id).toBe(k)
      }
    }
    // 28 questions, dont une (le partage) en fait deux
    expect(TOUT.length).toBe(29)
    expect(new Set(AUTOMATISMES_5E.map(a => a.id)).size).toBe(AUTOMATISMES_5E.length)
  })

  it('tout s’écrit en LaTeX, rien n’est fixe, un seul trou, deux pour encadrer', () => {
    for (const a of TOUT) {
      const vus = new Set<string>()
      for (let k = 0; k < TIRAGES; k++) {
        const x = a.generer()
        vus.add(x.enonce + (x.figure ?? ''))
        for (const m of [...maths(x.enonce), ...(x.reponse.startsWith('§') ? [] : [x.reponse])]) expect(() => katex.renderToString(m, { throwOnError: true }), m).not.toThrow()
        expect(x.enonce + x.reponse + x.figure).not.toMatch(/NaN|Infinity/)
        expect(x.enonce.split('\\ldots').length, x.enonce).toBe(a.id.startsWith('encadrer-') ? 3 : x.enonce.startsWith('Compléter') ? 2 : 1)
      }
      expect(vus.size, a.id).toBeGreaterThan(5)
    }
  }, 30000)

  it('les expressions, les périmètres et les formules sont justes', () => {
    pour(/^valeur-/, (_, r, x) => {
      const [e, v] = maths(x.enonce), n = nombres(v)[0]
      const js = propre(e).replace(/\\times/g, '*').replace(/(\d)([a-z])/g, '$1*$2').replace(/\^2/g, '**2').replace(/[a-z]/g, String(n))
      expect(r, x.enonce).toBeCloseTo(Function(`return ${js}`)() as number, 9)
    })
    pour(/^perimetre-/, (_, coef, x, id) => {
      const textes = [...x.figure!.matchAll(/>(\d+(?:,\d+)?)</g)].map(m => Number(m[1].replace(',', '.')))
      const reste = nombres(x.reponse)[1]
      if (id === 'perimetre-carre-et-triangle') { expect(textes.length).toBe(1); expect([coef, reste]).toEqual([2, 3 * textes[0]]) }
      else { expect(textes.length).toBe(2); expect([coef, reste]).toEqual([3, 2 * textes[0] + textes[1]]) }
    })
    pour(/^tableur-/, (_, __, x) => {
      const [haut, bas] = [...propre(x.enonce).matchAll(/hline [12] & ([^\\]*)/g)].map(m => m[1].split('&').map(Number))
      const formule = x.reponse.match(/=([^}]*)\}/)![1]
      expect(haut.length).toBe(4)
      haut.forEach((v, i) => expect(Function(`return ${formule.replace(/A1/g, String(v))}`)() as number, x.enonce).toBeCloseTo(bas[i], 9))
    })
  })

  it('les partages, les rangements et les diviseurs sont justes, avec une seule réponse', () => {
    const MOTS = ['deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit']
    pour(/^partage-/, ([total], r, x, id) => {
      const n = MOTS.indexOf(x.enonce.match(/et (\S+) camarades/)![1]) + 3
      expect(r, x.enonce).toBe(id === 'partage-part' ? Math.floor(total / n) : total % n)
      expect(r).toBeGreaterThan(0)
    })
    pour(/^groupe-/, ([max, a, b], r, x) => {
      const possibles = Array.from({ length: max - 1 }, (_, i) => i + 1).filter(n => n % a === 0 && n % b === 0)
      expect(possibles, x.enonce).toEqual([r])
    })
    pour(/^mot-/, ([a, b], _, x, id) => { expect(id === 'mot-multiple' ? a % b : b % a, x.enonce).toBe(0); expect(a).not.toBe(b) })
    pour(/^(liste|multiple)-/, ([n, ...l], r, x) => {
      expect([...l, r].sort((a, b) => a - b), x.enonce).toEqual(Array.from({ length: n }, (_, i) => i + 1).filter(d => n % d === 0))
    })
  })

  it('les encadrements et les calculs de fractions sont justes', () => {
    pour(/^encadrer-/, ([n, d], _, x) => {
      const [gauche, , , droite] = nombres(x.reponse)
      expect(droite, x.enonce).toBe(gauche + 1)
      expect(n).toBeGreaterThan(gauche * d); expect(n).toBeLessThan(droite * d)
    })
    pour(/^fractions-/, (_, __, x) => {
      const [g, d] = maths(x.enonce)[0].split(/ [+-] /).map(valeur), r = valeur(x.reponse)
      expect(r, x.enonce).toBeCloseTo(maths(x.enonce)[0].includes(' + ') ? g + d : g - d, 9)
      expect(r).toBeGreaterThan(0)
    })
  })
})
