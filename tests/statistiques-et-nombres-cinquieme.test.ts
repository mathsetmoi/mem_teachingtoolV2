// Les statistiques et les écritures d'un nombre, choisies par le professeur
// dans un manuel de 5e (src/automatismes/statistiques-et-nombres-cinquieme.ts) :
// chaque question est sous sa ligne du programme, et la réponse, recalculée
// à partir de l'énoncé, est juste.
import { describe, expect, it } from 'vitest'
import katex from 'katex'
import { AUTOMATISMES_5E } from '../src/automatismes'
import { STATISTIQUES_ET_NOMBRES_5E as TOUT } from '../src/automatismes/statistiques-et-nombres-cinquieme'
import { objectifsDeExercice } from '../src/objectifs-flash'

const TIRAGES = 80
const maths = (t: string) => [...t.matchAll(/\$([^$]*)\$/g)].map(m => m[1])
/** La valeur d'une écriture : fraction, pourcentage, somme, produit, décimal */
const valeur = (t: string): number => Number(new Function(`return ${t.replace(/\\frac\{(\d+)\}\{(\d+)\}/g, '($1/$2)').replace(/([\d{},]+)\\,\\%/g, '($1/100)').replace(/\{,\}/g, '.').replace(/\\times/g, '*').replace(/\\div/g, '/')}`)())
const pour = (r: RegExp, f: (q: { enonce: string; figure?: string; reponse: string }, id: string) => void) => {
  const l = TOUT.filter(a => r.test(a.id)); expect(l.length, String(r)).toBeGreaterThan(0)
  for (const a of l) for (let k = 0; k < TIRAGES; k++) f(a.generer(), a.id)
}

