// =============================================================
// LES GRANDEURS (5e)
// Des questions choisies par le professeur dans un manuel : convertir des
// longueurs, des aires, des volumes et des capacités ; l'aire d'un triangle
// et d'un disque, le volume d'un prisme droit et d'un cylindre, sur une
// figure. Une question du manuel = un exercice, qui en garde la forme ; les
// mesures changent à chaque tirage. Avec π, la réponse est la valeur exacte
// (choix du professeur) : les mesures sont choisies pour qu'elle reste simple.
// =============================================================
import * as F from '../figures'
import * as G from '../figures-grandeurs'
import { type Modele, obj, offi } from './lignes-du-programme'
import type { Automatisme, Question } from './outils'
import { choix, ent, grandNb, nb, unite } from './outils'

const pileOuFace = () => Math.random() < 0.5
/** « m^2 » devient \text{ m}^2 */
const ecrireUnite = (u: string) => { const [nom, exposant] = u.split('^'); return `\\text{ ${nom}}${exposant ? `^${exposant}` : ''}` }

// ---------- Convertir ----------
export const convertir = (id: string, titre: string, de: string, vers: string, k: number, tirer: () => number): Modele => [id, titre, () => {
  const x = tirer()
  return { enonce: `Convertir : $${grandNb(x)}${ecrireUnite(de)} = \\ldots${ecrireUnite(vers)}$`, reponse: `${grandNb(x * k)}${ecrireUnite(vers)}` }
}]
/** Un entier qui ne finit pas par 0, sur n chiffres */
export const chiffres = (n: number) => { let x: number; do { x = ent(10 ** (n - 1), 10 ** n - 1) } while (x % 10 === 0); return x }
// 149 cm = … m ; 2 400 m = … km ; 62,03 m = … cm ; 4,51 dm = … cm
const LONGUEURS: Modele[] = [
  convertir('longueur-cm-m', 'Des centimètres en mètres', 'cm', 'm', 0.01, () => chiffres(3)),
  convertir('longueur-m-km', 'Des mètres en kilomètres', 'm', 'km', 0.001, () => 100 * chiffres(2)),
  convertir('longueur-m-cm', 'Des mètres en centimètres', 'm', 'cm', 100, () => chiffres(4) / 100),
  convertir('longueur-dm-cm', 'Des décimètres en centimètres', 'dm', 'cm', 10, () => chiffres(3) / 100),
]
// 83 m² = … cm² ; 48 000 mm² = … cm² ; 3,5 km² = … m² ; 875 m² = … dam² ; 0,1 km² = … m² ; 10 m² = … mm²
const AIRES: Modele[] = [
  convertir('aire-m2-cm2', 'Des m² en cm²', 'm^2', 'cm^2', 10000, () => chiffres(2)),
  convertir('aire-mm2-cm2', 'Des mm² en cm²', 'mm^2', 'cm^2', 0.01, () => 1000 * chiffres(2)),
  convertir('aire-km2-m2', 'Des km² en m²', 'km^2', 'm^2', 1000000, () => chiffres(2) / 10),
  convertir('aire-m2-dam2', 'Des m² en dam²', 'm^2', 'dam^2', 0.01, () => chiffres(3)),
  convertir('aire-dixieme-km2-m2', 'Des dixièmes de km² en m²', 'km^2', 'm^2', 1000000, () => ent(1, 9) / 10),
  convertir('aire-m2-mm2', 'Des m² en mm²', 'm^2', 'mm^2', 1000000, () => choix([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20])),
]
// 150 m³ = … dm³ ; 36 500 m³ = … dam³ ; 180 mm³ = … cm³ ; 3,2 m³ = … cm³
const VOLUMES: Modele[] = [
  convertir('volume-m3-dm3', 'Des m³ en dm³', 'm^3', 'dm^3', 1000, () => 10 * chiffres(2)),
  convertir('volume-m3-dam3', 'Des m³ en dam³', 'm^3', 'dam^3', 0.001, () => 100 * chiffres(3)),
  convertir('volume-mm3-cm3', 'Des mm³ en cm³', 'mm^3', 'cm^3', 0.001, () => 10 * chiffres(2)),
  convertir('volume-m3-cm3', 'Des m³ en cm³', 'm^3', 'cm^3', 1000000, () => chiffres(2) / 10),
]
// 3 L = … cL ; 2 500 mL = … L ; 13 cL = … mL ; 0,2 L = … mL
const CAPACITES: Modele[] = [
  convertir('capacite-l-cl', 'Des litres en centilitres', 'L', 'cL', 100, () => ent(2, 12)),
  convertir('capacite-ml-l', 'Des millilitres en litres', 'mL', 'L', 0.001, () => 100 * chiffres(2)),
  convertir('capacite-cl-ml', 'Des centilitres en millilitres', 'cL', 'mL', 10, () => chiffres(2)),
  convertir('capacite-l-ml', 'Des dixièmes de litre en millilitres', 'L', 'mL', 1000, () => ent(1, 9) / 10),
]
// 5 m³ = … L ; 1 356 L = … m³ ; 12,4 dm³ = … L ; 13,5 L = … cm³
const VOLUMES_ET_CAPACITES: Modele[] = [
  convertir('volume-m3-l', 'Des m³ en litres', 'm^3', 'L', 1000, () => ent(2, 15)),
  convertir('capacite-l-m3', 'Des litres en m³', 'L', 'm^3', 0.001, () => chiffres(4)),
  convertir('volume-dm3-l', 'Des dm³ en litres', 'dm^3', 'L', 1, () => chiffres(3) / 10),
  convertir('capacite-l-cm3', 'Des litres en cm³', 'L', 'cm^3', 1000, () => chiffres(3) / 10),
]

