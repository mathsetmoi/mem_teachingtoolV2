// =============================================================
// LES FIGURES DES TRIANGLES
// Des triangles comme dans un manuel : leurs angles et leurs côtés, donnés ou
// cherchés (« ? »), leurs droites particulières, et leur aire avec le pied de
// la hauteur nommé. L'écriture des longueurs et des noms est celle de
// figures-grandeurs.ts.
// =============================================================
import { angleDroit, arcAngle, ligne, milieu, nom, type P, poly, texte, tourner, traits } from './figures'
import { assembler, BLEU, centreDe, COULEUR, cote, entre, miroir, type Morceau, nommer, POINTILLES, ROUGE } from './figures-grandeurs'

const O: P = { x: 0, y: 0 }

// ---------- Angles et côtés ----------
/** La mesure de l'angle de sommet s, écrite entre ses deux côtés, d'autant
 *  plus loin du sommet que l'angle est petit */
function mesureAngle(s: P, a: P, b: P, t: string): Morceau {
  const u = { x: a.x - s.x, y: a.y - s.y }, v = { x: b.x - s.x, y: b.y - s.y }, lu = Math.hypot(u.x, u.y), lv = Math.hypot(v.x, v.y)
  const w = { x: u.x / lu + v.x / lv, y: u.y / lu + v.y / lv }, lw = Math.hypot(w.x, w.y)
  const demi = Math.acos(Math.min(1, lw / 2)), d = Math.min(88, Math.max(46, 23 / Math.sin(demi)))
  const c = { x: s.x + w.x / lw * d, y: s.y + w.y / lw * d }, cherche = t === '?'
  return { r: arcAngle(s, a, b, 25) + texte(c, t, cherche ? `font-size="30" font-weight="700" fill="${ROUGE}"` : 'font-size="22"'), pts: [] }
}
/** Un triangle dont les deux premiers angles mesurent `angles` ; les textes
 *  des trois angles et des trois côtés (0 : du 1er au 2e sommet…), le codage
 *  des côtés, et le sommet de l'angle droit */
export function triangleMesures(noms: string, angles: [number, number], o: { angles?: Record<number, string>; cotes?: Record<number, string>; codes?: number[]; droit?: number; tourne?: number }) {
  const [a, b] = angles.map(x => x * Math.PI / 180), k = Math.sin(b) / Math.sin(a + b)
  let p = [O, { x: 1, y: 0 }, { x: k * Math.cos(a), y: -k * Math.sin(a) }]
  p = tourner(p, O, o.tourne ?? 0)
  const larg = Math.max(...p.map(q => q.x)) - Math.min(...p.map(q => q.x)), haut = Math.max(...p.map(q => q.y)) - Math.min(...p.map(q => q.y))
  const s = Math.min(260 / larg, 185 / haut)
  p = p.map(q => ({ x: q.x * s, y: q.y * s }))
  const g = centreDe(p), suivant = (i: number) => p[(i + 1) % 3], precedent = (i: number) => p[(i + 2) % 3]
  const r = poly(p) + (o.codes ?? []).map((n, i) => n ? traits(p[i], suivant(i), n) : '').join('') + (o.droit === undefined ? '' : angleDroit(precedent(o.droit), p[o.droit], suivant(o.droit), 15))
  return assembler(r, p, [
    nommer(p, noms),
    ...Object.entries(o.angles ?? {}).map(([i, t]) => mesureAngle(p[+i], precedent(+i), suivant(+i), t)),
    ...Object.entries(o.cotes ?? {}).map(([i, t]) => cote(p[+i], suivant(+i), t, g, t === '?' ? ROUGE : 'currentColor', 15)),
  ])
}

// ---------- Les droites particulières ----------
export type Particuliere = 'mediatrice' | 'mediane' | 'hauteur' | 'bissectrice'
/** Un triangle et l'une de ses droites, codée : la médiatrice (d) du côté des
 *  deux derniers sommets, la bissectrice (d) de l'angle du premier, sa médiane
 *  ou sa hauteur, qui passe par le point `pied` (dehors pour la hauteur) */
