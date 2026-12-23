// =============================================================
// LES QUADRILATÈRES (5e)
// Des questions choisies par le professeur dans un manuel : la nature d'un
// quadrilatère d'après le codage de ses diagonales, l'aire d'un
// parallélogramme et d'une figure complexe, une longueur déduite des autres.
// Une question du manuel = un exercice, qui en garde la forme ; les mesures
// changent à chaque tirage. Avec π, la réponse est la valeur exacte.
// =============================================================
import * as G from '../figures-grandeurs'
import { type Modele, obj, offi } from './lignes-du-programme'
import type { Automatisme, Question } from './outils'
import { choix, ent, mot, nb, quad, unite } from './outils'

const pileOuFace = () => Math.random() < 0.5
/** Une longueur, comme elle s'écrit sur une figure */
const ecrire = (x: number, u: string) => `${String(Math.round(100 * x) / 100).replace('.', ',')} ${u}`
const auDixieme = (x: number) => Math.round(10 * x) / 10

// ---------- La nature d'un quadrilatère, par le codage de ses diagonales ----------
const nature = (perpendiculaires: boolean): Question => {
  const noms = quad().join('')
  return { enonce: `Quelle est la nature du quadrilatère $${noms}$ ?`, figure: G.diagonalesSeules(perpendiculaires, noms, 10 * ent(-8, 8), ent(62, 80)), reponse: mot(perpendiculaires ? 'un losange' : 'un rectangle') }
}
const NATURES: Modele[] = [
  // Quatre demi-diagonales égales
  ['codage-rectangle', 'La nature d’un quadrilatère codé, diagonales égales', () => nature(false)],
  // Des diagonales perpendiculaires, qui se coupent en leur milieu
  ['codage-losange', 'La nature d’un quadrilatère codé, diagonales perpendiculaires', () => nature(true)],
]

// ---------- L'aire d'un parallélogramme ----------
const aire = (v: string, u: string) => `${unite(v, u)}^2`
const parallelogramme = (base: number, h: number, penche: number, o: { dehors?: boolean; tourne?: number }): Question => {
  const noms = quad().join('')
  return {
    enonce: `Quelle est l'aire du parallélogramme $${noms}$ ?`,
    figure: G.parallelogrammeHauteur(base, h, penche, noms, { base: ecrire(base, 'cm'), h: ecrire(h, 'cm'), cote: ecrire(auDixieme(Math.hypot(h, penche)), 'cm') }, { ...o, retourne: pileOuFace() }),
    reponse: aire(nb(base * h), 'cm'),
  }
}
const PARALLELOGRAMMES: Modele[] = [
  // Base 6 cm, hauteur 4 cm ; le côté de 5 cm ne sert à rien
  ['aire-parallelogramme-dedans', 'L’aire d’un parallélogramme, une longueur en trop', () => { const h = ent(3, 6); return parallelogramme(ent(h + 2, 11), h, choix([2, 3]), {}) }],
  // La même chose, tourné : 7,5 cm et 3,8 cm ; 4,2 cm ne sert à rien
  ['aire-parallelogramme-tourne', 'L’aire d’un parallélogramme penché, une longueur en trop', () => parallelogramme(ent(6, 10) + choix([0, 0.5, 0.5]), choix([4, 5, 6]), choix([2, 2.5, 3]), { tourne: choix([-1, 1]) * ent(60, 80) })],
  // Base 13 cm, hauteur 6,4 cm en dehors ; le côté de 8 cm ne sert à rien
  ['aire-parallelogramme-dehors', 'L’aire d’un parallélogramme, la hauteur en dehors', () => { const h = ent(4, 6) + choix([0, 0.5]); return parallelogramme(choix([6, 8, 10]), h, choix([2, 3, 4]), { dehors: true }) }],
]

