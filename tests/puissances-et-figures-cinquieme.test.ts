// Les puissances et les figures de 5e choisies par le professeur dans un
// manuel (src/automatismes/puissances-et-figures-cinquieme.ts) : chaque
// question est à sa place, sa réponse est juste et ses nombres changent.
import { describe, expect, it } from 'vitest'
import katex from 'katex'
import { AUTOMATISMES_5E } from '../src/automatismes'
import { PUISSANCES_ET_FIGURES_5E } from '../src/automatismes/puissances-et-figures-cinquieme'
import { objectifsDeExercice } from '../src/objectifs-flash'

const q = (id: string) => PUISSANCES_ET_FIGURES_5E.find(a => a.id === id)!.generer()
const lire = (t: string) => Number(t.replace(/\{,\}/g, '.').replace(/\\,/g, ''))
const valeur = (t: string) => new Function(`return ${t.replace(/\{,\}/g, '.').replace(/\\,/g, '').replace(/\\times/g, '*').replace(/\^/g, '**')}`)() as number
const ids = (r: RegExp) => PUISSANCES_ET_FIGURES_5E.map(a => a.id).filter(i => r.test(i))
const CARRES = /^carre-de-/, PUISSANCES = /^puissance-/, CALCULS = /^calcul-/

/** La position de chaque nom de point écrit sur le dessin */
const noms = (f: string) => Object.fromEntries([...f.matchAll(/<text x="([-\d.]+)" y="([-\d.]+)"[^>]*>([A-Z])<\/text>/g)].map(m => [m[3], [Number(m[1]), Number(m[2])]])) as Record<string, number[]>
const lignes = (f: string) => [...f.matchAll(/<line x1="([-\d.]+)" y1="([-\d.]+)" x2="([-\d.]+)" y2="([-\d.]+)"/g)].map(m => m.slice(1).map(Number))
const angles = (t: string) => [...t.matchAll(/\\widehat\{(\w)(\w)(\w)\}/g)].map(m => m.slice(1))
/** La mesure, sur le dessin de deux droites sécantes, de l'angle nommé */
function mesurer(f: string, [x, , y]: string[]) {
  const n = noms(f), [l1, l2] = lignes(f)
  // Le point d'intersection est le milieu des deux segments tracés
  const s = [(l1[0] + l1[2]) / 2, (l1[1] + l1[3]) / 2]
  expect(Math.hypot((l2[0] + l2[2]) / 2 - s[0], (l2[1] + l2[3]) / 2 - s[1])).toBeLessThan(0.2)
  const d = Math.abs(Math.atan2(n[x][1] - s[1], n[x][0] - s[0]) - Math.atan2(n[y][1] - s[1], n[y][0] - s[0])) * 180 / Math.PI
  return Math.min(d, 360 - d)
}

