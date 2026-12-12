// Le second degré de 1re dans le flash (src/automatismes/premiere-second-degre.ts) :
// les trois lignes officielles, revues par le professeur le 30 novembre 2026,
// rangées dans le sous-domaine « Calcul numérique et algébrique ». Chaque
// ligne a des exercices et des questions de cours ; aucune réponse ne commence
// par « S = » (son choix) ; tout s'écrit en KaTeX.
import { describe, expect, it } from 'vitest'
import katex from 'katex'
import { AUTOMATISMES_1RE, COURS_1RE } from '../src/automatismes'
import { AUTOMATISMES_1RE_SECOND_DEGRE, COURS_1RE_SECOND_DEGRE } from '../src/automatismes/premiere-second-degre'
import { PROGRAMME_AUTOMATISMES } from '../src/programme-automatismes'

const D = 'Équations, fonctions polynômes du second degré'
const enMaths = (t: string) => t.split('$').filter((_, i) => i % 2)
const maths = (t: string) => t.startsWith('§') ? enMaths(t.slice(1)) : [t]
const rendre = (m: string) => katex.renderToString(m, { throwOnError: true })

describe('le second degré de 1re', () => {
  const dom = PROGRAMME_AUTOMATISMES['1re'].flatMap(t => t.domaines).find(d => d.cle === D)!
  const tous = AUTOMATISMES_1RE.filter(a => a.theme === D)

  it('le domaine a ses trois lignes dans le sous-domaine « Calcul numérique et algébrique »', () => {
    expect(dom.sousDomaine).toBe('Calcul numérique et algébrique')
    expect(dom.competences.length).toBe(3)
  })

  it('chaque ligne a au moins deux exercices et deux questions de cours, tous dans le flash', () => {
    for (let k = 0; k < 3; k++) {
      expect(tous.filter(a => a.competence === k).length, `ligne ${k + 1}`).toBeGreaterThanOrEqual(2)
      expect(COURS_1RE_SECOND_DEGRE.filter(c => c.competence === k).length, `ligne ${k + 1}`).toBeGreaterThanOrEqual(2)
    }
    for (const a of AUTOMATISMES_1RE_SECOND_DEGRE) expect(AUTOMATISMES_1RE).toContain(a)
    expect(COURS_1RE.filter(c => c.theme === D)).toEqual(COURS_1RE_SECOND_DEGRE)
  })

  it('aucune réponse n’a « S = », et tout s’écrit en KaTeX', () => {
    for (const a of tous) for (let i = 0; i < 40; i++) {
      const q = a.generer()
      expect(q.reponse, a.id).not.toMatch(/S\s*=/)
      for (const m of enMaths(q.enonce)) expect(() => rendre(m), a.id).not.toThrow()
      for (const m of maths(q.reponse)) expect(() => rendre(m), a.id).not.toThrow()
    }
    for (const c of COURS_1RE_SECOND_DEGRE) for (const f of c.facons) for (let i = 0; i < 20; i++) {
      const [q, r] = f()
      for (const m of [...enMaths(q), ...enMaths(r)]) expect(() => rendre(m), c.id).not.toThrow()
    }
  })

  it('les nouveaux exercices tombent juste', () => {
    const exo = (id: string) => AUTOMATISMES_1RE_SECOND_DEGRE.find(a => a.id === `1re-sd-${id}`)!
    for (let i = 0; i < 50; i++) {
      // Un carré nul : une seule solution, sans accolades (choix du professeur, 12 décembre 2026)
      expect(exo('carre-nul').generer().reponse).toMatch(/^(?!.*(\\{|;)).+$/)
      // Développer (ax + b)² : trois termes, le carré de b à la fin
      const q = exo('developper-carre').generer()
      const [, a, b] = q.enonce.match(/\((\d*)x ([+-] \d+)\)/)!
      const bb = Number(b.replace(/\s/g, ''))
      expect(q.reponse.endsWith(`+ ${bb * bb}`), q.enonce).toBe(true)
      expect(q.reponse.startsWith(a && a !== '1' ? `${Number(a) ** 2}x^2` : 'x^2'), q.enonce).toBe(true)
    }
  })
})