// ---------- L'aire d'une figure complexe ----------
const coloriee = (figure: string, valeur: string, u: string, exacte = false): Question =>
  ({ enonce: `Quelle est l'aire de la figure coloriée ?${exacte ? ' (valeur exacte)' : ''}`, figure, reponse: aire(exacte ? `(${valeur})` : valeur, u) })
const pi = (k: number) => k === 1 ? '\\pi' : `${nb(k)}\\pi`
const COMPLEXES: Modele[] = [
  // Un triangle rectangle isocèle de 3 cm et deux demi-disques
  ['complexe-demi-disques', 'L’aire d’un triangle et de deux demi-disques', () => {
    const a = 2 * ent(1, 8), u = choix(['cm', 'm']), t = ecrire(a, u)
    return coloriee(G.triangleEtDemiDisques([t, t]), `${nb(a * a / 2)} + ${pi(a * a / 4)}`, u, true)
  }],
  // Un parallélogramme (4 m, hauteur 6 m) percé d'un disque de rayon 1 m
  ['complexe-disque-enleve', 'L’aire d’un parallélogramme percé d’un disque', () => {
    const r = ent(1, 3), h = 2 * r + ent(2, 3), b = 2 * r + ent(2, 5), u = choix(['cm', 'm'])
    return coloriee(G.parallelogrammePerce(b, h, r, { base: ecrire(b, u), h: ecrire(h, u), rayon: ecrire(r, u) }, pileOuFace()), `${nb(b * h)} - ${pi(r * r)}`, u, true)
  }],
  // Un parallélogramme (8 cm, hauteur 4 cm) et un triangle (9 cm, même hauteur)
  ['complexe-triangle-ajoute', 'L’aire d’un parallélogramme et d’un triangle', () => {
    const h = ent(3, 6), b = ent(6, 10), t = h % 2 ? 2 * ent(3, 5) : ent(6, 10)
    return coloriee(G.parallelogrammeEtTriangle(b, t, h, { base: ecrire(b, 'cm'), haut: ecrire(t, 'cm'), h: ecrire(h, 'cm') }, pileOuFace()), nb(b * h + t * h / 2), 'cm')
  }],
  // Un disque de rayon 2 cm, moins un carré
  ['complexe-carre-enleve', 'L’aire d’un disque moins un carré', () => {
    const r = ent(2, 10), u = choix(['cm', 'm'])
    return coloriee(G.disqueMoinsCarre(ecrire(r, u)), `${pi(r * r)} - ${nb(2 * r * r)}`, u, true)
  }],
  // Deux parallélogrammes de même base 7 cm, de hauteurs 3 cm et 1 cm
  ['complexe-deux-parallelogrammes', 'L’aire de deux parallélogrammes de même base', () => {
    const b = ent(6, 9), h1 = ent(3, 4), h2 = ent(1, 2)
    return coloriee(G.deuxParallelogrammes(b, h1, h2, { base: ecrire(b, 'cm'), h1: ecrire(h1, 'cm'), h2: ecrire(h2, 'cm') }, pileOuFace()), nb(b * (h1 + h2)), 'cm')
  }],
]

// ---------- Une longueur déduite des autres ----------
const longueur = (noms: string, sorte: string, figure: string, x: number): Question =>
  ({ enonce: `$${noms}$ est un ${sorte}. Quelle est la longueur marquée « ? » ?`, figure, reponse: unite(nb(x), 'cm') })
