// =============================================================
// LES FIGURES DES AIRES ET DES VOLUMES
// Des figures cotées comme dans un manuel : triangles et parallélogrammes avec
// leur hauteur et des longueurs inutiles, figures complexes, prismes droits en perspective cavalière, cylindres
// debout, couchés ou penchés. Les longueurs s'écrivent toujours à
// l'horizontale, à l'extérieur de la figure ; elles sont tirées au hasard par
// l'exercice, et la figure garde à peu près leurs proportions.
// =============================================================
import { angleDroit, cadre, ligne, milieu, nom, nomDehors, type P, poly, prismeCavalier, svg, texte, tourner, traits } from './figures'

const GRANDE = 'fig fig-grande'
export const POINTILLES = 'stroke-dasharray="6 5"', BLEU = '#1f5fbf'
const LARGEUR_LETTRE = 11.5

/** Un morceau de dessin, et les points qu'il doit garder dans le cadre */
export interface Morceau { r: string; pts: P[] }
/** La longueur `t` du segment [ab], écrite du côté opposé au point `dedans` */
export function cote(a: P, b: P, t: string, dedans: P, couleur = 'currentColor', ecart = 9): Morceau {
  const m = milieu(a, b), l = Math.hypot(b.x - a.x, b.y - a.y) || 1
  let n = { x: -(b.y - a.y) / l, y: (b.x - a.x) / l }
  if ((m.x - dedans.x) * n.x + (m.y - dedans.y) * n.y < 0) n = { x: -n.x, y: -n.y }
  const demi = t.length * LARGEUR_LETTRE / 2, d = ecart + Math.abs(n.x) * demi + Math.abs(n.y) * 11
  const c = { x: m.x + n.x * d, y: m.y + n.y * d }
  // Le « ? » de la longueur cherchée se voit de loin
  return { r: texte(c, t, `fill="${couleur}" ${t === '?' ? 'font-size="30" font-weight="700"' : 'font-size="22"'}`), pts: [{ x: c.x - demi, y: c.y - 11 }, { x: c.x + demi, y: c.y + 11 }] }
}
export const ROUGE = '#d02f2f'
/** Une longueur écrite le long de son trait, du côté opposé à `dedans` */
export function longueurSur(a: P, b: P, t: string, dedans: P): Morceau {
  if (t === '?') return cote(a, b, t, dedans, ROUGE, 3)
  // Couchée le long du trait, sans jamais être à l'envers
  let angle = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI
  if (angle > 90) angle -= 180; else if (angle <= -90) angle += 180
  const m = milieu(a, b), l = Math.hypot(b.x - a.x, b.y - a.y)
  let n = { x: -(b.y - a.y) / l, y: (b.x - a.x) / l }
  if ((m.x - dedans.x) * n.x + (m.y - dedans.y) * n.y < 0) n = { x: -n.x, y: -n.y }
  const c = { x: m.x + 14 * n.x, y: m.y + 14 * n.y }
  return { r: texte(c, t, `font-size="22" transform="rotate(${Math.round(10 * angle) / 10} ${c.x} ${c.y})"`), pts: [{ x: c.x - 20, y: c.y - 20 }, { x: c.x + 20, y: c.y + 20 }] }
}
export const assembler = (r: string, pts: P[], cotes: Morceau[]) =>
  cadre([...pts, ...cotes.flatMap(c => c.pts)], r + cotes.map(c => c.r).join(''), 8, GRANDE)
export const centreDe = (p: P[]) => ({ x: p.reduce((s, q) => s + q.x, 0) / p.length, y: p.reduce((s, q) => s + q.y, 0) / p.length })
/** Une figure vue dans un miroir, une fois sur deux */
export const miroir = (oui: boolean) => (q: P): P => ({ x: oui ? -q.x : q.x, y: q.y })

// ---------- Les triangles ----------
/** Un triangle rectangle dont les trois côtés sont cotés ; a et b sont les
 *  côtés de l'angle droit, `c` l'hypoténuse (inutile pour l'aire) */
export function triangleRectangleCote(a: number, b: number, textes: [string, string, string], retourne = false) {
  const s = 165 / Math.max(a, b), m = miroir(retourne)
  const D = m({ x: 0, y: 0 }), A = m({ x: -a * s, y: 0 }), B = m({ x: 0, y: -b * s }), g = centreDe([D, A, B])
  return assembler(poly([D, A, B]) + angleDroit(A, D, B, 14), [D, A, B], [cote(D, A, textes[0], g), cote(D, B, textes[1], g), cote(A, B, textes[2], g)])
}
/** Un triangle partagé par sa hauteur `h` : le côté opposé, vertical, est
 *  coupé en `haut` et `bas` ; les deux autres côtés sont cotés aussi */
