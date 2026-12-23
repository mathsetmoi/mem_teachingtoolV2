// =============================================================
// LE FLASH D'AUTOMATISMES
// Il se joue sur une page de la séance, comme tout ce qu'on écrit : les
// questions sont des formules et des dessins ordinaires du tableau,
// groupés par question. Elles passent donc dans le replay, dans l'ordre
// où elles sont venues, avec ce que le professeur écrit par-dessus.
//
// 1. Le réglage (une fenêtre) : les niveaux, ce qu'on interroge (au
//    collège, un arbre Thème › Domaine › Compétences, comme le programme ;
//    au lycée, la liste des thèmes), le nombre de
//    questions de cours et d'exercices d'application (par défaut 2 et 3,
//    toutes à réponse courte), l'affichage. Rien n'est tiré pendant le réglage,
//    et rien n'en est montré : les élèves voient la fenêtre.
// 2. Le flash : sur la page du jour si elle est encore vide, sinon sur
//    une page neuve juste après. Une question à la fois, en grand au
//    milieu, qui va se ranger dans sa case à la fin de son temps (ou
//    avec →) ; ou toutes d'un coup. La minuterie et le numéro de la
//    question sont dans un bandeau, hors de la page.
//    « Remplacer » (R) met une autre question à la place de celle qui ne
//    plaît pas : même forme, même réglage, jamais une question déjà
//    venue. Une à la fois, son temps repart du début ; toutes d'un coup,
//    on choisit laquelle et la minuterie continue.
// 3. La correction (à la fin du temps si « Correction à la fin » est
//    cochée, sinon quand le professeur la demande ; ou C) : chaque réponse s'écrit en
//    vert sous sa question, et sous elle, en petit et en bleu, la phrase
//    du programme que l'exercice travaille (comme au brevet). « Nouveaux exemples » rejoue le même réglage
//    sur une nouvelle page, juste après.
// =============================================================
import katex from 'katex'
import type { App } from './app'
import type { Automatisme, Composition, QuestionCours, QuestionFlash } from './automatismes'
import type { Niveau } from './automatismes'
import { automatismesDuFlash, COMPOSITION_PAR_DEFAUT, NIVEAUX, tirerFlash, tirerRemplacante } from './automatismes'
import type { ThemeProgramme } from './programme-automatismes'
import { PROGRAMME_AUTOMATISMES } from './programme-automatismes'
import { cleObjectifsDe, estDomaineObjectifs, NIVEAUX_AVEC_OBJECTIFS, objectifsDeExercice } from './objectifs-flash'
import { arbreUnifie, brancherArbre, choixDeLArbre } from './flash-arbre'
import { REGLAGES_1RE_AVANT, REGLAGES_2NDE_AVANT } from './automatismes/lycee'
import type { Formule, ImageForme } from './types'
import { uid } from './types'
import { fermerSurLeFond } from './dialogue'
import { toucheQuitteLaPage } from './navigateur'

