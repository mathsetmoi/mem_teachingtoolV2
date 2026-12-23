// =============================================================
// LES FIGURES DES AIRES ET DES VOLUMES
// Des figures cotées comme dans un manuel : triangles avec leur hauteur et
// des longueurs inutiles, prismes droits en perspective cavalière, cylindres
// debout, couchés ou penchés. Les longueurs s'écrivent toujours à
// l'horizontale, à l'extérieur de la figure ; elles sont tirées au hasard par
// l'exercice, et la figure garde à peu près leurs proportions.
// =============================================================
import { angleDroit, cadre, ligne, milieu, type P, poly, prismeCavalier, texte, tourner, traits } from './figures'

const GRANDE = 'fig fig-grande', POINTILLES = 'stroke-dasharray="6 5"', BLEU = '#1f5fbf'
const LARGEUR_LETTRE = 11.5

/** Un morceau de dessin, et les points qu'il doit garder dans le cadre */
interface Morceau { r: string; pts: P[] }
/** La longueur `t` du segment [ab], écrite du côté opposé au point `dedans` */
function cote(a: P, b: P, t: string, dedans: P, couleur = 'currentColor', ecart = 9): Morceau {
  const m = milieu(a, b), l = Math.hypot(b.x - a.x, b.y - a.y) || 1
  let n = { x: -(b.y - a.y) / l, y: (b.x - a.x) / l }
  if ((m.x - dedans.x) * n.x + (m.y - dedans.y) * n.y < 0) n = { x: -n.x, y: -n.y }
  const demi = t.length * LARGEUR_LETTRE / 2, d = ecart + Math.abs(n.x) * demi + Math.abs(n.y) * 11
  const c = { x: m.x + n.x * d, y: m.y + n.y * d }
  return { r: texte(c, t, `font-size="22" fill="${couleur}"`), pts: [{ x: c.x - demi, y: c.y - 11 }, { x: c.x + demi, y: c.y + 11 }] }
}
const assembler = (r: string, pts: P[], cotes: Morceau[]) =>
  cadre([...pts, ...cotes.flatMap(c => c.pts)], r + cotes.map(c => c.r).join(''), 8, GRANDE)
const centreDe = (p: P[]) => ({ x: p.reduce((s, q) => s + q.x, 0) / p.length, y: p.reduce((s, q) => s + q.y, 0) / p.length })
/** Une figure vue dans un miroir, une fois sur deux */
const miroir = (oui: boolean) => (q: P): P => ({ x: oui ? -q.x : q.x, y: q.y })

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
