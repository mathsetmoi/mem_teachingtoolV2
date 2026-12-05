// =============================================================
// LES REPÈRES DE QUESTION, CÔTÉ PROFESSEUR
// La petite fenêtre « Renommer la question » (le bandeau qui suit la
// touche Q, et Publier s'en servent). Le modèle (la fiche de la séance,
// les noms par défaut) est dans seances.ts, « Les repères de question ».
// =============================================================
import { fermerSurLeFond } from './dialogue'
import { LONGUEUR_NOM_QUESTION } from './seances'

/** « Renommer la question » : son nom (facultatif, 60 caractères) ; null :
 *  Annuler ; '' : revenir au nom par défaut */
export function demanderNomDeQuestion(racine: HTMLElement, actuel: string | undefined, parDefaut: string): Promise<string | null> {
  return new Promise(ok => {
    const d = document.createElement('dialog')
    d.className = 'dialogue dialogue-nom-question'
    d.setAttribute('aria-labelledby', 'titre-nom-question')
    const form = document.createElement('form'); form.method = 'dialog'
    form.innerHTML = `<h2 id="titre-nom-question">Renommer la question</h2>
      <p></p>
      <input type="text" class="saisie-nom-question" aria-label="Nom de la question" placeholder="Exercice 2 b, Question de cours…">
      <div class="actions"><button type="button" class="secondaire q-annuler">Annuler</button><button type="submit" class="principal">Renommer</button></div>`
    form.querySelector('p')!.textContent = `Sans nom, elle s'appelle « ${parDefaut} ». Les élèves voient ce nom dans le replay.`
    const champ = form.querySelector('input')!
    champ.maxLength = LONGUEUR_NOM_QUESTION; champ.value = actuel ?? ''
    let reponse: string | null = null
    form.querySelector('.q-annuler')!.addEventListener('click', () => { reponse = null; d.close() })
    form.addEventListener('submit', e => { e.preventDefault(); reponse = champ.value.trim().slice(0, LONGUEUR_NOM_QUESTION); d.close() })
    d.append(form)
    d.addEventListener('close', () => { d.remove(); ok(reponse) })
    fermerSurLeFond(d, () => d.close())
    racine.appendChild(d)
    d.showModal()
    champ.focus(); champ.select()
  })
}
