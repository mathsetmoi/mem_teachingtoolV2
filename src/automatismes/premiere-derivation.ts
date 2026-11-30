// =============================================================
// LES AUTOMATISMES DE 1re : DÉRIVATION (LES DROITES)
// Le professeur a revu, le 30 novembre 2026, les trois lignes OFFI du
// domaine, rangées dans le sous-domaine « Fonctions et représentations » (le
// titre du bloc dans la liste du programme). Les trois exercices d'avant
// restent dans lycee.ts (le tracé montre maintenant la droite à la
// correction) ; ici, les nouveaux exercices et les questions de cours en
// phrases à compléter, écrites avec y = ax + b (son choix). Les trois
// anciennes questions de cours y sont reprises (ligne 1).
// Ses règles : réponses courtes ; jamais une chance sur deux ; jamais la
// liste des réponses ; rien de fixe ; pas de calculatrice.
// =============================================================
import * as F from '../figures'
import type { Automatisme, Facon, Question, QuestionCours } from './outils'
import { choix, coord, ent, nb, notions, pt, pts, relNonNul } from './outils'
import { phraseATrou } from './seconde-nombres-reels'
import { fracDec, polynome } from './lycee-outils'

const D = 'Dérivation'
/** Les phrases de la liste officielle, dans l'ordre des lignes du domaine */
const LIGNES = [
  'Tracer une droite donnée par son équation réduite ou par un point et son coefficient directeur.',
  'Lire graphiquement l’équation réduite d’une droite.',
  'Déterminer le coefficient directeur d’une droite à partir des coordonnées de deux de ses points.',
]
function exo(k: number, id: string, titre: string, generer: () => Question): Automatisme {
  return { id: `1re-der-${id}`, theme: D, titre, competence: k, programme: LIGNES[k], generer }
}
const NOMS: [string, string][] = [['(d)', '(d)'], ['(D)', '(D)'], ['(\\Delta)', '(Δ)'], ['(d_1)', '(d₁)']]
/** Une droite lisible sur le quadrillage : coefficient n/d simple, ordonnée à l'origine entière */
function droiteLisible() {
  for (;;) {
    const [n, d] = choix<[number, number]>([[1, 1], [2, 1], [3, 1], [-1, 1], [-2, 1], [-3, 1], [1, 2], [-1, 2], [3, 2], [-3, 2], [2, 3], [-2, 3], [1, 3], [-1, 3]])
    const b = ent(-3, 3)
    if (Math.abs(b + n) > 4) continue
    const [enLatex, dessin] = choix(NOMS)
    return { n, d, b, enLatex, figure: F.droiteRepere(n / d, b, dessin) }
  }
}

export const AUTOMATISMES_1RE_DERIVATION: Automatisme[] = [
  // ---------- Ligne 1 : tracer une droite ----------
  exo(0, 'axe-ordonnees', 'Où la droite coupe l’axe des ordonnées', () => {
    const a = relNonNul(1, 3), b = relNonNul(1, 4)
    return { enonce: `En quel point la droite d'équation $y = ${polynome([a, b])}$ coupe-t-elle l'axe des ordonnées ?`, reponse: coord(0, b), figureReponse: F.droiteRepere(a, b, '(d)', [{ x: 0, y: b }]) }
  }),
  exo(0, 'equation-point-coef', 'L’équation d’un point et d’un coefficient directeur', () => {
    const a = relNonNul(1, 4), b = relNonNul(1, 5)
    return { enonce: `Donner l'équation réduite de la droite qui passe par $${coord(0, b)}$ et a pour coefficient directeur $${nb(a)}$.`, reponse: `y = ${polynome([a, b])}` }
  }),
  // ---------- Ligne 2 : lire l'équation réduite ----------
  exo(1, 'lire-coefficient', 'Lire le coefficient directeur', () => {
    const l = droiteLisible()
    return { enonce: `Lire le coefficient directeur de la droite $${l.enLatex}$.`, figure: l.figure, reponse: fracDec(l.n, l.d) }
  }),
  exo(1, 'lire-ordonnee', 'Lire l’ordonnée à l’origine', () => {
    const l = droiteLisible()
    return { enonce: `Lire l'ordonnée à l'origine de la droite $${l.enLatex}$.`, figure: l.figure, reponse: nb(l.b) }
  }),
  exo(1, 'lire-verticale', 'Une droite parallèle à l’axe des ordonnées', () => {
    const c = relNonNul(1, 4), [enLatex, dessin] = choix(NOMS)
    return { enonce: `Lire l'équation de la droite $${enLatex}$.`, figure: F.droiteVerticale(c, dessin), reponse: `x = ${nb(c)}` }
  }),
  // ---------- Ligne 3 : coefficient directeur par le calcul ----------
  exo(2, 'origine', 'Par l’origine et un point', () => {
    const A = pt(), xa = relNonNul(1, 6), ya = relNonNul(1, 8)
    return { enonce: `La droite passe par l'origine du repère et par $${A}${coord(xa, ya)}$. Quel est son coefficient directeur ?`, reponse: fracDec(ya, xa) }
  }),
  exo(2, 'ordonnee-manquante', 'Retrouver une ordonnée', () => {
    const [A, B] = pts(2), m = relNonNul(1, 4), xa = ent(-4, 4), ya = ent(-5, 5), dx = relNonNul(1, 3)
    return { enonce: `La droite $(${A}${B})$ a pour coefficient directeur $${nb(m)}$, avec $${A}${coord(xa, ya)}$ et $${B}(${nb(xa + dx)}\\,;\\,y_${B})$. Calculer $y_${B}$.`, reponse: `y_${B} = ${nb(ya + m * dx)}` }
  }),
]

