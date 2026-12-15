// =============================================================
// LA FICHE DE L'ÉLÈVE ABSENT, « ÉNONCÉS SEULS »
// Une case de Publier (sous les questions de la séance) : les pages de la
// fiche n'ont alors pas les corrections des questions « Cherche d'abord ».
// Ce qui est retiré d'une page : tout ce qui y est apparu pendant la
// correction d'une telle question, c'est-à-dire entre son repère (touche Q)
// et l'arrêt suivant du replay (la question suivante, ou une autre page).
// Les images (une page de PDF, une capture, la calculatrice) restent : ce
// sont des énoncés. Ce fichier ne lit que le film ; il est testé sous Node
// (tests/enonces-seuls.test.ts).
// =============================================================
import type { Forme } from '../types'
import type { Bobine } from '../revoir/bobine'

/** Les formes apparues pendant la correction d'une question « Cherche
 *  d'abord » (leurs identifiants) */
export function formesDesCorrections(b: Bobine): Set<string> {
  const r = new Set<string>()
  b.chapitres.forEach((ch, c) => {
    if (!ch.question?.cherche) return
    // L'image ch.i est celle du premier geste de la correction (l'image 0 :
    // l'état de départ, quand la question est posée avant tout geste)
    for (let k = Math.max(1, ch.i), fin = b.finDuChapitre(c); k <= fin; k++) for (const id of b.ajoutees(k)) r.add(id)
  })
  return r
}

/** Les formes d'une page, sans les corrections (les images restent) */
export function sansLesCorrections(formes: Iterable<Forme>, corrections: ReadonlySet<string>): Forme[] {
  return [...formes].filter(f => f.type === 'image' || !corrections.has(f.id))
}