export function trianglePartage(h: number, haut: number, bas: number, textes: { h: string; haut: string; bas: string; coteHaut: string; coteBas: string }, retourne = false) {
  const s = 180 / Math.max(haut + bas, h), m = miroir(retourne)
  const S = m({ x: 0, y: 0 }), H = m({ x: h * s, y: 0 }), A = m({ x: h * s, y: -haut * s }), B = m({ x: h * s, y: bas * s })
  // La hauteur s'écrit dans la plus grande des deux moitiés, l'angle droit dans l'autre
  const versLeHaut = haut >= bas, autre = versLeHaut ? B : A
  const place = Math.max(textes.h.length * LARGEUR_LETTRE / 2 + 8, 0.35 * h * s), M = m({ x: h * s - place, y: 0 })
  return assembler(poly([S, A, B]) + ligne(S, H) + angleDroit(S, H, autre, 13), [S, A, B], [
    cote(A, H, textes.haut, S), cote(H, B, textes.bas, S), cote(S, A, textes.coteHaut, B), cote(S, B, textes.coteBas, A),
    cote({ x: M.x - 1, y: 0 }, { x: M.x + 1, y: 0 }, textes.h, autre, 'currentColor', 5),
  ])
}
/** Un triangle dont la hauteur tombe en dehors : la base, son prolongement
 *  jusqu'au pied de la hauteur, la hauteur et les deux autres côtés */
export function triangleHauteurDehors(base: number, dehors: number, h: number, textes: { base: string; dehors: string; h: string; long: string; court: string }, retourne = false) {
  const s = Math.min(280 / (base + dehors), 165 / h), m = miroir(retourne)
  const B = m({ x: 0, y: 0 }), C = m({ x: base * s, y: 0 }), H = m({ x: (base + dehors) * s, y: 0 }), A = m({ x: (base + dehors) * s, y: -h * s })
  const bout = m({ x: (base + dehors) * s + 30, y: 0 })
  return assembler(poly([A, B, C]) + ligne(C, bout, POINTILLES) + ligne(A, H, POINTILLES) + angleDroit(A, H, bout, 13), [A, B, C, bout], [
    cote(B, C, textes.base, A), cote(C, H, textes.dehors, A), cote(A, H, textes.h, B), cote(A, B, textes.long, C), // Écrite vers le bas, où le triangle est assez large
    cote(C, { x: C.x + 0.34 * (A.x - C.x), y: C.y + 0.34 * (A.y - C.y) }, textes.court, H),
  ])
}

// ---------- Les prismes droits ----------
/** Un cube : ses arêtes égales sont codées, une seule est cotée */
export function cubeCote(arete: string) {
  const c = 110, d = { x: 44, y: -38 }, avant = [{ x: 0, y: 0 }, { x: c, y: 0 }, { x: c, y: -c }, { x: 0, y: -c }]
  const { r, pts } = prismeCavalier(avant, d), g = centreDe(pts)
  const codes = traits(avant[0], avant[3], 1) + traits(avant[3], avant[2], 1) + traits(avant[2], pts[6], 1) + angleDroit(avant[3], avant[0], avant[1], 13)
  return assembler(r + codes, pts, [cote(avant[0], avant[1], arete, g)])
}
/** Un pavé droit : longueur, hauteur, profondeur */
export function paveMesure(l: number, h: number, p: number, textes: [string, string, string]) {
  const s = 200 / Math.max(l, h), borne = (x: number) => Math.max(55, x * s), L = borne(l), H = borne(h), k = Math.min(75, Math.max(34, p * s * 0.45))
  const avant = [{ x: 0, y: 0 }, { x: L, y: 0 }, { x: L, y: -H }, { x: 0, y: -H }]
  const { r, pts } = prismeCavalier(avant, { x: k, y: -k * 0.8 }), g = centreDe(pts)
  return assembler(r, pts, [cote(avant[0], avant[1], textes[0], g), cote(avant[0], avant[3], textes[1], g), cote(avant[1], pts[5], textes[2], g)])
}
/** Un prisme droit dont la base, à l'avant, est un triangle rectangle */
export function prismeTriangleRectangle(a: number, b: number, textes: [string, string, string]) {
  const s = 130 / Math.max(a, b), avant = [{ x: 0, y: 0 }, { x: a * s, y: 0 }, { x: 0, y: -b * s }]
  const { r, pts } = prismeCavalier(avant, { x: 120, y: -58 }), g = centreDe(pts)
  return assembler(r + angleDroit(avant[1], avant[0], avant[2], 13), pts, [cote(avant[0], avant[1], textes[0], g), cote(avant[0], avant[2], textes[1], g), cote(avant[1], pts[4], textes[2], g)])
}
/** Un prisme droit dont la base, à l'avant, est un triangle avec sa hauteur */
export function prismeTriangleHauteur(base: number, h: number, textes: [string, string, string]) {
  const s = Math.min(190 / base, 150 / h), avant = [{ x: 0, y: 0 }, { x: base * s, y: 0 }, { x: base * s * 0.62, y: -h * s }], H = { x: base * s * 0.62, y: 0 }
  const { r, pts } = prismeCavalier(avant, { x: 150, y: -40 }), g = centreDe(pts)
  const bleu = `stroke="${BLEU}"`
  // La hauteur s'écrit dans le triangle, contre son trait et de sa couleur
  const y = -0.38 * h * s, hauteur = cote({ x: H.x, y: y - 1 }, { x: H.x, y: y + 1 }, textes[1], avant[1], BLEU, 5)
  return assembler(r + ligne(avant[2], H, bleu) + angleDroit(avant[2], H, avant[1], 11), pts, [cote(avant[0], avant[1], textes[0], g), hauteur, cote(avant[1], pts[4], textes[2], g)])
}

