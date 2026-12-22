// Les expressions de 5e choisies par le professeur dans un manuel
// (src/automatismes/expressions-cinquieme.ts) : chacune est sous ses
// objectifs, son résultat est juste et ses nombres changent.
import { describe, expect, it } from 'vitest'
import { AUTOMATISMES_5E } from '../src/automatismes'
import { EXPRESSIONS_5E } from '../src/automatismes/expressions-cinquieme'
import { automatismesChoisis, REGLAGES_PAR_DEFAUT } from '../src/flash'
import { PROGRAMME_CYCLE4 } from '../src/programme-cycle4'

/** La valeur d'un calcul écrit en LaTeX (seulement des nombres, + − × ÷ et des parenthèses) */
const valeur = (t: string): number => {
  const js = t.replace(/\{,\}/g, '.').replace(/\\,/g, '').replace(/\\times/g, '*').replace(/\\div/g, '/')
  expect(js).toMatch(/^[\d.+\-*/() ]+$/)
  return new Function(`return ${js}`)() as number
}
const sous = (debut: string) => {
  const k = PROGRAMME_CYCLE4['5e'][0].domaines[0].objectifs.findIndex(o => o.texte.startsWith(debut))
  return automatismesChoisis({ ...REGLAGES_PAR_DEFAUT, themes: ['5e/obj:Opérations'], competences: [`5e/obj:Opérations/${k}`] }).map(a => a.id)
}
const ids = (prefixe: RegExp) => EXPRESSIONS_5E.map(a => a.id).filter(i => prefixe.test(i))

describe('les expressions de 5e', () => {
  it('chaque question est sous son objectif ; les enchaînements sont sous deux', () => {
    expect(sous('Nommer un calcul')).toEqual(ids(/^nature-/))
    expect(sous('Enchainer des opérations')).toEqual(ids(/^((sans|avec)-parentheses|parentheses-ou-non)-/))
    expect(sous('Connaitre et utiliser les priorités')).toEqual(expect.arrayContaining(['priorites', ...ids(/^((sans|avec)-parentheses|parentheses-ou-non)-/)]))
    expect(sous('Traduire un problème')).toEqual(expect.arrayContaining(['programme-calcul', ...ids(/^succession-/)]))
    expect(sous('Connaitre et utiliser la distributivité')).toEqual(expect.arrayContaining(['distributivite-numerique', ...ids(/^distributivite-/)]))
    expect([/^nature-/, /parentheses-/, /^succession-/, /^distributivite-/].map(r => ids(r).length)).toEqual([4, 20, 2, 12])
    expect(new Set(AUTOMATISMES_5E.map(a => a.id)).size).toBe(AUTOMATISMES_5E.length)
  })

  it('le résultat est juste, jamais négatif, et les nombres changent', () => {
    for (const a of EXPRESSIONS_5E) {
      const vus = new Set<string>()
      for (let k = 0; k < 80; k++) {
        const q = a.generer(), maths = /\$(.*)\$/.exec(q.enonce)![1]
        vus.add(q.enonce)
        if (a.id.startsWith('nature-')) { expect(valeur(maths)).toBeGreaterThan(0); continue }
        if (a.id.startsWith('succession-')) {
          const [calcul, resultat] = q.reponse.split(' = ')
          expect(valeur(calcul)).toBe(Number(resultat))
          // Les étapes, suivies une à une, mènent au même résultat
          const [, x, ...ops] = /^(\d+) \\xrightarrow\{(.*?)\} \\ldots \\xrightarrow\{(.*?)\} \\ldots$/.exec(maths)!
          expect(ops.reduce((v, o) => valeur(`${v} ${o}`), Number(x))).toBe(Number(resultat))
          continue
        }
        expect(valeur(q.reponse), q.enonce).toBeCloseTo(valeur(maths), 9)
        expect(valeur(q.reponse), q.enonce).toBeGreaterThan(0)
      }
      expect(vus.size, a.id).toBeGreaterThan(5)
    }
  })

  it('la nature est celle de la dernière opération', () => {
    const attendu: Record<string, string> = { 'nature-somme': '§une somme', 'nature-produit-somme': '§un produit', 'nature-difference': '§une différence', 'nature-produit-difference': '§un produit' }
    for (const [id, r] of Object.entries(attendu)) expect(EXPRESSIONS_5E.find(a => a.id === id)!.generer().reponse).toBe(r)
  })
})
