// Les fractions et les diviseurs de 5e choisis par le professeur dans un
// manuel (src/automatismes/fractions-et-diviseurs-cinquieme.ts) : chaque
// question est dans sa ligne, son résultat est juste et ses nombres changent.
import { describe, expect, it } from 'vitest'
import { AUTOMATISMES_5E } from '../src/automatismes'
import { FRACTIONS_ET_DIVISEURS_5E } from '../src/automatismes/fractions-et-diviseurs-cinquieme'
import { automatismesChoisis, REGLAGES_PAR_DEFAUT } from '../src/flash'
import { PROGRAMME_AUTOMATISMES } from '../src/programme-automatismes'

const ids = (prefixe: RegExp) => FRACTIONS_ET_DIVISEURS_5E.map(a => a.id).filter(i => prefixe.test(i))
/** Les exercices d'une ligne du programme, cherchée par le début de sa phrase */
const ligne = (cle: string, debut: string) => {
  const d = PROGRAMME_AUTOMATISMES['5e'].flatMap(t => t.domaines).find(x => x.cle === cle)!
  const k = d.competences.findIndex(c => c.startsWith(debut))
  expect(k, debut).toBeGreaterThanOrEqual(0)
  return automatismesChoisis({ ...REGLAGES_PAR_DEFAUT, themes: [`5e/${cle}`], competences: [`5e/${cle}/${k}`] }).map(a => a.id)
}
/** La valeur d'un calcul en LaTeX, avec des fractions */
const valeur = (t: string): number => {
  const js = t.replace(/\\frac\{(\d+)\}\{(\d+)\}/g, '($1/$2)').replace(/\{,\}/g, '.').replace(/\\,/g, '').replace(/\\times/g, '*').replace(/\\div/g, '/')
  expect(js).toMatch(/^[\d.+\-*/() ]+$/)
  return new Function(`return ${js}`)() as number
}
const chaque = (prefixe: RegExp, verifier: (q: { enonce: string; reponse: string }, id: string) => void) => {
  for (const a of FRACTIONS_ET_DIVISEURS_5E.filter(x => prefixe.test(x.id))) {
    const vus = new Set<string>()
    for (let k = 0; k < 80; k++) { const q = a.generer(); verifier(q, a.id); vus.add(q.enonce) }
    expect(vus.size, a.id).toBeGreaterThan(5)
  }
}

describe('les fractions et les diviseurs de 5e', () => {
  it('chaque question est dans sa ligne, OFFI ou OBJ', () => {
    const contient = (l: string[], r: RegExp, n: number) => { expect(ids(r).length).toBe(n); expect(l).toEqual(expect.arrayContaining(ids(r))) }
    contient(ligne('Opérations', 'Mobiliser les critères'), /^divisible-.*(?<!-obj)$/, 4)
    contient(ligne('obj:Opérations', 'Connaitre les critères'), /^divisible-.*-obj$/, 4)
    contient(ligne('Nombres rationnels', 'Comparer deux fractions'), /^comparer-.*(?<!-obj)$/, 4)
    contient(ligne('obj:Nombres rationnels', 'Comparer des fractions'), /^comparer-.*-obj$/, 4)
    contient(ligne('Nombres rationnels', 'Faire vivre la notion de nombre quotient'), /^quotient-/, 4)
    contient(ligne('Nombres rationnels', 'Addition et soustraction'), /^somme-(meme|denominateur-)/, 2)
    contient(ligne('obj:Nombres rationnels', 'Additionner et soustraire'), /^(difference-|somme-denominateurs)/, 4)
    contient(ligne('Opérations', 'Déterminer le quotient'), /^euclidienne-/, 4)
    contient(ligne('Nombres rationnels', 'Prendre une fraction simple'), /^part-/, 5)
    contient(ligne('obj:Opérations', 'Diviser par un nombre décimal'), /^diviser-/, 6)
    expect(new Set(AUTOMATISMES_5E.map(a => a.id)).size).toBe(AUTOMATISMES_5E.length)
  })

  it('la divisibilité : les cinq diviseurs, et la bonne liste', () => {
    chaque(/^divisible-/, q => {
      const n = Number(/\$(.*?)\$ est un multiple de/.exec(q.enonce)![1].replace('\\,', ''))
      const dits = [...q.reponse.matchAll(/\$(\d+)\$/g)].map(m => Number(m[1]))
      expect(dits, q.enonce).toEqual([2, 3, 5, 9, 10].filter(d => n % d === 0))
    })
  })

  it('la division euclidienne à lire : juste, et la seule possible', () => {
    chaque(/^euclidienne-/, q => {
      const [, a, x, y, r] = /\$(\d+) = (\d+) \\times (\d+) \+ (\d+)\$/.exec(q.enonce)!.map(Number)
      const [, a2, b, quotient, reste] = /^§\$(\d+)\$ divisé par \$(\d+)\$ : quotient \$(\d+)\$, reste \$(\d+)\$$/.exec(q.reponse)!.map(Number)
      expect([a2, reste, b * quotient], q.enonce).toEqual([a, r, x * y])
      expect(a).toBe(b * quotient + reste)
      // Les diviseurs possibles sont les facteurs plus grands que le reste
      expect([...new Set([x, y].filter(f => f > r))], q.enonce).toEqual([b])
    })
  })

  it('la fraction d\'un nombre : le calcul écrit donne le résultat, un entier', () => {
    chaque(/^part-/, q => {
      const [calcul, resultat] = q.reponse.split(' = ')
      expect(valeur(calcul), q.enonce).toBe(Number(resultat))
      expect(Number.isInteger(Number(resultat)), q.enonce).toBe(true)
      expect(q.enonce).toContain(`$${calcul.split(' ')[0]}$`)
    })
  })

  it('comparer : le bon signe, et les deux ordres possibles quand elles sont différentes', () => {
    const signes = new Map<string, Set<string>>()
    chaque(/^comparer-/, (q, id) => {
      const [, a, s, b] = /^(\S+) ([<>=]) (\S+)$/.exec(q.reponse)!
      expect(q.enonce).toBe(`Comparer les fractions $${a}$ et $${b}$.`)
      const e = valeur(a) - valeur(b)
      expect(s, q.enonce).toBe(Math.abs(e) < 1e-9 ? '=' : e < 0 ? '<' : '>')
      signes.set(id, (signes.get(id) ?? new Set()).add(s))
    })
    for (const [id, s] of signes) expect([...s].sort(), id).toEqual(id.startsWith('comparer-fractions-egales') ? ['='] : ['<', '>'])
  })

  it('les quotients : l\'égalité complétée est vraie', () => {
    chaque(/^quotient-/, q => {
      const [g, d] = /\$(.*)\$/.exec(q.enonce)![1].replace('\\ldots', q.reponse).split(' = ')
      expect(valeur(g), q.enonce).toBeCloseTo(valeur(d), 9)
    })
  })

  it('les calculs : le résultat est juste et positif', () => {
    chaque(/^(somme|difference|diviser)-/, (q, id) => {
      const calcul = /\$(.*)\$/.exec(q.enonce)![1]
      expect(valeur(q.reponse), q.enonce).toBeCloseTo(valeur(calcul), 9)
      expect(valeur(q.reponse), q.enonce).toBeGreaterThan(0)
      if (id.startsWith('diviser-')) expect(Number.isInteger(valeur(q.reponse)), q.enonce).toBe(true)
    })
  })
})