/** EASY : deux côtés donnés, on cherche celui d'en face de l'un d'eux */
const coteOppose = (cherche: 2 | 3) => (): Question => {
  const noms = quad().join(''), a = ent(61, 98) / 10, b = ent(351, 499) / 100
  return longueur(noms, 'parallélogramme', G.parallelogrammeCotes(noms, a, b, { 0: ecrire(a, 'cm'), 1: ecrire(b, 'cm'), [cherche]: '?' }, pileOuFace()), cherche === 2 ? a : b)
}
/** HARO : la moitié de chaque diagonale, on cherche une autre moitié */
const demiDiagonale = (cherche: 0 | 1) => (): Question => {
  const noms = quad().join('')
  let u: number, v: number
  do { u = ent(21, 59) / 10; v = ent(21, 59) / 10 } while (Math.abs(u - v) < 1 || Math.max(u, v) > 2 * Math.min(u, v))
  return longueur(noms, 'parallélogramme', G.parallelogrammeDiagonales(noms, u, v, { 2: ecrire(u, 'cm'), 3: ecrire(v, 'cm'), [cherche]: '?' }, 10 * ent(-3, 3)), cherche ? v : u)
}
/** RIEN : deux côtés et une demi-diagonale d'un rectangle */
const RECTANGLES: [number, number, number][] = [[4, 3, 5], [8, 6, 10], [12, 9, 15], [16, 12, 20], [15, 8, 17], [12, 5, 13], [20, 15, 25]]
const dansLeRectangle = (cherche: { cote?: 2 | 3; demi?: 0 | 2 | 3 }) => (): Question => {
  const noms = quad().join(''), [l, h, d] = choix(RECTANGLES)
  const cotes: Record<number, string> = { 0: ecrire(l, 'cm'), 1: ecrire(h, 'cm') }, demis: Record<number, string> = { 1: ecrire(d / 2, 'cm') }
  if (cherche.cote !== undefined) cotes[cherche.cote] = '?'
  if (cherche.demi !== undefined) demis[cherche.demi] = '?'
  return longueur(noms, 'rectangle', G.rectangleCotes(noms, l, h, cotes, demis), cherche.cote === 2 ? l : cherche.cote === 3 ? h : d / 2)
}
const LONGUEURS: Modele[] = [
  ['longueur-cote-oppose-1', 'Un côté d’un parallélogramme (1)', coteOppose(2)],
  ['longueur-cote-oppose-2', 'Un côté d’un parallélogramme (2)', coteOppose(3)],
  ['longueur-demi-diagonale-1', 'La moitié d’une diagonale d’un parallélogramme (1)', demiDiagonale(0)],
  ['longueur-demi-diagonale-2', 'La moitié d’une diagonale d’un parallélogramme (2)', demiDiagonale(1)],
]
const LONGUEURS_RECTANGLE: Modele[] = [
  ['rectangle-cote-1', 'La longueur d’un rectangle', dansLeRectangle({ cote: 2 })],
  ['rectangle-cote-2', 'La largeur d’un rectangle', dansLeRectangle({ cote: 3 })],
  ['rectangle-demi-diagonale-1', 'La moitié d’une diagonale d’un rectangle (1)', dansLeRectangle({ demi: 0 })],
  ['rectangle-demi-diagonale-2', 'La moitié d’une diagonale d’un rectangle (2)', dansLeRectangle({ demi: 3 })],
  ['rectangle-demi-diagonale-3', 'La moitié d’une diagonale d’un rectangle (3)', dansLeRectangle({ demi: 2 })],
]

const THEME = 'Parallélogrammes', AIRES = 'Savoir calculer l’aire d’un parallélogramme et de figures complexes.'

export const QUADRILATERES_5E: Automatisme[] = [
  ...offi(THEME, 1, 'Exploiter le codage d’une figure pour identifier des parallélogrammes particuliers.', NATURES),
  ...obj(THEME, 3, 'Utiliser une propriété caractéristique sur les diagonales pour donner la nature du quadrilatère.', NATURES, '-obj'),
  ...obj(THEME, 6, AIRES, [...PARALLELOGRAMMES, ...COMPLEXES]),
  ...obj(THEME, 2, 'Connaitre les propriétés caractéristiques des côtés opposés et des diagonales.', LONGUEURS),
  ...obj(THEME, 5, 'Connaitre les propriétés caractéristiques des parallélogrammes particuliers.', LONGUEURS_RECTANGLE),
]
