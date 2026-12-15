// Les repères de question : pendant le cours, la touche Q note un repère
// dans la fiche de la séance (hors film, hors annulation). Dans le replay,
// chacun ouvre un chapitre « question » au geste qui le suit : l'élève
// s'y arrête avant la correction. Un ancien film, sans repères, ne change pas.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Tableau } from '../src/document'
import type { Trait } from '../src/types'
import { nomDeQuestion, questionsDe } from '../src/seances'
import { exporter, pagesAPublier, seancesDuTableau } from '../src/revoir/exporter'
import { Bobine } from '../src/revoir/bobine'
import { formesDesCorrections, sansLesCorrections } from '../src/publication/enonces'
import { ficheDeLaSeance } from '../src/resume/collecte'
import { faitEnClasse } from '../src/resume/fiche'

const LUNDI = new Date('2026-12-07T10:00:00').getTime()
let horloge = LUNDI
let numero = 0
beforeEach(() => { horloge = LUNDI; vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(horloge) })
afterEach(() => vi.useRealTimers())

async function attendre(ms: number) { horloge += ms; vi.setSystemTime(horloge); await Promise.resolve(); await Promise.resolve() }
function trait(x: number, id = 'T' + numero++): Trait {
  return { id, type: 'trait', x, y: 0, z: numero++, auteur: 'moi', pts: [0, 0, 0.5, 40, 5, 0.5, 80, 0, 0.5], couleur: '#1b2230', taille: 3, opacite: 1, pression: false }
}
async function geste(t: Tableau, page: string, x = 0, id?: string) {
  t.pageVue = page
  t.nouveauGeste(); t.poser(page, trait(x, id))
  await attendre(800)
}

/** Une séance : l'énoncé (2 gestes), un repère, la correction (2 gestes),
 *  puis une page 2 avec un repère nommé et sa correction */
async function seanceAvecDeuxQuestions() {
  const t = new Tableau(null)
  const p1 = t.ajouterPage('blanc', 0); await attendre(100)
  t.migrerSeances()
  const s = t.derniereSeance()!.id
  await geste(t, p1, 0, 'ENONCE1'); await geste(t, p1, 100, 'ENONCE2')
  const q1 = Date.now()
  expect(t.poserQuestion(s, { t: q1, page: p1, vue: { x: -10, y: -20, l: 400, h: 300 } })).toBe(true)
  await attendre(5000)
  await geste(t, p1, 200, 'CORR1'); await geste(t, p1, 300, 'CORR2')
  const p2 = t.ajouterPage('blanc', 1); await attendre(100)
  await geste(t, p2, 0, 'ENONCE3')
  const q2 = Date.now()
  t.poserQuestion(s, { t: q2, page: p2, nom: 'Exercice 2 b' })
  await attendre(3000)
  await geste(t, p2, 100, 'CORR3')
  return { t, s, p1, p2, q1, q2 }
}

function filmDe(t: Tableau, s: string) {
  const se = seancesDuTableau(t)!.find(x => x.id === s)!
  return exporter(t, { de: se.de, a: se.a, pages: pagesAPublier(t, se), titre: 'Lundi' }, { instruments: false })
}

describe('les repères de question dans la fiche de la séance', () => {
  it('se notent, se lisent dans l\'ordre, se renomment, se suppriment', async () => {
    const { t, s, p1, q1, q2 } = await seanceAvecDeuxQuestions()
    let l = t.seancesDuClasseur().find(x => x.id === s)!.questions
    expect(l.map(q => q.t)).toEqual([q1, q2])
    expect(l.map((q, i) => nomDeQuestion(q, i))).toEqual(['Question 1', 'Exercice 2 b'])
    expect(l[0]).toMatchObject({ page: p1, vue: { x: -10, y: -20, l: 400, h: 300 } })
    expect(t.changerQuestion(s, q1, { nom: '  Exercice 1  ', libre: true })).toBe(true)
    l = t.seancesDuClasseur().find(x => x.id === s)!.questions
    expect(l[0]).toMatchObject({ nom: 'Exercice 1', libre: true })
    t.changerQuestion(s, q1, { nom: '', libre: false })
    l = t.seancesDuClasseur().find(x => x.id === s)!.questions
    expect(l[0].nom).toBeUndefined(); expect(l[0].libre).toBeUndefined()
    expect(t.changerQuestion(s, 12345, { nom: 'x' })).toBe(false)
    t.changerQuestion(s, q1, null)
    expect(t.seancesDuClasseur().find(x => x.id === s)!.questions.map(q => q.t)).toEqual([q2])
  })
  it('ne sont pas dans le film, ni dans l\'annulation', async () => {
    const { t } = await seanceAvecDeuxQuestions()
    expect(t.film.toArray().length).toBe(6 + 1 + 1)
  })
  it('une fiche abîmée : les repères valables seulement', () => {
    const l = questionsDe({ debut: 0, questions: [{ t: 5, page: 'p' }, { t: 'x', page: 'p' }, null, { t: 2, page: '' }, { t: 1, page: 'q', vue: { x: 0, y: 0, l: -1, h: 2 }, nom: '   ' }] as never })
    expect(l).toEqual([{ t: 1, page: 'q' }, { t: 5, page: 'p' }])
  })
})