export function droiteParticuliere(sorte: Particuliere, noms: string, pied: string, tourne = 0, retourne = false) {
  const m = miroir(retourne), bleu = `stroke="${BLEU}"`, place = (x: number, y: number) => tourner([m({ x, y })], O, tourne)[0]
  const x = { mediatrice: 70, mediane: 45, hauteur: 245, bissectrice: 60 }[sorte]
  const A = place(x, -140), B = place(0, 0), C = place(sorte === 'hauteur' ? 165 : 210, 0), p = [A, B, C]
  let r = poly(p), M: P
  const plus: Morceau[] = []
  /** La droite [ab], prolongée des deux côtés, en bleu ; (d) écrit au bout */
  const droite = (a: P, b: P, avant: number, apres: number, nommee: boolean) => {
    const l = Math.hypot(b.x - a.x, b.y - a.y), u = { x: (b.x - a.x) / l, y: (b.y - a.y) / l }
    const d = { x: a.x - avant * u.x, y: a.y - avant * u.y }, f = { x: b.x + apres * u.x, y: b.y + apres * u.y }
    r += ligne(d, f, bleu)
    const t = { x: f.x - 10 * u.x + 24 * Math.abs(u.y), y: f.y - 10 * u.y + 20 * Math.abs(u.x) }
    if (nommee) plus.push({ r: `<g fill="${BLEU}">${texte(t, '(d)', `font-size="22" font-style="italic" fill="${BLEU}"`)}</g>`, pts: [{ x: t.x - 18, y: t.y - 12 }, { x: t.x + 18, y: t.y + 12 }] })
    plus.push({ r: '', pts: [d, f] })
  }
  if (sorte === 'mediatrice') {
    M = milieu(B, C)
    droite(place(105, -150), place(105, 48), 0, 0, true)
    r += angleDroit(C, M, place(105, -50), 13) + traits(B, M, 2) + traits(M, C, 2)
  } else if (sorte === 'mediane') {
    M = milieu(B, C)
    droite(A, M, 22, 34, false)
    r += traits(B, M, 2) + traits(M, C, 2)
    const t = place(105 + 24, 20)
    plus.push({ r: nom(t, pied, 22), pts: [t] })
  } else if (sorte === 'hauteur') {
    M = place(x, 0)
    droite(A, M, 26, 34, false)
    r += ligne(C, M, POINTILLES) + angleDroit(A, M, C, 13)
    const t = place(x + 20, 16)
    plus.push({ r: nom(t, pied, 22), pts: [place(x + 32, 28)] })
  } else {
    // La bissectrice partage l'angle de A : une direction au milieu des deux
    const u = entre(A, B, 1 / Math.hypot(B.x - A.x, B.y - A.y)), v = entre(A, C, 1 / Math.hypot(C.x - A.x, C.y - A.y)), w = milieu(u, v)
    const l = Math.hypot(w.x - A.x, w.y - A.y), vers = (d: number): P => ({ x: A.x + (w.x - A.x) / l * d, y: A.y + (w.y - A.y) / l * d })
    droite(A, vers(185), 0, 0, true)
    // Le même double trait sur les deux moitiés de l'angle
    const milieuArc = (c: P) => { const n = Math.hypot(c.x - A.x, c.y - A.y), e = vers(1), z = { x: (c.x - A.x) / n + e.x - A.x, y: (c.y - A.y) / n + e.y - A.y }, k = Math.hypot(z.x, z.y); return { x: z.x / k, y: z.y / k } }
    r += arcAngle(A, B, C, 38)
    for (const c of [B, C]) {
      const z = milieuArc(c), n = { x: -z.y, y: z.x }
      for (const d of [-3, 3]) r += ligne({ x: A.x + 31 * z.x + d * n.x, y: A.y + 31 * z.y + d * n.y }, { x: A.x + 45 * z.x + d * n.x, y: A.y + 45 * z.y + d * n.y }, 'stroke-width="1.8"')
    }
  }
  // Le sommet d'où part une droite prolongée : son nom, à côté de la droite
  if (pied && (sorte === 'mediane' || sorte === 'hauteur')) {
    const t = sorte === 'mediane' ? place(x + 15, -155) : place(x + 19, -144)
    plus.push({ r: nom(t, noms[0], 22), pts: [t] })
    noms = ' ' + noms.slice(1)
  }
  return assembler(r, p, [nommer(p, noms), ...plus])
}