// ---------- Les cylindres ----------
/** Un cylindre de révolution, penché de `penche` degrés (90 : couché) ; le
 *  rayon ou le diamètre est tracé en bleu sur la base qu'on voit */
export function cylindreCote(rayon: number, h: number, textes: { base: string; h: string }, o: { diametre?: boolean; penche?: number } = {}) {
  const penche = o.penche ?? 0, H = o.penche ? 165 : 125, R = Math.min(62, Math.max(36, H * rayon / h)), e = R * 0.32, O = { x: 0, y: 0 }
  const place = (x: number, y: number) => tourner([{ x, y }], O, penche)[0]
  const C = place(0, -H), M = place(R, -H), N = o.diametre ? place(-R, -H) : C, bas = place(0, 0)
  const r = `<g transform="rotate(${penche})"><ellipse cx="0" cy="${-H}" rx="${R}" ry="${e}"/><path d="M${-R} ${-H}V0A${R} ${e} 0 0 0 ${R} 0V${-H}"/><path d="M${-R} 0A${R} ${e} 0 0 1 ${R} 0" ${POINTILLES}/></g>`
    + ligne(N, M, `stroke="${BLEU}"`) + `<circle cx="${C.x}" cy="${C.y}" r="3" fill="currentColor" stroke="none"/>`
  const pts = [place(-R, 0), place(R, 0), place(0, e), place(-R, -H), place(R, -H), place(0, -H - e)]
  return assembler(r, pts, [cote(N, M, textes.base, bas, BLEU, e + 6), cote(place(-R, 0), place(-R, -H), textes.h, place(0, -H / 2))])
}

// ---------- Les parallélogrammes ----------
export const COULEUR = 'fill="#d9e3f2"'
/** Les noms des sommets, à l'extérieur, et la place qu'ils prennent ;
 *  `aplomb` : juste au-dessus ou au-dessous de chaque sommet */
export function nommer(p: P[], noms: string, aplomb = false): Morceau {
  const g = centreDe(p)
  if (aplomb) { const q = p.map(s => ({ x: s.x, y: s.y + (s.y < g.y ? -17 : 18) })); return { r: q.map((s, i) => nom(s, noms[i], 22)).join(''), pts: q.flatMap(s => [{ x: s.x, y: s.y - 11 }, { x: s.x, y: s.y + 11 }]) } }
  return { r: p.map((q, i) => nomDehors(q, g, noms[i], 22)).join(''), pts: p.map(q => { const l = Math.hypot(q.x - g.x, q.y - g.y) || 1; return { x: q.x + (q.x - g.x) / l * 26, y: q.y + (q.y - g.y) / l * 26 } }) }
}
/** Un point du segment [ab], à la proportion t */
export const entre = (a: P, b: P, t: number): P => ({ x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) })
/** Un parallélogramme de base `base` et de hauteur `h`, décalé de `penche` :
 *  la base et l'autre côté sont cotés, et la hauteur est tracée dedans ou, en
 *  pointillés, dehors ; la figure peut tourner et se voir dans un miroir */
