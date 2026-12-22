// Les calculs de base choisis par le professeur dans un manuel
// (src/automatismes/calculs-de-base.ts) : chacun est rangé dans sa ligne du
// programme, son résultat est juste et ses nombres changent.
import { describe, expect, it } from 'vitest'
import { AUTOMATISMES_4E, AUTOMATISMES_5E } from '../src/automatismes'
import { CALCULS_DE_BASE_5E } from '../src/automatismes/calculs-de-base'

const lire = (t: string) => Number(t.replace('{,}', '.').replace('\\,', ''))
const ligne = (autos: typeof AUTOMATISMES_5E, theme: string, competence: number) =>
  autos.filter(a => a.theme === theme && a.competence === competence).map(a => a.id)

describe('les calculs de base', () => {
  it('chaque question est dans sa ligne du programme', () => {
    for (const [theme, p] of [['Nombres rationnels', 'table-rationnels'], ['Puissances', 'table-puissances']])
      expect(ligne(AUTOMATISMES_5E, theme, 0)).toEqual(expect.arrayContaining([4, 5, 8, 2, 9, 6].map(a => `${p}-${a}`)))
    expect(ligne(AUTOMATISMES_5E, 'Opérations', 4)).toEqual(expect.arrayContaining(['entier-divise-100', 'dixiemes-fois-100', 'dixiemes-divise-1000', 'centiemes-fois-10', 'dixiemes-divise-10', 'milliemes-fois-1000', 'deux-decimales-fois-100', 'deux-decimales-divise-10', 'centaines-divise-100', 'deux-decimales-fois-10']))
    expect(ligne(AUTOMATISMES_5E, 'Opérations', 3)).toEqual(expect.arrayContaining(['produit-dixiemes-entier', 'produit-entier-centiemes', 'produit-dizaines-centiemes', 'produit-dixiemes-dixiemes']))
    expect(ligne(AUTOMATISMES_4E, 'Opérations sur les nombres relatifs', 5)).toEqual(expect.arrayContaining(['4e-addition-repetee-entiers', '4e-produit-en-addition', '4e-addition-repetee-fractions']))
  })

  it('aucun identifiant en double', () => {
    for (const autos of [AUTOMATISMES_5E, AUTOMATISMES_4E]) expect(new Set(autos.map(a => a.id)).size).toBe(autos.length)
  })

  it('en 5e, le résultat écrit est le bon, et les nombres changent', () => {
    expect(CALCULS_DE_BASE_5E.length).toBe(40)
    for (const a of CALCULS_DE_BASE_5E.filter(x => !x.id.startsWith('completer-'))) {
      const vus = new Set<string>()
      for (let k = 0; k < 60; k++) {
        const q = a.generer()
        const m = /^Calculer : \$(\S+) \\(times|div) (\S+)\$$/.exec(q.enonce)
        expect(m, q.enonce).not.toBeNull()
        const x = lire(m![1]), y = lire(m![3])
        expect(lire(q.reponse), q.enonce).toBeCloseTo(m![2] === 'times' ? x * y : x / y, 9)
        vus.add(q.enonce)
      }
      expect(vus.size, a.id).toBeGreaterThan(3)
    }
  })

  it('les égalités à compléter : le nombre trouvé les rend justes, et il change', () => {
    const autos = CALCULS_DE_BASE_5E.filter(a => a.id.startsWith('completer-'))
    expect(autos.length).toBe(6)
    const valeur = (c: string) => { const [x, signe, y] = c.split(' '); return y === undefined ? lire(x) : signe === '\\times' ? lire(x) * lire(y) : lire(x) / lire(y) }
    for (const a of autos) {
      const reponses = new Set<string>()
      for (let k = 0; k < 80; k++) {
        const q = a.generer(), [g, d] = /^Compléter : \$(.*)\$$/.exec(q.enonce)![1].replace('\\ldots', q.reponse).split(' = ').map(valeur)
        expect(g, q.enonce).toBeCloseTo(d, 9)
        reponses.add(q.reponse)
      }
      expect(reponses.size, a.id).toBeGreaterThan(2)
    }
  })

  it('en 4e, le nombre de termes et le terme se retrouvent dans la réponse', () => {
    const q = (id: string) => AUTOMATISMES_4E.find(a => a.id === id)!.generer()
    for (let k = 0; k < 60; k++) {
      const a = q('4e-addition-repetee-entiers'), termes = a.enonce.match(/\d+/g)!
      expect(a.reponse).toBe(`${termes.length} \\times ${termes[0]}`)
      const b = q('4e-produit-en-addition'), [, n, d] = /\$(\d) \\times \\frac\{1\}\{(\d)\}/.exec(b.enonce)!
      expect(b.enonce.match(/\\ldots/g)!.length).toBe(Number(n) + 1)
      expect(b.reponse.split(' + ').length).toBe(Number(n))
      expect(b.reponse.endsWith(`\\frac{${n}}{${d}}`)).toBe(true)
      const c = q('4e-addition-repetee-fractions'), f = c.enonce.match(/\\frac\{1\}\{\d\}/g)!
      expect(c.reponse.startsWith(`${f.length} \\times ${f[0]} = `)).toBe(true)
    }
  })
})
