// Les triangles et la division euclidienne de 5e choisis par le professeur
// dans un manuel (src/automatismes/triangles-cinquieme.ts) : chaque question
// est sous sa ligne du programme, et la réponse se retrouve sur la figure.
import { describe, expect, it } from 'vitest'
import katex from 'katex'
import { AUTOMATISMES_5E } from '../src/automatismes'
import { TRIANGLES_5E } from '../src/automatismes/triangles-cinquieme'
import { objectifsDeExercice } from '../src/objectifs-flash'

const TIRAGES = 80
const q = (id: string) => TRIANGLES_5E.find(a => a.id === id)!.generer()
const nombres = (f: string, r: RegExp) => [...f.matchAll(r)].map(m => Number(m[1].replace(',', '.')))
const longueurs = (f: string) => nombres(f, />([\d,]+) cm<\/text>/g), angles = (f: string) => nombres(f, />(\d+)°<\/text>/g)
const valeur = (r: string) => Number(r.replace('{,}', '.').replace(/°|\\text\{ cm\}(\^2)?/g, ''))

describe('les triangles de 5e et la division euclidienne', () => {
  it('une question du manuel = un exercice, sous sa ligne du programme', () => {
    const offi: [RegExp, number, string, number][] = [
      [/^angle-.*[^j]$/, 3, 'Triangles', 1], [/^deduire-angle-/, 4, 'Triangles', 1], [/^deduire-cote-/, 3, 'Triangles', 0],
      [/^droite-mediatrice$/, 1, 'Triangles', 2], [/^droite-bissectrice$/, 1, 'Angles', 2], [/^division-/, 6, 'Opérations', 1],
    ]
    for (const [r, n, theme, c] of offi) {
      const l = TRIANGLES_5E.filter(a => r.test(a.id))
      expect(l.length, String(r)).toBe(n)
      for (const a of l) { expect([a.theme, a.competence, !!a.application], a.id).toEqual([theme, c, false]) }
    }
    const objectifs: [RegExp, number, number][] = [[/^angle-.*-obj$/, 3, 0], [/^droite-mediane$/, 1, 6], [/^droite-hauteur$/, 1, 4], [/^aire-/, 4, 3]]
    for (const [r, n, k] of objectifs) {
      const l = TRIANGLES_5E.filter(a => r.test(a.id))
      expect(l.length, String(r)).toBe(n)
      for (const a of l) { expect(a.theme).toBe('Triangles'); expect(objectifsDeExercice('5e', a.id)!.ks, a.id).toEqual([k]) }
    }
    expect(TRIANGLES_5E.length).toBe(27)
    expect(new Set(AUTOMATISMES_5E.map(a => a.id)).size).toBe(AUTOMATISMES_5E.length)
  })

  it('tout s’écrit en LaTeX, et rien n’est fixe', () => {
    for (const a of TRIANGLES_5E) {
      const vus = new Set<string>()
      for (let k = 0; k < TIRAGES; k++) {
        const x = a.generer()
        vus.add(x.enonce + (x.figure ?? ''))
        const maths = (t: string) => [...t.matchAll(/\$([^$]*)\$/g)].map(m => m[1])
        for (const m of [...maths(x.enonce), ...(x.reponse.startsWith('§') ? maths(x.reponse) : [x.reponse])]) expect(() => katex.renderToString(m, { throwOnError: true }), m).not.toThrow()
        expect(x.enonce + (x.figure ?? '') + x.reponse).not.toMatch(/NaN|undefined|Infinity/)
      }
      expect(vus.size, a.id).toBeGreaterThan(8)
    }
  })

  it('les angles : leur somme fait 180°', () => {
    for (let k = 0; k < TIRAGES; k++) {
      for (const id of ['angle-deux-donnes', 'deduire-angle-deux-donnes']) { const x = q(id), [a, b] = angles(x.figure!); expect(a + b + valeur(x.reponse), id).toBe(180) }
      const i = q('angle-sommet-isocele'), [base] = angles(i.figure!)
      expect(2 * base + valeur(i.reponse)).toBe(180)
      const r = q('angle-triangle-rectangle'), [aigu] = angles(r.figure!)
      expect(aigu + valeur(r.reponse)).toBe(90)
      for (const n of [1, 2, 3]) expect(q(`deduire-angle-equilateral-${n}`).reponse).toBe('60°')
    }
  })

  it('les longueurs à déduire : un seul « ? », et le côté de même codage', () => {
    for (let k = 0; k < TIRAGES; k++) for (const id of ['deduire-cote-isocele', 'deduire-cote-equilateral-1', 'deduire-cote-equilateral-2']) {
      const x = q(id), l = longueurs(x.figure!)
      expect(x.figure!.match(/>\?<\/text>/g)?.length).toBe(1)
      // Isocèle : la base est toujours plus courte que les deux côtés égaux
      expect(valeur(x.reponse), id).toBe(Math.max(...l))
      expect(l.length).toBe(id.endsWith('isocele') ? 2 : 1)
    }
  })

  it('l’aire : la base et la hauteur, sans les longueurs en trop', () => {
    for (let k = 0; k < TIRAGES; k++) {
      const lire = (id: string) => { const x = q(id); expect(x.enonce).not.toMatch(/\$\w*H\w*\$/); return [valeur(x.reponse), ...longueurs(x.figure!)] }
      for (const id of ['aire-triangle-hauteur-dedans', 'aire-triangle-hauteur-prolongee']) { const [s, b, h] = lire(id); expect(s, id).toBe(b * h / 2) }
      const [s, a, b, , , h] = lire('aire-triangle-deux-morceaux')
      expect(s).toBe((a + b) * h / 2)
      const [t, base, total, long, haut] = lire('aire-triangle-base-trop-longue')
      expect(t).toBe(base * haut / 2)
      expect(total ** 2 + haut ** 2).toBe(long ** 2)
      expect(base).toBeLessThan(total)
    }
  })

  it('le nom de chaque droite', () => {
    const attendu = { mediatrice: ['médiatrice', /du segment \$\[\w\w\]\$/], mediane: ['médiane', /issue de \$\w\$/], hauteur: ['hauteur', /issue de \$\w\$/], bissectrice: ['bissectrice', /de l'angle \$\\widehat\{\w{3}\}\$/] } as const
    for (const [sorte, [reponse, suite]] of Object.entries(attendu)) for (let k = 0; k < TIRAGES; k++) {
      const x = q(`droite-${sorte}`), nom = /\$\((\w)(\w)?\)\$/.exec(x.enonce)!
      expect(x.reponse).toBe(`§${reponse}`)
      // La phrase dit déjà d'où part la droite : il ne manque que son nom, qu'elle ne donne pas
      expect(x.enonce).toMatch(suite)
      expect(x.enonce).toContain('est la … ')
      expect(x.enonce).not.toContain(reponse)
      // La médiane et la hauteur partent du sommet qui donne son nom à la droite
      if (nom[2]) expect(x.enonce).toContain(`issue de $${nom[1]}$`)
    }
  })

  it('la division euclidienne : le reste est plus petit que le diviseur', () => {
    for (const a of TRIANGLES_5E.filter(x => x.id.startsWith('division-'))) for (let k = 0; k < TIRAGES; k++) {
      const x = a.generer(), [n, d] = [...x.enonce.matchAll(/\$(\d+)\$/g)].map(m => Number(m[1])), [quotient, reste] = [...x.reponse.matchAll(/\$(\d+)\$/g)].map(m => Number(m[1]))
      expect(d * quotient + reste, x.enonce).toBe(n)
      expect(reste).toBeLessThan(d)
      expect(reste === 0, a.id).toBe(a.id === 'division-reste-nul')
    }
  })
})