export function parallelogrammeHauteur(base: number, h: number, penche: number, noms: string, textes: { base: string; h: string; cote: string }, o: { dehors?: boolean; tourne?: number; retourne?: boolean } = {}) {
  const s = Math.min((o.tourne ? 190 : 260) / (base + penche), 150 / h), m = miroir(!!o.retourne), O = { x: 0, y: 0 }
  const place = (x: number, y: number) => tourner([m({ x: x * s, y: -y * s })], O, o.tourne ?? 0)[0]
  // En haut à gauche, puis dans le sens de la lecture
  const p = [place(penche, h), place(base + penche, h), place(base, 0), place(0, 0)]
  const x = o.dehors ? -Math.max(0.1 * base, 24 / s) : penche + 0.12 * (base - penche)
  const H1 = place(x, h), H2 = place(x, 0), droite = place(base, h / 2)
  let r = poly(p, COULEUR) + ligne(H1, H2, o.dehors ? POINTILLES : '')
  if (o.dehors) r += ligne(place(x - 12 / s, h), p[0], POINTILLES) + ligne(place(x - 12 / s, 0), p[3], POINTILLES)
  r += angleDroit(H2, H1, o.dehors ? p[0] : p[1], 12) + angleDroit(H1, H2, o.dehors ? p[3] : p[2], 12)
  return assembler(r, [...p, H1, H2], [
    cote(p[0], p[1], textes.base, p[3]), o.tourne ? longueurSur(p[1], p[2], textes.cote, p[0]) : cote(p[1], p[2], textes.cote, p[0]),
    // Dedans, la hauteur s'écrit du côté où il y a le plus de place
    cote(H1, H2, textes.h, o.dehors ? droite : place(x - 1, h / 2)), nommer(p, noms, o.dehors),
  ])
}

// ---------- Les diagonales codées, sans les côtés ----------
/** Les diagonales d'un quadrilatère qu'on ne dessine pas : elles se coupent
 *  en leur milieu, de même longueur, ou perpendiculaires et codées */
export function diagonalesSeules(perpendiculaires: boolean, noms: string, tourne = 0, angle = 70) {
  const O = { x: 0, y: 0 }, u = 105, v = perpendiculaires ? 68 : u, t = perpendiculaires ? 90 : angle
  const [A, B] = [{ x: 0, y: -u }, tourner([{ x: 0, y: -v }], O, t)[0]]
  const p = tourner([A, B, { x: -A.x, y: -A.y }, { x: -B.x, y: -B.y }], O, tourne)
  // Un petit trait à chaque bout marque l'extrémité
  const bout = (q: P) => { const l = Math.hypot(q.x, q.y), n = { x: -q.y / l * 6, y: q.x / l * 6 }; return ligne({ x: q.x - n.x, y: q.y - n.y }, { x: q.x + n.x, y: q.y + n.y }) }
  const r = ligne(p[0], p[2]) + ligne(p[1], p[3]) + p.map((q, i) => bout(q) + traits(O, q, perpendiculaires && i % 2 ? 1 : 2)).join('') + (perpendiculaires ? angleDroit(p[0], O, p[1], 12) : '')
  return assembler(r, p, [nommer(p, noms)])
}

// ---------- Les figures complexes ----------
/** Un triangle rectangle isocèle et un demi-disque sur chacun des côtés de
 *  l'angle droit */