const html = (t: string) => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!))
const mmss = (s: number) => { const t = Math.max(0, Math.ceil(s - 1e-6)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` }
/** Le bleu de la phrase du programme, écrite sous la réponse à la correction */
const BLEU_PHRASE = '#1f5fbf'
/** Le vert de la correction : celui du stylo */
const VERT = '#1e8a4c'
const MAX_PAR_FORME = 10

/** Ce qu'on règle, gardé sur l'appareil : pour chaque classeur, et le
 *  dernier réglage (pour un classeur qui n'en a pas encore) */
const CLE = 'mem-flash'
const cleDuClasseur = (id: string) => `mem-flash-${id}`

export interface ReglagesFlash extends Composition {
  niveaux: string[]
  /** « 5e/Nombres relatifs » : le niveau et le thème (le domaine du
   *  programme, au collège), coché en entier ou en partie */
  themes: string[]
  /** « 5e/Opérations/2 » : les compétences cochées d'un domaine coché en
   *  partie (le rang de la phrase dans sa liste). Aucune pour un domaine :
   *  il est coché en entier (c'est le cas des réglages d'avant) */
  competences: string[]
  affichage: 'une' | 'toutes'
  /** Une question à la fois : le temps de chacune, en secondes */
  parQuestion: number
  /** Toutes d'un coup : la minuterie, en minutes */
  minutes: number
  /** La correction s'affiche d'elle-même à la fin du temps (par défaut).
   *  Sans elle, le temps fini, les questions restent sans réponse : le
   *  professeur la demande avec « Correction » (C) quand il veut. Champ
   *  facultatif : un réglage d'avant n'en a pas, il vaut oui. */
  correctionALaFin: boolean
}
export const REGLAGES_PAR_DEFAUT: ReglagesFlash = {
  niveaux: ['5e'], themes: [], competences: [], ...COMPOSITION_PAR_DEFAUT, affichage: 'une', parQuestion: 30, minutes: 5, correctionALaFin: true,
}

/** Un réglage relu : ce qui manque ou n'a pas de sens reprend la valeur par défaut */
export function lireReglages(t: string | null): ReglagesFlash {
  const r: ReglagesFlash = { ...REGLAGES_PAR_DEFAUT, niveaux: [...REGLAGES_PAR_DEFAUT.niveaux], themes: [], competences: [] }
  let o: Partial<ReglagesFlash> = {}
  try { o = t ? JSON.parse(t) : {} } catch { /* illisible : par défaut */ }
  if (!o || typeof o !== 'object') return r
  const entier = (v: unknown, min: number, max: number, d: number) => typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, Math.round(v))) : d
  if (Array.isArray(o.niveaux)) r.niveaux = o.niveaux.filter(n => typeof n === 'string' && NIVEAUX.some(x => x.id === n && x.automatismes.length))
  if (!r.niveaux.length) r.niveaux = [...REGLAGES_PAR_DEFAUT.niveaux]
  if (Array.isArray(o.themes)) r.themes = o.themes.filter(x => typeof x === 'string')
  if (Array.isArray(o.competences)) r.competences = o.competences.filter(x => typeof x === 'string')
  convertirAnciensDomaines(r, '2nde', REGLAGES_2NDE_AVANT)
  convertirAnciensDomaines(r, '1re', REGLAGES_1RE_AVANT)
  // Un réglage d'avant les réponses courtes (QCM, directes, à trou) :
  // ses nombres ne valent plus, on reprend 2 + 3
  r.cours = entier(o.cours, 0, MAX_PAR_FORME, r.cours)
  r.application = entier(o.application, 0, MAX_PAR_FORME, r.application)
  if (r.cours + r.application === 0) Object.assign(r, COMPOSITION_PAR_DEFAUT)
  if (o.affichage === 'toutes' || o.affichage === 'une') r.affichage = o.affichage
  r.parQuestion = entier(o.parQuestion, 5, 300, r.parQuestion)
  r.minutes = entier(o.minutes, 1, 60, r.minutes)
  if (typeof o.correctionALaFin === 'boolean') r.correctionALaFin = o.correctionALaFin
  return r
}

/** Un réglage gardé avant le rangement d'un niveau du lycée par domaines du
 *  programme (2nde le 24 novembre 2026, 1re le 26) : ses domaines de la liste de l'épreuve (« 2nde/Statistiques »)
 *  deviennent les domaines du programme où leurs phrases sont rangées, avec
 *  les mêmes lignes cochées */
function convertirAnciensDomaines(r: ReglagesFlash, niveau: string, table: Record<string, [string, number][]>) {
  const anciens = Object.keys(table).map(t => `${niveau}/${t}`)
  if (!r.themes.some(t => anciens.includes(t))) return
  // Les lignes cochées, domaine par domaine, après la conversion
  const lignes = new Map<string, Set<number>>()
  const ajouter = (d: string, k: number) => { if (!lignes.has(d)) lignes.set(d, new Set()); lignes.get(d)!.add(k) }
  for (const ancien of Object.keys(table)) {
    const d = `${niveau}/${ancien}`
    if (!r.themes.includes(d)) continue
    const visees = r.competences.filter(c => c.startsWith(d + '/')).map(c => Number(c.slice(d.length + 1)))
    table[ancien].forEach(([nouveau, k], i) => { if (!visees.length || visees.includes(i)) ajouter(`${niveau}/${nouveau}`, k) })
  }
  r.themes = r.themes.filter(t => !anciens.includes(t))
  r.competences = r.competences.filter(c => !anciens.some(d => c.startsWith(d + '/')))
  for (const [d, ks] of lignes) {
    // Toutes les lignes du domaine viennent d'anciens domaines : coché en entier
    const toutes = Object.values(table).flat().filter(([n]) => `${niveau}/${n}` === d).length
    if (!r.themes.includes(d)) r.themes.push(d)
    if (ks.size < toutes) for (const k of [...ks].sort((a, b) => a - b)) r.competences.push(`${d}/${k}`)
  }
}

/** Les automatismes (exercices d'application) des thèmes cochés, dans
 *  les niveaux cochés. Dans un domaine coché en partie, seulement ceux des
 *  compétences cochées (un exercice qui ne dit pas sa compétence suit son
 *  domaine). Jamais d'application directe : le flash ne pose que des
 *  automatismes. */
export function automatismesChoisis(r: ReglagesFlash): Automatisme[] {
  return NIVEAUX.filter(n => r.niveaux.includes(n.id))
    .flatMap(n => n.automatismes.filter(a => {
      // Un exercice d'application directe ne se pose que sous un objectif
      // d'apprentissage ; un automatisme, sous son domaine de la liste officielle
      const obj = a.application ? objectifsDeExercice(n.id, a.id) : undefined
      if (a.application && !obj) return false
      const domaine = `${n.id}/${obj ? obj.cle : a.theme}`
      if (!r.themes.includes(domaine)) return false
      const visees = r.competences.filter(c => c.startsWith(domaine + '/'))
      if (!visees.length) return true
      if (obj) return obj.ks.some(k => visees.includes(`${domaine}/${k}`))
      return a.competence === undefined || visees.includes(`${domaine}/${a.competence}`)
    }))
}
/** Les questions de cours des thèmes cochés, dans les niveaux cochés. Dans
 *  un niveau dont les questions de cours sont rangées par compétence (la 5e),
 *  une question ne se pose que sous sa compétence (liste officielle) ou son
 *  objectif d'apprentissage, cochés en entier ou un par un ; celles qui n'ont
 *  ni l'une ni l'autre ne sont plus posées, sauf au lycée, où elles suivent
 *  leur domaine (en 1re, seules les questions de trigonométrie sont rangées). */
/** Les niveaux du lycée */
const LYCEE: readonly string[] = ['2nde', '1re']
export function coursChoisis(r: ReglagesFlash): QuestionCours[] {
  return NIVEAUX.filter(n => r.niveaux.includes(n.id)).flatMap(n => {
    const rangees = n.cours.some(c => c.competence !== undefined || c.objectif !== undefined)
    return n.cours.filter(c => {
      if (!rangees || (LYCEE.includes(n.id) && c.competence === undefined && c.objectif === undefined)) return r.themes.includes(`${n.id}/${c.theme}`)
      const sous = (domaine: string, k: number) => {
        if (!r.themes.includes(domaine)) return false
        const visees = r.competences.filter(x => x.startsWith(domaine + '/'))
        return !visees.length || visees.includes(`${domaine}/${k}`)
      }
      if (c.competence !== undefined) return sous(`${n.id}/${c.theme}`, c.competence)
      const cle = c.objectif !== undefined ? cleObjectifsDe(n.id, c.theme) : undefined
      return cle !== undefined && sous(`${n.id}/${cle}`, c.objectif!)
    })
  })
}

/** Un texte avec des $…$, pour la fenêtre : le texte tel quel, les maths par KaTeX */
function texteEtMaths(t: string): string {
  return t.split('$').map((m, i) => i % 2 ? katex.renderToString(m, { throwOnError: false }) : html(m)).join('')
}

/** Ce qu'on peut cocher dans un niveau. Au collège, l'arbre du programme :
 *  chaque thème, ses domaines qui ont des exercices, et la liste des
 *  compétences de chaque domaine (cochables une par une quand tous les
 *  exercices du domaine disent leur compétence). Au lycée, la liste des
 *  thèmes, comme avant. Une case de domaine a toujours la classe
 *  case-domaine et pour valeur « niveau/domaine ». */
function casesDuNiveau(n: Niveau, R: ReglagesFlash): string {
  const autos = automatismesDuFlash(n)
  /** Les exercices d'un domaine : ceux de la liste officielle, ou, pour un
   *  domaine d'objectifs, les exercices d'application rangés sous ses objectifs */
  const exercicesDe = (cle: string) => estDomaineObjectifs(cle)
    ? n.automatismes.filter(a => a.application && objectifsDeExercice(n.id, a.id)?.cle === cle)
    : autos.filter(a => a.theme === cle)
  /** Les rangs des compétences que travaille un exercice dans ce domaine */
  const rangsDe = (a: Automatisme, cle: string): number[] => estDomaineObjectifs(cle)
    ? objectifsDeExercice(n.id, a.id)?.ks ?? [] : a.competence === undefined ? [] : [a.competence]
  /** Les questions de cours rangées sous une compétence ou un objectif de ce domaine */
  const coursDe = (cle: string) => n.cours.filter(c => estDomaineObjectifs(cle)
    ? c.objectif !== undefined && cleObjectifsDe(n.id, c.theme) === cle
    : c.competence !== undefined && c.theme === cle)
  const rangCours = (c: QuestionCours) => c.objectif ?? c.competence
  const nombre = (t: string) => exercicesDe(t).length + coursDe(t).length
  const coche = (cle: string) => R.themes.includes(cle)
  const PERSO = '<b class="etiquette-perso" title="Un domaine à vous, hors programme officiel">PERSO</b>'
  const OFFI = '<b class="etiquette-offi" title="La liste officielle des automatismes">OFFI</b>'
  const domaine = (cle: string, nom: string, competences: string[], perso = false, competencesPerso = perso) => {
    const valeur = `${n.id}/${cle}`, siens = exercicesDe(cle), lecons = coursDe(cle)
    const rangees = siens.every(a => rangsDe(a, cle).length > 0)
    const visees = R.competences.filter(c => c.startsWith(valeur + '/'))
    const liste = competences.map((c, k) => {
      const nb = siens.filter(a => rangsDe(a, cle).includes(k)).length + lecons.filter(c => rangCours(c) === k).length
      const ok = rangees && nb > 0
      const cochee = ok && coche(valeur) && (!visees.length || visees.includes(`${valeur}/${k}`))
      return `<li><label${ok ? '' : ' class="sans-exercice"'}><input type="checkbox" class="case-competence" value="${html(valeur)}/${k}"${cochee ? ' checked' : ''}${ok ? '' : ' disabled'}><span>${texteEtMaths(c)}${competencesPerso ? ' ' + PERSO : ''}</span>${rangees ? `<small>${nb}</small>` : ''}</label></li>`
    }).join('')
    return `<div class="arbre-domaine">
      <div class="ligne-arbre"><button type="button" class="deplier" aria-expanded="false" aria-label="Voir les compétences de ${html(nom)}" title="Voir les compétences"></button>
        <label><input type="checkbox" class="case-domaine" value="${html(valeur)}"${coche(valeur) ? ' checked' : ''}><span>${html(nom)}${perso ? ' ' + PERSO : ''}</span><small>${siens.length + lecons.length}</small></label></div>
      <div class="enfants" hidden>${rangees ? '' : '<p class="note-arbre">Les exercices de ce domaine ne sont pas encore rangés par compétence : on le coche en entier.</p>'}<ul>${liste}</ul></div>
    </div>`
  }
  const programme = PROGRAMME_AUTOMATISMES[n.id]
  if (!programme) {
    return [...new Set(autos.map(a => a.theme))].map(t => `<label><input type="checkbox" class="case-domaine" value="${html(`${n.id}/${t}`)}"${coche(`${n.id}/${t}`) ? ' checked' : ''}><span>${html(t)}</span><small>${nombre(t)}</small></label>`).join('')
  }
  if (NIVEAUX_AVEC_OBJECTIFS.includes(n.id)) return arbreUnifie({ n, R, programme, texte: texteEtMaths, html, exercicesDe, rangsDe, coursDe, rangCours })
  const ranges = new Set<string>()
  const theme = (nom: string, domaines: string, note?: string, offi = false) => note
    ? `<div class="arbre-theme vide"><div class="ligne-arbre"><span class="deplier"></span><span class="nom-theme">${html(nom)}</span><small>${note}</small></div>${domaines ? `<div class="enfants">${domaines}</div>` : ''}</div>`
    : `<div class="arbre-theme"><div class="ligne-arbre"><button type="button" class="deplier" aria-expanded="false" aria-label="Voir les domaines de ${html(nom)}" title="Voir les domaines"></button>
        <label><input type="checkbox" class="case-theme"><span>${html(nom)}${offi ? ' ' + OFFI : ''}</span></label></div>
      <div class="enfants" hidden>${domaines}</div></div>`
  /** Un domaine encore sans exercice, montré en gris (thème « à remplir ») */
  const domaineVide = (nom: string) => `<div class="arbre-domaine vide"><div class="ligne-arbre"><span class="deplier"></span><span class="nom-domaine">${html(nom)}</span><small>à remplir</small></div></div>`
  const themeDe = (t: ThemeProgramme): string => {
    const avec = t.domaines.filter(d => nombre(d.cle) > 0)
    avec.forEach(d => ranges.add(d.cle))
    if (!avec.length) return theme(t.nom, t.aRemplir ? t.domaines.map(d => domaineVide(d.nom ?? d.cle)).join('') : '', t.aRemplir ? 'à remplir' : t.domaines.length ? 'bientôt' : 'rien au programme', t.offi)
    const domaines = t.domaines.filter(d => t.aRemplir || nombre(d.cle) > 0)
      .map(d => nombre(d.cle) > 0 ? domaine(d.cle, d.nom ?? d.cle, d.competences, d.perso, d.perso || d.competencesPerso) : domaineVide(d.nom ?? d.cle))
    return theme(t.nom, domaines.join(''), undefined, t.offi)
  }
  const html1 = programme.map(themeDe).join('')
  // Un exercice dont le domaine n'est pas dans le programme ne se perd pas
  const autres = [...new Set(autos.map(a => a.theme))].filter(t => !ranges.has(t))
  return html1 + (autres.length ? theme('Autres', autres.map(t => domaine(t, t, [])).join('')) : '')
}

/** Accorde les cases de l'arbre après un changement : un domaine est coché
 *  si toutes ses compétences cochables le sont, à moitié si quelques-unes ;
 *  un thème de même avec ses domaines. Un thème qui a quelque chose de
 *  coché reste ouvert (deplier : à la première ouverture). */
function accorderArbre(racine: HTMLElement, deplier = false) {
  racine.querySelectorAll<HTMLElement>('.arbre-domaine:not(.vide)').forEach(d => {
    const comp = [...d.querySelectorAll<HTMLInputElement>('.case-competence:not(:disabled)')]
    const dom = d.querySelector<HTMLInputElement>('.case-domaine')!
    if (!comp.length) { dom.indeterminate = false; return }
    const n = comp.filter(c => c.checked).length
    dom.checked = n === comp.length
    dom.indeterminate = n > 0 && n < comp.length
  })
  racine.querySelectorAll<HTMLElement>('.arbre-theme:not(.vide)').forEach(t => {
    const doms = [...t.querySelectorAll<HTMLInputElement>('.case-domaine')]
    const pleins = doms.filter(c => c.checked && !c.indeterminate).length, entames = doms.filter(c => c.checked || c.indeterminate).length
    const caseTheme = t.querySelector<HTMLInputElement>('.case-theme')!
    caseTheme.checked = pleins === doms.length
    caseTheme.indeterminate = entames > 0 && pleins < doms.length
    if (deplier && entames) ouvrirBranche(t, true)
  })
}
function ouvrirBranche(branche: HTMLElement, ouvert: boolean) {
  const b = branche.querySelector<HTMLElement>(':scope > .ligne-arbre > .deplier')
  const e = branche.querySelector<HTMLElement>(':scope > .enfants')
  if (!b || !e) return
  b.setAttribute('aria-expanded', String(ouvert))
  e.hidden = !ouvert
}
/** Les domaines cochés (en entier ou en partie) d'une partie de la fenêtre */
const domainesCoches = (racine: ParentNode) => [...racine.querySelectorAll<HTMLInputElement>('.case-domaine')].filter(c => c.checked || c.indeterminate)

/** Un texte avec des $…$ en LaTeX : le texte dans \text{}, les maths telles
 *  quelles (servi aussi au catalogue du collège). Des maths qui commencent par
 *  un signe moins vont entre accolades : « Calculer : −18 + 50 » garde le
 *  signe collé au nombre, au lieu d'une soustraction après le texte. */
export function texteEnLatex(t: string): string {
  return t.split('$').map((m, i) => i % 2 ? (m.startsWith('-') ? `{${m}}` : m) : m ? `\\text{${m.replace(/[\\{}%&#_^~$]/g, c => c === '\\' ? '\\textbackslash{}' : c === '~' ? '\\textasciitilde{}' : c === '^' ? '\\textasciicircum{}' : '\\' + c)}}` : '').join('')
}
/** Une réponse en LaTeX : un texte (§…), ou déjà du LaTeX (entre
 *  accolades : « −3 » après une lettre garde le signe d'un nombre) */
export const reponseEnLatex = (r: string) => r.startsWith('§') ? texteEnLatex(r.slice(1)) : `{${r}}`
/** Combien de secondes la fenêtre des règles reste avant que le flash parte seul */
export const DUREE_REGLES = 20
/** Les règles montrées avant chaque flash (texte du professeur) */
export const REGLES_FLASH = [
  'Donner uniquement la ou les réponses.',
  'Aucune justification n’est attendue.',
  'Indiquer le numéro de la question et sa réponse.',
  'PAP : ne pas répondre à la dernière question.',
  'Toute perturbation pendant les automatismes ou pendant la séance de cours peut entraîner l’annulation des automatismes.',
]

/** Le numéro d'une question dans sa case (plus de mention « Cours » à côté
 *  d'une question de cours : choix du professeur, 12 décembre 2026) */
const numeroEnLatex = (_it: QuestionFlash, k: number) => `\\textbf{${k}.}`

/** La taille d'un dessin SVG (sa viewBox) */
function tailleSvg(svg: string): { l: number; h: number } {
  const m = /viewBox="\s*[-\d.]+\s+[-\d.]+\s+([\d.]+)\s+([\d.]+)"/.exec(svg)
  return m ? { l: Number(m[1]) || 100, h: Number(m[2]) || 100 } : { l: 100, h: 100 }
}

// ---------- La mise en page ----------
/** Un morceau d'une question, placé par rapport à son coin haut gauche */
type Morceau =
  | { genre: 'formule'; latex: string; dx: number; dy: number; taille: number; couleur?: string }
  | { genre: 'dessin'; svg: string; dx: number; dy: number; l: number; h: number }
interface Bloc { morceaux: Morceau[]; h: number }

/** La case d'une question : où elle est, et où va sa réponse */
interface Case { x: number; y: number; l: number; taille: number; reponseDy: number; groupe: string }

interface EnCours {
  page: string
  reglages: ReglagesFlash
  questions: QuestionFlash[]
  /** Chaque dessin (le texte SVG), déjà rangé dans le classeur */
  images: Map<string, { src: string; l: number; h: number }>
  cases: Case[]
  /** Ce qu'on voit de la page, sous le titre : où vont les cases */
  cadre: { x: number; l: number; haut: number; bas: number }
  /** Ce qu'a posé chaque case */
  posees: string[][]
  /** La zone de la question en grand (une à la fois) */
  grande: { x: number; y: number; l: number; h: number } | null
  /** Ce qu'a posé la question en grand */
  enGrand: string[]
  i: number
  reste: number
  pause: boolean
  corrige: boolean
  /** Le temps est fini, sans correction automatique : on attend « Correction » */
  fini: boolean
  /** Les questions remplacées pendant le flash : on n'y retombe pas */
  remplacees: QuestionFlash[]
}

/** Attend les lettres des formules avant de couper les énoncés : au premier
 *  flash après l'ouverture, elles ne sont pas encore chargées, les lignes
 *  se mesurent trop courtes et dépassent le bord droit. Deux secondes au
 *  plus : le flash part quand même si une police manque. */
const policesDesFormules = () => Promise.race([
  Promise.all(['16px KaTeX_Main', 'bold 16px KaTeX_Main', 'italic 16px KaTeX_Math'].map(p => document.fonts?.load(p).catch(() => []))),
  new Promise(r => setTimeout(r, 2000)),
])

export class Flash {
  private dialogue: HTMLDialogElement | null = null
  private bandeau: HTMLDivElement
  private mesureur: HTMLDivElement
  private flash: EnCours | null = null
  private minuterie = 0
  private clavier = (e: KeyboardEvent) => this.touche(e)

  constructor(private app: App, racine: HTMLElement, private message: (t: string) => void) {
    this.bandeau = document.createElement('div')
    this.bandeau.className = 'bandeau-flash'
    this.bandeau.setAttribute('role', 'toolbar')
    this.bandeau.setAttribute('aria-label', 'Flash d\'automatismes')
    this.bandeau.hidden = true
    // Hors de l'écran : on y mesure une formule avant de la poser
    this.mesureur = document.createElement('div')
    this.mesureur.className = 'mesure-catalogue'
    this.mesureur.setAttribute('aria-hidden', 'true')
    racine.append(this.bandeau, this.mesureur)
  }

  /** Un flash est en cours (son bandeau est là) */
  get enCours(): boolean { return !!this.flash }
  /** La fenêtre de réglage est ouverte */
  get enReglage(): boolean { return !!this.dialogue?.open }

  // ---------- 1. Le réglage ----------
  private lireLeReglage(): ReglagesFlash {
    let t: string | null = null
    try { t = localStorage.getItem(cleDuClasseur(this.app.classeur.id)) ?? localStorage.getItem(CLE) } catch { /* navigateur sans mémoire */ }
    return lireReglages(t)
  }

  private garder(r: ReglagesFlash) {
    const t = JSON.stringify(r)
    try { localStorage.setItem(cleDuClasseur(this.app.classeur.id), t); localStorage.setItem(CLE, t) } catch { /* le réglage vaut pour cette fois */ }
  }

  /** Ouvre la fenêtre de réglage. Rien n'est tiré avant « Lancer le flash ».
   *  cocher : les thèmes à cocher, seuls (« 5e/Opérations », depuis la
   *  recherche) ; sinon le dernier réglage */
  ouvrir(cocher?: string[]) {
    if (this.app.enLecture) { this.message('Cette séance est passée : elle est en lecture seule.'); return }
    if (this.dialogue?.open) return
    if (this.flash) this.arreter()
    const R = this.lireLeReglage()
    if (cocher?.length) { R.themes = cocher; R.competences = []; R.niveaux = [...new Set(cocher.map(t => t.split('/')[0]))] }
    const d = this.dialogue = document.createElement('dialog')
    d.className = 'dialogue dialogue-flash'
    d.setAttribute('aria-labelledby', 'flash-titre')
    const niveaux = NIVEAUX.map(n => {
      const vide = !n.automatismes.length
      return `<button type="button" class="niveau-flash" data-niveau="${n.id}" aria-pressed="${!vide && R.niveaux.includes(n.id)}"${vide ? ' disabled title="Bientôt"' : ''}>${html(n.nom)}${vide ? ' <small>bientôt</small>' : ''}</button>`
    }).join('')
    const themes = NIVEAUX.filter(n => n.automatismes.length).map(n => `
      <div class="themes-niveau" data-niveau="${n.id}">
        <h3>${html(n.nom)}<button type="button" class="lien tout-cocher" data-niveau="${n.id}">tout cocher</button></h3>
        ${casesDuNiveau(n, R)}
      </div>`).join('')
    const forme = (cle: keyof Composition, nom: string) => `
      <div class="forme-flash" data-forme="${cle}"><span>${nom}</span>
        <button type="button" class="moins" aria-label="Une de moins">−</button><output>${R[cle]}</output><button type="button" class="plus" aria-label="Une de plus">+</button></div>`
    d.innerHTML = `
      <h2 id="flash-titre">Automatismes</h2>
      <p class="note-flash">Les questions sont tirées au hasard quand vous lancez le flash.</p>
      <div class="colonnes-flash">
        <div>
          <fieldset><legend>Niveaux</legend><div class="niveaux-flash">${niveaux}</div></fieldset>
          <fieldset class="liste-themes"><legend>Thèmes</legend>${themes}</fieldset>
        </div>
        <div>
          <fieldset><legend>Questions</legend>
            ${forme('cours', 'Questions de cours')}${forme('application', 'Exercices d\'application')}
            <p class="note-flash">Toutes à réponse courte.</p>
            <p class="total-flash"></p>
          </fieldset>
          <fieldset><legend>Affichage</legend>
            <label><input type="radio" name="affichage-flash" value="une"${R.affichage === 'une' ? ' checked' : ''}><span>Une question à la fois</span></label>
            <label class="nombre"><span>chacune pendant</span><input type="number" class="par-question" min="5" max="300" value="${R.parQuestion}"> s</label>
            <label><input type="radio" name="affichage-flash" value="toutes"${R.affichage === 'toutes' ? ' checked' : ''}><span>Toutes d'un coup</span></label>
            <label class="nombre"><span>pendant</span><input type="number" class="minutes" min="1" max="60" value="${R.minutes}"> min</label>
          </fieldset>
          <fieldset><legend>Correction</legend>
            <label><input type="checkbox" class="correction-fin"${R.correctionALaFin ? ' checked' : ''}><span>Correction à la fin</span></label>
            <p class="note-flash">Décochée : le temps fini, les réponses ne s'affichent pas. Vous les montrez avec « Correction » (C) quand vous voulez.</p>
          </fieldset>
        </div>
      </div>
      <div class="actions">
        <button type="button" class="secondaire annuler">Annuler</button>
        <button type="button" class="principal lancer">Lancer le flash</button>
      </div>`
    const q = <T extends HTMLElement>(s: string) => d.querySelector(s) as T
    const compo: Composition = { cours: R.cours, application: R.application }
    const arbres = [...d.querySelectorAll<HTMLElement>('.themes-niveau')].filter(e => e.querySelector('.arbre-unifie')).map(brancherArbre)
    const maj = () => {
      arbres.forEach(m => m())
      const choisis = new Set([...d.querySelectorAll<HTMLButtonElement>('.niveau-flash[aria-pressed=true]')].map(b => b.dataset.niveau!))
      d.querySelectorAll<HTMLElement>('.themes-niveau').forEach(e => { e.hidden = !choisis.has(e.dataset.niveau!) })
      const themes = [...d.querySelectorAll<HTMLElement>('.themes-niveau:not([hidden])')].flatMap(domainesCoches).length
      d.querySelectorAll<HTMLElement>('.forme-flash').forEach(e => {
        const k = e.dataset.forme as keyof Composition
        e.querySelector('output')!.textContent = String(compo[k])
        ;(e.querySelector('.moins') as HTMLButtonElement).disabled = compo[k] <= 0
        ;(e.querySelector('.plus') as HTMLButtonElement).disabled = compo[k] >= MAX_PAR_FORME
      })
      const n = compo.cours + compo.application
      q('.total-flash').textContent = n ? `${n} question${n > 1 ? 's' : ''}` : 'Aucune question'
      const lancer = q<HTMLButtonElement>('.lancer')
      lancer.disabled = !n || !themes || !choisis.size
      lancer.title = !choisis.size ? 'Choisissez un niveau' : !themes ? 'Cochez au moins un thème' : !n ? 'Ajoutez au moins une question' : ''
    }
    d.querySelectorAll<HTMLButtonElement>('.niveau-flash:not(:disabled)').forEach(b => b.addEventListener('click', () => {
      b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); maj()
    }))
    d.querySelectorAll<HTMLButtonElement>('.tout-cocher').forEach(b => b.addEventListener('click', () => {
      const niveau = d.querySelector<HTMLElement>(`.themes-niveau[data-niveau="${b.dataset.niveau}"]`)!
      const cases = [...niveau.querySelectorAll<HTMLInputElement>('input[type=checkbox]:not(:disabled)')].filter(c => !c.closest('.filtre-masque'))
      const tout = cases.every(c => c.checked && !c.indeterminate)
      cases.forEach(c => { c.checked = !tout; c.indeterminate = false })
      accorderArbre(niveau)
      maj()
    }))
    d.querySelectorAll<HTMLElement>('.forme-flash').forEach(e => {
      const k = e.dataset.forme as keyof Composition
      e.querySelector('.moins')!.addEventListener('click', () => { compo[k] = Math.max(0, compo[k] - 1); maj() })
      e.querySelector('.plus')!.addEventListener('click', () => { compo[k] = Math.min(MAX_PAR_FORME, compo[k] + 1); maj() })
    })
    // L'arbre : une case de thème coche ses domaines, une case de domaine
    // ses compétences ; une compétence décide de son domaine et de son thème
    d.addEventListener('change', e => {
      const c = e.target as HTMLInputElement
      const descendre = (branche: Element | null) => branche?.querySelectorAll<HTMLInputElement>('.case-domaine, .case-competence:not(:disabled)').forEach(x => { if (x.closest('.filtre-masque')) return; x.checked = c.checked; x.indeterminate = false })
      if (c.classList.contains('case-theme')) descendre(c.closest('.arbre-theme'))
      else if (c.classList.contains('case-domaine')) descendre(c.closest('.arbre-domaine'))
      accorderArbre(d)
      maj()
    })
    // Le filtre de l'arbre (pastilles, recherche, « Cochés », tout décocher)
    d.addEventListener('filtre', () => { accorderArbre(d); maj() })
    d.querySelectorAll<HTMLButtonElement>('button.deplier').forEach(b => b.addEventListener('click', () => {
      ouvrirBranche(b.closest('.arbre-theme, .arbre-domaine') as HTMLElement, b.getAttribute('aria-expanded') !== 'true')
    }))
    accorderArbre(d, true)
    const fermer = () => { if (d.open) d.close() }
    q('.annuler').addEventListener('click', fermer)
    q('.lancer').addEventListener('click', () => {
      const fusion = [...d.querySelectorAll<HTMLElement>('.themes-niveau:not([hidden])')].map(choixDeLArbre)
      const r: ReglagesFlash = {
        niveaux: [...d.querySelectorAll<HTMLButtonElement>('.niveau-flash[aria-pressed=true]')].map(b => b.dataset.niveau!),
        themes: [...[...d.querySelectorAll<HTMLElement>('.themes-niveau:not([hidden])')].flatMap(domainesCoches).filter(c => !c.closest('[data-fusion]')).map(c => c.value), ...fusion.flatMap(x => x.themes)],
        competences: [...[...d.querySelectorAll<HTMLElement>('.themes-niveau:not([hidden]) .arbre-domaine:not(.vide):not([data-fusion])')]
          .filter(x => x.querySelector<HTMLInputElement>('.case-domaine')!.indeterminate)
          .flatMap(x => [...x.querySelectorAll<HTMLInputElement>('.case-competence:checked')].map(c => c.value)), ...fusion.flatMap(x => x.competences)],
        ...compo,
        affichage: (d.querySelector('input[name=affichage-flash]:checked') as HTMLInputElement).value === 'toutes' ? 'toutes' : 'une',
        parQuestion: Math.max(5, Math.min(300, Math.round(Number(q<HTMLInputElement>('.par-question').value) || 30))),
        minutes: Math.max(1, Math.min(60, Math.round(Number(q<HTMLInputElement>('.minutes').value) || 5))),
        correctionALaFin: q<HTMLInputElement>('.correction-fin').checked,
      }
      this.garder(r)
      fermer()
      this.montrerRegles(() => void this.lancer(r))
    })
    // Alt + ← / → (⌘ sur Mac) quitteraient MEM en plein cours, Ctrl + G
    // ouvrirait la recherche du navigateur : le réglage n'a pas de champ de
    // texte où elles serviraient, on les empêche comme sur le tableau
    d.addEventListener('keydown', e => { if (toucheQuitteLaPage(e)) e.preventDefault() })
    d.addEventListener('close', () => { d.remove(); if (this.dialogue === d) this.dialogue = null })
    fermerSurLeFond(d, fermer)
    document.getElementById('app')?.appendChild(d) ?? document.body.appendChild(d)
    d.showModal()
    maj()
    q<HTMLButtonElement>('.lancer').focus()
  }

  /** Les règles des automatismes, dans une fenêtre par-dessus le tableau,
   *  à chaque « Lancer le flash » (choix du professeur, 12 décembre 2026).
   *  La fenêtre n'est pas sur la page : le replay ne la montre pas. Elle
   *  se ferme seule au bout de DUREE_REGLES secondes (compte à rebours
   *  visible) et le flash part ; « Commencer » le lance plus tôt, Échap ou
   *  « Annuler » ne lancent rien. « Nouveaux exemples » ne la remontre
   *  pas. */
  montrerRegles(commencer: () => void) {
    const d = document.createElement('dialog')
    d.className = 'dialogue dialogue-regles'
    d.setAttribute('aria-labelledby', 'regles-titre')
    d.innerHTML = `
      <h2 id="regles-titre">Règles des automatismes</h2>
      <ol>${REGLES_FLASH.map(r => `<li>${html(r)}</li>`).join('')}</ol>
      <div class="actions">
        <button type="button" class="secondaire annuler">Annuler</button>
        <button type="button" class="principal commencer">Commencer</button>
      </div>
      <p class="rebours-regles" aria-live="polite"></p>`
    let parti = false, reste = DUREE_REGLES
    const rebours = d.querySelector<HTMLElement>('.rebours-regles')!
    const afficher = () => { rebours.textContent = `Le flash commence dans ${reste} s.` }
    afficher()
    const minuterie = window.setInterval(() => {
      reste--
      if (reste > 0) { afficher(); return }
      parti = true; fermer()
    }, 1000)
    const fermer = () => { clearInterval(minuterie); if (d.open) d.close() }
    d.querySelector('.annuler')!.addEventListener('click', fermer)
    d.querySelector('.commencer')!.addEventListener('click', () => { parti = true; fermer() })
    d.addEventListener('keydown', e => { if (toucheQuitteLaPage(e)) e.preventDefault() })
    // Le flash part une fois la fenêtre fermée : son clavier n'est pas gêné
    d.addEventListener('close', () => { clearInterval(minuterie); d.remove(); if (parti) commencer() })
    document.getElementById('app')?.appendChild(d) ?? document.body.appendChild(d)
    d.showModal()
    d.querySelector<HTMLButtonElement>('.commencer')!.focus()
  }

  // ---------- 2. Le flash ----------
  /** Tire les questions et les joue : sur la page du jour si elle est
   *  encore vide, sinon sur une page neuve juste après celle où l'on est */
  async lancer(r: ReglagesFlash) {
    const app = this.app
    if (app.enLecture) { this.message('Cette séance est passée : elle est en lecture seule.'); return }
    // Un domaine peut n'avoir que des questions de cours (la trigonométrie de 1re)
    const autos = automatismesChoisis(r), lecons = coursChoisis(r)
    if (!autos.length && !lecons.length) { this.message('Cochez au moins un thème.'); return }
    const { questions, coursRemplaces } = tirerFlash(autos, lecons, r)
    if (!questions.length) return
    if (app.enSeancePassee || (app.tableau.formesDe(app.page)?.size ?? 0) > 0) app.nouvellePage()
    const page = app.page
    // Les dessins, rangés une fois dans le classeur (des images)
    const images = new Map<string, { src: string; l: number; h: number }>()
    const dessins = new Set<string>()
    for (const it of questions) if (it.q.figure) dessins.add(it.q.figure)
    for (const svg of dessins) {
      const img = await rasteriser(svg, app.couleur).catch(() => null)
      if (img) images.set(svg, { src: app.rangerImage(img.donnees), l: img.l, h: img.h })
    }
    // Les dessins de la correction, en vert comme les réponses
    for (const it of questions) await this.rangerFigureReponse(images, it)
    await policesDesFormules()
    if (app.page !== page) app.allerPage(page)
    const f: EnCours = { page, reglages: r, questions, images, cadre: { x: 0, l: 0, haut: 0, bas: 0 }, posees: [], cases: [], grande: null, enGrand: [], i: 0, reste: 0, pause: false, corrige: false, fini: false, remplacees: [] }
    this.flash = f
    this.mettreEnPage(f)
    app.tableau.nouveauGeste()
    if (r.affichage === 'toutes') {
      f.cases.forEach((_, k) => this.poserCase(f, k))
      f.reste = r.minutes * 60
    } else {
      this.poserEnGrand(f, 0)
      f.reste = r.parQuestion
    }
    this.montrerBandeau()
    // Pour le résumé de la séance (resume/fiche.ts)
    app.tableau.noterActivite(page, 'flash', `Automatismes (${questions.length} question${questions.length > 1 ? 's' : ''})`)
    window.addEventListener('keydown', this.clavier, true)
    clearInterval(this.minuterie)
    let avant = performance.now()
    this.minuterie = window.setInterval(() => {
      const t = performance.now(), dt = (t - avant) / 1000; avant = t
      const fl = this.flash
      if (!fl || fl.corrige || fl.fini) return
      // Ailleurs que sur sa page : la minuterie attend
      if (fl.pause || this.app.page !== fl.page) { this.majBandeau(); return }
      fl.reste -= dt
      if (fl.reste <= 0) {
        if (fl.reglages.affichage === 'une' && fl.i < fl.questions.length - 1) this.suivante()
        else this.finDuTemps()
      }
      this.majBandeau()
    }, 200)
    if (coursRemplaces) this.message(coursRemplaces > 1
      ? `Les thèmes choisis n'ont pas de question de cours : ${coursRemplaces} exercices d'application à la place.`
      : 'Les thèmes choisis n\'ont pas de question de cours : un exercice d\'application à la place.')
  }

  /** Le titre de la page, et la place de chaque case (et de la question en
   *  grand) : à gauche pour une question à la fois, en grille pour toutes
   *  d'un coup */
  private mettreEnPage(f: EnCours) {
    const app = this.app, z = app.cam.z
    const zone = app.ui.zoneLibre()
    const o = app.cam.versMonde(zone.x, zone.y)
    const L = zone.l / z, H = zone.h / z, marge = 36
    const titre = texteEnLatex(`Automatismes — ${new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}`)
    const tTitre = 26, yTitre = o.y + 84
    const groupeTitre = uid()
    this.poserFormule(f.page, titre, o.x + marge, yTitre, tTitre, app.couleur, groupeTitre)
    const haut = yTitre + this.mesurer(titre, tTitre).h + 22, bas = o.y + H - marge
    f.cadre = { x: o.x + marge, l: L - 2 * marge, haut, bas }
    if (f.reglages.affichage === 'une') {
      const gx = o.x + L * 0.42
      f.grande = { x: gx, y: haut, l: o.x + L - marge - gx, h: bas - haut }
      this.placerCases(f, false)
    } else this.placerCases(f, true)
  }

  /** La place de chaque case, à la plus grande taille qui tient : en
   *  grille (deux colonnes dès 4 questions, ou 3 si elles ont toutes une
   *  figure, avec la place des réponses),
   *  ou dans la colonne de gauche (une question à la fois, sans les
   *  réponses : la correction remet les questions en grille) */
  private placerCases(f: EnCours, grille: boolean) {
    const { x, l: L, haut, bas } = f.cadre, n = f.questions.length
    let colonnes: { x: number; l: number }[]
    if (!grille) colonnes = [{ x, l: (f.grande ? f.grande.x - x : L) - L * 0.05 }]
    else {
      const k = n >= 4 || (n === 3 && f.questions.every(it => it.q.figure)) ? 2 : 1, ecart = 48, l = (L - ecart * (k - 1)) / k
      colonnes = Array.from({ length: k }, (_, i) => ({ x: x + i * (l + ecart), l }))
    }
    const tailles = grille ? [28, 26, 24, 22, 20, 18, 16, 14, 13, 12] : [22, 20, 18, 16, 14, 13, 12, 11, 10]
    for (const T of tailles) {
      // La hauteur de chaque case ; deux colonnes : la coupure (dans
      // l'ordre) qui rend la plus haute la moins haute possible
      const h = f.questions.map((it, k) => this.bloc(f, it, colonnes[0].l, T, k + 1, false).h)
      const pas = h.map((v, k) => v + (grille ? this.hauteurReponse(f.questions[k], k + 1, colonnes[0].l, T) + T * 0.3 : 0) + T * 1.1)
      let coupe = n
      if (colonnes.length === 2) {
        let mieux = Infinity
        for (let c = 1; c < n; c++) {
          const a = pas.slice(0, c).reduce((x, y) => x + y, 0), b = pas.slice(c).reduce((x, y) => x + y, 0)
          if (Math.max(a, b) < mieux) { mieux = Math.max(a, b); coupe = c }
        }
      }
      const cases: Case[] = []
      let ok = true
      colonnes.forEach((c, j) => {
        let y = haut
        for (let k = j ? coupe : 0; k < (j ? n : coupe); k++) {
          cases.push({ x: c.x, y, l: c.l, taille: T, reponseDy: h[k] + T * 0.15, groupe: uid() })
          y += pas[k]
        }
        if (y - T * 1.1 > bas) ok = false
      })
      f.cases = cases
      if (ok) break
    }
  }

  /** Une question, mise en page dans la largeur l à la taille T : son
   *  numéro (dans une case), son énoncé coupé en lignes, sa figure */
  private bloc(f: EnCours, it: QuestionFlash, l: number, T: number, numero: number | null, grand: boolean): Bloc {
    const morceaux: Morceau[] = []
    let retrait = 0, y = 0
    if (numero !== null) {
      morceaux.push({ genre: 'formule', latex: numeroEnLatex(it, numero), dx: 0, dy: 0, taille: T })
      retrait = this.retrait(it, numero, T)
    }
    const W = Math.max(T * 6, l - retrait)
    for (const ligne of this.couper(it.q.enonce, W, T)) {
      const latex = texteEnLatex(ligne), m = this.mesurer(latex, T)
      morceaux.push({ genre: 'formule', latex, dx: retrait, dy: y, taille: T })
      y += Math.max(m.h, T * 1.2)
    }
    if (it.q.figure && f.images.has(it.q.figure)) {
      const s = tailleSvg(it.q.figure)
      // Un dessin « fig-grande » (le cercle trigonométrique et ses seize
      // lettres) a besoin de plus de place pour rester lisible
      const grandDessin = it.q.figure.includes('class="fig fig-grande"')
      const hMax = grand && f.grande ? Math.min(f.grande.h * (grandDessin ? 0.6 : 0.42), T * (grandDessin ? 10 : 7)) : T * (grandDessin ? 8 : 5)
      // Un script façon Scratch se lit comme du texte : la taille de ses
      // blocs suit celle de l'énoncé (texte des blocs à 14 dans le dessin)
      const script = it.q.figure.includes('class="fig fig-script"')
      const k = script ? Math.min(T * 0.72 / 14, W / s.l) : Math.min(hMax / s.h, W / s.l)
      y += T * 0.3
      morceaux.push({ genre: 'dessin', svg: it.q.figure, dx: retrait, dy: y, l: s.l * k, h: s.h * k })
      y += s.h * k + T * 0.3
    }
    return { morceaux, h: y }
  }

  /** Où commence le texte d'une question, après son numéro */
  private retrait(it: QuestionFlash, numero: number, T: number): number {
    return this.mesurer(numeroEnLatex(it, numero), T).l + T * 0.45
  }

  /** La réponse (en LaTeX), en lignes qui tiennent dans la case sous
   *  l'énoncé : un texte se coupe (une réponse de cours peut être une
   *  phrase), une formule reste sur une ligne */
  private lignesReponse(it: QuestionFlash, numero: number, l: number, T: number): string[] {
    const r = it.q.reponse
    if (!r.startsWith('§')) return [`\\text{Réponse : }${reponseEnLatex(r)}`]
    const W = Math.max(T * 6, l - this.retrait(it, numero, T))
    return this.couper('Réponse : ' + r.slice(1), W, T).map(texteEnLatex)
  }
  /** Le dessin de la correction (s'il y en a un), rangé une fois dans le
   *  classeur, en vert */
  private async rangerFigureReponse(images: Map<string, { src: string; l: number; h: number }>, it: QuestionFlash) {
    const svg = it.q.figureReponse
    if (!svg || images.has('vert:' + svg)) return
    const img = await rasteriser(svg, VERT).catch(() => null)
    if (img) images.set('vert:' + svg, { src: this.app.rangerImage(img.donnees), l: img.l, h: img.h })
  }
  /** La taille du dessin de la correction sous la réponse : comme une
   *  figure d'énoncé, au plus cinq lignes de haut */
  private tailleFigureReponse(it: QuestionFlash, numero: number, l: number, T: number): { l: number; h: number } | null {
    if (!it.q.figureReponse) return null
    const s = tailleSvg(it.q.figureReponse), W = Math.max(T * 6, l - this.retrait(it, numero, T))
    const k = Math.min(T * (it.q.figureReponse.includes('class="fig fig-grande"') ? 8 : 5) / s.h, W / s.l)
    return { l: s.l * k, h: s.h * k }
  }
  private hauteurReponse(it: QuestionFlash, numero: number, l: number, T: number): number {
    return this.lignesReponse(it, numero, l, T).reduce((s, t) => s + Math.max(this.mesurer(t, T).h, T * 1.2), 0)
      + (this.tailleFigureReponse(it, numero, l, T)?.h ?? 0) + (it.q.figureReponse ? T * 0.3 : 0)
      + this.lignesPhrase(it, numero, l, T).reduce((s, t) => s + Math.max(this.mesurer(t, T * 0.62).h, T * 0.62 * 1.2), 0)
  }
  /** À la correction, sous la réponse : la phrase du programme que
   *  l'exercice travaille, en petit et en bleu, comme au brevet (les
   *  questions de cours n'en ont pas) */
  private lignesPhrase(it: QuestionFlash, numero: number, l: number, T: number): string[] {
    if (!it.programme) return []
    const W = Math.max(T * 6, l - this.retrait(it, numero, T))
    // L'italique sur le texte seul : une formule ($x^2 = a$) reste en maths
    return this.couper(it.programme, W, T * 0.62).map(x => x.split('$').map((m, i) => i % 2 ? m : m ? `\\textit{${texteEnLatex(m)}}` : '').join(''))
  }

  /** L'énoncé coupé en lignes qui tiennent dans la largeur W (les maths,
   *  entre $, ne se coupent pas). Un retour à la ligne (\n) dans l'énoncé
   *  commence toujours une nouvelle ligne (les étapes d'une rédaction). */
  private couper(enonce: string, W: number, T: number): string[] {
    if (enonce.includes('\n')) return enonce.split('\n').flatMap(partie => this.couper(partie, W, T))
    // Les mots : ce qui se touche reste ensemble (« $178$. »), et une
    // ponctuation seule ne commence jamais une ligne (« $A$ ? »)
    const colles: string[] = []
    let espace = true
    for (const m of enonce.match(/\$[^$]*\$|[^\s$]+|\s+/g) ?? []) {
      if (/^\s+$/.test(m)) { espace = true; continue }
      if (!colles.length) colles.push(m)
      else if (!espace) colles[colles.length - 1] += m
      else if (/^[?!:;.,)»]+$/.test(m)) colles[colles.length - 1] += ' ' + m
      else colles.push(m)
      espace = false
    }
    const lignes: string[] = []
    let ligne = ''
    for (const m of colles) {
      const essai = ligne ? ligne + ' ' + m : m
      if (ligne && this.mesurer(texteEnLatex(essai), T).l > W) { lignes.push(ligne); ligne = m } else ligne = essai
    }
    if (ligne) lignes.push(ligne)
    return lignes
  }

  /** La taille d'une formule à l'écran, en unités du tableau */
  private mesurer(latex: string, taille: number): { l: number; h: number } {
    const el = document.createElement('div')
    el.className = 'formule'
    el.style.fontSize = taille + 'px'
    this.mesureur.appendChild(el)
    katex.render(latex, el, { throwOnError: false, displayMode: false })
    const m = { l: el.offsetWidth || taille * latex.length * 0.5, h: el.offsetHeight || taille * 1.4 }
    el.remove()
    return m
  }

  private poserFormule(page: string, latex: string, x: number, y: number, taille: number, couleur: string, groupe: string): string {
    const f: Formule = { id: uid(), type: 'formule', x, y, latex, couleur, taille, z: Date.now(), auteur: this.app.tableau.moi, groupe }
    this.app.tableau.poser(page, f)
    return f.id
  }

  /** Pose un bloc en (x, y) ; rend ce qui a été posé */
  private poserBloc(f: EnCours, b: Bloc, x: number, y: number, groupe: string): string[] {
    const ids: string[] = []
    for (const m of b.morceaux) {
      if (m.genre === 'formule') { ids.push(this.poserFormule(f.page, m.latex, x + m.dx, y + m.dy, m.taille, m.couleur ?? this.app.couleur, groupe)); continue }
      const img = f.images.get(m.svg)
      if (!img) continue
      const e = m.l / img.l
      const forme: ImageForme = { id: uid(), type: 'image', src: img.src, l: img.l, h: img.h, m: [e, 0, 0, e], x: x + m.dx, y: y + m.dy, z: Date.now(), auteur: this.app.tableau.moi, groupe }
      this.app.tableau.poser(f.page, forme)
      ids.push(forme.id)
    }
    return ids
  }

  private poserCase(f: EnCours, k: number) {
    const c = f.cases[k]
    f.posees[k] = this.poserBloc(f, this.bloc(f, f.questions[k], c.l, c.taille, k + 1, false), c.x, c.y, c.groupe)
  }

  /** La question k en grand, dans sa zone : la plus grande taille qui tient */
  private poserEnGrand(f: EnCours, k: number) {
    const g = f.grande
    if (!g) return
    let b: Bloc | null = null
    for (const T of [44, 40, 36, 32, 28, 24, 20, 18]) {
      b = this.bloc(f, f.questions[k], g.l, T, null, true)
      if (b.h <= g.h) break
    }
    const titre = `\\text{Question ${k + 1}}`
    const groupe = uid()
    f.enGrand = [this.poserFormule(f.page, titre, g.x, g.y, 18, '#6b7686', groupe), ...this.poserBloc(f, b!, g.x, g.y + 34, groupe)]
  }

  /** La question en cours va dans sa case ; la suivante arrive en grand.
   *  Après la dernière : la correction. */
  suivante() {
    const f = this.flash
    if (!f || f.corrige || f.reglages.affichage !== 'une') return
    this.app.tableau.nouveauGeste()
    this.app.tableau.supprimer(f.page, f.enGrand)
    f.enGrand = []
    this.poserCase(f, f.i)
    f.i++
    if (f.i >= f.questions.length) { this.finDuTemps(false); return }
    this.poserEnGrand(f, f.i)
    f.reste = f.reglages.parQuestion
    this.majBandeau()
  }

  /** Une autre question à la place de celle qu'on voit (une à la fois),
   *  ou de la question k (toutes d'un coup) : même forme, même réglage,
   *  jamais une question déjà venue dans ce flash. Une à la fois, le temps
   *  de la question repart du début ; toutes d'un coup, la minuterie
   *  continue (choix du professeur, 22 novembre 2026). La question
   *  remplacée s'efface de la page (le replay la montre un instant). */
  async remplacer(k?: number) {
    const f = this.flash
    if (!f || f.corrige || f.fini) return
    const une = f.reglages.affichage === 'une'
    const i = une ? f.i : k
    if (i === undefined || i < 0 || i >= f.questions.length) return
    const ancienne = f.questions[i]
    const nouvelle = tirerRemplacante(automatismesChoisis(f.reglages), coursChoisis(f.reglages), ancienne, [...f.questions, ...f.remplacees])
    if (!nouvelle) { this.message('Il n\'y a pas d\'autre question dans ce réglage.'); return }
    if (nouvelle.q.figure && !f.images.has(nouvelle.q.figure)) {
      const img = await rasteriser(nouvelle.q.figure, this.app.couleur).catch(() => null)
      if (img) f.images.set(nouvelle.q.figure, { src: this.app.rangerImage(img.donnees), l: img.l, h: img.h })
    }
    await this.rangerFigureReponse(f.images, nouvelle)
    if (this.flash !== f || f.corrige || f.fini) return
    f.remplacees.push(ancienne)
    f.questions[i] = nouvelle
    this.app.tableau.nouveauGeste()
    if (une) {
      this.app.tableau.supprimer(f.page, f.enGrand)
      this.poserEnGrand(f, i)
      f.reste = f.reglages.parQuestion
    } else {
      // Toutes d'un coup : la nouvelle n'a pas la hauteur de l'ancienne,
      // la grille se refait
      const ids = f.posees.flat().filter(id => this.app.tableau.formesDe(f.page)?.has(id))
      if (ids.length) this.app.tableau.supprimer(f.page, ids)
      f.posees = []
      this.placerCases(f, true)
      f.cases.forEach((_, j) => this.poserCase(f, j))
    }
    if (une) f.pause = false
    this.majBandeau()
  }

  /** Le temps est fini (ou la dernière question est passée) : la
   *  correction, si le réglage la veut ; sinon les questions se remettent
   *  en grille, sans réponse, et l'on attend « Correction » */
  private finDuTemps(geste = true) {
    const f = this.flash
    if (!f || f.corrige || f.fini) return
    if (f.reglages.correctionALaFin !== false) { this.corriger(geste); return }
    if (geste) this.app.tableau.nouveauGeste()
    if (f.reglages.affichage === 'une') this.remettreEnGrille(f)
    f.fini = true
    f.reste = 0
    this.majBandeau()
  }

  /** Une question à la fois : toutes les questions reviennent en grille,
   *  sur toute la page, avec la place de leur réponse */
  private remettreEnGrille(f: EnCours) {
    const ids = [...f.enGrand, ...f.posees.flat()].filter(id => this.app.tableau.formesDe(f.page)?.has(id))
    if (ids.length) this.app.tableau.supprimer(f.page, ids)
    f.enGrand = []; f.posees = []; f.grande = null
    this.placerCases(f, true)
    f.cases.forEach((_, k) => this.poserCase(f, k))
    f.i = f.questions.length
  }

  basculerPause() {
    const f = this.flash
    if (!f || f.corrige) return
    f.pause = !f.pause
    this.majBandeau()
  }

  // ---------- 3. La correction ----------
  /** Chaque réponse en vert sous sa question. Une question à la fois :
   *  les questions reviennent d'abord en grille, sur toute la page, plus
   *  grandes, avec la place de leur réponse. */
  corriger(geste = true) {
    const f = this.flash
    if (!f || f.corrige) return
    if (geste) this.app.tableau.nouveauGeste()
    if (f.reglages.affichage === 'une' && !f.fini) this.remettreEnGrille(f)
    f.questions.forEach((it, k) => {
      const c = f.cases[k]
      const T = c.taille, retrait = this.retrait(it, k + 1, T)
      let y = c.y + c.reponseDy
      for (const t of this.lignesReponse(it, k + 1, c.l, T)) {
        this.poserFormule(f.page, t, c.x + retrait, y, T, VERT, c.groupe)
        y += Math.max(this.mesurer(t, T).h, T * 1.2)
      }
      const dessin = this.tailleFigureReponse(it, k + 1, c.l, T), img = it.q.figureReponse ? f.images.get('vert:' + it.q.figureReponse) : undefined
      if (dessin && img) {
        y += T * 0.15
        const e = dessin.l / img.l
        this.app.tableau.poser(f.page, { id: uid(), type: 'image', src: img.src, l: img.l, h: img.h, m: [e, 0, 0, e], x: c.x + retrait, y, z: Date.now(), auteur: this.app.tableau.moi, groupe: c.groupe } as ImageForme)
        y += dessin.h + T * 0.15
      }
      for (const t of this.lignesPhrase(it, k + 1, c.l, T)) {
        this.poserFormule(f.page, t, c.x + retrait, y, T * 0.62, BLEU_PHRASE, c.groupe)
        y += Math.max(this.mesurer(t, T * 0.62).h, T * 0.62 * 1.2)
      }
    })
    f.corrige = true
    f.fini = false
    this.majBandeau()
  }

  /** Le même réglage, d'autres questions, sur une page neuve juste après */
  nouveauxExemples() {
    const f = this.flash
    if (!f) return
    const r = f.reglages
    this.arreter()
    if (this.app.page !== f.page) this.app.allerPage(f.page)
    this.app.nouvellePage()
    void this.lancer(r)
  }

  /** Le flash s'arrête : ce qui est posé reste sur la page */
  arreter() {
    clearInterval(this.minuterie)
    this.minuterie = 0
    this.flash = null
    this.bandeau.hidden = true
    window.removeEventListener('keydown', this.clavier, true)
  }

  // ---------- Le bandeau ----------
  private montrerBandeau() {
    const b = this.bandeau
    b.innerHTML = `
      <span class="etat-flash" aria-live="off"></span>
      <button type="button" class="secondaire pause" title="Pause (Espace)">Pause</button>
      <button type="button" class="secondaire remplacer" title="Une autre question à la place de celle-ci ; le temps repart du début (R)">↻ Remplacer</button>
      <span class="choix-remplacer" hidden></span>
      <button type="button" class="secondaire suivante" title="Question suivante (→)">Suivante ▶</button>
      <button type="button" class="principal corriger" title="Afficher la correction (C)">Correction</button>
      <button type="button" class="secondaire nouveaux" title="D'autres questions, sur une nouvelle page">Nouveaux exemples</button>
      <button type="button" class="fermer" aria-label="Fermer le flash" title="Fermer le flash (les questions restent sur la page)">×</button>`
    const q = (s: string) => b.querySelector(s) as HTMLButtonElement
    q('.pause').addEventListener('click', () => this.basculerPause())
    q('.suivante').addEventListener('click', () => this.suivante())
    q('.remplacer').addEventListener('click', () => this.boutonRemplacer())
    q('.corriger').addEventListener('click', () => this.corriger())
    q('.nouveaux').addEventListener('click', () => this.nouveauxExemples())
    q('.fermer').addEventListener('click', () => this.arreter())
    b.hidden = false
    this.majBandeau()
  }

  private majBandeau() {
    const f = this.flash, b = this.bandeau
    if (!f) return
    const n = f.questions.length, une = f.reglages.affichage === 'une'
    const ailleurs = this.app.page !== f.page
    const etat = f.corrige ? 'Correction' : f.fini ? 'Temps écoulé'
      : (une ? `Question ${Math.min(f.i + 1, n)} sur ${n} · ` : `${n} question${n > 1 ? 's' : ''} · `) + mmss(f.reste)
        + (ailleurs ? ' · en attente (autre page)' : f.pause ? ' · en pause' : '')
    ;(b.querySelector('.etat-flash') as HTMLElement).textContent = etat
    const q = (s: string) => b.querySelector(s) as HTMLButtonElement
    q('.pause').hidden = f.corrige || f.fini
    q('.remplacer').hidden = f.corrige || f.fini
    const choix = b.querySelector('.choix-remplacer') as HTMLElement
    if (f.corrige || f.fini) choix.hidden = true
    // Toutes d'un coup, pendant qu'on choisit laquelle remplacer : le
    // bandeau tient sur une ligne
    q('.remplacer').classList.toggle('actif', !choix.hidden)
    if (!choix.hidden) q('.pause').hidden = true
    q('.pause').textContent = f.pause ? 'Reprendre' : 'Pause'
    q('.suivante').hidden = f.corrige || f.fini || !une
    q('.corriger').hidden = f.corrige || !choix.hidden
    q('.nouveaux').hidden = !f.corrige
    b.classList.toggle('presque', !f.corrige && !f.fini && f.reste <= 5)
  }

  /** « Remplacer » : une à la fois, la question qu'on voit ; toutes d'un
   *  coup, on choisit son numéro dans le bandeau */
  private boutonRemplacer() {
    const f = this.flash
    if (!f) return
    if (f.reglages.affichage === 'une') { void this.remplacer(); return }
    const choix = this.choixRemplacer
    if (!choix.hidden) { this.fermerChoix(); return }
    choix.innerHTML = '<span>Laquelle ?</span>' + f.questions.map((_, k) => `<button type="button" class="secondaire numero" data-k="${k}" title="Remplacer la question ${k + 1} (touche ${k + 1})">${k + 1}</button>`).join('')
    choix.querySelectorAll<HTMLButtonElement>('.numero').forEach(b => b.addEventListener('click', () => this.choisirARemplacer(Number(b.dataset.k))))
    choix.hidden = false
    this.majBandeau()
  }
  private get choixRemplacer(): HTMLElement { return this.bandeau.querySelector('.choix-remplacer') as HTMLElement }
  private fermerChoix() { this.choixRemplacer.hidden = true; this.majBandeau() }
  private choisirARemplacer(k: number) { this.fermerChoix(); void this.remplacer(k) }

  /** → (ou Page↓) : la question suivante ; Espace : pause ; R :
   *  remplacer (toutes d'un coup, puis le chiffre de la question) ; C : la
   *  correction. Seulement sur la page du flash, hors des champs et des
   *  fenêtres, et jusqu'à la correction. */
  private touche(e: KeyboardEvent) {
    const f = this.flash
    if (!f || f.corrige || this.app.page !== f.page) return
    // Le temps fini sans correction : seule C sert encore
    if (f.fini && e.key !== 'c' && e.key !== 'C') return
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const cible = e.target as HTMLElement
    if (cible.closest?.('input, textarea, select, [contenteditable], dialog') || document.querySelector('dialog[open]')) return
    const actions: Record<string, () => void> = {
      ArrowRight: () => this.suivante(), PageDown: () => this.suivante(),
      ' ': () => this.basculerPause(), c: () => this.corriger(), C: () => this.corriger(),
      r: () => this.boutonRemplacer(), R: () => this.boutonRemplacer(),
    }
    // Toutes d'un coup, le choix ouvert : le chiffre de la question
    const n = Number(e.key)
    if (!this.choixRemplacer.hidden && Number.isInteger(n) && n >= 1 && n <= f.questions.length) {
      e.preventDefault(); e.stopPropagation()
      if (!e.repeat) this.choisirARemplacer(n - 1)
      return
    }
    if (e.key === 'Escape' && !this.choixRemplacer.hidden) { e.preventDefault(); e.stopPropagation(); this.fermerChoix(); return }
    const a = actions[e.key]
    if (!a) return
    e.preventDefault(); e.stopPropagation()
    if (!e.repeat) a()
  }
}

/** Un dessin SVG en image PNG (2,5 pixels par unité, pour rester net en
 *  grand), du trait de la couleur du stylo */
export function rasteriser(svg: string, couleur: string): Promise<{ donnees: string; l: number; h: number }> {
  const s = tailleSvg(svg), k = 2.5
  const l = Math.max(1, Math.round(s.l * k)), h = Math.max(1, Math.round(s.h * k))
  const texte = svg.replace('<svg ', `<svg width="${l}" height="${h}" style="color:${couleur}" `)
  return new Promise((ok, ko) => {
    const img = new Image()
    img.onload = () => {
      const cv = Object.assign(document.createElement('canvas'), { width: l, height: h })
      cv.getContext('2d')!.drawImage(img, 0, 0, l, h)
      try { ok({ donnees: cv.toDataURL('image/png'), l, h }) } catch (e) { ko(e) }
    }
    img.onerror = ko
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(texte)
  })
}
