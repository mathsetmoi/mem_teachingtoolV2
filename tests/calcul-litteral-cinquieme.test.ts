// Le calcul littéral de 5e choisi par le professeur dans un manuel
// (src/automatismes/calcul-litteral-cinquieme.ts) : chaque question est sous
// sa ligne du programme, sa réponse est juste et ses nombres changent.
import { describe, expect, it } from 'vitest'
import katex from 'katex'
import { AUTOMATISMES_5E } from '../src/automatismes'
import { CALCUL_LITTERAL_5E } from '../src/automatismes/calcul-litteral-cinquieme'
import { objectifsDeExercice } from '../src/objectifs-flash'

const TIRAGES = 80
const autos = (prefixe: string) => CALCUL_LITTERAL_5E.filter(a => a.id.startsWith(prefixe))
/** La valeur d'une expression en LaTeX quand ses lettres valent `lettres` */
function valeur(latex: string, lettres: Record<string, number> = {}): number {
  const js = latex.replace(/\{,\}/g, '.').replace(/\\,/g, '').replace(/\\times/g, '*').replace(/\\frac\{(\d+)\}\{(\d+)\}/g, '($1/$2)').replace(/\^/g, '**')
    // Le signe × sous-entendu : 3x, 2(x + 1), x(x + 1), )(
    .replace(/([\d)a-z])\s*(?=[a-z(])/g, '$1*').replace(/[a-z]/g, l => `(${lettres[l]})`)
  expect(js).toMatch(/^[\d.+\-*/() ]+$/)
  return new Function(`return ${js}`)() as number
}
const maths = (t: string) => [...t.matchAll(/\$([^$]*)\$/g)].map(m => m[1])
/** « x = 8 » */
const affectations = (t: string[]) => Object.fromEntries(t.map(x => x.split(' = ')).map(([l, v]) => [l, valeur(v)]))