export function triangleEtDemiDisques(cotes: [string, string]) {
  const a = 140, R = a / 2, D = { x: 0, y: 0 }, A = { x: 0, y: -a }, B = { x: a, y: 0 }
  const r = `<path d="M0 ${-a}A${R} ${R} 0 0 0 0 0A${R} ${R} 0 0 0 ${a} 0Z" ${COULEUR}/>` + ligne(A, D, POINTILLES) + ligne(D, B, POINTILLES) + angleDroit(A, D, B, 13)
  const g = { x: 200, y: 0 }
  return assembler(r, [{ x: -R, y: -a }, { x: a, y: R }], [cote(A, D, cotes[0], g, 'currentColor', 5), cote({ x: 0, y: 0 }, B, cotes[1], { x: 0, y: -99 }, 'currentColor', 5)])
}
/** Un parallélogramme percé d'un disque : base, hauteur (dehors), rayon */
export function parallelogrammePerce(base: number, h: number, rayon: number, textes: { base: string; h: string; rayon: string }, retourne = false) {
  const s = 165 / h, m = miroir(retourne), penche = 0.32 * h, R = rayon * s
  const p = [m({ x: 0, y: -h * s }), m({ x: base * s, y: -h * s }), m({ x: (base + penche) * s, y: 0 }), m({ x: penche * s, y: 0 })]
  const C = centreDe(p), H = { x: p[0].x, y: 0 }, M = { x: C.x + R, y: C.y }
  const r = `<path d="M${p.map(q => `${q.x} ${q.y}`).join('L')}ZM${C.x + R} ${C.y}A${R} ${R} 0 1 0 ${C.x - R} ${C.y}A${R} ${R} 0 1 0 ${C.x + R} ${C.y}Z" ${COULEUR} fill-rule="evenodd"/>`
    + ligne(p[0], H, POINTILLES) + ligne(H, p[3], POINTILLES) + angleDroit(p[0], H, p[3], 12)
    + ligne(C, M, `stroke="${BLEU}"`) + `<circle cx="${C.x}" cy="${C.y}" r="3" fill="currentColor" stroke="none"/>`
  return assembler(r, [...p, H], [cote(p[2], p[3], textes.base, p[0]), cote(p[0], H, textes.h, p[1]), { r: texte({ x: C.x + 0.15 * R, y: C.y - 16 }, textes.rayon, `font-size="22" fill="${BLEU}"`), pts: [] }])
}
/** Un parallélogramme prolongé par un triangle de même hauteur : la base du
 *  premier est en bas, celle du second en haut */
export function parallelogrammeEtTriangle(base: number, haut: number, h: number, textes: { base: string; haut: string; h: string }, retourne = false) {
  const penche = 0.4 * h, s = Math.min(330 / (base + haut + penche), 130 / h), m = miroir(retourne), q = (x: number, y: number) => m({ x: x * s, y: -y * s })
  const A = q(0, 0), B = q(base, 0), C = q(base + penche, h), D = q(penche, h), E = q(base + penche + haut, h), x = penche + 0.12 * (base - penche)
  const H1 = q(x, h), H2 = q(x, 0)
  const r = poly([A, B, E, D], COULEUR) + ligne(B, C) + ligne(H1, H2) + angleDroit(H2, H1, C, 12) + angleDroit(H1, H2, B, 12)
  return assembler(r, [A, B, D, E], [cote(A, B, textes.base, D), cote(C, E, textes.haut, B), cote(H1, H2, textes.h, q(x - 1, h / 2))])
}
/** Un disque et le carré dont les sommets sont sur le cercle : la partie
 *  coloriée est entre les deux ; les demi-diagonales du carré sont codées */
export function disqueMoinsCarre(rayon: string, tourne = 0) {
  const R = 95, O = { x: 0, y: 0 }, p = tourner([{ x: 0, y: -R }, { x: R, y: 0 }, { x: 0, y: R }, { x: -R, y: 0 }], O, tourne)
  const r = `<path d="M${-R} 0A${R} ${R} 0 1 0 ${R} 0A${R} ${R} 0 1 0 ${-R} 0ZM${p.map(q => `${q.x} ${q.y}`).join('L')}Z" ${COULEUR} fill-rule="evenodd"/>`
    + ligne(p[0], p[2]) + ligne(p[1], p[3]) + p.map(q => traits(O, q, 1)).join('') + angleDroit(p[1], O, p[2], 12)
  return assembler(r, [{ x: -R, y: -R }, { x: R, y: R }], [cote(entre(O, p[3], 0.35), entre(O, p[3], 0.37), rayon, p[0], 'currentColor', 9)])
}
/** Deux parallélogrammes l'un au-dessus de l'autre, de même base */
export function deuxParallelogrammes(base: number, h1: number, h2: number, textes: { base: string; h1: string; h2: string }, retourne = false) {
  const s = Math.min(230 / base, 165 / (h1 + h2)), m = miroir(retourne), k = Math.max(1, 42 / (h2 * s))
  // Le parallélogramme du bas garde la place d'écrire sa hauteur
  const q = (x: number, y: number) => m({ x: x * s, y: -y * s * (y < 0 ? k : 1) })
  const d1 = 0.16 * h1, d2 = 0.8 * h2
  const haut = [q(0, h1), q(base, h1), q(base + d1, 0), q(d1, 0)], bas = [haut[3], haut[2], q(base + d1 - d2, -h2), q(d1 - d2, -h2)]
  const x = d1 + 0.2 * base, H = q(x, h1), M = q(x, 0), B = q(x, -h2)
  const r = poly(haut, COULEUR) + poly(bas, COULEUR) + ligne(H, B) + angleDroit(H, M, haut[2], 12) + angleDroit(M, H, haut[1], 12) + angleDroit(M, B, bas[2], 12)
    + traits(haut[0], haut[3], 2) + traits(haut[1], haut[2], 2) + traits(bas[0], bas[3], 1) + traits(bas[1], bas[2], 1)
  return assembler(r, [...haut, ...bas], [cote(haut[0], haut[1], textes.base, M), cote(H, M, textes.h1, q(x - 1, 0)), cote(M, B, textes.h2, q(x - 1, 0))])
}