// ---------- L'aire d'un triangle ----------
const aire = (v: string, u: string) => `${unite(v, u)}^2`
const auDixieme = (x: number) => Math.round(10 * x) / 10
const triangle = (figure: string, valeur: number, u: string): Question => ({ enonce: 'Quelle est l\'aire de ce triangle ?', figure, reponse: aire(nb(valeur), u) })
/** Trois longueurs entières d'un triangle rectangle */
const RECTANGLES: [number, number, number][] = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [12, 16, 20]]
const TRIANGLES: Modele[] = [
  // Côtés de l'angle droit 8 cm et 6 cm ; l'hypoténuse ne sert à rien
  ['aire-triangle-rectangle', 'L’aire d’un triangle rectangle, une longueur en trop', () => {
    const [p, q, c] = choix(RECTANGLES), [a, b] = pileOuFace() ? [p, q] : [q, p], u = choix(['cm', 'm'])
    return triangle(G.triangleRectangleCote(a, b, [`${a} ${u}`, `${b} ${u}`, `${c} ${u}`], pileOuFace()), a * b / 2, u)
  }],
  // Hauteur 4 cm, côté en deux morceaux de 5 cm et 2 cm
  ['aire-triangle-partage', 'L’aire d’un triangle partagé par sa hauteur', () => {
    const h = ent(5, 8), [haut, bas] = pileOuFace() ? [ent(4, 7), ent(2, 4)] : [ent(2, 4), ent(4, 7)], cm = (x: number) => `${String(x).replace('.', ',')} cm`
    const cotes = { h: cm(h), haut: cm(haut), bas: cm(bas), coteHaut: cm(auDixieme(Math.hypot(h, haut))), coteBas: cm(auDixieme(Math.hypot(h, bas))) }
    return triangle(G.trianglePartage(h, haut, bas, cotes, pileOuFace()), h * (haut + bas) / 2, 'cm')
  }],
  // Base 6 cm, hauteur 6 cm en dehors ; 100 mm, 6,3 cm et 20 mm ne servent à rien
  ['aire-triangle-hauteur-dehors', 'L’aire d’un triangle, la hauteur en dehors', () => {
    const [h, tout, long] = choix<[number, number, number]>([[6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17]]), dehors = ent(2, 4), base = tout - dehors
    const court = String(auDixieme(Math.hypot(h, dehors))).replace('.', ',')
    return triangle(G.triangleHauteurDehors(base, dehors, h, { base: `${base} cm`, dehors: `${10 * dehors} mm`, h: `${h} cm`, long: `${10 * long} mm`, court: `${court} cm` }, pileOuFace()), base * h / 2, 'cm')
  }],
]

// ---------- L'aire d'un disque ----------
const fr = (x: number) => String(Math.round(100 * x) / 100).replace('.', ',')
const pi = (v: number) => v === 1 ? '\\pi' : `${grandNb(v)}\\pi`
const disque = (diametre: boolean, rayons: () => number, unites: string[]) => (): Question => {
  const r = rayons(), u = choix(unites)
  return { enonce: 'Quelle est l\'aire de ce disque ? (valeur exacte)', figure: F.cercleCote(`${fr(diametre ? 2 * r : r)} ${u}`, diametre, true, 'fig fig-grande'), reponse: aire(pi(r * r), u) }
}
/** Des rayons décimaux dont le carré se calcule de tête */
const rayonDecimal = () => choix([0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.1, 1.2, 1.5])
// Rayon 6 cm ; rayon 7,2 cm ; diamètre 16 dm ; diamètre 7,5 cm
const DISQUES: Modele[] = [
  ['disque-rayon-entier', 'L’aire d’un disque dessiné, rayon entier', disque(false, () => ent(2, 12), ['cm', 'm'])],
  ['disque-rayon-decimal', 'L’aire d’un disque dessiné, rayon décimal', disque(false, rayonDecimal, ['cm', 'm'])],
  ['disque-diametre-entier', 'L’aire d’un disque dessiné, diamètre entier', disque(true, () => ent(2, 12), ['dm', 'cm'])],
  ['disque-diametre-decimal', 'L’aire d’un disque dessiné, rayon décimal à trouver', disque(true, rayonDecimal, ['cm', 'm'])],
]

