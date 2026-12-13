// La dérivation de 1re dans le flash (src/automatismes/premiere-derivation.ts) :
// les trois lignes officielles sur les droites, revues par le professeur le
// 30 novembre 2026, rangées dans le sous-domaine « Fonctions et
// représentations ». Chaque ligne a des exercices et des questions de cours,
// écrites avec y = ax + b ; le tracé montre la droite à la correction.
import { describe, expect, it } from 'vitest'
import katex from 'katex'
import { AUTOMATISMES_1RE, COURS_1RE } from '../src/automatismes'
import { AUTOMATISMES_1RE_DERIVATION, COURS_1RE_DERIVATION } from '../src/automatismes/premiere-derivation'
import { PROGRAMME_AUTOMATISMES } from '../src/programme-automatismes'

const D = 'Dérivation'
const enMaths = (t: string) => t.split('$').filter((_, i) => i % 2)
const maths = (t: string) => t.startsWith('§') ? enMaths(t.slice(1)) : [t]
const rendre = (m: string) => katex.renderToString(m, { throwOnError: true })

describe('la dérivation de 1re', () => {
  const dom = PROGRAMME_AUTOMATISMES['1re'].flatMap(t => t.domaines).find(d => d.cle === D)!
  const tous = AUTOMATISMES_1RE.filter(a => a.theme === D)

  it('le domaine a ses trois lignes dans le sous-domaine « Fonctions et représentations »', () => {
    expect(dom.sousDomaine).toBe('Fonctions et représentations')
    expect(dom.competences.length).toBe(3)
  })

  it('chaque ligne a au moins deux exercices et trois questions de cours, tous dans le flash', () => {
    for (let k = 0; k < 3; k++) {
      expect(tous.filter(a => a.competence === k).length, `ligne ${k + 1}`).toBeGreaterThanOrEqual(2)
      expect(COURS_1RE_DERIVATION.filter(c => c.competence === k).length, `ligne ${k + 1}`).toBe(3)
    }
    for (const a of AUTOMATISMES_1RE_DERIVATION) expect(AUTOMATISMES_1RE).toContain(a)
    expect(COURS_1RE.filter(c => c.theme === D)).toEqual(COURS_1RE_DERIVATION)
  })

  it('tout s’écrit en KaTeX, et les cours parlent de y = ax + b, jamais de mx + p', () => {
    for (const a of tous) for (let i = 0; i < 40; i++) {
      const q = a.generer()
      for (const m of enMaths(q.enonce)) expect(() => rendre(m), a.id).not.toThrow()
      for (const m of maths(q.reponse)) expect(() => rendre(m), a.id).not.toThrow()
    }
    for (const c of COURS_1RE_DERIVATION) for (const f of c.facons) for (let i = 0; i < 20; i++) {
      const [q, r] = f()
      expect(q + r, c.id).not.toMatch(/mx|\+ p\b/)
      for (const m of [...enMaths(q), ...enMaths(r)]) expect(() => rendre(m), c.id).not.toThrow()
    }
  })

  it('le tracé d’une droite montre la droite et ses points à la correction', () => {
    const a = tous.find(x => x.id === '1re-tracer-droite')!
    for (let i = 0; i < 30; i++) {
      const q = a.generer()
      expect(q.figureReponse, q.enonce).toBeTruthy()
      expect((q.figureReponse!.match(/<circle/g) ?? []).length, q.enonce).toBeGreaterThanOrEqual(1)
    }
  })

  it('les nouveaux exercices tombent juste', () => {
    const ex = (id: string) => AUTOMATISMES_1RE_DERIVATION.find(a => a.id === `1re-der-${id}`)!
    for (let i = 0; i < 50; i++) {
      const q = ex('ordonnee-manquante').generer()
      const [, m, xa, ya, xb] = q.enonce.match(/coefficient directeur \$(-?\d+)\$.*?\((-?\d+)\\,;\\,(-?\d+)\).*?\((-?\d+)\\,;/)!.map(Number)
      expect(q.reponse.endsWith(`= ${ya + m * (xb - xa)}`), q.enonce).toBe(true)
    }
  })
})