// ---------- Une longueur à trouver dans un quadrilatère ----------
/** Un quadrilatère et ses quatre noms, dans l'ordre ; les longueurs données
 *  sur ses côtés (0 : du 1er au 2e sommet…) ou, avec ses diagonales, du
 *  centre à un sommet ; la longueur cherchée est un « ? » rouge */
function quadrilatereCote(p: P[], noms: string, cotes: Record<number, string>, demis: Record<number, string> | null, angle = false) {
  const O = centreDe(p), rouge = (t: string) => t === '?' ? ROUGE : 'currentColor'
  let r = poly(p)
  if (demis) r += ligne(p[0], p[2]) + ligne(p[1], p[3])
  if (angle) r += angleDroit(p[3], p[0], p[1], 12)
  return assembler(r, p, [
    nommer(p, noms),
    ...Object.entries(cotes).map(([i, t]) => cote(p[+i], p[(+i + 1) % 4], t, O, rouge(t))),
    // Chaque longueur d'une demi-diagonale dans son propre triangle
    ...Object.entries(demis ?? {}).map(([i, t]) => longueurSur(entre(O, p[+i], 0.42), entre(O, p[+i], 0.5), t, p[(+i + 3) % 4])),
  ])
}
export function parallelogrammeCotes(noms: string, a: number, b: number, cotes: Record<number, string>, retourne = false) {
  const s = Math.min(190 / a, 130 / b), h = 0.92 * b * s, d = 0.39 * b * s, x = retourne ? -d : d
  return quadrilatereCote([{ x: 0, y: -h }, { x: a * s, y: -h }, { x: a * s + x, y: 0 }, { x, y: 0 }], noms, cotes, null)
}
/** Un parallélogramme dont les demi-diagonales mesurent u et v */
export function parallelogrammeDiagonales(noms: string, u: number, v: number, demis: Record<number, string>, tourne = 0) {
  const s = 135 / Math.max(u, v), k = (x: number) => Math.max(108, x * s)
  const [A, B] = [{ x: 0, y: -k(u) }, tourner([{ x: 0, y: -k(v) }], { x: 0, y: 0 }, 75)[0]]
  return quadrilatereCote(tourner([A, B, { x: -A.x, y: -A.y }, { x: -B.x, y: -B.y }], { x: 0, y: 0 }, tourne), noms, {}, demis)
}
export function rectangleCotes(noms: string, l: number, h: number, cotes: Record<number, string>, demis: Record<number, string>) {
  const s = 240 / l, L = 240, H = Math.max(150, h * s)
  return quadrilatereCote([{ x: 0, y: -H }, { x: L, y: -H }, { x: L, y: 0 }, { x: 0, y: 0 }], noms, cotes, demis, true)
}

// ---------- Un tableau d'effectifs ----------
/** Un tableau dont chaque case est un texte court ; « ? » est en rouge, comme
 *  une longueur cherchée, et les en-têtes d'une lettre en italique */
export function tableauEffectifs(lignes: string[][]) {
  const l = 74, h = 36, m = 2, L = l * lignes[0].length, H = h * lignes.length
  const traits = [...lignes, null].map((_, i) => ligne({ x: m, y: m + i * h }, { x: m + L, y: m + i * h }, 'stroke-width="1.5"')).join('')
    + [...lignes[0], null].map((_, j) => ligne({ x: m + j * l, y: m }, { x: m + j * l, y: m + H }, 'stroke-width="1.5"')).join('')
  const cases = lignes.flatMap((r, i) => r.map((t, j) => !t ? '' : texte({ x: m + (j + 0.5) * l, y: m + (i + 0.54) * h }, t,
    t === '?' ? `font-size="28" font-weight="700" fill="${ROUGE}"` : `font-size="24"${/^[A-Z]$/.test(t) ? ' font-style="italic"' : ''}`))).join('')
  return svg(L + 2 * m, H + 2 * m, traits + cases)
}