describe('les repères de question dans le replay', () => {
  it('chacun ouvre un chapitre « question » au geste qui le suit', async () => {
    const { t, s, q1, q2 } = await seanceAvecDeuxQuestions()
    const f = filmDe(t, s)
    expect(f.chapitres.map(c => c.titre)).toEqual(['Page 1', 'Question 1', 'Page 2', 'Exercice 2 b'])
    const [, c1, , c2] = f.chapitres
    // Le premier geste de la correction (CORR1) commence le chapitre : on
    // s'arrête juste avant, sur l'énoncé
    expect(c1.i).toBe(3)
    expect(c1.question).toEqual({ cle: q1, cherche: true, vue: { x: -10, y: -20, l: 400, h: 300 } })
    expect(c2.question).toEqual({ cle: q2, cherche: true })
    const b = new Bobine(f)
    expect(b.finDuChapitre(0)).toBe(2)
    expect(b.image(2, b.page(2)).formes.map(x => x.id).sort()).toEqual(['ENONCE1', 'ENONCE2'])
  })
  it('un repère libre : un arrêt sans « cherche d\'abord » ; un repère supprimé : plus de chapitre', async () => {
    const { t, s, q1, q2 } = await seanceAvecDeuxQuestions()
    t.changerQuestion(s, q1, { libre: true })
    t.changerQuestion(s, q2, null)
    const f = filmDe(t, s)
    expect(f.chapitres.map(c => c.titre)).toEqual(['Page 1', 'Question 1', 'Page 2'])
    expect(f.chapitres[1].question).toEqual({ cle: q1, vue: { x: -10, y: -20, l: 400, h: 300 } })
  })
  it('un repère sur une page qu\'on ne publie pas, ou après le dernier geste, ne fait pas de chapitre', async () => {
    const { t, s, p1, p2 } = await seanceAvecDeuxQuestions()
    t.poserQuestion(s, { t: Date.now() + 1000, page: p2 })
    const se = seancesDuTableau(t)!.find(x => x.id === s)!
    const f = exporter(t, { de: se.de, a: se.a, pages: [p1], titre: 'Lundi' }, { instruments: false })
    expect(f.chapitres.map(c => c.titre)).toEqual(['La séance', 'Question 1'])
  })
  it('sans repère, le replay est celui d\'avant', async () => {
    const { t, s, q1, q2 } = await seanceAvecDeuxQuestions()
    t.changerQuestion(s, q1, null); t.changerQuestion(s, q2, null)
    const f = filmDe(t, s)
    expect(f.chapitres).toEqual([{ i: 0, titre: 'Page 1' }, { i: 5, titre: 'Page 2' }])
    expect(f.chapitres.every(c => !('question' in c))).toBe(true)
  })
})

// Lot 31 : un replay qui ne montre pas la correction
describe('la fiche de l\'élève absent, énoncés seuls', () => {
  it('retire ce qui a été écrit pendant la correction d\'une question « Cherche d\'abord »', async () => {
    const { t, s, p1, p2 } = await seanceAvecDeuxQuestions()
    const corr = formesDesCorrections(new Bobine(filmDe(t, s)))
    expect([...corr].sort()).toEqual(['CORR1', 'CORR2', 'CORR3'])
    expect(sansLesCorrections(t.formesDe(p1)!.values(), corr).map(f => f.id)).toEqual(['ENONCE1', 'ENONCE2'])
    expect(sansLesCorrections(t.formesDe(p2)!.values(), corr).map(f => f.id)).toEqual(['ENONCE3'])
  })
  it('une question libre garde sa correction', async () => {
    const { t, s, q1 } = await seanceAvecDeuxQuestions()
    t.changerQuestion(s, q1, { libre: true })
    expect([...formesDesCorrections(new Bobine(filmDe(t, s)))]).toEqual(['CORR3'])
  })
  it('une question posée avant tout geste : toute sa correction est retirée', async () => {
    const t = new Tableau(null)
    const p1 = t.ajouterPage('blanc', 0); await attendre(100)
    t.migrerSeances()
    const s = t.derniereSeance()!.id
    t.poserQuestion(s, { t: Date.now(), page: p1 })
    await attendre(2000)
    await geste(t, p1, 0, 'REPONSE')
    const film = filmDe(t, s)
    expect(film.chapitres[0]).toMatchObject({ i: 0, question: { cherche: true } })
    expect([...formesDesCorrections(new Bobine(film))]).toEqual(['REPONSE'])
  })
})

describe('le résumé de la séance nomme les questions', () => {
  it('le nom des questions « Cherche d\'abord » à la place du premier texte de la page', async () => {
    const { t, s, q1 } = await seanceAvecDeuxQuestions()
    const f = ficheDeLaSeance(t, s, 'Fonctions')!
    expect(f.pages.map(p => p.questions)).toEqual([['Question 1'], ['Exercice 2 b']])
    // Une page qui ne dit que sa réponse tapée au clavier : on ne la reprend pas
    const p = { ...f.pages[0], textes: ['x = 4'] }
    expect(faitEnClasse({ ...f, pages: [p] })).toEqual(['Question 1'])
    expect(faitEnClasse({ ...f, pages: [{ ...p, questions: undefined }] })).toEqual(['x = 4'])
    // Une question libre : pas d'arrêt, le résumé fait comme avant
    t.changerQuestion(s, q1, { libre: true })
    expect(ficheDeLaSeance(t, s, 'Fonctions')!.pages[0].questions).toBeUndefined()
  })
})