// ---------- Le volume d'un prisme droit ----------
const volume = (v: string, u: string) => `${unite(v, u)}^3`
const PRISMES: Modele[] = [
  // Un cube d'arête 6 cm
  ['prisme-cube', 'Le volume d’un cube dessiné et codé', () => {
    const a = choix([2, 3, 4, 5, 6, 10]), u = choix(['cm', 'm'])
    return { enonce: 'Quel est le volume de ce cube ?', figure: G.cubeCote(`${a} ${u}`), reponse: volume(grandNb(a ** 3), u) }
  }],
  // 13,5 cm sur 4 cm sur 4 cm
  ['prisme-pave', 'Le volume d’un pavé droit dessiné', () => {
    const l = ent(8, 14) + choix([0, 0.5, 0.5]), h = ent(2, 5), p = choix([2, 4])
    return { enonce: 'Quel est le volume de ce pavé droit ?', figure: G.paveMesure(l, h, p, [`${fr(l)} cm`, `${h} cm`, `${p} cm`]), reponse: volume(grandNb(l * h * p), 'cm') }
  }],
  // Base : un triangle rectangle de côtés 5 cm et 3 cm ; longueur 8 cm
  ['prisme-triangle-rectangle', 'Le volume d’un prisme droit, la base un triangle rectangle', () => {
    const a = ent(3, 6), b = ent(2, 5), L = a * b % 2 ? choix([8, 10]) : ent(7, 10)
    return { enonce: 'Quel est le volume de ce prisme droit ?', figure: G.prismeTriangleRectangle(a, b, [`${a} cm`, `${b} cm`, `${L} cm`]), reponse: volume(grandNb(a * b * L / 2), 'cm') }
  }],
  // Base : un triangle de côté 6 m et de hauteur 5 m ; longueur 8 m
  ['prisme-triangle-hauteur', 'Le volume d’un prisme droit, la base un triangle avec sa hauteur', () => {
    const b = ent(3, 6), a = b + ent(0, 2), L = a * b % 2 ? choix([8, 10, 12]) : ent(8, 12)
    return { enonce: 'Quel est le volume de ce prisme droit ?', figure: G.prismeTriangleHauteur(a, b, [`${a} m`, `${b} m`, `${L} m`]), reponse: volume(grandNb(a * b * L / 2), 'm') }
  }],
]

// ---------- Le volume d'un cylindre ----------
const cylindre = (o: { diametre?: boolean; penche?: number }, u: string, r: [number, number], hauteurs: () => number) => (): Question => {
  const R = ent(...r), h = hauteurs()
  return {
    enonce: 'Quel est le volume de ce cylindre de révolution ? (valeur exacte)',
    figure: G.cylindreCote(R, h, { base: `${o.diametre ? 2 * R : R} ${u}`, h: `${h} ${u}` }, o), reponse: volume(pi(R * R * h), u),
  }
}
// Rayon 5 cm, hauteur 8 cm ; rayon 3 cm, 10 cm ; rayon 2 cm, 25 cm ; diamètre 5,6 m, 9 m
const CYLINDRES: Modele[] = [
  ['cylindre-debout', 'Le volume d’un cylindre debout, rayon donné', cylindre({}, 'cm', [2, 5], () => ent(6, 10))],
  ['cylindre-penche', 'Le volume d’un cylindre penché, rayon donné', cylindre({ penche: 55 }, 'cm', [2, 4], () => ent(8, 11))],
  ['cylindre-couche', 'Le volume d’un cylindre couché, rayon donné', cylindre({ penche: 90 }, 'cm', [2, 3], () => choix([10, 15, 20, 25, 30]))],
  ['cylindre-diametre', 'Le volume d’un cylindre debout, diamètre donné', cylindre({ diametre: true }, 'm', [1, 4], () => ent(5, 10))],
]

const ESPACE = 'Représentation de l’espace', PARALLELOGRAMMES = 'Parallélogrammes'
const LES_UNITES = 'Connaitre les unités d’aires et de volume.', CONVERTIR = 'Résoudre des problèmes faisant appel à des conversions d’unités de longueur et d’aire.'
const VOLUME_CAPACITE = 'Connaitre et convertir des unités usuelles de volume et de capacité.'

export const GRANDEURS_5E: Automatisme[] = [
  ...obj(PARALLELOGRAMMES, 7, CONVERTIR, LONGUEURS),
  ...obj('Triangles', 3, 'Calculer l’aire d’un triangle.', TRIANGLES),
  ...obj(ESPACE, 4, 'Calculer l’aire du disque.', DISQUES),
  ...offi('Puissances', 1, LES_UNITES, AIRES),
  ...obj(PARALLELOGRAMMES, 7, CONVERTIR, AIRES, '-obj'),
  ...obj(ESPACE, 2, 'Calculer le volume du cube, du pavé droit, du prisme droit.', PRISMES),
  ...offi('Puissances', 1, LES_UNITES, VOLUMES),
  ...obj(ESPACE, 3, VOLUME_CAPACITE, VOLUMES, '-obj'),
  ...obj(ESPACE, 3, VOLUME_CAPACITE, CAPACITES),
  ...obj(ESPACE, 3, VOLUME_CAPACITE, VOLUMES_ET_CAPACITES),
  ...obj(ESPACE, 4, 'Calculer le volume du cylindre de révolution.', CYLINDRES),
]