describe('les puissances et les figures de 5e', () => {
  it('une question du manuel = un exercice, sous sa ligne du programme', () => {
    const objectifs: [RegExp, number, string, number[]][] = [
      [CARRES, 6, 'Puissances', [1, 3]], [PUISSANCES, 6, 'Puissances', [0]], [CALCULS, 4, 'Puissances', [4]], [/^aire-carre/, 2, 'Puissances', [0]],
      [/^aire-disque/, 2, 'Représentation de l’espace', [4]], [/^arete-|^volume-/, 3, 'Représentation de l’espace', [2]],
    ]
    for (const [r, n, theme, ks] of objectifs) {
      const liste = PUISSANCES_ET_FIGURES_5E.filter(a => a.theme === theme && r.test(a.id))
      expect(liste.length, String(r)).toBe(n)
      for (const a of liste) expect(objectifsDeExercice('5e', a.id)!.ks, a.id).toEqual(ks)
    }
    const officielles: [RegExp, number, string, number][] = [[/^secantes-/, 3, 'Angles', 0], [/^angle-triangle/, 1, 'Triangles', 1], [/^demi-droite/, 3, 'Repérage', 1]]
    for (const [r, n, theme, k] of officielles) {
      expect(ids(r).length).toBe(n)
      expect(AUTOMATISMES_5E.filter(a => a.theme === theme && a.competence === k && !a.application).map(a => a.id)).toEqual(expect.arrayContaining(ids(r)))
    }
    expect(PUISSANCES_ET_FIGURES_5E.length).toBe(30)
    expect(new Set(AUTOMATISMES_5E.map(a => a.id)).size).toBe(AUTOMATISMES_5E.length)
  })

  it('tout s’écrit en LaTeX, et rien n’est fixe', () => {
    for (const a of PUISSANCES_ET_FIGURES_5E) {
      const vus = new Set<string>()
      for (let k = 0; k < 80; k++) {
        const x = a.generer()
        vus.add(x.enonce + (x.figure ?? ''))
        const maths = [...x.enonce.matchAll(/\$([^$]*)\$/g)].map(t => t[1])
        if (!x.reponse.startsWith('§')) maths.push(x.reponse)
        for (const m of maths) expect(() => katex.renderToString(m, { throwOnError: true }), m).not.toThrow()
        expect(x.enonce + (x.figure ?? '') + x.reponse).not.toMatch(/NaN|undefined/)
      }
      expect(vus.size, a.id).toBeGreaterThan(2)
    }
  })

  it('les carrés, les cubes et les expressions ont le bon résultat', () => {
    const bases = new Set<number>()
    for (let k = 0; k < 100; k++) {
      for (const id of ids(CARRES)) {
        const x = q(id), n = Number(x.reponse.split('^')[0])
        bases.add(n)
        expect(x.enonce).toContain(`$${n * n}$`)
      }
      for (const id of [...ids(PUISSANCES), ...ids(CALCULS)]) {
        const x = q(id), v = valeur(/\$(.*)\$/.exec(x.enonce)![1])
        expect(lire(x.reponse), x.enonce).toBeCloseTo(v, 9)
        expect(v).toBeGreaterThan(0)
      }
    }
    expect([...bases].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
  })

  it('les aires et les volumes : le bon nombre et la bonne unité', () => {
    const mesure = (t: string): [number, string] => { const m = /\$([\d{},]+)\$ (\w+) \?/.exec(t)!; return [lire(m[1]), m[2]] }
    for (let k = 0; k < 100; k++) {
      for (const id of ['aire-carre-entier', 'aire-carre-decimal']) {
        const x = q(id), [c, u] = mesure(x.enonce), [v, unite] = x.reponse.split('\\text')
        expect(lire(v)).toBeCloseTo(c * c, 9)
        expect(unite).toBe(`{ ${u}}^2`)
      }
      for (const [id, d] of [['aire-disque-rayon', 1], ['aire-disque-diametre', 2]] as [string, number][]) {
        const x = q(id), [c, u] = mesure(x.enonce)
        expect(x.reponse).toBe(`${(c / d) ** 2}\\pi\\text{ ${u}}^2`)
      }
      for (const id of ['volume-cube-un', 'volume-cube-trois']) {
        const x = q(id), [c, u] = mesure(x.enonce), [v, unite] = x.reponse.split('\\text')
        expect(lire(v)).toBe(c ** 3)
        expect(unite).toBe(`{ ${u}}^3`)
      }
      const y = q('arete-cube'), [a, u] = y.reponse.split('\\text')
      expect(lire(/\$(.*?)\\text/.exec(y.enonce)![1])).toBe(Number(a) ** 3)
      expect(y.enonce).toContain(`\\text${u}^3`)
    }
  })

  it('deux droites sécantes : le dessin montre bien ce que dit la réponse', () => {
    for (let k = 0; k < 100; k++) {
      const a = q('secantes-nature'), m = mesurer(a.figure!, angles(a.enonce)[0])
      expect(a.reponse).toBe(`§un angle ${m > 178 ? 'plat' : m > 90 ? 'obtus' : 'aigu'}`)
      const b = q('secantes-opposes'), [b1, b2] = angles(b.enonce)
      expect(new Set([...b1, ...b2]).size).toBe(5)
      expect(Math.abs(mesurer(b.figure!, b1) - mesurer(b.figure!, b2))).toBeLessThan(1)
      const c = q('secantes-supplementaires'), [c1, c2] = angles(c.enonce)
      expect(new Set([...c1, ...c2]).size).toBe(4)
      expect(Math.abs(mesurer(c.figure!, c1) + mesurer(c.figure!, c2) - 180)).toBeLessThan(1)
    }
  })

  it('le triangle isocèle et la demi-droite graduée donnent la réponse', () => {
    for (let k = 0; k < 100; k++) {
      const t = q('angle-triangle-isocele'), sommet = Number(/>(\d+)°</.exec(t.figure!)![1])
      expect(2 * parseInt(t.reponse) + sommet).toBe(180)
      expect(Object.keys(noms(t.figure!)).sort()).toEqual([...angles(t.enonce)[0]].sort())
      for (const [id, borne] of [['demi-droite-avant-un', 0], ['demi-droite-apres-un', 1], ['demi-droite-apres-deux', 2]] as [string, number][]) {
        const d = q(id), lettre = /point \$(\w)\$/.exec(d.enonce)![1], v = lire(d.reponse)
        expect(v > borne && v < borne + 1).toBe(true)
        // Sur le dessin, 0 est à 30 et une unité mesure 460 ÷ 3
        expect((noms(d.figure!)[lettre][0] - 30) / (460 / 3)).toBeCloseTo(v, 2)
      }
    }
  })
})
