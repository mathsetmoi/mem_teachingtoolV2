// =============================================================
// LES AUTOMATISMES DE 1re : ÉQUATIONS, FONCTIONS POLYNÔMES DU SECOND DEGRÉ
// Le professeur a revu, le 30 novembre 2026, les trois lignes OFFI du
// domaine, qu'il range dans le sous-domaine « Calcul numérique et
// algébrique » (le titre du bloc dans la liste du programme). Les quatre
// exercices d'avant restent dans lycee.ts (sans « S = » dans les réponses,
// son choix) ; ici, les nouveaux exercices et les questions de cours en
// phrases à compléter, qui remplacent les anciennes (la question « quel est
// son signe pour x > r ? » est retirée : une chance sur deux).
// Ses règles : réponses courtes ; jamais une chance sur deux ; jamais la
// liste des réponses ; rien de fixe ; pas de calculatrice.
// =============================================================
import type { Automatisme, Facon, Question, QuestionCours } from './outils'
import { choix, ent, nb, notions, relNonNul } from './outils'
import { phraseATrou } from './seconde-nombres-reels'
import { facteur, fracDec, intervalle, polynome, solutions } from './lycee-outils'

const D = 'Équations, fonctions polynômes du second degré'
/** Les phrases de la liste officielle, dans l'ordre des lignes du domaine */
const LIGNES = [
  'Déterminer les solutions d’une équation produit nul.',
  'Déterminer le signe d’une expression factorisée du second degré.',
  'Développer, factoriser, réduire une expression algébrique simple.',
]
const pgcd = (a: number, b: number): number => b ? pgcd(b, a % b) : Math.abs(a)
function exo(k: number, id: string, titre: string, generer: () => Question): Automatisme {
  return { id: `1re-sd-${id}`, theme: D, titre, competence: k, programme: LIGNES[k], generer }
}

export const AUTOMATISMES_1RE_SECOND_DEGRE: Automatisme[] = [
  // ---------- Ligne 1 : équation produit nul ----------
  exo(0, 'carre-nul', 'Un carré nul', () => {
    const a = choix([1, 1, 2, 3, 4]), b = relNonNul(1, 9)
    return { enonce: `Résoudre : $${facteur(a, b)}^2 = 0$`, reponse: solutions([fracDec(-b, a)]) }
  }),
  // ---------- Ligne 2 : signe d'une expression factorisée ----------
  exo(1, 'signe-x', 'Le signe de x(x − r)', () => {
    const r = relNonNul(1, 8), s = choix(['>', '<', '\\geqslant', '\\leqslant'])
    const [g, d] = r > 0 ? [0, r] : [r, 0]
    const exterieur = s === '>' || s === '\\geqslant', ferme = s === '\\geqslant' || s === '\\leqslant'
    const rep = exterieur ? `${intervalle('-\\infty', nb(g), false, ferme)} \\cup ${intervalle(nb(d), '+\\infty', ferme, false)}` : intervalle(nb(g), nb(d), ferme, ferme)
    return { enonce: `Résoudre : $x${facteur(1, -r)} ${s} 0$`, reponse: rep }
  }),
  // ---------- Ligne 3 : développer, factoriser ----------
  exo(2, 'factoriser-x', 'Factoriser par x', () => {
    for (;;) {
      const g = ent(1, 5), u = ent(1, 4), v = relNonNul(1, 7)
      if (pgcd(u, v) !== 1 || g * u === 1) continue
      return { enonce: `Factoriser : $${polynome([g * u, g * v, 0])}$`, reponse: `${g === 1 ? '' : g}x${facteur(u, v)}` }
    }
  }),
  exo(2, 'developper-carre', 'Développer un carré', () => {
    const a = choix([1, 1, 2, 3]), b = relNonNul(1, 9)
    return { enonce: `Développer : $${facteur(a, b)}^2$`, reponse: polynome([a * a, 2 * a * b, b * b]) }
  }),
]

// ---------- Les questions de cours (phrases à compléter) ----------
function notion(k: number, i: number, titre: string, ...facons: Facon[]): QuestionCours {
  const [q] = notions(D, [[titre, ...facons]], '1re-')
  return { ...q, id: `cours-1re-${D}-${i}`, competence: k }
}
const LETTRES = [['A', 'B'], ['a', 'b'], ['U', 'V'], ['P', 'Q'], ['u', 'v']]
export const COURS_1RE_SECOND_DEGRE: QuestionCours[] = [
  notion(0, 100, 'L’équation produit nul', () => phraseATrou('Un produit est nul si et seulement si [l’un au moins] de ses [facteurs] est nul.')),
  notion(0, 101, 'Un produit nul', () => { const [a, b] = choix(LETTRES); return phraseATrou(`$${a} \\times ${b} = 0$ si et seulement si [$${a} = 0$] ou [$${b} = 0$].`) }),
  notion(1, 102, 'Le signe de ax + b', () => phraseATrou('Avec $a \\neq 0$, $ax + b$ s’annule en $x =$ [$-\\frac{b}{a}$] et, à droite de cette valeur, a le signe de [$a$].')),
  notion(1, 103, 'Le signe d’un produit', () => phraseATrou('Pour étudier le signe d’un produit, on étudie le signe de chaque [facteur] dans un [tableau de signes].')),
  notion(1, 104, 'Le signe de a(x − x₁)(x − x₂)', () => phraseATrou('$a(x - x_1)(x - x_2)$ a le signe de [$a$] à l’[extérieur] des racines $x_1$ et $x_2$.')),
  notion(2, 105, 'Développer', () => phraseATrou('Développer, c’est transformer un [produit] en [somme].')),
  notion(2, 106, 'Factoriser', () => phraseATrou('Factoriser, c’est transformer une [somme] en [produit].')),
  notion(2, 107, 'Développer un produit', () => { const [a, b] = choix(LETTRES), [c, d] = choix([['c', 'd'], ['p', 'q'], ['m', 'n'], ['x', 'y']]); return phraseATrou(`$(${a} + ${b})(${c} + ${d}) =$ [$${a}${c} + ${a}${d} + ${b}${c} + ${b}${d}$].`) }),
  notion(2, 108, 'Factoriser par un facteur commun', () => { const [a, b] = choix(LETTRES), k = choix(['k', '3', 'x', '(x + 1)']); return phraseATrou(`$${k}${a} + ${k}${b} =$ [$${k}(${a} + ${b})$].`) }),
  notion(2, 109, 'Développer avec un facteur commun', () => { const [a, b] = choix(LETTRES), k = choix(['k', '3', 'x', '(x + 1)']); return phraseATrou(`$${k}(${a} + ${b}) =$ [$${k}${a} + ${k}${b}$].`) }),
]