// ---------- L'aire, avec le pied de la hauteur ----------
/** Un triangle de base `base`, sa hauteur `h` tracée jusqu'au point H, à
 *  l'abscisse `pied` (dehors s'il dépasse la base) ; les longueurs écrites
 *  sont celles des textes donnés. `total` cote la base jusqu'à H, `morceaux`
 *  les deux parties de la base, `cotes` les deux autres côtés */
export function triangleAire(noms: string, base: number, pied: number, h: number, textes: { base?: string; h: string; total?: string; morceaux?: [string, string]; cotes?: [string, string] | [string] }, o: { tourne?: number; retourne?: boolean } = {}) {
  const dehors = pied > base, s = Math.min(270 / Math.max(base, pied), 160 / h), m = miroir(!!o.retourne)
  const place = (x: number, y: number) => tourner([m({ x: x * s, y: -y * s })], O, o.tourne ?? 0)[0]
  const A = place(pied, h), B = place(0, 0), C = place(base, 0), H = place(pied, 0), p = [A, B, C], bas = 1 / s
  let r = poly(p, COULEUR) + ligne(A, H, dehors ? POINTILLES : `stroke="${BLEU}"`) + angleDroit(A, H, B, 13)
  if (dehors) r += ligne(C, H, POINTILLES)
  /** Une double flèche sous la base, de 0 à x */
  const fleche = (x: number, y: number) => {
    const d = place(0, -y * bas), f = place(x, -y * bas), e = 8 * bas
    r += ligne(d, f, 'stroke-width="1.4"')
    for (const [q, c] of [[d, e], [f, x - e]] as [P, number][]) r += ligne(q, place(c, (-y + 5) * bas), 'stroke-width="1.4"') + ligne(q, place(c, (-y - 5) * bas), 'stroke-width="1.4"')
    return [d, f] as const
  }
  const cotes: Morceau[] = []
  // Dedans, le pied H s'écrit sous la base : la longueur va sur une flèche
  if (textes.base) cotes.push(dehors ? cote(B, C, textes.base, A) : cote(...fleche(base, 38), textes.base, A, 'currentColor', 5))
  if (textes.total) cotes.push(cote(...fleche(pied, 38), textes.total, A, 'currentColor', 5))
  if (textes.morceaux) cotes.push(cote(B, H, textes.morceaux[0], A), cote(H, C, textes.morceaux[1], A))
  if (textes.cotes) { cotes.push(cote(A, B, textes.cotes[0], C)); if (textes.cotes[1]) cotes.push(cote(A, C, textes.cotes[1], B)) }
  // La hauteur s'écrit dehors, ou dedans dans la plus grande partie
  const t = o.tourne ? 0.36 : 0.5
  cotes.push(cote(entre(H, A, t), entre(H, A, t + 0.02), textes.h, dehors || pied < base / 2 ? place(pied - 1, 0) : place(pied + 1, 0), dehors ? 'currentColor' : BLEU, 6))
  const nH = dehors ? place(pied + 16 * bas, -14 * bas) : place(pied, -18 * bas)
  cotes.push({ r: nom(nH, 'H', 20), pts: dehors ? [place(pied + 28 * bas, -26 * bas)] : [nH] })
  // Le bout de la base, à l'écart de son prolongement
  if (dehors) { const t = place(base, -17 * bas); cotes.push({ r: nom(t, noms[2], 22), pts: [t] }); noms = noms.slice(0, 2) + ' ' }
  return assembler(r, p, [nommer(p, noms), ...cotes])
}
