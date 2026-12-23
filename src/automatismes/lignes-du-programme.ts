// =============================================================
// RANGER LES QUESTIONS D'UN MANUEL
// Le professeur choisit des questions dans un manuel et dit sous quelle
// ligne du programme de 5e chacune va : une ligne de la liste officielle
// (OFFI) ou un ou plusieurs objectifs d'apprentissage (OBJ).
// =============================================================
import { rangerSousObjectif } from '../objectifs-flash'
import type { Automatisme, Question } from './outils'

export type Modele = [id: string, titre: string, generer: () => Question]

/** Une ligne de la liste officielle, par son rang dans le domaine */
export const offi = (theme: string, competence: number, programme: string, modeles: Modele[]): Automatisme[] =>
  modeles.map(([id, titre, generer]) => ({ id, titre, theme, programme, competence, generer }))

/** Un objectif d'apprentissage (ou plusieurs), par son rang dans le domaine ;
 *  `suffixe` distingue l'exemplaire d'une question qui est aussi dans la liste
 *  officielle */
export const obj = (theme: string, k: number | number[], programme: string, modeles: Modele[], suffixe = ''): Automatisme[] =>
  modeles.map(([nom, titre, generer]) => {
    const id = nom + suffixe
    rangerSousObjectif('5e', id, theme, k)
    return { id, titre, theme, programme, application: true, generer }
  })