// ---------- Les questions de cours (phrases à compléter) ----------
function notion(k: number, i: number, titre: string, ...facons: Facon[]): QuestionCours {
  const [q] = notions(D, [[titre, ...facons]], '1re-')
  return { ...q, id: `cours-1re-${D}-${i}`, competence: k }
}
const uneDroite = () => { const a = relNonNul(1, 4), b = relNonNul(1, 5); return { a, b, eq: `y = ${polynome([a, b])}` } }
export const COURS_1RE_DERIVATION: QuestionCours[] = [
  notion(0, 100, 'Tracer une droite', () => { const { a, b, eq } = uneDroite(); return phraseATrou(`Pour tracer la droite d'équation $${eq}$, il suffit de connaître [deux] de ses points, par exemple [$${coord(0, b)}$] et $${coord(1, a + b)}$.`) }),
  notion(0, 101, 'L’ordonnée à l’origine', () => { const { b, eq } = uneDroite(); return phraseATrou(`La droite d'équation $y = ax + b$ coupe l'axe des ordonnées au point [$(0\\,;\\,b)$] : pour $${eq}$, c'est [$${coord(0, b)}$].`) }),
  notion(0, 102, 'Le coefficient directeur', () => { const { a, eq } = uneDroite(); return phraseATrou(`Sur la droite d'équation $y = ax + b$, quand $x$ augmente de $1$, $y$ varie de [$a$] : pour $${eq}$, de [$${nb(a)}$].`) }),
  notion(1, 103, 'L’équation réduite', () => phraseATrou('Une droite non parallèle à l’axe des ordonnées a une équation réduite de la forme [$y = ax + b$] ; une droite parallèle à l’axe des ordonnées, de la forme [$x = c$].')),
  notion(1, 104, 'Lire l’ordonnée à l’origine', () => phraseATrou('Sur le graphique, l’ordonnée à l’origine $b$ se lit sur l’axe des [ordonnées], là où la droite le [coupe].')),
  notion(1, 105, 'Lire le coefficient directeur', () => phraseATrou('Le coefficient directeur $a$ est le déplacement [vertical] quand on avance de [$1$] horizontalement.')),
  notion(2, 106, 'Le coefficient directeur de (AB)', () => { const [A, B] = pts(2); return phraseATrou(`Avec $${A}(x_${A}\\,;\\,y_${A})$ et $${B}(x_${B}\\,;\\,y_${B})$, le coefficient directeur de la droite $(${A}${B})$ est [$\\frac{y_${B} - y_${A}}{x_${B} - x_${A}}$].`) }),
  notion(2, 107, 'Deux points de même abscisse', () => { const [A, B] = pts(2); return phraseATrou(`Si $x_${A} = x_${B}$, la droite $(${A}${B})$ est parallèle à l'axe des [ordonnées] et n'a pas de [coefficient directeur].`) }),
  notion(2, 108, 'Deux points de même ordonnée', () => { const [A, B] = pts(2); return phraseATrou(`Si $y_${A} = y_${B}$, la droite $(${A}${B})$ est parallèle à l'axe des [abscisses] et son coefficient directeur est [$0$].`) }),
]