describe('les statistiques et les écritures d’un nombre (5e)', () => {
  it('une question du manuel = un exercice, sous sa ligne du programme', () => {
    const offi: [RegExp, number, string, number][] = [
      [/^formes-/, 6, 'Nombres rationnels', 10], [/^comparer-(pourcentage-fraction|decimal-pourcentage|dixiemes-decimal|fraction-pourcentage)$/, 4, 'Nombres rationnels', 10],
      [/^comparer-(denominateur-dix-fois|denominateur-triple|autour-un-demi|presque-un|fraction-entier|fraction-un|quarts-entier|fraction-entiere)$/, 8, 'Nombres rationnels', 5],
      [/^entier-plus-/, 4, 'Nombres rationnels', 6], [/^decomposer-/, 4, 'Opérations', 2], [/^decimaux-(somme|entier-moins)$/, 2, 'Opérations', 5],
    ]
    for (const [r, n, theme, c] of offi) {
      const l = TOUT.filter(a => r.test(a.id))
      expect(l.length, String(r)).toBe(n)
      for (const a of l) expect([a.theme, a.competence, !!a.application], a.id).toEqual([theme, c, false])
    }
    const objectifs: [RegExp, number, string, number][] = [
      [/^frequence-|^effectif-/, 5, 'Statistiques', 1], [/^moyenne-/, 6, 'Statistiques', 5], [/-obj$/, 8, 'Nombres rationnels', 0], [/^decimaux-(fois-entier|moitie)$/, 2, 'Opérations', 0],
    ]
    for (const [r, n, theme, k] of objectifs) {
      const l = TOUT.filter(a => r.test(a.id))
      expect(l.length, String(r)).toBe(n)
      for (const a of l) { expect(a.theme).toBe(theme); expect(objectifsDeExercice('5e', a.id)!.ks, a.id).toEqual([k]) }
    }
    // 41 questions, dont 8 aux deux endroits
    expect(TOUT.length).toBe(49)
    expect(new Set(AUTOMATISMES_5E.map(a => a.id)).size).toBe(AUTOMATISMES_5E.length)
  })

  it('tout s’écrit en LaTeX, et rien n’est fixe', () => {
    for (const a of TOUT) {
      const vus = new Set<string>()
      for (let k = 0; k < TIRAGES; k++) {
        const x = a.generer()
        vus.add(x.enonce + (x.figure ?? ''))
        for (const m of [...maths(x.enonce), x.reponse]) expect(() => katex.renderToString(m, { throwOnError: true }), m).not.toThrow()
        expect(x.enonce + (x.figure ?? '') + x.reponse).not.toMatch(/NaN|undefined|Infinity/)
      }
      expect(vus.size, a.id).toBeGreaterThan(5)
    }
  }, 30000)

  it('les fréquences tombent juste', () => {
    pour(/^frequence-/, (x, id) => {
      const [total, n] = maths(x.enonce).map(Number), f = valeur(x.reponse)
      expect(x.reponse).toMatch(/^\d+\\,\\%$/)
      expect(f, x.enonce).toBeCloseTo((id === 'frequence-classe' ? n : total - n) / total, 9)
    })
  })

  it('les moyennes sont entières', () => {
    pour(/^moyenne-/, x => {
      const t = maths(x.enonce).map(valeur)
      expect(Number.isInteger(valeur(x.reponse)), x.enonce).toBe(true)
      expect(valeur(x.reponse), x.enonce).toBeCloseTo(t.reduce((s, v) => s + v, 0) / t.length, 9)
    })
  })

  it('l’effectif manquant se trouve dans sa ligne ou dans sa colonne', () => {
    pour(/^effectif-/, x => {
      // Les cases du dessin, ligne par ligne, sans les en-têtes (4 colonnes, puis le nom de chaque ligne)
      const textes = [...x.figure!.matchAll(/>([^<>]+)<\/text>/g)].map(m => m[1]), cases = [0, 1, 2].map(k => textes.slice(5 + 5 * k, 9 + 5 * k))
      const i = cases.findIndex(l => l.includes('?')), j = cases[i].indexOf('?')
      expect(textes.slice(0, 5)).toEqual(['C', 'D', 'E', 'Total', 'A'])
      expect(cases.flat().filter(c => c === '…').length).toBe(2)
      const colonne = cases.map(l => l[j]), sansTrou = (l: string[]) => l.filter(c => !/^\d+$/.test(c)).length === 1
      const rang = sansTrou(cases[i]) ? cases[i] : colonne
      expect(sansTrou(rang), x.enonce).toBe(true)
      const complet = rang.map(c => /^\d+$/.test(c) ? Number(c) : Number(x.reponse)), total = complet.pop()!
      expect(complet.reduce((s, v) => s + v, 0), x.enonce).toBe(total)
    })
  })

  it('les écritures d’un nombre sont égales, et les comparaisons sont justes', () => {
    const caches = new Set<string>()
    pour(/^formes-/, (x, id) => {
      // Un seul trou ; une fois rempli, toutes les écritures sont égales
      const [e] = maths(x.enonce)
      expect(e.split('\\ldots').length, x.enonce).toBe(2)
      const v = e.replace('\\ldots', x.reponse.replace('\\,\\%', '')).split(' = ').map(valeur)
      expect(v.length).toBeGreaterThan(1)
      for (const y of v) expect(y, x.enonce).toBeCloseTo(v[0], 9)
      caches.add(`${id} ${e.includes('\\frac{\\ldots') ? 'numérateur' : e.includes('}{\\ldots') ? 'dénominateur' : 'pourcentage'}`)
    })
    // Le trou change de place : trois places pour cinq questions, une seule pour « 0,3 = … % »
    expect(caches.size).toBe(16)
    pour(/^comparer-/, (x, id) => {
      const [a, b] = maths(x.enonce).map(valeur), signe = / ([<>=]) /.exec(x.reponse)![1]
      expect(signe, x.enonce).toBe(Math.abs(a - b) < 1e-9 ? '=' : a < b ? '<' : '>')
      expect(signe === '=', x.enonce).toBe(id.startsWith('comparer-fraction-entiere'))
    })
    pour(/^entier-plus-/, x => {
      expect(x.enonce).toMatch(/^Écrire .* sous la forme d'un entier et d'une fraction inférieure à 1\.$/)
      for (const t of x.reponse.split(' = ')) expect(valeur(t), x.enonce).toBeCloseTo(valeur(maths(x.enonce)[0].split(' = ')[0]), 9)
      const [, n, d] = /\\frac\{(\d+)\}\{(\d+)\}/.exec(x.reponse)!
      expect(Number(n)).toBeLessThan(Number(d))
    })
  })

  it('décomposer : un seul trou ; les calculs sont justes', () => {
    pour(/^decomposer-/, x => {
      const [n, produit] = maths(x.enonce)[0].split(' = ')
      expect(produit.split('\\ldots').length).toBe(2)
      expect(valeur(produit.replace('\\ldots', x.reponse)), x.enonce).toBe(Number(n))
      expect(Number(x.reponse)).toBeGreaterThan(1)
    })
    pour(/^decimaux-/, x => expect(valeur(x.reponse), x.enonce).toBeCloseTo(valeur(maths(x.enonce)[0]), 9))
  })
})