describe('le calcul littéral de 5e', () => {
  it('une question du manuel = un exercice, sous sa ligne du programme', () => {
    const attendu: [string, number, string, number][] = [
      ['tester-', 4, 'Calcul littéral et algébrique', 2], ['developper-', 8, 'Calcul littéral et algébrique', 4], ['reduire-', 5, 'Calcul littéral et algébrique', 5],
      ['resoudre-', 8, 'Calcul littéral et algébrique', 11], ['formule-', 4, 'Calcul littéral et algébrique', 0], ['tableur-', 2, 'Calcul littéral et algébrique', 8],
      ['substituer-', 4, 'Calcul littéral et algébrique', 1], ['substituer-', 4, 'Puissances', 5],
    ]
    for (const [prefixe, n, theme, k] of attendu) {
      const liste = autos(prefixe).filter(a => a.theme === theme)
      expect(liste.length, prefixe).toBe(n)
      for (const a of liste) expect(objectifsDeExercice('5e', a.id)!.ks, a.id).toEqual([k])
    }
    const quotients = CALCUL_LITTERAL_5E.filter(a => a.theme === 'Nombres rationnels' && a.competence === 2 && !a.application)
    expect(quotients.length).toBe(8)
    expect(CALCUL_LITTERAL_5E.length).toBe(47)
    expect(new Set(AUTOMATISMES_5E.map(a => a.id)).size).toBe(AUTOMATISMES_5E.length)
  })

  it('tout s’écrit en LaTeX, et rien n’est fixe', () => {
    for (const a of CALCUL_LITTERAL_5E) {
      const vus = new Set<string>()
      for (let k = 0; k < TIRAGES; k++) {
        const q = a.generer()
        vus.add(q.enonce)
        for (const m of [...maths(q.enonce), ...(q.reponse.startsWith('§') ? maths(q.reponse) : [q.reponse])]) expect(() => katex.renderToString(m, { throwOnError: true }), m).not.toThrow()
        // Ni « 1x », ni « + 0 », ni signe en double
        expect(q.enonce + q.reponse).not.toMatch(/NaN|undefined|(^|[^\d}])1[a-z](?![a-z])|[+-] 0(?!\{)|[+-] -/)
      }
      expect(vus.size, a.id).toBeGreaterThan(4)
    }
  })

  it('substituer : le résultat est juste et positif', () => {
    for (const a of autos('substituer-')) for (let k = 0; k < TIRAGES; k++) {
      const q = a.generer(), [expression, ...valeurs] = maths(q.enonce), v = valeur(expression, affectations(valeurs))
      expect(valeur(q.reponse), q.enonce).toBeCloseTo(v, 9)
      expect(v).toBeGreaterThan(0)
    }
  })

  it('tester une égalité : les deux cas sortent, et le verdict est le bon', () => {
    for (const a of autos('tester-')) {
      const verdicts = new Set<string>()
      for (let k = 0; k < TIRAGES; k++) {
        const q = a.generer(), [egalite, affecte] = maths(q.enonce), l = affectations([affecte])
        expect(q.enonce).toMatch(/^Tester l'égalité \$.*\$ pour \$.*\$\.$/)
        const [g, d] = egalite.split(' = ').map(m => valeur(m, l)), verdict = /est (vraie|fausse)$/.exec(q.reponse)![1]
        expect(verdict, q.enonce).toBe(Math.abs(g - d) < 1e-9 ? 'vraie' : 'fausse')
        // Chaque calcul écrit dans la réponse est juste, et c'est celui d'un membre
        maths(q.reponse).forEach((c, i) => { const [calcul, r] = c.split(' = '); expect(valeur(calcul)).toBeCloseTo(valeur(r), 9); expect(valeur(r)).toBeCloseTo([g, d][i], 9) })
        verdicts.add(verdict)
      }
      expect(verdicts.size, a.id).toBe(2)
    }
  })

  it('développer et réduire : les deux écritures sont égales pour toute valeur', () => {
    for (const a of [...autos('developper-'), ...autos('reduire-')]) for (let k = 0; k < TIRAGES; k++) {
      const q = a.generer(), [e] = maths(q.enonce), lettre = /[a-z]/.exec(e.replace(/\\times/g, ''))![0]
      for (const v of [3, 7.5, 11]) expect(valeur(q.reponse, { [lettre]: v }), `${q.enonce} ${q.reponse}`).toBeCloseTo(valeur(e, { [lettre]: v }), 6)
      expect(q.reponse).not.toContain('(')
    }
  })

  it('résoudre : la solution vérifie l’équation', () => {
    for (const a of autos('resoudre-')) for (let k = 0; k < TIRAGES; k++) {
      const q = a.generer(), [g, d] = maths(q.enonce)[0].split(' = ').map(m => valeur(m, affectations([q.reponse])))
      expect(g, q.enonce).toBeCloseTo(d, 9)
    }
  })

  it('le nombre quotient : la réponse complète l’égalité, et la fraction est simplifiée', () => {
    for (const a of CALCUL_LITTERAL_5E.filter(x => x.theme === 'Nombres rationnels')) for (let k = 0; k < TIRAGES; k++) {
      const q = a.generer(), [g, d] = maths(q.enonce)[0].split(' = ')
      for (const ecriture of q.reponse.split(' = ')) expect(valeur(g.replace(/\\frac\{\\ldots\}\{\\ldots\}|\\ldots/, `(${ecriture})`)), q.enonce).toBeCloseTo(Number(d), 9)
    }
  })

  it('la formule de tableur correspond à l’expression de la ligne 2', () => {
    for (const a of autos('tableur-')) for (let k = 0; k < TIRAGES; k++) {
      const q = a.generer(), expression = /\\hline 2 & (.*?) &/.exec(q.enonce)![1], f = /^\\texttt\{=(.*)\}$/.exec(q.reponse)![1]
      expect(new Function(`return ${f.replace('B1', '7')}`)()).toBe(valeur(expression, { x: 7 }))
    }
  })

  it('les formules : les deux écritures de la réponse sont égales', () => {
    for (let k = 0; k < TIRAGES; k++) {
      const q = CALCUL_LITTERAL_5E.find(a => a.id === 'formule-somme-consecutifs')!.generer(), n = maths(q.enonce)[0]
      const [g, d] = q.reponse.split(' = ').map(m => valeur(m, { [n]: 12 }))
      expect(g).toBe(d)
      expect(g).toBe(q.enonce.includes('juste avant') ? 23 : 25)
      const p = CALCUL_LITTERAL_5E.find(a => a.id === 'formule-produit-consecutifs')!.generer()
      expect(valeur(p.reponse, { [maths(p.enonce)[0]]: 12 })).toBe(p.enonce.includes('juste avant') ? 132 : 156)
    }
  })
})
