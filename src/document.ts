// =============================================================
// LE DOCUMENT
// Tout ce qui est écrit vit dans UN document Yjs (un CRDT).
// - Il s'enregistre dans le navigateur (IndexedDB).
// - L'annulation (une Y.UndoManager par page) ne défait que les gestes
//   (les transactions « locales ») de la page qu'on regarde, jamais le
//   chargement depuis le disque.
// =============================================================
import * as Y from 'yjs'
import { IndexeddbPersistence } from 'y-indexeddb'
import type { Fond, Forme, Trait } from './types'
import type { Morceau } from './revoir/instruments-film'
import { FOND_NEUF, uid } from './types'
import type { FicheSeance, QuestionSeance, SeanceDuClasseur } from './seances'
import type { Activite, TexteCahier } from './resume/fiche'
import { activiteValable } from './resume/fiche'
import { complementsDe, ficheValable, questionsDe, migration, nomDeSeance, rangerLesPages, rangsDeLOrdre, seanceDuJourDe } from './seances'
import { seancesDuFilm } from './revoir/exporter'

export const ORIGINE_LOCALE = 'locale'
const ORIGINE_FILM = 'film'
/** Les écritures de la piste des instruments : ni étape du film, ni annulation */
const ORIGINE_PISTE = 'piste'
/** Les écrans d'une calculatrice NumWorks (voir calculatrice/vivantes.ts) :
 *  des étapes du film (le replay montre l'écran changer), jamais de
 *  l'annulation (Ctrl+Z ne défait pas un calcul) */
const ORIGINE_CALCULATRICE = 'calculatrice'
/** Deux changements à moins de 400 ms l'un de l'autre font une seule étape
 *  d'annulation (le stylo qui se reprend, un nom qu'on retouche) */
const CAPTURE = 400

/** Une étape du film : quand, sur quelle page, et l'état du document.
 *  ms : si l'étape pose un trait tracé à la main, le temps passé sur chacun
 *  de ses points (voir revoir/main-levee.ts) ; l'étape est prise au lever.
 *  seulOrdre : l'étape ne change que l'ordre des pages (une page jetée, une
 *  page rendue ou remise de la corbeille, une copie retirée, des pages
 *  déplacées), rien sur aucune page ; ce n'est un geste nulle part (ni dans
 *  la revue, ni dans les séances, ni dans le film élève). La corbeille et
 *  les noms des pages, qui s'écrivent parfois dans la même transaction, ne
 *  sont pas des pages : ils n'y comptent pas. Le champ est facultatif : un
 *  tableau d'avant n'en a pas, un lecteur d'avant l'ignore, et le fichier
 *  .memc garde sa version.
 *  naissance : l'étape est la naissance d'une copie de page (« Dupliquer la
 *  page », voir dupliquerPage). Ce n'est pas un geste non plus : la copie
 *  continue la page d'où elle vient, rien ne surgit. La revue et le film
 *  élève la reconnaissent déjà à la filiation (voir heritage.ts) ; la note
 *  sert au découpage en séances (seancesDuFilm), qui ne lit que le film :
 *  sans elle, une copie faite après le cours devenait une séance d'un geste
 *  (choisie d'office par Publier, sans rien à montrer), et une copie faite
 *  entre deux cours les réunissait. La naissance d'une page vide (ajouterPage :
 *  « Nouvelle page », › sur la dernière page, Insérer et Ajouter une page dans
 *  la trieuse, la page neuve d'un envoi) la porte aussi, pour la même raison :
 *  la revue la reconnaît déjà (une page vide qui paraît là où il n'y avait
 *  rien), le découpage en séances ne lisait que le film. Facultative comme
 *  seulOrdre.
 *  rangement : l'étape vient de la trieuse des pages, qui range sans écrire :
 *  un fond changé sans aller sur la page (et ce fond rendu par son journal).
 *  Elle reste dans la revue de la page (le fond y change), mais ce n'est pas
 *  un geste pour le découpage en séances : ranger après le cours ne fait pas
 *  une séance (que Publier choisirait d'office), ranger entre deux cours ne
 *  les réunit pas. Le fond changé par la barre du haut, devant la classe, en
 *  reste un. Facultative comme les deux autres.
 *  reglage (lot 5) : l'étape ne change rien à l'image (verrouiller,
 *  déverrouiller, grouper, dégrouper : voir modifier). C'est une étape de la
 *  pile d'annulation de sa page et une étape du film, mais ni un geste de la
 *  revue, ni un geste d'une séance (verrouiller l'énoncé le lendemain, en
 *  préparant, ne fait pas une séance que Publier choisirait d'office ;
 *  verrouiller entre deux cours ne les réunit pas), ni une étape du film
 *  élève (son changement part avec le geste visible suivant de sa page).
 *  Ctrl+Z et Ctrl+Y d'un réglage en sont un aussi (voir annulationDe).
 *  Fixer une image en fond, la détacher, l'ordre, la taille et la rotation se
 *  voient : ce sont des gestes, sans note. Facultative comme les autres : un
 *  tableau d'avant n'en a pas, un lecteur d'avant l'ignore.
 *  coupe (lot 5) : l'étape coupe un trait à la gomme qui efface là où elle
 *  passe (voir couperTraits) : une étape par trait touché, comme la gomme au
 *  trait entier fait partir les traits un à un. La revue et le lecteur font
 *  paraître ses morceaux d'un coup, sans réinventer leur écriture (le plus
 *  long garde l'identifiant du trait : un lecteur d'avant, qui ignore la
 *  note, ne redessine que les petits morceaux, à vitesse de plume). Le film
 *  élève la garde (EtapeFilm.coupe). Facultative aussi. */
export interface Etape { t: number; page: string; s: Uint8Array; ms?: number[]; seulOrdre?: true; naissance?: true; rangement?: true; reglage?: true; coupe?: true }

/** Ce qu'une transaction peut faire noter à son étape du film (voir Etape) */
type Note = 'naissance' | 'rangement' | 'reglage' | 'coupe'

/** L'entrée d'une page dans la corbeille (voir Tableau.corbeille). t : quand
 *  elle a quitté l'ordre (Date.now()) ; apres : la page qui la précédait
 *  (null : elle était en tête ; absent : on ne le sait pas) ; index : sa
 *  place d'alors ; definitif : supprimée définitivement, ou copie retirée par
 *  Ctrl+Z : elle ne se montre plus dans la corbeille et ne revient jamais. */
export interface EntreeCorbeille { t: number; apres?: string | null; index?: number; definitif?: true }

/** Ce qu'une marque d'annulation retient (voir Tableau.annuler). Une page
 *  jetée depuis une page : de quoi la remettre à sa place (apres : la page
 *  qui la précédait, null en tête ; index : sa place d'alors). Une page
 *  copiée (« Dupliquer la page ») : la copie, que Ctrl+Z retire tant qu'elle
 *  est vierge. profondeur : la longueur de la pile de la page marquée au
 *  moment de la marque ; Ctrl+Z la prend quand la pile n'est pas plus longue. */
type Marque =
  | { genre: 'jetee'; id: string; apres: string | null; index: number; profondeur: number }
  | { genre: 'copie'; id: string; profondeur: number }
  | { genre: 'reprise'; id: string; profondeur: number; remplacee?: { id: string; place: number } }

/** Une étape d'une pile d'annulation (Yjs ne nomme pas son type) */
export type EtapeDePile = Y.UndoManager['undoStack'][number]

/** Ce que retient l'étape du retrait d'un envoi, dans la pile de la page de
 *  départ (sa méta 'envoi', voir Tableau.envoyer) : la page d'arrivée, les
 *  objets posés sur elle (les objets mêmes : ils y sont encore « tels quels »
 *  tant que la page d'arrivée rend le même objet), combien d'objets ont
 *  quitté la page de départ, et la nouvelle page créée pour eux. Après une
 *  annulation, l'étape à refaire retient aussi ceux qu'on a retirés de
 *  l'arrivée (à y reposer) et si la nouvelle page a quitté l'ordre. En
 *  mémoire seulement, comme les piles. */
interface Envoi {
  vers: string
  posees: Forme[]
  n: number
  nouvelle?: { id: string; place: number }
  retirees?: Forme[]
  pageRetiree?: boolean
}
/** La méta de l'arrivée d'une copie envoyée, dans la pile de la page d'arrivée */
interface CopieRecue { de: string; n: number }
const META_ENVOI = 'envoi'
const META_COPIE = 'envoi-copie'
/** La méta d'une étape de pile faite d'un réglage seulement (voir Etape et
 *  annulationDe) : la défaire ou la refaire ne change pas plus l'image */
const META_REGLAGE = 'reglage'

/** Ce que rend Tableau.annuler : {} pour un geste ordinaire défait ; page :
 *  la page jetée depuis celle-ci qui revient ; copie et retour : la copie
 *  toute neuve qui s'en va, et son original ; envoi : un déplacement vers une
 *  autre page défait (vers : la page d'arrivée ; revenus : les objets
 *  revenus ; restes : ceux qui, modifiés depuis sur la page d'arrivée, y
 *  restent aussi ; absents : ceux qui n'y étaient plus et que rien n'y
 *  ramènera, effacés ou envoyés ailleurs depuis sur une page supprimée
 *  définitivement (seulement s'il y en a) ; pageRetiree : la nouvelle page
 *  créée pour eux, redevenue vide, a quitté l'ordre) ; copieRecue :
 *  l'arrivée d'une copie défaite sur la page d'arrivée (de : la page d'où
 *  elle venait ; n : les objets) ; envoiBloque : un déplacement qui ne se
 *  défait pas encore, RIEN n'a changé (vers : la page d'arrivée ; n : les
 *  objets qui en sont repartis par un autre envoi, ou y ont été effacés, et
 *  que la pile de cette page-là peut y ramener ; total : les objets de
 *  l'envoi ; voir annuler). reprise et retour : la page reprise d'une
 *  séance passée (lot 6, voir reprendrePage), toute neuve, qui s'en va, et
 *  la page de la séance du jour où l'on revient. */
export interface Annulation {
  page?: string
  copie?: string
  reprise?: string
  retour?: string
  envoi?: { vers: string; revenus: number; restes: number; absents?: number; pageRetiree: boolean }
  copieRecue?: CopieRecue
  envoiBloque?: { vers: string; n: number; total: number }
}

/** Ce que rend Tableau.retablir : faux s'il n'y avait rien à refaire, vrai
 *  pour un geste ordinaire refait ; pour un déplacement refait, la page
 *  d'arrivée, le nombre d'objets repartis, et si la nouvelle page créée pour
 *  eux est revenue dans l'ordre ; pour un déplacement qui ne se refait pas
 *  (sa page d'arrivée est supprimée définitivement : les objets y
 *  partiraient pour toujours), la page d'arrivée ; rien n'a changé. */
export type Retablissement = boolean
  | { envoi: { vers: string; repartis: number; pageRemise: boolean } }
  | { envoiImpossible: { vers: string } }

/** L'ordre, les noms et la corbeille d'un coup (voir Tableau.etatDesPages) :
 *  le cliché que garde le journal de la trieuse, avant et après chaque action. */
export interface EtatDesPages { ordre: string[]; noms: Record<string, string>; corbeille: Record<string, EntreeCorbeille> }

/** Un nom de page tient en 60 caractères */
export const LONGUEUR_NOM = 60
/** La chaîne des voisines suivie pour remettre une page (voir placeDeRetour) */
const PAS_DE_VOISINES = 64

/** Ce qu'il y avait sur une page à une étape du film. nuit : la page était
 *  en mode nuit (voir nuit.ts ; facultatif, absent de jour) */
export interface ImagePage { fond: Fond; nuit?: boolean; origine: { x: number; y: number }; formes: Forme[] }
/** Une page à une étape du film, ses formes par identifiant (voir Tableau.pagesA) */
export interface EtatDePage { fond: Fond; nuit?: boolean; origine: { x: number; y: number }; formes: Map<string, Forme> }

/** Tout le tableau à une étape du film : l'ordre des pages, et chacune
 *  avec ses formes. Les formes sont les objets mêmes du document : une forme
 *  qui n'a pas changé d'une étape à l'autre est le même objet. */
export interface EtatTableau {
  ordre: string[]
  pages: Map<string, EtatDePage>
}

/** Ce que la base du navigateur a dit d'une écriture refusée (voir Tableau.trou) */
export type ErreurDeLaBase = 'place' | 'autre' | 'fermee' | 'indisponible'

export class Tableau {
  // gc: false — le document garde ce qui a été effacé. C'est ce qui permet
  // au lecteur de le reconstruire tel qu'il était à n'importe quelle étape.
  readonly doc = new Y.Doc({ gc: false })
  readonly ordre: Y.Array<string>                 // ordre des pages
  readonly pages: Y.Map<Y.Map<unknown>>           // id → { fond, nuit, formes }
  readonly film: Y.Array<Etape>                   // une étape par geste, pour le lecteur
  /** Ce que les instruments ont fait, au temps réel (voir piste.ts) : à côté
   *  du film, hors des pages. Ni étape, ni annulation, ni forme. */
  readonly piste: Y.Array<Morceau>
  /** Les pages supprimées : id → EntreeCorbeille. Une page est dans la
   *  corbeille quand sa Y.Map est dans `pages`, hors de `ordre`, qu'elle a
   *  quelque chose (une forme, un nom) et que son entrée, s'il y en a une, ne
   *  la dit pas définitive (voir dansLaCorbeille). Une carte de premier
   *  niveau, hors des pages : y écrire ne fait aucune étape du film et
   *  n'entre dans aucune pile d'annulation ; elle survit au rechargement et
   *  au fichier .memc sans autre code. Une page jetée avant elle (lot 2) n'y
   *  a pas d'entrée : elle est quand même dans la corbeille. */
  readonly corbeille: Y.Map<EntreeCorbeille>
  /** Les noms des pages (facultatifs, 60 caractères) : id → nom. Hors des
   *  pages comme la corbeille : ni étape du film, ni annulation de page. */
  readonly noms: Y.Map<string>
  /** Les séances du classeur (lot 6, voir seances.ts) : id → FicheSeance ;
   *  et la séance de chaque page (page → id). Hors des pages comme les noms :
   *  ni étape du film, ni annulation de page ; un fichier .memc les garde. */
  readonly seances: Y.Map<FicheSeance>
  readonly seanceDesPages: Y.Map<string>
  /** Ce qui a été posé d'un coup pendant une séance (voir resume/fiche.ts) :
   *  id → Activite (un flash, une démonstration du catalogue, des pages d'un
   *  PDF) ; et le texte du cahier de textes de chaque séance : id de la
   *  séance → TexteCahier. Hors des pages comme les noms : ni étape du film,
   *  ni annulation de page ; une version d'avant les ignore. */
  readonly activites: Y.Map<Activite>
  readonly textesCahier: Y.Map<TexteCahier>
  /** Le rangement des pages par séance, gardé entre deux transactions */
  private rangement: SeanceDuClasseur[] | null = null
  /** Les séances sont en service (lot 6 : l'application les met en
   *  service ; les essais du document, et un tableau d'avant lu ailleurs, non).
   *  Un classeur qui n'a encore aucune séance écrite (d'avant le lot 6, ou
   *  neuf) a alors des séances « en attente » : celles de la migration (voir
   *  seances.migration), calculées, jamais écrites tant qu'on ne change rien.
   *  Ouvrir un classeur ne l'écrit donc pas (sa base, sa clé, son fichier ne
   *  changent pas d'un octet) ; elles s'écrivent juste avant le premier
   *  changement (voir ecrireLesSeances). */
  get seancesActives() { return this.actives }
  set seancesActives(oui: boolean) { this.actives = oui; this.rangement = null }
  private actives = false
  private enAttente: { cle: string; seances: [string, FicheSeance][]; seanceDe: Map<string, string> } | null = null
  /** L'heure de création de ce document en mémoire : le début de la séance
   *  en attente d'un tableau dont le film est encore vide */
  private readonly ne = Date.now()
  /** La garde des séances passées (lot 6) : avant d'écrire sur une page,
   *  le tableau lui demande si c'est permis. Faux : rien ne s'écrit, et
   *  refaire(page) refera la même écriture sur une autre page (la copie
   *  reprise dans la séance du jour, qui a les mêmes identifiants de
   *  formes). Sans garde (les tests, un tableau d'avant), tout s'écrit. */
  garde: ((page: string, refaire: (page: string) => void) => boolean) | null = null
  /** La page que l'on regarde : notée avec chaque étape du film */
  pageVue = ''
  /** L'heure de chaque étape du film qui n'en reçoit pas d'autre (celle d'un
   *  trait qui a attendu, voir poserTrace) : maintenant. Seule la reprise
   *  d'un ancien tableau la change, le temps de rejouer ses gestes à leur
   *  heure (voir classeurs/ancien-tableau.ts). Elle relit Date.now à chaque
   *  fois (et non la fonction prise à la création du tableau) : un essai qui
   *  avance l'heure fait avancer le film avec elle. */
  horloge: () => number = () => Date.now()
  readonly moi = uid()
  /** Une pile d'annulation par page (voir annulationDe) : en mémoire
   *  seulement, jamais dans le document ni dans un fichier */
  private piles = new Map<string, Y.UndoManager>()
  /** La fenêtre de capture des piles : 400 ms, sans fin pendant un geste long */
  private capture = CAPTURE
  /** Les marques d'annulation de chaque page, la plus récente en dernier :
   *  les pages jetées depuis elle (voir jeterPage), la copie qu'elle est
   *  (voir dupliquerPage). En mémoire seulement, comme les piles : après un
   *  rechargement, Ctrl+Z ne rend plus une page jetée (la corbeille, elle,
   *  la garde) et ne retire plus une copie. */
  private marques = new Map<string, Marque[]>()
  /** Prévenu quand une pile change de longueur (une étape ajoutée, défaite,
   *  refaite, ou les étapes à refaire oubliées). Il l'est pendant la fin de la
   *  transaction, la pile déjà à jour : l'interface s'y remet (↶ ↷ grisés ou
   *  non), ce que les observateurs des pages ne peuvent pas faire, appelés
   *  par Yjs avant que la pile ait reçu le changement. */
  onPiles?: () => void
  private local: IndexeddbPersistence | null
  /** La base du navigateur où vit ce document (null : nulle part) */
  readonly base: string | null
  /** Une écriture que la base a refusée (une transaction abandonnée, ou la
   *  connexion fermée sans qu'on l'ait demandé) : tout ce qui s'est écrit
   *  ensuite est dans la base, mais ne s'y relirait pas (Yjs attend la mise
   *  à jour manquante : mesuré, 3 formes en mémoire, 1 au rechargement). Le
   *  document en mémoire, lui, est entier : un fichier enregistré depuis cet
   *  onglet a tout, et reparer() comble le trou. */
  trou = false
  /** La base, relue au chargement, a des changements qui attendent une
   *  mise à jour qui y manque (Yjs les garde en attente, dans
   *  doc.store.pendingStructs) : une écriture refusée lors d'une séance
   *  précédente (le trou), puis l'onglet fermé avant la réparation. Ces
   *  changements ne s'affichent plus, et ne se relisent nulle part : ni la
   *  base ni la mémoire n'ont ce qui manque. Ce n'est pas un trou de cette
   *  séance-ci (la base a tout ce que la mémoire a, rien à réparer en la
   *  rouvrant) : on le dit (voir classeurs/etat.ts), on enregistre ce qui
   *  se relit (fichier.etatLisible : un fichier qui se rouvre), et la base
   *  n'est jamais vidée : un fichier qui a la mise à jour manquante (un
   *  Ctrl + S de cette séance-là) la complète encore (« Mettre à jour le
   *  classeur », classeurs/fichiers.ts). */
  incomplet = false
  /** Ce que la base a dit : 'place' (QuotaExceededError), 'fermee' (la
   *  connexion s'est fermée seule), 'indisponible' (la base ne s'ouvre pas :
   *  le document vit en mémoire seulement), 'autre' ; null : rien */
  erreurBase: ErreurDeLaBase | null = null
  /** La base a été supprimée ('supprime') ou changée par une autre version
   *  ('ailleurs') : le lien est coupé, plus rien ne s'y écrit (voir surveiller) */
  onCoupee?: (raison: 'supprime' | 'ailleurs') => void
  /** La base vient de refuser une écriture (voir trou) */
  onErreurBase?: (raison: ErreurDeLaBase) => void
  /** Pourquoi le lien a été coupé de l'extérieur : on ne le renoue pas */
  private coupure: 'supprime' | 'ailleurs' | null = null
  /** Les écritures refusées par la base, comptées (voir reparer) */
  private refus = 0
  private reparation: Promise<void> | null = null
  /** Les temps du trait que pose la transaction en cours (voir poserTrace) */
  private tempsDuTrace: number[] | null = null
  /** L'heure du lever de ce trait, s'il a attendu avant d'être posé */
  private heureDuTrace: number | null = null
  /** L'heure de la dernière étape notée : celle d'un trait qui a attendu ne
   *  passe jamais avant elle */
  private derniereHeure = 0
  /** Ce que l'étape de la transaction en cours note (voir Etape) : la
   *  naissance d'une page (ajouterPage, dupliquerPage), un rangement de la
   *  trieuse (changerFond), un réglage (modifier, remplacer), une coupe de
   *  la gomme partielle (couperTraits) ; null, rien */
  private noteDeLEtape: Note | null = null

  /** nomLocal : la base du navigateur où le tableau s'enregistre (null : nulle part, pour les tests) */
  constructor(nomLocal: string | null) {
    this.ordre = this.doc.getArray('ordre')
    this.pages = this.doc.getMap('pages')
    this.film = this.doc.getArray('film')
    this.piste = this.doc.getArray('piste')
    this.corbeille = this.doc.getMap('corbeille')
    this.noms = this.doc.getMap('nomsPages')
    this.seances = this.doc.getMap('seances')
    this.seanceDesPages = this.doc.getMap('seanceDesPages')
    this.activites = this.doc.getMap('activites')
    this.textesCahier = this.doc.getMap('textesCahier')
    // Le rangement par séance se refait après chaque changement (avant les
    // observateurs, qui le lisent ; jamais gardé au milieu d'une transaction)
    const oublier = () => { this.rangement = null }
    this.doc.on('beforeTransaction', oublier)
    this.doc.on('beforeObserverCalls', oublier)
    // Une marque qui ne vaut plus s'en va tout de suite, quel que soit le
    // chemin (la trieuse, la corbeille, un fichier) : une copie partie puis
    // remise, une page jetée puis revenue, ne réveillent pas une vieille marque
    const elaguer = () => this.elaguerMarques()
    this.ordre.observe(elaguer)
    this.corbeille.observe(elaguer)
    this.base = nomLocal
    this.local = nomLocal ? this.lier(nomLocal) : null

    // Chaque geste qui touche aux pages devient une étape du film. Pas le
    // chargement depuis le disque : ces étapes-là y sont déjà.
    this.doc.on('afterTransaction', (tr: Y.Transaction) => {
      if (tr.origin === ORIGINE_FILM || (this.local && tr.origin === this.local)) return
      const touches = [...tr.changedParentTypes.keys()].filter(x => this.dansLesPages(x))
      if (!touches.length) return
      const t = this.heureDuTrace !== null ? Math.max(this.heureDuTrace, this.derniereHeure) : this.horloge()
      this.derniereHeure = t
      const etape: Etape = { t, page: this.pageVue, s: Y.encodeSnapshot(Y.snapshot(this.doc)) }
      if (this.tempsDuTrace) { etape.ms = this.tempsDuTrace; this.tempsDuTrace = null }
      // Jeter une page, la rendre, la remettre, déplacer des pages : seul
      // l'ordre change, aucune page. Le film le note, pour que personne n'y
      // compte un geste. On ne regarde que les types des pages : l'entrée de
      // corbeille écrite avec le retrait n'en est pas un.
      if (touches.every(x => x === this.ordre)) etape.seulOrdre = true
      else if (this.noteDeLEtape) etape[this.noteDeLEtape] = true
      // Ctrl+Z ou Ctrl+Y d'un réglage (déverrouiller ce qu'on vient de
      // verrouiller, défaire un groupement) n'est pas plus un geste que le
      // réglage lui-même : sinon le lendemain d'un cours, verrouiller puis se
      // raviser ferait une séance d'un geste vide que Publier choisirait
      // d'office. Pendant l'annulation, la pile tient l'étape qu'elle défait
      // ou refait (currStackItem) : c'est elle qui porte la note (voir
      // annulationDe), et non la première de la pile, que Yjs saute quand
      // elle n'a plus d'effet.
      else if (tr.origin instanceof Y.UndoManager && tr.origin.currStackItem?.meta.get(META_REGLAGE)) etape.reglage = true
      this.heureDuTrace = null
      queueMicrotask(() => this.doc.transact(() => this.film.push([etape]), ORIGINE_FILM))
    })
  }

  private dansLesPages(t: Y.AbstractType<any>): boolean {
    for (let x: Y.AbstractType<any> | null = t; x; x = x.parent as Y.AbstractType<any> | null) {
      if (x === this.pages || x === this.ordre) return true
    }
    return false
  }

  /** Pose dans ce document tout un état déjà enregistré (celui d'un
   *  classeur, Y.encodeStateAsUpdate) : ses étapes du film y sont déjà, on
   *  n'en note aucune. Pour un document qui ne vit nulle part (null), qu'on
   *  complète avant d'en faire un fichier (voir classeurs/ancien-tableau.ts). */
  lireEtat(etat: Uint8Array) {
    Y.applyUpdate(this.doc, etat, ORIGINE_FILM)
  }

  /** Le tableau tel qu'il était à une étape du film. On le lit directement
   *  dans l'instantané, sans reconstruire de document : c'est possible parce
   *  que le document garde tout (gc: false), et cent fois plus rapide. */
  etatA(etape: Etape): EtatTableau {
    const snap = Y.decodeSnapshot(etape.s)
    const ordre = (Y.typeListToArraySnapshot(this.ordre, snap) as string[])
    const pages: EtatTableau['pages'] = new Map()
    const toutes = Y.typeMapGetAllSnapshot(this.pages, snap) as Record<string, unknown>
    for (const [id, p] of Object.entries(toutes)) {
      if (p instanceof Y.Map) pages.set(id, this.lirePage(p, snap))
    }
    return { ordre, pages }
  }

  /** Une page telle qu'elle était à une étape du film. On ne lit que cette
   *  page-là dans l'instantané : sur un tableau de plusieurs pages, c'est
   *  environ cinq fois moins de travail que de relire tout le tableau, pour
   *  exactement le même résultat. */
  pageA(etape: Etape, page: string): ImagePage | null {
    const snap = Y.decodeSnapshot(etape.s)
    const p = Y.typeMapGetSnapshot(this.pages, page, snap)
    if (!(p instanceof Y.Map)) return null
    const l = this.lirePage(p, snap)
    return { fond: l.fond, ...(l.nuit ? { nuit: true } : {}), origine: l.origine, formes: [...l.formes.values()].sort((a, b) => a.z - b.z) }
  }

  /** La forme `id` était-elle déjà passée sur la page à cette étape du film,
   *  ou avant ? Pour une forme absente à cette étape qui paraît ensuite, c'est
   *  qu'elle revient : rendue par Ctrl+Z ou Ctrl+Y, telle qu'on l'a déjà vue.
   *  Le document garde tout (gc: false) : chaque valeur prise par la forme
   *  reste chaînée à la précédente ; il suffit de savoir si la toute première
   *  existait déjà à cette étape. */
  dejaPassee(etape: Etape, page: string, id: string): boolean {
    const snap = Y.decodeSnapshot(etape.s)
    const p = Y.typeMapGetSnapshot(this.pages, page, snap)
    const formes = p instanceof Y.Map ? Y.typeMapGetSnapshot(p, 'formes', snap) : null
    if (!(formes instanceof Y.Map)) return false
    let v = formes._map.get(id)
    if (!v) return false
    while (v.left instanceof Y.Item) v = v.left
    return (snap.sv.get(v.id.client) ?? 0) > v.id.clock
  }

  /** Le fond, le mode nuit, l'origine et les formes d'une page dans un instantané */
  private lirePage(p: Y.Map<unknown>, snap: Y.Snapshot): EtatDePage {
    const formes = Y.typeMapGetSnapshot(p, 'formes', snap)
    const liste = formes instanceof Y.Map ? Y.typeMapGetAllSnapshot(formes, snap) as Record<string, Forme | undefined> : {}
    // Un document dont Yjs a fait le ménage (gc) peut avoir perdu le
    // contenu des formes effacées : on ne garde que de vraies formes
    const presentes = new Map<string, Forme>()
    for (const [k, f] of Object.entries(liste)) if (f && typeof f === 'object' && typeof (f as Forme).type === 'string') presentes.set(k, f)
    return {
      fond: (Y.typeMapGetSnapshot(p, 'fond', snap) as Fond) || 'blanc',
      ...((Y.typeMapGetSnapshot(p, 'nuit', snap) as unknown) === true ? { nuit: true } : {}),
      origine: (Y.typeMapGetSnapshot(p, 'origine', snap) as { x: number; y: number }) || { x: 0, y: 0 },
      formes: presentes,
    }
  }

  /** La même page, lue en reconstruisant tout le document (l'ancienne façon,
   *  lente) : sert aux tests, pour vérifier que la lecture rapide dit pareil */
  pageReconstruite(etape: Etape, page: string): ImagePage | null {
    const d = Y.createDocFromSnapshot(this.doc, Y.decodeSnapshot(etape.s))
    const p = d.getMap('pages').get(page) as Y.Map<unknown> | undefined
    if (!p) { d.destroy(); return null }
    const formes = p.get('formes')
    const r: ImagePage = {
      fond: (p.get('fond') as Fond) || 'blanc',
      ...(p.get('nuit') === true ? { nuit: true } : {}),
      origine: (p.get('origine') as { x: number; y: number }) || { x: 0, y: 0 },
      formes: formes instanceof Y.Map ? Array.from((formes as Y.Map<Forme>).values()).sort((a, b) => a.z - b.z) : [],
    }
    d.destroy()
    return r
  }

  /** Attend la copie locale ; crée une première page si le tableau est vide
   *  (une page blanche, comme toute page neuve : voir FOND_NEUF).
   *  vide : il n'y avait rien dans la base (un navigateur neuf, un classeur
   *  dont la base vient d'être créée vide). Une base qui ne s'ouvre pas
   *  (IndexedDB refusé) ne retient pas le démarrage : le document vit en
   *  mémoire seulement, et erreurBase le dit ('indisponible'). Une base
   *  relue en partie (des changements en attente) : incomplet ; elle n'est
   *  pas vide, même si rien ne s'en affiche. */
  async charger(): Promise<{ vide: boolean }> {
    const local = this.local
    if (local && !(await this.ouverte(local))) this.signaler('indisponible')
    if (this.local && (this.doc.store.pendingStructs || this.doc.store.pendingDs)) this.incomplet = true
    const vide = this.ordre.length === 0
    if (vide) this.ajouterPage(FOND_NEUF, 0)
    return { vide: vide && !this.incomplet }
  }

  /** Le lien avec la base : y-indexeddb, et nos gestionnaires posés sur sa
   *  connexion dès qu'elle est ouverte (voir surveiller) */
  private lier(nom: string): IndexeddbPersistence {
    const local = new IndexeddbPersistence(nom, this.doc)
    local._db.then(db => this.surveiller(local, db), () => { /* voir ouverte */ })
    return local
  }

  /** Vrai quand la base est chargée ; faux si elle ne s'ouvre pas (le lien
   *  est alors coupé). y-indexeddb n'annonce jamais l'échec de l'ouverture :
   *  sans cela, charger() attendrait pour toujours. */
  private async ouverte(local: IndexeddbPersistence): Promise<boolean> {
    const ok = await Promise.race([
      local.whenSynced.then(() => true),
      local._db.then(() => new Promise<boolean>(() => { /* whenSynced dira */ }), () => false),
    ])
    if (!ok && this.local === local) { this.local = null; local.destroy().catch(() => { /* jamais ouverte */ }) }
    return ok
  }

  /** Les gestionnaires de la connexion de y-indexeddb :
   *  - versionchange : une autre connexion supprime la base (newVersion
   *    null) ou en monte la version. Celui de lib0 fermait seulement la
   *    connexion, et le geste suivant LEVAIT (InvalidStateError, mesuré) : on
   *    coupe franchement le lien, et onCoupee le dit ;
   *  - abort : une écriture refusée (QuotaExceededError : 'place') fait un
   *    trou (voir trou) ; seules comptent les transactions sur 'updates' ;
   *  - close : la connexion fermée sans qu'on l'ait demandé (le navigateur a
   *    vidé le site, le disque a disparu) : le lien est coupé, c'est un trou.
   *  Une connexion qui n'est plus celle du document ne dit plus rien. */
  private surveiller(local: IndexeddbPersistence, db: IDBDatabase) {
    db.onversionchange = (e: IDBVersionChangeEvent) => {
      if (this.local !== local) { db.close(); return }
      const raison = e.newVersion === null ? 'supprime' : 'ailleurs'
      this.coupure = raison
      this.couper()
      this.onCoupee?.(raison)
    }
    db.addEventListener('abort', e => {
      if (this.local !== local) return
      const tr = e.target as IDBTransaction | null
      if (!tr?.objectStoreNames?.contains?.('updates')) return
      this.refus++
      this.signaler(tr.error?.name === 'QuotaExceededError' ? 'place' : 'autre')
    })
    db.addEventListener('close', () => {
      if (this.local !== local) return
      this.refus++
      this.couper()
      this.signaler('fermee')
    })
  }

  private signaler(raison: ErreurDeLaBase) {
    this.trou = true
    this.erreurBase = raison
    this.onErreurBase?.(raison)
  }

  /** Une écriture refusée vue d'ailleurs que par la connexion (une promesse
   *  de y-indexeddb rejetée par QuotaExceededError, voir
   *  classeurs/surveillance.ts) : on ne sait pas laquelle, c'est donc un
   *  trou, que reparer() comble sans rien effacer (l'état complet du
   *  document est ajouté à la base). Rien après une coupure ailleurs. */
  soupconnerTrou(raison: ErreurDeLaBase) {
    if (this.coupure || !this.base) return
    this.refus++
    this.signaler(raison)
  }

  /** Attend que tout ce qui a été écrit dans la base y soit : une
   *  transaction readwrite vide sur 'updates', sur la même connexion, finit
   *  après toutes celles d'avant. L'étape du film du dernier geste, poussée
   *  dans une micro-tâche, passe d'abord. Tout de suite s'il n'y a pas de base. */
  async attendreEcritures(): Promise<void> {
    await Promise.resolve()
    const db = this.local?.db
    if (!db) return
    await new Promise<void>(ok => {
      try {
        const tr = db.transaction(['updates'], 'readwrite')
        tr.oncomplete = () => ok()
        tr.onabort = () => ok()
      } catch { ok() }
    })
  }

  /** Comble le trou (voir trou) : on rouvre la base avec y-indexeddb, qui
   *  commence par y AJOUTER l'état complet du document en mémoire, puis relit
   *  ce qu'elle a (rien de neuf). Rien n'est effacé. Seulement s'il y a un
   *  trou, et jamais après une suppression ou un changement de la base
   *  ailleurs (voir onCoupee). Rejette si la base refuse encore (plus de
   *  place : le trou reste). Coûte un encodeStateAsUpdate sur le fil
   *  principal (environ 1 s pour 60 pages) : à n'appeler qu'au calme. */
  reparer(): Promise<void> {
    if (!this.trou || this.coupure || !this.base) return Promise.resolve()
    if (this.reparation) return this.reparation
    const base = this.base
    this.reparation = (async () => {
      this.couper()
      const local = this.lier(base)
      this.local = local
      const avant = this.refus
      if (!(await this.ouverte(local))) throw new Error('La base du navigateur ne s\'ouvre pas.')
      await this.attendreEcritures()
      if (this.refus !== avant || this.local !== local) throw new Error('La base du navigateur refuse encore d\'écrire.')
      this.trou = false
      this.erreurBase = null
    })().finally(() => { this.reparation = null })
    return this.reparation
  }

  /** L'identité du classeur ({ id, nom }), rangée dans sa base, à côté du
   *  document (le magasin 'custom' de y-indexeddb) : ni dans le document, ni
   *  dans un fichier. Si l'index de la bibliothèque se perd, la base dit
   *  encore qui elle est. */
  async noterIdentite(infos: { id: string; nom: string }): Promise<void> {
    await this.local?.set('mem-classeur', infos as unknown as string)
  }

  /** L'identité rangée à côté du document (voir noterIdentite) ; undefined :
   *  il n'y en a pas (une base d'avant le lot 4, un navigateur neuf) */
  async lireIdentite(): Promise<{ id?: string; nom?: string } | undefined> {
    const v = await this.local?.get('mem-classeur') as unknown
    if (!v || typeof v !== 'object') return undefined
    const o = v as { id?: unknown; nom?: unknown }
    const r: { id?: string; nom?: string } = {}
    if (typeof o.id === 'string') r.id = o.id
    if (typeof o.nom === 'string' && o.nom.trim()) r.nom = o.nom.trim()
    return r
  }

  /** Remplace, dans la base du navigateur, tout le tableau par un autre (un
   *  fichier ouvert, voir fichier.ts). On recharge la page ensuite : le
   *  document en mémoire, lui, reste l'ancien.
   *  Une seule transaction vide le magasin et y range le nouveau tableau :
   *  si elle échoue (plus de place), rien n'a changé, l'ancien tableau reste
   *  entier. Le lien avec la base est coupé juste après l'avoir ouverte :
   *  plus rien de l'ancien document ne s'y écrit, et la base ne se ferme
   *  qu'une fois la transaction finie. Même base, même magasin. Plusieurs
   *  mises à jour (une copie : l'état du fichier, puis celle qui vide son
   *  registre des publications et la marque, voir sauvegarde.ts) se rangent
   *  dans cette même transaction, dans l'ordre. */
  async remplacerPar(etat: Uint8Array | readonly Uint8Array[]): Promise<void> {
    const local = this.local
    if (!local) throw new Error('Ce tableau n\'est enregistré nulle part.')
    await local.whenSynced
    const db = local.db
    if (!db) throw new Error('La base du navigateur n\'est pas ouverte.')
    const tr = db.transaction(['updates'], 'readwrite')
    const fin = new Promise<void>((ok, ko) => {
      tr.oncomplete = () => ok()
      tr.onabort = () => ko(tr.error ?? new Error('Transaction abandonnée.'))
    })
    const magasin = tr.objectStore('updates')
    magasin.clear()
    for (const m of etat instanceof Uint8Array ? [etat] : etat) magasin.add(m)
    this.local = null
    local.destroy().catch(() => { /* déjà fermée */ })
    await fin
  }

  /** Plus rien ne s'écrit dans la base du navigateur (un autre onglet vient
   *  d'y ranger un autre tableau) : ce qu'on écrirait encore ici serait perdu
   *  au rechargement, mais n'abîmerait pas le nouveau. */
  couper() {
    this.local?.destroy().catch(() => { /* jamais ouverte */ })
    this.local = null
  }

  // ---------- Pages ----------
  /** Une page neuve et vide. Sa création se note dans le film sur la
   *  NOUVELLE page, et c'est sa naissance (voir Etape) : ni un geste, ni une
   *  séance, ni un pont entre deux séances. */
  ajouterPage(fond: Fond, position: number, o: { seance?: string } = {}): string {
    this.ecrireLesSeances()
    const id = uid()
    // Sa séance (lot 6) : celle qu'on dit, sinon la séance du jour (la plus
    // récente) ; rien sur un tableau sans séances
    const seance = o.seance ?? this.derniereSeance()?.id ?? null
    // La création se note dans le film sur la NOUVELLE page, pas sur celle
    // qu'on regarde encore : le replay ne doit pas compter celle qu'on quitte
    const vue = this.pageVue
    this.pageVue = id
    this.noteDeLEtape = 'naissance'
    try {
      this.doc.transact(() => {
        const p = new Y.Map<unknown>()
        p.set('fond', fond)
        p.set('formes', new Y.Map<Forme>())
        this.pages.set(id, p)
        this.ordre.insert(Math.min(position, this.ordre.length), [id])
        if (seance) this.seanceDesPages.set(id, seance)
      })
    } finally {
      this.noteDeLEtape = null
      // Sur un tableau neuf, on ne regardait aucune page : l'application vient
      // d'aller sur celle-ci (pendant la transaction), on la garde
      if (vue) this.pageVue = vue
    }
    return id
  }

  /** Jette une page : elle quitte l'ordre et entre dans la corbeille, rien
   *  d'autre. Sa Y.Map reste dans `pages`, intacte (le même objet, les mêmes
   *  formes, la même pile) : la rendre (rendrePage) la remet dans l'ordre sans
   *  rien recopier. Un undo de Yjs ne ressuscite pas un type effacé, il le
   *  recopie : les formes changeraient d'identité, et la revue comme le replay
   *  les croiraient neuves. depuis : la page où l'on se retrouve
   *  (l'application y est déjà allée) ; c'est sur elle que le jet se note, et
   *  sur elle qu'un Ctrl+Z, juste après, rend la page. Refuse (faux) la
   *  dernière page, une page hors de l'ordre, un depuis absent ou égal à la
   *  page.
   *  L'entrée de corbeille s'écrit dans la même transaction que le retrait :
   *  l'étape reste « seulOrdre » (la corbeille n'est pas une page). La
   *  transaction n'a pas d'origine : aucune pile ne la prend (Ctrl+Z passe
   *  par la marque, voir annuler). */
  jeterPage(id: string, depuis: string): boolean {
    const ordre = this.ordre.toArray()
    const i = ordre.indexOf(id)
    if (i < 0 || ordre.length <= 1 || id === depuis || !ordre.includes(depuis)) return false
    // Ce qu'on écrira ensuite sur `depuis` fera sa propre étape : la marque
    // se place entre les deux
    this.nouveauGeste()
    const apres = i > 0 ? ordre[i - 1] : null
    const vue = this.pageVue
    this.pageVue = depuis
    try {
      this.doc.transact(() => {
        this.ordre.delete(i, 1)
        this.corbeille.set(id, { t: Date.now(), apres, index: i })
      })
    } finally { this.pageVue = vue }
    this.marquer(depuis, { genre: 'jetee', id, apres, index: i, profondeur: this.annulationDe(depuis)?.undoStack.length ?? 0 })
    // ↶ s'allume sur la page d'arrivée, même si elle n'a encore aucun geste
    this.onPiles?.()
    return true
  }

  /** Jette plusieurs pages d'un coup (la trieuse) : UNE transaction, notée
   *  sur la page qu'on regarde (l'application est déjà allée sur une page qui
   *  reste). Ne retire jamais toutes les pages (rien, alors) ; ignore celles
   *  qui ne sont pas dans l'ordre. Chacune entre dans la corbeille avec sa
   *  voisine IMMÉDIATE d'avant (même si elle part aussi : remettrePage suit
   *  la chaîne, et deux voisines reviennent dans le bon ordre) et sa place
   *  d'avant. Rend les pages retirées, dans l'ordre.
   *  vue : la page qu'on regardait et celle où l'on vient d'arriver (sur
   *  laquelle l'étape se note). Si la première part et que la seconde reste,
   *  la marque d'un jet se pose sur la page d'arrivée, comme jeterPage :
   *  après la fermeture de la trieuse, Ctrl+Z y rend la page qu'on
   *  regardait, comme après la poubelle (deux façons de supprimer, un seul
   *  Ctrl+Z). Les autres pages n'ont pas de marque : la trieuse a son
   *  journal, et la corbeille est le filet. */
  jeterPages(ids: string[], o: { vue?: { page: string; depuis: string } } = {}): string[] {
    const ordre = this.ordre.toArray()
    const tirees = new Set(ids.filter(id => ordre.includes(id)))
    if (!tirees.size || tirees.size >= ordre.length) return []
    const v = o.vue
    const reste = !!v && ordre.includes(v.depuis) && !tirees.has(v.depuis)
    const marque = reste && tirees.has(v!.page)
    if (marque) this.nouveauGeste()
    const vue = this.pageVue
    if (reste) this.pageVue = v!.depuis
    const t = Date.now()
    try {
      this.doc.transact(() => {
        for (const [i, n] of plagesDe(ordre, tirees).reverse()) this.ordre.delete(i, n)
        ordre.forEach((id, i) => { if (tirees.has(id)) this.corbeille.set(id, { t, apres: i > 0 ? ordre[i - 1] : null, index: i }) })
      })
    } finally { this.pageVue = vue }
    if (marque) {
      // La marque retient la voisine d'avant qui RESTE, et la place parmi les
      // pages qui restent : sa voisine immédiate part peut-être aussi, et
      // Ctrl+Z la remettrait alors à sa place d'alors, après des pages qui la
      // suivaient (l'entrée de corbeille, elle, garde la voisine immédiate,
      // que remettrePage suit de proche en proche)
      const avant = ordre.slice(0, ordre.indexOf(v!.page)).filter(id => !tirees.has(id))
      this.marquer(v!.depuis, { genre: 'jetee', id: v!.page, apres: avant.length ? avant[avant.length - 1] : null, index: avant.length, profondeur: this.annulationDe(v!.depuis)?.undoStack.length ?? 0 })
    }
    this.onPiles?.()
    return ordre.filter(id => tirees.has(id))
  }

  /** Rend une page jetée (« Annuler » du message, Ctrl+Z) : elle revient
   *  juste après la page qui la précédait si celle-ci est encore là, sinon à
   *  sa place d'alors (ou au bout), et quitte la corbeille dans la même
   *  transaction. Sa marque s'en va, où qu'elle soit. L'étape se note sur la
   *  page rendue (comme ajouterPage) : le replay ne compte pas celle qu'on
   *  quitte. Rend sa nouvelle place, ou −1 s'il n'y a rien à faire (déjà dans
   *  l'ordre, effacée par l'ancienne suppression) ou si elle a été supprimée
   *  définitivement : celle-là ne revient jamais, et son entrée reste. */
  rendrePage(id: string): number {
    let marque: Marque | null = null
    for (const [p, l] of this.marques) {
      const k = l.findIndex(m => m.genre === 'jetee' && m.id === id)
      if (k >= 0) marque = l.splice(k, 1)[0]
      if (!l.length) this.marques.delete(p)
    }
    const ordre = this.ordre.toArray()
    const entree = this.entree(id)
    if (ordre.includes(id) || !(this.pages.get(id) instanceof Y.Map) || entree?.definitif) { if (marque) this.onPiles?.(); return -1 }
    // La marque dit la place ; à défaut (elle s'est perdue), l'entrée de la
    // corbeille, écrite au même moment, dit la même
    const ou = marque?.genre === 'jetee' ? marque : entree
    const voisine = typeof ou?.apres === 'string' ? ordre.indexOf(ou.apres) : -1
    const index = typeof ou?.index === 'number' ? ou.index : ordre.length
    const place = voisine >= 0 ? voisine + 1 : Math.max(0, Math.min(index, ordre.length))
    const vue = this.pageVue
    this.pageVue = id
    try {
      this.doc.transact(() => { this.ordre.insert(place, [id]); this.corbeille.delete(id) })
    } finally { if (vue) this.pageVue = vue }
    this.onPiles?.()
    return place
  }

  /** L'ancienne suppression : la page quitte l'ordre ET sa Y.Map est effacée
   *  (hors annulation). L'application ne s'en sert plus (elle jette la page,
   *  voir jeterPage) ; elle reste pour les tests qui fabriquent des tableaux
   *  d'avant, que la revue et l'export doivent toujours lire. */
  supprimerPage(id: string) {
    const i = this.ordre.toArray().indexOf(id)
    if (i < 0 || this.ordre.length <= 1) return
    this.doc.transact(() => { this.ordre.delete(i, 1); this.pages.delete(id) })
  }

  // ---------- La corbeille ----------
  /** L'entrée d'une page dans la corbeille, si elle en a une qui se lit */
  private entree(id: string): EntreeCorbeille | null {
    const e = this.corbeille.get(id)
    return e && typeof e === 'object' ? e : null
  }

  /** La page est-elle dans la corbeille ? Sa Y.Map est là, hors de l'ordre,
   *  pas définitive, et elle a quelque chose à reprendre (une forme, ou un
   *  nom) : une page vide n'y figure pas, ce qui fait aussi disparaître une
   *  page vide insérée puis retirée. Une page effacée par l'ancienne
   *  suppression n'y est jamais. */
  dansLaCorbeille(id: string, ordre: ReadonlySet<string> = new Set(this.ordre.toArray())): boolean {
    if (ordre.has(id) || !(this.pages.get(id) instanceof Y.Map) || this.entree(id)?.definitif) return false
    return (this.formesDe(id)?.size ?? 0) > 0 || this.nomDe(id) !== null
  }

  /** Les pages de la corbeille, de la plus récemment supprimée à la plus
   *  ancienne. t : l'heure de l'entrée ; une page jetée avant la corbeille
   *  (lot 2) n'en a pas : t null, ancienne. index : sa place d'alors dans
   *  l'ordre (l'entrée la garde ; null sans entrée) : la corbeille rangée par
   *  séance (lot 17) y range les pages d'une séance supprimée. derniere :
   *  l'heure de la dernière étape du film notée sur elle (un seul passage
   *  sur le film pour toutes) ; elle range les anciennes, et celles dont on
   *  ne sait rien vont à la fin. */
  pagesDeLaCorbeille(): { id: string; t: number | null; index: number | null; derniere: number | null; ancienne: boolean }[] {
    const ordre = new Set(this.ordre.toArray())
    const r: { id: string; t: number | null; index: number | null; derniere: number | null; ancienne: boolean }[] = []
    for (const id of this.pages.keys()) {
      if (!this.dansLaCorbeille(id, ordre)) continue
      const e = this.entree(id)
      r.push({ id, t: e && typeof e.t === 'number' ? e.t : null, index: e && typeof e.index === 'number' ? e.index : null, derniere: null, ancienne: !e })
    }
    if (!r.length) return r
    const parPage = new Map(r.map(x => [x.id, x]))
    this.film.forEach(e => { const x = parPage.get(e.page); if (x) x.derniere = e.t })
    const quand = (x: { t: number | null; derniere: number | null }) => x.t ?? x.derniere
    return r.sort((a, b) => {
      const qa = quand(a), qb = quand(b)
      return qa === null ? (qb === null ? 0 : 1) : qb === null ? -1 : qb - qa
    })
  }

  /** Remet une page de la corbeille dans l'ordre. Sa place : juste après la
   *  première voisine trouvée DANS l'ordre en remontant la chaîne des
   *  `apres` ; une voisine hors de l'ordre qui a une entrée (dans la
   *  corbeille ou définitive) est sautée, on suit la sienne. Une chaîne qui
   *  finit en tête (null) : en tête. Une voisine sans entrée (effacée, ou
   *  jetée avant la corbeille), une page sans entrée ou sans voisine connue :
   *  à la fin. Ainsi deux voisines supprimées ensemble reviennent dans le bon
   *  ordre, quel que soit l'ordre des remises. Une transaction, notée sur la
   *  page remise (comme ajouterPage) : une étape seulOrdre. Rend sa nouvelle
   *  place, ou −1 si elle n'est pas dans la corbeille. */
  remettrePage(id: string): number {
    const ordre = this.ordre.toArray()
    if (!this.dansLaCorbeille(id, new Set(ordre))) return -1
    const place = this.placeDeRetour(id, ordre)
    const vue = this.pageVue
    this.pageVue = id
    try {
      this.doc.transact(() => { this.ordre.insert(place, [id]); this.corbeille.delete(id) })
    } finally { if (vue) this.pageVue = vue }
    // Une marque de jet qui l'attendait ne vaut plus : ↶ se remet à jour
    this.onPiles?.()
    return place
  }

  /** La place où une page de la corbeille reviendrait si on la remettait
   *  maintenant (voir remettrePage) : la corbeille rangée par séance (lot 17)
   *  en tire le numéro que la page aurait dans sa séance. Rien n'est écrit. */
  placeDeRemise(id: string): number {
    return this.placeDeRetour(id, this.ordre.toArray())
  }

  /** La place où remettre une page (voir remettrePage) */
  private placeDeRetour(id: string, ordre: string[]): number {
    const rang = new Map(ordre.map((p, i) => [p, i]))
    let e = this.entree(id)
    for (let pas = 0; pas < PAS_DE_VOISINES && e; pas++) {
      if (e.apres === null) return 0
      if (typeof e.apres !== 'string') return ordre.length
      const k = rang.get(e.apres)
      if (k !== undefined) return k + 1
      e = this.entree(e.apres)
    }
    return ordre.length
  }

  /** Supprime définitivement des pages de la corbeille : leur entrée le dit
   *  (definitif), et leurs marques d'annulation s'en vont (ni Ctrl+Z ni
   *  « Annuler » ne les remettent plus). Rien d'autre : la Y.Map reste dans
   *  `pages` (le passé d'une copie qui en hérite reste lisible, et la revue
   *  garde son histoire sous « Pages jetées »), aucune étape du film. Rend le
   *  nombre de pages marquées. */
  supprimerDefinitivement(ids: string[]): number {
    const ordre = new Set(this.ordre.toArray())
    const a = [...new Set(ids)].filter(id => this.dansLaCorbeille(id, ordre))
    if (!a.length) return 0
    const t = Date.now()
    this.doc.transact(() => { for (const id of a) this.corbeille.set(id, { ...(this.entree(id) ?? { t }), definitif: true }) })
    for (const id of a) this.oublierMarques(id)
    this.onPiles?.()
    return a.length
  }

  // ---------- Les noms ----------
  /** Le nom d'une page (null : elle n'en a pas) */
  nomDe(page: string): string | null {
    const n = this.noms.get(page)
    return typeof n === 'string' && n ? n : null
  }

  /** Nomme une page, ou lui retire son nom (vide, null). Le nom est mis au
   *  propre (voir nomPropre). Faux pour une page qui n'a pas de Y.Map, ou si
   *  rien ne change. Une transaction sans origine, hors des pages : ni étape
   *  du film, ni annulation de page. */
  renommerPage(page: string, nom: string | null): boolean {
    if (!(this.pages.get(page) instanceof Y.Map)) return false
    const propre = nomPropre(nom)
    if (propre ? this.noms.get(page) === propre : !this.noms.has(page)) return false
    this.doc.transact(() => { if (propre) this.noms.set(page, propre); else this.noms.delete(page) })
    return true
  }

  // ---------- Le résumé des séances (voir resume/fiche.ts) ----------
  /** Note ce qu'on vient de poser d'un coup sur une page (un flash, une
   *  démonstration, un PDF), pour que le résumé de la séance le nomme. Une
   *  transaction sans origine, hors des pages, comme renommerPage. */
  noterActivite(page: string, type: Activite['type'], titre: string) {
    const a: Activite = { t: Date.now(), page, type, titre: titre.replace(/\s+/g, ' ').trim().slice(0, 120) }
    this.doc.transact(() => this.activites.set(`${a.t}-${Math.random().toString(36).slice(2, 8)}`, a))
  }

  /** Ce qui a été posé sur ces pages, dans l'ordre du temps */
  activitesDe(pages: Iterable<string>): Activite[] {
    const ici = new Set(pages)
    return [...this.activites.values()].filter(a => activiteValable(a) && ici.has(a.page)).sort((a, b) => a.t - b.t)
  }

  /** Le texte du cahier de textes d'une séance (null : pas encore écrit) */
  texteCahierDe(seance: string): TexteCahier | null {
    const v = this.textesCahier.get(seance)
    return v && typeof v === 'object' && typeof v.texte === 'string' ? v : null
  }

  garderTexteCahier(seance: string, v: TexteCahier) {
    this.doc.transact(() => this.textesCahier.set(seance, v))
  }

  // ---------- Les séances (lot 6, voir seances.ts) ----------
  /** Les séances, de la plus ancienne à la plus récente, chacune avec ses
   *  pages (dans l'ordre du document) ; vide sur un tableau sans séances */
  seancesDuClasseur(): SeanceDuClasseur[] {
    if (this.rangement) return this.rangement
    const attente = !this.seances.size && this.seancesActives && this.ordre.length ? this.seancesEnAttente() : null
    const r = attente
      ? rangerLesPages(this.ordre.toArray(), attente.seances, p => this.seanceDesPages.get(p) ?? attente.seanceDe.get(p))
      : rangerLesPages(this.ordre.toArray(), this.seances.entries(), p => this.seanceDesPages.get(p))
    // Au milieu d'une transaction, l'ordre peut encore changer : pas gardé
    if (!(this.doc as unknown as { _transaction: unknown })._transaction) this.rangement = r
    return r
  }

  /** La séance où l'on écrit : la séance du jour (voir seanceDuJour), ou la
   *  séance à venir qu'on prépare (seanceEnPreparation) ; null : aucune
   *  séance */
  derniereSeance(): SeanceDuClasseur | null {
    const l = this.seancesDuClasseur()
    if (this.seanceEnPreparation) {
      const p = l.find(s => s.id === this.seanceEnPreparation && s.aVenir && s.pages.length)
      if (p) return p
    }
    if (this.seanceEnComplement) {
      const c = l.find(s => s.id === this.seanceEnComplement && !s.aVenir && s.pages.length)
      if (c) return c
    }
    return seanceDuJourDe(l)
  }

  /** La séance passée qu'on complète (lot 28, voir seances.ts) : tant
   *  qu'elle est là, c'est elle la séance où l'on écrit (derniereSeance).
   *  Rien ne s'écrit pour elle : completerSeance la pose, l'app l'ôte quand
   *  on quitte ses pages (voir App.allerPage). */
  seanceEnComplement: string | null = null

  /** On commence à compléter une séance passée à l'heure t : la fiche note
   *  l'heure (hors film, hors annulation), et c'est elle où l'on écrit.
   *  Faux si ce n'est pas une séance passée (la séance du jour, une séance à
   *  venir, une séance sans pages). */
  completerSeance(id: string, t = Date.now()): boolean {
    this.ecrireLesSeances()
    const f = this.seances.get(id)
    const jour = this.seanceDuJour()
    const s = this.seancesDuClasseur().find(x => x.id === id)
    if (!ficheValable(f) || f.aVenir || !s || !s.pages.length || jour?.id === id) return false
    this.noterComplement(id, t)
    this.seanceEnPreparation = null
    this.seanceEnComplement = id
    return true
  }

  /** La fiche d'une séance note un complément commencé à t (hors film,
   *  hors annulation) : completerSeance, et une page envoyée vers une séance
   *  passée (« Envoyer la page vers… »). Faux : pas de fiche. */
  noterComplement(id: string, t = Date.now()): boolean {
    const f = this.seances.get(id)
    if (!ficheValable(f)) return false
    const c = complementsDe(f)
    const g: FicheSeance = { ...f, complements: [...c, Math.max(t, c[c.length - 1] ?? -Infinity)] }
    this.doc.transact(() => this.seances.set(id, g))
    return true
  }

  /** La fiche d'une séance note un repère de question (voir seances.ts,
   *  « Les repères de question ») : hors film, hors annulation. Deux repères
   *  à la même heure n'en font qu'un (le dernier). Faux : pas de fiche. */
  poserQuestion(id: string, q: QuestionSeance): boolean {
    this.ecrireLesSeances()
    const f = this.seances.get(id)
    if (!ficheValable(f)) return false
    const l = questionsDe(f).filter(x => x.t !== q.t)
    this.doc.transact(() => this.seances.set(id, { ...f, questions: questionsDe({ debut: 0, questions: [...l, q] }) }))
    return true
  }

  /** Change un repère de question (repéré par son heure) : son nom (vide :
   *  le nom par défaut), libre ou non ; null le supprime. Hors film, hors
   *  annulation. Faux : pas de fiche ou pas de repère à cette heure. */
  changerQuestion(id: string, t: number, c: { nom?: string; libre?: boolean } | null): boolean {
    const f = this.seances.get(id)
    if (!ficheValable(f)) return false
    const l = questionsDe(f)
    const i = l.findIndex(x => x.t === t)
    if (i < 0) return false
    if (c === null) l.splice(i, 1)
    else {
      const q: QuestionSeance = { ...l[i] }
      if (c.nom !== undefined) { if (c.nom.trim()) q.nom = c.nom.trim(); else delete q.nom }
      if (c.libre !== undefined) { if (c.libre) q.libre = true; else delete q.libre }
      l[i] = questionsDe({ debut: 0, questions: [q] })[0] ?? l[i]
    }
    const g: FicheSeance = { ...f }
    if (l.length) g.questions = l; else delete g.questions
    this.doc.transact(() => this.seances.set(id, g))
    return true
  }

  /** Une séance passée : ni celle du jour, ni une séance à venir */
  estPassee(id: string): boolean {
    const s = this.seancesDuClasseur().find(x => x.id === id)
    return !!s && !s.aVenir && this.seanceDuJour()?.id !== id
  }

  /** La place, dans l'ordre, d'une page qu'on ajoute à une séance : juste
   *  après la page `apres` (si elle est de cette séance), sinon après sa
   *  dernière page ; une séance sans page : la fin */
  placeDansLaSeance(id: string, apres: string | null = null): number {
    const pages = this.pagesDeLaSeance(id), ordre = this.ordre.toArray()
    const ref = apres && pages.includes(apres) ? apres : pages[pages.length - 1]
    return ref ? ordre.indexOf(ref) + 1 : ordre.length
  }

  /** Une page, telle qu'elle part vers un autre classeur (« Envoyer la page
   *  vers… », lot 28) : son fond, sa nuit, son origine, son nom, ses formes
   *  (copiées) et les images qu'elles montrent. null : pas de page. */
  donneesDePage(p: string): PageEnvoyee | null {
    const source = this.pages.get(p)
    const formes = this.formesDe(p)
    if (!(source instanceof Y.Map) || !formes) return null
    const banque = this.doc.getMap('images')
    const images: Record<string, string> = {}
    for (const f of formes.values()) {
      if (f.type !== 'image') continue
      const d = banque.get(f.src)
      if (typeof d === 'string') images[f.src] = d
    }
    const origine = source.get('origine')
    return {
      fond: this.fondDe(p), nuit: this.nuitDe(p), nom: this.nomDe(p),
      origine: origine && typeof origine === 'object' ? JSON.parse(JSON.stringify(origine)) : null,
      formes: [...formes.values()].map(f => JSON.parse(JSON.stringify(f)) as Forme), images,
    }
  }

  /** Une page venue d'un autre classeur (voir donneesDePage) : UNE
   *  transaction, notée sur elle (sa naissance, comme ajouterPage), à
   *  `position`, dans la séance `seance` ; ses images entrent dans la banque
   *  (sans remplacer celles qui y sont). Rend son id. */
  importerPage(d: PageEnvoyee, o: { position: number; seance: string | null }): string {
    this.ecrireLesSeances()
    const id = uid()
    const vue = this.pageVue
    this.pageVue = id
    this.noteDeLEtape = 'naissance'
    try {
      this.doc.transact(() => {
        // Une autre image sous le même nom dans ce classeur : la nôtre en prend un nouveau
        const banque = this.doc.getMap('images')
        const noms = new Map<string, string>()
        for (const [src, data] of Object.entries(d.images)) {
          const deja = banque.get(src)
          const n = deja === undefined || deja === data ? src : uid()
          if (deja !== data) banque.set(n, data)
          noms.set(src, n)
        }
        const m = new Y.Map<unknown>()
        m.set('fond', d.fond)
        if (d.nuit) m.set('nuit', true)
        if (d.origine) m.set('origine', d.origine)
        const f = new Y.Map<Forme>()
        for (const forme of d.formes) f.set(forme.id, forme.type === 'image' && noms.has(forme.src) ? { ...forme, src: noms.get(forme.src)! } : forme)
        m.set('formes', f)
        this.pages.set(id, m)
        this.ordre.insert(Math.max(0, Math.min(o.position, this.ordre.length)), [id])
        if (d.nom) this.noms.set(id, d.nom)
        if (o.seance) this.seanceDesPages.set(id, o.seance)
      })
    } finally { this.noteDeLEtape = null; if (vue) this.pageVue = vue }
    return id
  }

  /** La séance du jour, même pendant qu'on en prépare une (voir
   *  seances.seanceDuJourDe) */
  seanceDuJour(): SeanceDuClasseur | null { return seanceDuJourDe(this.seancesDuClasseur()) }

  /** La séance à venir qu'on prépare (lot 25) : tant qu'elle est là, c'est
   *  elle la séance où l'on écrit (derniereSeance), et non la séance du
   *  jour. Rien ne s'écrit : l'app la pose quand on va sur une de ses pages,
   *  et l'ôte quand on en sort (voir App.allerPage). */
  seanceEnPreparation: string | null = null

  /** La séance d'une page : celle du rangement pour une page de l'ordre,
   *  celle qu'elle a notée pour une page hors de l'ordre (la corbeille) ;
   *  null sans séances */
  seanceDe(page: string): SeanceDuClasseur | null {
    const l = this.seancesDuClasseur()
    if (!l.length) return null
    for (const s of l) if (s.pages.includes(page)) return s
    const v = this.seanceNoteeDe(page)
    return l.find(s => s.id === v) ?? null
  }

  /** La séance qu'une page a notée (seanceDesPages), même hors de l'ordre
   *  (la corbeille) ; sur un classeur dont les séances sont en attente (voir
   *  seancesActives), celle que la migration lui donnerait, sans rien
   *  écrire. null : on ne la connaît pas. */
  seanceNoteeDe(page: string): string | null {
    const v = this.seanceDesPages.get(page)
    if (typeof v === 'string') return v
    if (!this.seances.size && this.seancesActives && this.ordre.length) return this.seancesEnAttente().seanceDe.get(page) ?? null
    return null
  }

  /** Les pages d'une séance (vide : elle n'existe pas) */
  pagesDeLaSeance(id: string): string[] {
    return this.seancesDuClasseur().find(s => s.id === id)?.pages ?? []
  }

  /** Les séances en attente (voir seancesActives), calculées une fois par
   *  état du film et des pages */
  private seancesEnAttente(): { seances: [string, FicheSeance][]; seanceDe: Map<string, string> } {
    const cle = `${this.film.length}:${this.pages.size}`
    if (this.enAttente?.cle === cle) return this.enAttente
    const film = this.film.toArray()
    const m = migration(film, seancesDuFilm(film), this.pages.keys(), this.ne)
    this.enAttente = { cle, seances: m.seances, seanceDe: new Map(m.seanceDe) }
    return this.enAttente
  }

  /** Les séances en attente s'écrivent (voir seancesActives), telles qu'on
   *  les voit : juste avant le premier changement (une écriture sur une page,
   *  une page ajoutée, une séance neuve, un nom de séance). Hors annulation,
   *  hors film (deux cartes hors des pages). Vrai si quelque chose s'est écrit. */
  ecrireLesSeances(): boolean {
    if (this.seances.size || !this.seancesActives || !this.ordre.length) return false
    const m = this.seancesEnAttente()
    this.doc.transact(() => {
      for (const [id, f] of m.seances) this.seances.set(id, f)
      for (const [p, id] of m.seanceDe) this.seanceDesPages.set(p, id)
    })
    return true
  }

  /** Les séances repérées dans le film d'un classeur d'avant le lot 6
   *  deviennent ses séances (voir seances.migration) : une fois, quand il
   *  n'en a aucune et qu'il a des pages. Hors annulation, hors film (deux
   *  cartes hors des pages). Vrai si quelque chose s'est écrit. (Les essais ;
   *  l'application passe par les séances en attente, voir seancesActives.) */
  migrerSeances(maintenant = Date.now()): boolean {
    if (this.seances.size || !this.ordre.length) return false
    const film = this.film.toArray()
    const m = migration(film, seancesDuFilm(film), this.pages.keys(), maintenant)
    this.doc.transact(() => {
      for (const [id, f] of m.seances) this.seances.set(id, f)
      for (const [p, id] of m.seanceDe) this.seanceDesPages.set(p, id)
    })
    return true
  }

  /** Une séance neuve qui commence à t, avec sa page 1 (vide, au fond
   *  donné), au bout de l'ordre. Deux transactions hors des piles : la
   *  séance (hors des pages : pas d'étape), puis la page (sa naissance, voir
   *  ajouterPage), qui lui appartient. Ni l'une ni l'autre ne s'annule par
   *  Ctrl+Z : on change de séance par la fenêtre d'accueil ou le menu, pas
   *  par mégarde. */
  nouvelleSeance(o: { t?: number; fond?: Fond; nom?: string | null } = {}): { seance: string; page: string } {
    this.ecrireLesSeances()
    const id = uid()
    const fiche: FicheSeance = { debut: o.t ?? Date.now() }
    const nom = nomDeSeance(o.nom)
    if (nom) fiche.nom = nom
    this.doc.transact(() => this.seances.set(id, fiche))
    const page = this.ajouterPage(o.fond ?? FOND_NEUF, this.ordre.length, { seance: id })
    return { seance: id, page }
  }

  // ---------- Les séances préparées à l'avance (lot 25) ----------
  /** Une séance préparée pour le cours de `debut` (l'heure prévue), avec sa
   *  page 1, au bout de l'ordre : comme nouvelleSeance, marquée aVenir. Ce
   *  qu'on y pose avant que le cours commence est son décor (voir
   *  commencerSeance). */
  preparerSeance(debut: number, o: { fond?: Fond; nom?: string | null } = {}): { seance: string; page: string } {
    this.ecrireLesSeances()
    const id = uid()
    const fiche: FicheSeance = { debut, aVenir: true }
    const nom = nomDeSeance(o.nom)
    if (nom) fiche.nom = nom
    this.doc.transact(() => this.seances.set(id, fiche))
    const page = this.ajouterPage(o.fond ?? FOND_NEUF, this.ordre.length, { seance: id })
    return { seance: id, page }
  }

  /** Le cours commence : la séance préparée devient une séance comme les
   *  autres, qui commence à t (la séance du jour). Tout ce qui a été écrit
   *  sur ses pages avant t est son décor : le film élève et la revue le
   *  montrent dans l'état de départ (exporter : l'état juste avant la
   *  première étape de sa plage, qui commence à t). Faux si ce n'est pas une
   *  séance à venir. */
  commencerSeance(id: string, t = Date.now()): boolean {
    const f = this.seances.get(id)
    if (!ficheValable(f) || !f.aVenir) return false
    const g: FicheSeance = { ...f, debut: t }
    delete g.aVenir; delete g.depuis; delete g.rang
    this.doc.transact(() => this.seances.set(id, g))
    if (this.seanceEnPreparation === id) this.seanceEnPreparation = null
    return true
  }

  /** Une séance à venir change de date (l'heure prévue du cours). Faux si
   *  ce n'est pas une séance à venir, ou si rien ne change. */
  changerDateSeance(id: string, debut: number): boolean {
    const f = this.seances.get(id)
    if (!ficheValable(f) || !f.aVenir || f.debut === debut || !Number.isFinite(debut)) return false
    const g: FicheSeance = { ...f, debut }
    delete g.rang
    this.doc.transact(() => this.seances.set(id, g))
    return true
  }

  /** La séance recommence maintenant (son début change) : une séance où
   *  rien n'a été écrit, qu'on reprend au lieu d'en créer une autre */
  recommencerSeance(id: string, t = Date.now()) {
    this.ecrireLesSeances()
    const f = this.seances.get(id)
    if (!ficheValable(f)) return
    const g: FicheSeance = { debut: t }
    if (f.nom) g.nom = f.nom
    this.doc.transact(() => this.seances.set(id, g))
  }

  /** Nomme une séance (vide : son nom part, elle reprend sa date) ; faux si
   *  rien ne change */
  renommerSeance(id: string, nom: string | null): boolean {
    this.ecrireLesSeances()
    const f = this.seances.get(id)
    if (!ficheValable(f)) return false
    const propre = nomDeSeance(nom)
    if ((f.nom ?? null) === propre) return false
    const g: FicheSeance = { ...f }
    if (propre) g.nom = propre; else delete g.nom
    this.doc.transact(() => this.seances.set(id, g))
    return true
  }

  /** L'ordre des séances choisi à la main (voir seances.ts, « L'ordre
   *  choisi à la main ») : ids, la première en haut ; null : l'ordre des
   *  dates revient (tous les rangs partent). Hors des pages, comme un nom de
   *  séance. Faux si rien ne change. */
  rangerLesSeances(ids: readonly string[] | null): boolean {
    this.ecrireLesSeances()
    const fiches = [...this.seances.entries()].filter(([, f]) => ficheValable(f)) as [string, FicheSeance][]
    const rangs = ids ? rangsDeLOrdre(ids.filter(id => this.seances.has(id)), fiches.map(([, f]) => f.debut)) : new Map<string, number>()
    const changes: [string, FicheSeance][] = []
    for (const [id, f] of fiches) {
      const r = rangs.get(id)
      if (r === undefined ? f.rang === undefined : f.rang === r) continue
      const g: FicheSeance = { ...f }
      if (r === undefined) delete g.rang; else g.rang = r
      changes.push([id, g])
    }
    if (!changes.length) return false
    this.doc.transact(() => { for (const [id, g] of changes) this.seances.set(id, g) })
    return true
  }

  /** Remet dans l'ordre des pages jetées ensemble (« Annuler » après avoir
   *  supprimé ou déplacé une séance depuis la bibliothèque), même vides,
   *  même marquées définitives : chacune à sa place d'avant (voir
   *  remettrePage), dans une transaction (une étape seulOrdre). Rend le
   *  nombre de pages remises. */
  rendrePages(ids: readonly string[]): number {
    const a = ids.filter(id => this.pages.get(id) instanceof Y.Map && !this.ordre.toArray().includes(id))
    if (!a.length) return 0
    const vue = this.pageVue
    this.pageVue = a[0]
    try {
      this.doc.transact(() => {
        for (const id of a) {
          const ordre = this.ordre.toArray()
          this.ordre.insert(this.placeDeRetour(id, ordre), [id])
          this.corbeille.delete(id)
        }
      })
    } finally { if (vue) this.pageVue = vue }
    for (const id of a) this.oublierMarques(id)
    this.onPiles?.()
    return a.length
  }

  /** Des pages jetées que plus rien ne remet (une séance déplacée vers un
   *  autre classeur : elle n'y est plus, même dans la corbeille). Comme
   *  supprimerDefinitivement, mais aussi pour une page vide. */
  marquerDefinitives(ids: readonly string[]): void {
    const ordre = new Set(this.ordre.toArray())
    const a = ids.filter(id => !ordre.has(id) && this.pages.get(id) instanceof Y.Map)
    if (!a.length) return
    const t = Date.now()
    this.doc.transact(() => { for (const id of a) this.corbeille.set(id, { ...(this.entree(id) ?? { t, apres: null, index: 0 }), definitif: true }) })
    for (const id of a) this.oublierMarques(id)
  }

  /** Plusieurs pages telles qu'elles étaient à une étape du film, en un seul
   *  décodage de l'instantané (null : la page n'existait pas). Les formes qui
   *  n'ont pas changé d'une étape à l'autre sont les mêmes objets. */
  pagesA(etape: Etape, pages: readonly string[]): Map<string, EtatDePage | null> {
    const snap = Y.decodeSnapshot(etape.s)
    const r = new Map<string, EtatDePage | null>()
    for (const page of pages) {
      const p = Y.typeMapGetSnapshot(this.pages, page, snap)
      r.set(page, p instanceof Y.Map ? this.lirePage(p, snap) : null)
    }
    return r
  }

  /** Des écritures qui ne font pas d'étape du film : celui qui les fait
   *  note lui-même les siennes (voir deplacer-seance.ts) */
  ecrireSansFilm(f: () => void) { this.doc.transact(f, ORIGINE_FILM) }

  /** La séance n'a encore rien : ni forme ni nom sur ses pages, ni page
   *  dans la corbeille */
  seanceVierge(id: string): boolean {
    const s = this.seancesDuClasseur().find(x => x.id === id)
    if (!s) return false
    if (s.pages.some(p => (this.formesDe(p)?.size ?? 0) > 0 || this.nomDe(p) !== null)) return false
    const ordre = new Set(this.ordre.toArray())
    for (const [p, v] of this.seanceDesPages) if (v === id && this.dansLaCorbeille(p, ordre)) return false
    return true
  }

  /** L'heure de la dernière activité d'une séance : sa dernière étape du
   *  film notée sur l'une de ses pages (ou sur une page qu'elle a eue), au
   *  plus tôt son début */
  derniereActivite(id: string): number {
    const s = this.seancesDuClasseur().find(x => x.id === id)
    if (!s) return 0
    const pages = new Set(s.pages)
    for (const [p, v] of this.seanceDesPages) if (v === id) pages.add(p)
    const film = this.film.toArray()
    for (let i = film.length - 1; i >= 0; i--) {
      const e = film[i]
      if (e.t < s.depuis) break
      if (pages.has(e.page)) return Math.max(e.t, s.debut)
    }
    return s.debut
  }

  /** La page de la séance où l'on a écrit en dernier (sa dernière étape du
   *  film qui n'est pas une naissance ni un ordre changé), sinon sa dernière
   *  page ; null : elle n'a pas de page */
  derniereEcriteDe(id: string): string | null {
    const s = this.seancesDuClasseur().find(x => x.id === id)
    if (!s || !s.pages.length) return null
    const pages = new Set(s.pages)
    const film = this.film.toArray()
    for (let i = film.length - 1; i >= 0; i--) {
      const e = film[i]
      if (e.t < s.depuis) break
      if (pages.has(e.page) && !e.seulOrdre && !e.naissance && !e.reglage) return e.page
    }
    return s.pages[s.pages.length - 1]
  }

  /** Reprend une page d'une séance passée dans une autre (la séance du jour,
   *  lot 6) : une copie avec son histoire (voir dupliquerPage : même fond,
   *  même origine, mêmes formes sous les mêmes identifiants, herite), sous
   *  le MÊME nom, rangée dans `seance`, juste après la page `apres` (au bout
   *  de l'ordre si null). remplace : une page vide de la séance (sa page 1
   *  blanche) que la copie remplace, à sa place ; elle quitte l'ordre (vide,
   *  elle ne va pas dans la corbeille). La copie porte une marque : Ctrl+Z
   *  sur elle, tant qu'elle est vierge, la retire et remet la page vide
   *  (voir retirerReprise). Rend la copie (null : rien n'a pu se faire). */
  reprendrePage(source: string, o: { seance: string; apres: string | null; remplace?: string | null }): string | null {
    const ordre = this.ordre.toArray()
    const vide = o.remplace && ordre.includes(o.remplace) && (this.formesDe(o.remplace)?.size ?? 1) === 0 && this.nomDe(o.remplace) === null ? o.remplace : null
    const position = vide ? ordre.indexOf(vide) : o.apres && ordre.includes(o.apres) ? ordre.indexOf(o.apres) + 1 : ordre.length
    const q = this.dupliquerPage(source, { position, seance: o.seance, memeNom: true })
    if (!q) return null
    let remplacee: { id: string; place: number } | undefined
    if (vide) {
      const i = this.ordre.toArray().indexOf(vide)
      if (i >= 0) {
        this.surLaPage(q, () => this.doc.transact(() => this.ordre.delete(i, 1)))
        remplacee = { id: vide, place: i }
      }
    }
    this.marquer(q, { genre: 'reprise', id: q, profondeur: 0, ...(remplacee ? { remplacee } : {}) })
    this.onPiles?.()
    return q
  }

  /** Retire une page reprise toute neuve (Ctrl+Z sur elle, « Annuler » du
   *  message) : elle quitte l'ordre, définitive (comme une copie retirée :
   *  pas dans la corbeille), et la page vide qu'elle avait remplacée revient
   *  à sa place, dans la même transaction (la séance n'est jamais sans page).
   *  Refuse (null) ce qui n'est pas une reprise marquée dans l'ordre, une
   *  copie qui n'est plus vierge (voir vierge), et la seule page de sa
   *  séance quand rien ne revient à sa place. Rend la page où revenir : la
   *  page remise, sinon la voisine d'avant dans sa séance (la suivante). */
  retirerReprise(id: string): string | null {
    const ordre = this.ordre.toArray()
    const i = ordre.indexOf(id)
    const m = this.marques.get(id)?.find(x => x.genre === 'reprise' && x.id === id) as Extract<Marque, { genre: 'reprise' }> | undefined
    if (i < 0 || !m || !this.vierge(id)) return null
    const remise = m.remplacee && !ordre.includes(m.remplacee.id) && this.pages.get(m.remplacee.id) instanceof Y.Map ? m.remplacee : null
    const voisines = this.seanceDe(id)?.pages ?? []
    const k = voisines.indexOf(id)
    const retour = remise ? remise.id : (voisines[k - 1] ?? voisines[k + 1] ?? null)
    if (!retour) return null
    const vue = this.pageVue
    this.pageVue = retour
    try {
      this.doc.transact(() => {
        this.ordre.delete(i, 1)
        this.corbeille.set(id, { t: Date.now(), apres: i > 0 ? ordre[i - 1] : null, index: i, definitif: true })
        // À la place même de la copie (qu'elle avait prise)
        if (remise) this.ordre.insert(Math.max(0, Math.min(i, this.ordre.length)), [remise.id])
      })
    } finally { this.pageVue = vue }
    this.oublierMarques(id)
    this.onPiles?.()
    return retour
  }

  // ---------- La copie d'une page, avec son histoire ----------
  /** La page dont celle-ci est la copie (null : une page ordinaire, ou d'un
   *  tableau d'avant). La revue et l'exporteur lisent, avant la naissance de
   *  la copie (la première étape du film notée sur elle), l'état de cette
   *  page-là dans les instantanés. */
  herite(page: string): string | null {
    const p = this.pages.get(page)
    const h = p instanceof Y.Map ? p.get('herite') : null
    const de = h && typeof h === 'object' ? (h as { de?: unknown }).de : null
    return typeof de === 'string' && de && de !== page ? de : null
  }

  /** Duplique une page avec son histoire. La copie a le même fond, la même
   *  origine, le même nom suivi de « (copie) », et chaque forme SOUS LE MÊME
   *  IDENTIFIANT, en copie (aucun objet partagé) ; elle note `herite: { de }`.
   *  Elle se place juste après l'original (la fin s'il n'est pas dans
   *  l'ordre), ou à `position`. UNE transaction, notée sur la NOUVELLE page
   *  (comme ajouterPage) : c'est sa naissance (l'étape le note : naissance,
   *  voir Etape), et rien d'autre n'est à noter.
   *  Pourquoi les mêmes identifiants : au replay, une forme qui existait
   *  dans le passé hérité ne doit ni surgir ni se redessiner à la naissance
   *  de la copie, et la revue reconnaît les formes à leur identifiant. Rien
   *  du film n'est recopié : une copie coûte le poids de la page dans le
   *  document, jamais celui de son film.
   *  Pas d'origine : aucune pile ne la prend, celle de la copie commence
   *  vide, celle de l'original ne change pas. marque : Ctrl+Z sur la copie,
   *  tant qu'elle est vierge, la retire (« Dupliquer la page » à l’écran ;
   *  la trieuse duplique sans marque, son journal l'annule). Rend la copie,
   *  ou null si la page n'a pas de Y.Map avec ses formes. */
  dupliquerPage(p: string, o: { position?: number; marque?: boolean; seance?: string; memeNom?: boolean; sansHistoire?: boolean } = {}): string | null {
    const source = this.pages.get(p)
    const formes = this.formesDe(p)
    if (!(source instanceof Y.Map) || !formes) return null
    this.ecrireLesSeances()
    const id = uid()
    const ordre = this.ordre.toArray()
    const k = ordre.indexOf(p)
    const position = Math.max(0, Math.min(o.position ?? (k >= 0 ? k + 1 : ordre.length), ordre.length))
    const nom = this.nomDe(p)
    const origine = source.get('origine')
    const seance = o.seance ?? this.derniereSeance()?.id ?? null
    const vue = this.pageVue
    this.pageVue = id
    this.noteDeLEtape = 'naissance'
    try {
      this.doc.transact(() => {
        const m = new Y.Map<unknown>()
        m.set('fond', this.fondDe(p))
        if (this.nuitDe(p)) m.set('nuit', true)
        if (origine && typeof origine === 'object') m.set('origine', JSON.parse(JSON.stringify(origine)))
        // Sans histoire (« Envoyer la page vers… » une séance passée, lot 28) :
        // la copie paraît d'un coup à sa naissance, dans le complément
        if (!o.sansHistoire) m.set('herite', { de: p })
        const f = new Y.Map<Forme>()
        for (const [fid, forme] of formes) f.set(fid, JSON.parse(JSON.stringify(forme)) as Forme)
        m.set('formes', f)
        this.pages.set(id, m)
        this.ordre.insert(position, [id])
        if (nom) this.noms.set(id, o.memeNom ? nom : nomDeCopie(nom))
        if (seance) this.seanceDesPages.set(id, seance)
      })
    } finally { this.noteDeLEtape = null; if (vue) this.pageVue = vue }
    if (o.marque) {
      this.marquer(id, { genre: 'copie', id, profondeur: 0 })
      this.onPiles?.()
    }
    return id
  }

  /** Retire une copie toute neuve (Ctrl+Z juste après « Dupliquer la page ») :
   *  elle quitte l'ordre, définitive (ce n'est pas une suppression : elle ne
   *  va pas dans la corbeille), et l'on revient sur son original. Refuse
   *  (null) ce qui n'est pas une copie dans l'ordre, une copie dont l'original
   *  n'est plus dans l'ordre (la retirer ferait disparaître le seul
   *  exemplaire visible), la seule page, et une copie qui n'est plus telle
   *  qu'à sa naissance (voir vierge : ce qu'on y a envoyé, son fond changé,
   *  ne disparaissent pas avec elle). La page de retour se choisit avant le
   *  retrait ; l'étape, seulOrdre, se note sur elle. Rend la page de retour. */
  retirerCopie(id: string): string | null {
    const ordre = this.ordre.toArray()
    const i = ordre.indexOf(id)
    const retour = this.herite(id)
    if (i < 0 || !retour || !ordre.includes(retour) || ordre.length <= 1 || !this.vierge(id)) return null
    const vue = this.pageVue
    this.pageVue = retour
    try {
      this.doc.transact(() => {
        this.ordre.delete(i, 1)
        this.corbeille.set(id, { t: Date.now(), apres: i > 0 ? ordre[i - 1] : null, index: i, definitif: true })
      })
    } finally { this.pageVue = vue }
    this.oublierMarques(id)
    this.onPiles?.()
    return retour
  }

  /** Ce que ferait le retrait de la copie toute neuve `id` (le bouton
   *  « Annuler » du message de « Dupliquer la page ») : 'oui', elle
   *  partirait ; 'ecrit', on y a fait des gestes, qu'il faut défaire d'abord
   *  (sa pile est plus longue qu'à la copie) ; 'non', elle ne peut plus être
   *  retirée ainsi (sa marque ne vaut plus : elle ou son original a quitté
   *  l'ordre ; elle est la seule page ; ou elle a changé hors de sa pile, un
   *  fond, des objets envoyés). Rien ne change. */
  retraitDeCopie(id: string): 'oui' | 'ecrit' | 'non' {
    const ordre = new Set(this.ordre.toArray())
    const m = this.marques.get(id)?.find(x => (x.genre === 'copie' || x.genre === 'reprise') && x.id === id)
    if (!m || !this.marqueValable(m, ordre) || ordre.size <= 1) return 'non'
    if ((this.piles.get(id)?.undoStack.length ?? 0) > m.profondeur) return 'ecrit'
    return this.vierge(id) ? 'oui' : 'non'
  }

  /** La copie est-elle encore telle qu'à sa naissance (la première étape du
   *  film notée sur elle) : le même fond, la même origine, les mêmes formes
   *  au même contenu ? Ce qu'on y a fait puis défait ne compte pas (le
   *  contenu est revenu) ; ce qui y est arrivé hors de sa pile (des objets
   *  envoyés d'une autre page, un fond changé) compte. Avant que la
   *  naissance soit notée (le film la note juste après), rien n'a pu changer. */
  private vierge(id: string): boolean {
    const p = this.pages.get(id), formes = this.formesDe(id)
    if (!(p instanceof Y.Map) || !formes) return false
    let naissance: Etape | null = null
    for (const e of this.film.toArray()) if (e.page === id) { naissance = e; break }
    if (!naissance) return true
    const avant = this.lirePage(p, Y.decodeSnapshot(naissance.s))
    if (avant.fond !== this.fondDe(id) || !!avant.nuit !== this.nuitDe(id) || JSON.stringify(avant.origine) !== JSON.stringify(this.origineDe(id)) || avant.formes.size !== formes.size) return false
    for (const [k, f] of formes) {
      const g = avant.formes.get(k)
      if (!g || (g !== f && JSON.stringify(g) !== JSON.stringify(f))) return false
    }
    return true
  }

  fondDe(page: string): Fond { return (this.pages.get(page)?.get('fond') as Fond) || 'blanc' }
  /** Change le fond d'une page, celle qu'on regarde ou une autre (la
   *  trieuse) : l'étape se note sur la page changée. rangement : la trieuse
   *  range (voir Etape) ; l'étape le note, et ne compte pas dans le
   *  découpage en séances. */
  changerFond(page: string, fond: Fond, origine?: { x: number; y: number }, o: { rangement?: boolean } = {}) {
    const p = this.pages.get(page); if (!p) return
    if (!this.permis(page, q => this.changerFond(q, fond, origine, o))) return
    const vue = this.pageVue
    this.pageVue = page
    if (o.rangement) this.noteDeLEtape = 'rangement'
    try {
      this.doc.transact(() => { p.set('fond', fond); if (origine) p.set('origine', origine) })
    } finally { this.noteDeLEtape = null; this.pageVue = vue }
  }
  /** La page est-elle en mode nuit (voir nuit.ts) ? Le champ « nuit » de la
   *  page, facultatif : absent (toute page d'avant, toute page neuve), elle
   *  est de jour. */
  nuitDe(page: string): boolean { return this.pages.get(page)?.get('nuit') === true }
  /** Passe une page en mode nuit, ou la remet de jour, comme on change son
   *  fond (voir changerFond) : l'étape se note sur la page changée, et la
   *  revue et le replay des élèves la voient basculer à ce moment. De jour,
   *  le champ s'écrit faux (rien ne s'efface du document). rangement : la
   *  trieuse range (voir Etape). */
  changerNuit(page: string, nuit: boolean, o: { rangement?: boolean } = {}) {
    const p = this.pages.get(page); if (!p || this.nuitDe(page) === nuit) return
    if (!this.permis(page, q => this.changerNuit(q, nuit, o))) return
    const vue = this.pageVue
    this.pageVue = page
    if (o.rangement) this.noteDeLEtape = 'rangement'
    try {
      this.doc.transact(() => { p.set('nuit', nuit) })
    } finally { this.noteDeLEtape = null; this.pageVue = vue }
  }
  origineDe(page: string) {
    return (this.pages.get(page)?.get('origine') as { x: number; y: number }) || { x: 0, y: 0 }
  }

  // ---------- Déplacer les pages ; l'état des pages ----------
  /** Déplace des pages (la trieuse) : elles vont, dans leur ordre, juste
   *  avant la page qui est à l'indice `avant` de l'ordre (voir deplacerDans).
   *  Faux si l'ordre ne change pas. UNE transaction qui retire seulement les
   *  pages tirées, puis les insère en bloc à leur place d'arrivée, et pas
   *  tout l'ordre : le document garde ce qu'on retire (gc: false), et chaque
   *  lecture d'un instantané le parcourt (60 pages, 200 déplacements : +76 Ko
   *  au lieu de +274 Ko, et deux fois moins de temps pour lire un état).
   *  Notée sur la page qu'on regarde : une étape seulOrdre, dans aucune
   *  pile. */
  deplacerPages(ids: string[], avant: number): boolean {
    const ordre = this.ordre.toArray()
    const apres = deplacerDans(ordre, ids, avant)
    if (apres.every((id, i) => id === ordre[i])) return false
    const tirees = new Set(ids.filter(id => ordre.includes(id)))
    const bloc = apres.filter(id => tirees.has(id))
    const k = apres.indexOf(bloc[0])
    this.doc.transact(() => {
      for (const [i, n] of plagesDe(ordre, tirees).reverse()) this.ordre.delete(i, n)
      this.ordre.insert(k, bloc)
    })
    return true
  }

  /** L'ordre, les noms et la corbeille, en copie (le journal de la trieuse) */
  etatDesPages(): EtatDesPages {
    const noms: Record<string, string> = {}
    for (const [k, v] of this.noms) if (typeof v === 'string') noms[k] = v
    const corbeille: Record<string, EntreeCorbeille> = {}
    for (const [k, v] of this.corbeille) if (v && typeof v === 'object') corbeille[k] = { ...v }
    return { ordre: this.ordre.toArray(), noms, corbeille }
  }

  /** Rend exactement un état des pages (Annuler dans la trieuse), en une
   *  transaction notée sur la page qu'on regarde. L'ordre doit se lire :
   *  chaque page a sa Y.Map, aucune deux fois, au moins une ; sinon rien du
   *  tout, et faux. Il change par le plus petit changement (voir
   *  changementsDOrdre) : la plus longue sous-suite commune reste en place.
   *  Les noms et les entrées de la corbeille sont rendus tels quels (les
   *  clés en trop s'en vont). Si l'ordre change, c'est une étape seulOrdre ;
   *  sinon, aucune étape. Vrai si quelque chose a changé. */
  retablirEtatDesPages(e: EtatDesPages): boolean {
    if (!e || !Array.isArray(e.ordre) || !e.ordre.length) return false
    const vus = new Set<string>()
    for (const id of e.ordre) {
      if (typeof id !== 'string' || vus.has(id) || !(this.pages.get(id) instanceof Y.Map)) return false
      vus.add(id)
    }
    const noms = e.noms ?? {}, corbeille = e.corbeille ?? {}
    const a = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k)
    const ch = changementsDOrdre(this.ordre.toArray(), e.ordre)
    const nomsARetirer = [...this.noms.keys()].filter(k => !a(noms, k))
    const nomsAPoser = Object.entries(noms).filter(([k, v]) => typeof v === 'string' && this.noms.get(k) !== v)
    const entreesARetirer = [...this.corbeille.keys()].filter(k => !a(corbeille, k))
    const entreesAPoser = Object.entries(corbeille).filter(([k, v]) => v && typeof v === 'object' && !memeEntree(this.corbeille.get(k), v))
    if (!ch.retirer.length && !ch.inserer.length && !nomsARetirer.length && !nomsAPoser.length && !entreesARetirer.length && !entreesAPoser.length) return false
    this.doc.transact(() => {
      for (const i of ch.retirer) this.ordre.delete(i, 1)
      for (const { i, id } of ch.inserer) this.ordre.insert(i, [id])
      for (const k of nomsARetirer) this.noms.delete(k)
      for (const [k, v] of nomsAPoser) this.noms.set(k, v)
      for (const k of entreesARetirer) this.corbeille.delete(k)
      for (const [k, v] of entreesAPoser) this.corbeille.set(k, { ...v })
    })
    return true
  }

  formesDe(page: string): Y.Map<Forme> | null {
    const f = this.pages.get(page)?.get('formes')
    return f instanceof Y.Map ? (f as Y.Map<Forme>) : null
  }

  // ---------- Formes : toutes passent par une transaction « locale » ----------
  // Chacune demande d'abord la pile de sa page (voir annulationDe).
  poser(page: string, forme: Forme) {
    const formes = this.formesDe(page); if (!formes) return
    if (!this.permis(page, q => this.poser(q, forme))) return
    this.annulationDe(page)
    this.doc.transact(() => formes.set(forme.id, forme), ORIGINE_LOCALE)
  }

  /** Pose plusieurs formes d'un coup (un collage, une duplication) : UNE
   *  transaction, donc une étape d'annulation (un Ctrl+Z retire tout le
   *  collage) et une étape du film (le replay les montre paraître ensemble). */
  poserPlusieurs(page: string, liste: Forme[]) {
    const formes = this.formesDe(page); if (!formes || !liste.length) return
    if (!this.permis(page, q => this.poserPlusieurs(q, liste))) return
    this.annulationDe(page)
    this.doc.transact(() => { for (const f of liste) formes.set(f.id, f) }, ORIGINE_LOCALE)
  }

  /** Pose des formes sur une page qu'on ne regarde pas (les feuilles d'un
   *  PDF, chacune sur sa page neuve) : comme poserPlusieurs, l'étape du film
   *  se notant sur cette page */
  poserSurLaPage(page: string, liste: Forme[]) {
    this.surLaPage(page, () => this.poserPlusieurs(page, liste))
  }

  /** Pose un trait tracé à la main. L'étape du film qu'il fait naître note le
   *  temps passé sur chacun de ses points (ms, un par point) : le replay le
   *  retracera au rythme de la main. Le trait, lui, reste un trait comme les
   *  autres : une copie ou un Ctrl+Z ne reprend pas ce rythme. heure : celle
   *  du lever (Date.now()), quand le trait a attendu avant d'être posé (le
   *  point d'un simple toucher, qui attend un éventuel double-clic) ; sans
   *  elle, l'étape prend l'heure où il est posé. */
  poserTrace(page: string, trait: Trait, ms: number[], heure?: number) {
    if (this.formesDe(page) && !this.permis(page, q => this.poserTrace(q, trait, ms, heure))) return
    this.tempsDuTrace = ms.length && ms.length === trait.pts.length / 3 ? ms : null
    this.heureDuTrace = heure ?? null
    try { this.poser(page, trait) } finally { this.tempsDuTrace = null; this.heureDuTrace = null }
  }

  /** Change quelques champs de formes de la page, en UNE transaction locale
   *  (une étape de la pile de la page). Le patch se fond dans la forme : une
   *  clé absente du patch garde sa valeur. Une clé du patch qui vaut
   *  undefined, elle, quitte la forme (déverrouiller, dégrouper, détacher
   *  une image du fond ; revenir d'une droite au segment, prolonge:
   *  undefined) : elle n'y reste pas avec une valeur vide, et Ctrl+Z la rend.
   *  note : 'reglage' pour ce qui ne change rien à l'image (verrou, groupe :
   *  voir Etape), posée sur l'étape de cette transaction seulement. */
  modifier(page: string, changements: { id: string; patch: Partial<Forme> }[], o: { note?: 'reglage' } = {}) {
    const formes = this.formesDe(page); if (!formes) return
    if (!this.permis(page, q => this.modifier(q, changements, o))) return
    this.annulationDe(page)
    this.avecNote(o.note, () => this.doc.transact(() => {
      for (const { id, patch } of changements) {
        const f = formes.get(id)
        if (!f) continue
        const g = { ...f, ...patch } as Record<string, unknown>
        for (const [k, v] of Object.entries(patch)) if (v === undefined) delete g[k]
        formes.set(id, g as unknown as Forme)
      }
    }, ORIGINE_LOCALE))
  }

  /** Écrit des formes ENTIÈRES, telles quelles, à la place de celles de même
   *  identifiant sur la page, en UNE transaction locale (une étape de la pile
   *  de la page). modifier fond un patch dans la forme : une clé absente du
   *  patch y garde son ancienne valeur (une formule « redressée » par
   *  modifier sans sa rotation resterait tournée : la critique du lot 5 l'a
   *  vérifié). remplacer écrit tout : une clé absente de la forme neuve, ou
   *  qui y vaut undefined, n'existe plus après, et Ctrl+Z la rend. C'est ce
   *  qu'il faut à une forme transformée par le cadre de taille ou la pastille
   *  ↻, à « Remettre droit », au trait coupé par la gomme partielle. Une forme
   *  dont l'identifiant n'est pas sur la page est ignorée (rien ne naît
   *  ici : poser et poserPlusieurs posent). note : voir Etape ('reglage',
   *  'coupe'), posée sur l'étape de cette transaction seulement. */
  remplacer(page: string, formes: Forme[], o: { note?: 'reglage' | 'coupe' } = {}) {
    const carte = this.formesDe(page); if (!carte) return
    const presentes = formes.filter(f => carte.has(f.id))
    if (!presentes.length) return
    if (!this.permis(page, q => this.remplacer(q, formes, o))) return
    this.annulationDe(page)
    this.avecNote(o.note, () => this.doc.transact(() => {
      for (const f of presentes) {
        const g = { ...f } as Record<string, unknown>
        for (const k of Object.keys(g)) if (g[k] === undefined) delete g[k]
        carte.set(f.id, g as unknown as Forme)
      }
    }, ORIGINE_LOCALE))
  }

  /** La gomme qui efface là où elle passe (lot 5, voir gomme.ts) coupe des
   *  traits : pour chacun, ses morceaux (vide : il part en entier). En UNE
   *  transaction locale (une étape de la pile de la page ; un coup de gomme
   *  en fait plusieurs, que gesteLong réunit en une), notée « coupe » dans
   *  le film (voir Etape) : le replay fait paraître ses morceaux d'un coup,
   *  sans réinventer leur écriture. Le morceau qui porte l'identifiant du
   *  trait (le plus long, voir couperTrait ; à défaut, le premier) prend sa
   *  place, ENTIER (comme remplacer : une clé qui n'y est plus disparaît) ;
   *  les autres sont posés, sous le leur. Un trait qui n'est plus sur la
   *  page est ignoré. */
  couperTraits(page: string, l: { id: string; morceaux: Trait[] }[]) {
    const carte = this.formesDe(page); if (!carte) return
    const presents = l.filter(x => carte.has(x.id))
    if (!presents.length) return
    if (!this.permis(page, q => this.couperTraits(q, l))) return
    this.annulationDe(page)
    this.avecNote('coupe', () => this.doc.transact(() => {
      for (const { id, morceaux } of presents) {
        if (!morceaux.length) { carte.delete(id); continue }
        const garde = Math.max(0, morceaux.findIndex(m => m.id === id))
        morceaux.forEach((m, k) => {
          const g = { ...m, id: k === garde ? id : m.id } as Record<string, unknown>
          for (const c of Object.keys(g)) if (g[c] === undefined) delete g[c]
          carte.set(g.id as string, g as unknown as Forme)
        })
      }
    }, ORIGINE_LOCALE))
  }

  /** Fait noter `note` à l'étape du film des transactions de f, et à elles
   *  seules (la note retombe ensuite, même si f lève une exception). Une
   *  transaction ouverte AUTOUR de f la perdrait : elle finit après. */
  private avecNote<T>(note: Note | undefined, f: () => T): T {
    if (!note) return f()
    const avant = this.noteDeLEtape
    this.noteDeLEtape = note
    try { return f() } finally { this.noteDeLEtape = avant }
  }

  supprimer(page: string, ids: Iterable<string>) {
    const formes = this.formesDe(page); if (!formes) return
    const liste = [...ids]
    if (!this.permis(page, q => this.supprimer(q, liste))) return
    ids = liste
    this.annulationDe(page)
    this.doc.transact(() => { for (const id of ids) formes.delete(id) }, ORIGINE_LOCALE)
  }

  /** L'écran d'une calculatrice a changé (src : l'image de son nouveau
   *  dessin, déjà rangée) : une étape du film sur sa page, hors de
   *  l'annulation. Rien si la calculatrice n'y est plus, ou montre déjà cet
   *  écran. */
  ecranDeCalculatrice(page: string, id: string, src: string) {
    const formes = this.formesDe(page)
    const f = formes?.get(id)
    if (!formes || f?.type !== 'image' || !f.calculatrice || f.src === src) return
    this.surLaPage(page, () => this.doc.transact(() => formes.set(id, { ...f, src }), ORIGINE_CALCULATRICE))
  }

  /** La garde des séances passées permet-elle d'écrire sur cette page ?
   *  (voir garde) */
  private permis(page: string, refaire: (page: string) => void): boolean {
    return !this.garde || this.garde(page, refaire)
  }

  // ---------- Envoyer des objets vers une autre page ----------
  /** Ce qu'on écrit pendant f se note dans le film sur cette page */
  private surLaPage<T>(page: string, f: () => T): T {
    const vue = this.pageVue
    this.pageVue = page
    try { return f() } finally { this.pageVue = vue }
  }

  /** Envoie des objets de la page `de` vers la page `vers` (« Envoyer
   *  vers… ») : posees, ce qui arrive (leurs copies, faites par collage :
   *  identifiants neufs, noms libres sur l'arrivée) ; ids, les objets de
   *  départ (seuls comptent ceux qui sont encore sur la page de départ).
   *  Pourquoi pas UNE transaction : une pile ne défait que ce qui est dans sa
   *  portée (sa page). Ctrl+Z sur la page de départ rendrait les objets en
   *  les laissant sur l'arrivée (un doublon caché) ; Ctrl+Z sur l'arrivée les
   *  y retirerait sans les rendre au départ (perdus). Et si le retrait
   *  n'était dans aucune pile, un Ctrl+Z sur la page de départ qui défait
   *  plus tard un ancien « déplacer X » y ressusciterait l'ancienne version
   *  de X, sa copie restant sur l'arrivée.
   *  DÉPLACER : deux transactions, l'arrivée d'abord (jamais un instant où
   *  l'objet n'est nulle part ; un navigateur qui s'arrêterait entre les
   *  deux laisserait au pis un doublon visible).
   *  1. L'arrivée, sans origine (dans aucune pile : Ctrl+Z sur l'arrivée ne
   *     retire jamais ce qui est arrivé, mais défait ce qu'on y a changé
   *     ensuite), notée sur la page d'arrivée.
   *  2. Le retrait, avec l'origine locale : sa propre étape de la pile de la
   *     page de départ, notée sur elle. Sa méta 'envoi' (voir Envoi) dit à
   *     annuler de retirer de l'arrivée ce qui y est encore tel quel, et à
   *     retablir de l'y reposer. Elle ne se pose que si le retrait a bien
   *     empilé UNE étape : sinon (rien n'a changé), elle tomberait sur le
   *     geste précédent de la page, et un Ctrl+Z retirerait des objets de
   *     l'arrivée en défaisant tout autre chose. Alors l'arrivée repart (sans
   *     origine, notée sur l'arrivée) et rien n'est envoyé.
   *  COPIER : la page de départ ne change pas ; l'arrivée est une étape de la
   *  pile de la page d'arrivée, comme un collage (Ctrl+Z y retire les
   *  copies, sous les yeux), avec la méta 'envoi-copie' (le message le dit).
   *  nouvelle : la page créée pour les recevoir (ajouterPage, juste avant) et
   *  sa place ; si rien n'est envoyé, elle repart, vide. Faux : rien n'est
   *  envoyé. */
  envoyer(de: string, vers: string, posees: Forme[], ids: string[], o: { deplacer: boolean; nouvelle?: { id: string; place: number } }): boolean {
    // Une séance passée (lot 6) : on n'en retire rien (déplacer), on n'y
    // pose rien ; copier depuis elle vers la séance du jour, si
    if (o.deplacer && this.formesDe(de) && !this.permis(de, q => this.envoyer(q, vers, posees, ids, o))) { this.retirerNouvelle(o.nouvelle); return false }
    if (this.formesDe(vers) && !this.permis(vers, () => {})) { this.retirerNouvelle(o.nouvelle); return false }
    const depart = this.formesDe(de), arrivee = this.formesDe(vers)
    const presents = depart ? [...new Set(ids)].filter(id => depart.has(id)) : []
    const possible = !!depart && !!arrivee && de !== vers && posees.length > 0 && posees.every(f => !arrivee.has(f.id))
    if (!possible || (o.deplacer && !presents.length)) { this.retirerNouvelle(o.nouvelle); return false }
    if (!o.deplacer) {
      this.nouveauGeste()
      const u = this.annulationDe(vers)!
      const n = u.undoStack.length
      this.surLaPage(vers, () => this.poserPlusieurs(vers, posees))
      this.nouveauGeste()
      if (u.undoStack.length === n + 1) u.undoStack[u.undoStack.length - 1].meta.set(META_COPIE, { de, n: posees.length } satisfies CopieRecue)
      return true
    }
    // 1. L'arrivée, hors de toute pile
    this.surLaPage(vers, () => this.doc.transact(() => { for (const f of posees) arrivee!.set(f.id, f) }))
    // 2. Le retrait, sa propre étape de la pile de départ
    this.nouveauGeste()
    const u = this.annulationDe(de)!
    const n = u.undoStack.length
    this.surLaPage(de, () => this.supprimer(de, presents))
    this.nouveauGeste()
    if (u.undoStack.length !== n + 1) {
      this.surLaPage(vers, () => this.doc.transact(() => {
        for (const f of posees) if (arrivee!.get(f.id) === f) arrivee!.delete(f.id)
        this.retirerNouvelle(o.nouvelle)
      }))
      return false
    }
    const m: Envoi = { vers, posees: [...posees], n: presents.length }
    if (o.nouvelle) m.nouvelle = { ...o.nouvelle }
    u.undoStack[u.undoStack.length - 1].meta.set(META_ENVOI, m)
    return true
  }

  /** La nouvelle page créée pour un envoi quitte l'ordre si elle est vide
   *  (aucune forme, aucun nom ; elle n'entre pas dans la corbeille, où une
   *  page vide ne figure pas) et n'est pas la seule. Notée sur elle (seule,
   *  une étape seulOrdre). Vrai si elle est partie. */
  private retirerNouvelle(nouvelle?: { id: string }): boolean {
    if (!nouvelle) return false
    const id = nouvelle.id, i = this.ordre.toArray().indexOf(id)
    if (i < 0 || this.ordre.length <= 1 || (this.formesDe(id)?.size ?? 1) > 0 || this.nomDe(id) !== null) return false
    this.surLaPage(id, () => this.doc.transact(() => this.ordre.delete(i, 1)))
    return true
  }

  /** Où en sont, sur la page d'arrivée, les objets qu'un déplacement y a
   *  posés. telsQuels : encore là, le même objet (une annulation faite
   *  là-bas rend le même) ; restes : encore là, modifiés depuis ; bloques :
   *  partis de là-bas (effacés, ou renvoyés ailleurs par un autre envoi) par
   *  une étape que la pile de cette page peut encore défaire, sur une page
   *  qui peut revenir sous les yeux (voir pageAtteignable) : Ctrl+Z là-bas
   *  les y ramènerait ; absents : partis sans retour possible (la page
   *  d'arrivée est supprimée définitivement, ou plus rien ne les y ramène). */
  private bilanArrivee(m: Envoi): { telsQuels: Forme[]; restes: number; bloques: number; absents: number } {
    const b = this.formesDe(m.vers)
    const r = { telsQuels: [] as Forme[], restes: 0, bloques: 0, absents: 0 }
    if (!b) { r.absents = m.posees.length; return r }
    const atteignable = this.pageAtteignable(m.vers)
    for (const f of m.posees) {
      const g = b.get(f.id)
      if (g === f) r.telsQuels.push(f)
      else if (g) r.restes++
      else if (atteignable && this.pileRamene(m.vers, f.id)) r.bloques++
      else r.absents++
    }
    return r
  }

  /** Une page peut-elle revenir sous les yeux, pour qu'on y fasse Ctrl+Z ?
   *  Dans l'ordre ; dans la corbeille (on l'y remet) ; jetée avec une marque
   *  qui la rend encore (Ctrl+Z sur la page d'où on l'a jetée, même vide).
   *  Pas une page supprimée définitivement, ni une page vide hors de l'ordre
   *  sans marque : rien ne la montre plus. */
  private pageAtteignable(id: string): boolean {
    const ordre = new Set(this.ordre.toArray())
    if (ordre.has(id) || this.dansLaCorbeille(id, ordre)) return true
    for (const l of this.marques.values()) if (l.some(m => m.genre === 'jetee' && m.id === id && this.marqueValable(m, ordre))) return true
    return false
  }

  /** Les versions effacées de la forme `id` sur une page, de la plus récente
   *  à la plus ancienne. Le document les garde toutes (gc: false), chacune
   *  chaînée à la précédente (voir dejaPassee). */
  private versionsEffacees(formes: Y.Map<Forme>, id: string): Y.Item[] {
    const r: Y.Item[] = []
    for (let v: Y.Item | null = formes._map.get(id) ?? null; v; v = v.left instanceof Y.Item ? v.left : null) if (v.deleted) r.push(v)
    return r
  }

  /** Une étape de la pile de cette page, parmi celles que Ctrl+Z défera, a-t-elle
   *  effacé une version de la forme `id` (un coup de gomme, Suppr, un envoi
   *  vers une autre page) ? Ctrl+Z sur la page l'y ramènerait. */
  private pileRamene(page: string, id: string): boolean {
    const u = this.piles.get(page), formes = this.formesDe(page)
    if (!u || !u.undoStack.length || !formes) return false
    const versions = this.versionsEffacees(formes, id)
    return versions.length > 0 && u.undoStack.some(s => versions.some(v => Y.isDeleted(s.deletions, v.id)))
  }

  /** Les formes nommées que la pile d'une page peut y ramener, par Ctrl+Z ou
   *  Ctrl+Y : chaque version effacée d'une figure à noms (polygone, cercle)
   *  qu'une étape de sa pile rendrait (un triangle effacé, renommé, envoyé
   *  ailleurs). Ce qui ARRIVE d'un déplacement (« Envoyer vers… ») n'entre
   *  dans aucune pile : un Ctrl+Z sur la page d'arrivée peut ensuite défaire
   *  un geste plus ancien et ramener un triangle ABC à côté d'un ABC arrivé.
   *  Le collage d'un déplacement tient donc ces noms pour pris (au lot 2, un
   *  collage était une étape de la pile, défaite avant ce qui le précédait :
   *  le cas ne se posait pas). sauf : l'envoi en cours, de la page `de`, des
   *  objets `ids` ; un envoi de cette page vers la page `de` qui a posé l'un
   *  d'eux ne compte pas (l'aller-retour : le triangle ABC parti vers la page
   *  2 qu'on renvoie sur la page 1 y garde ses noms ; Ctrl+Z ne défait pas
   *  cet aller avant le retour, voir annuler). */
  formesQuiPeuventRevenir(page: string, sauf?: { de: string; ids: ReadonlySet<string> }): Forme[] {
    const u = this.piles.get(page), formes = this.formesDe(page)
    if (!u || !formes) return []
    const etapes = [...u.undoStack, ...u.redoStack].filter(s => {
      const m = s.meta.get(META_ENVOI) as Envoi | undefined
      return !(m && sauf && m.vers === sauf.de && m.posees.some(f => sauf.ids.has(f.id)))
    })
    if (!etapes.length) return []
    const r: Forme[] = []
    for (const id of formes._map.keys()) {
      for (const v of this.versionsEffacees(formes, id)) {
        const f = v.content.getContent()[0] as Forme | undefined
        if (!f || typeof f !== 'object' || (f.type !== 'polygone' && f.type !== 'cercle') || !f.noms?.length) continue
        if (etapes.some(s => Y.isDeleted(s.deletions, v.id))) r.push(f)
      }
    }
    return r
  }

  /** Après l'annulation d'un déplacement (les objets sont revenus au
   *  départ) : chaque objet posé qui est ENCORE TEL QUEL sur l'arrivée (le
   *  même objet ; une annulation faite là-bas rend le même) en part, sans
   *  origine, en une transaction notée sur l'arrivée ; la nouvelle page créée
   *  pour eux, si elle est vide (ce qu'on y a effacé compris : défait là-bas,
   *  il y referait un doublon), quitte l'ordre dans la même. Un objet modifié
   *  depuis sur l'arrivée y reste (un doublon visible, que la réponse
   *  annonce : rien de ce qu'on a fait là-bas n'est perdu). Un objet qui n'y
   *  est plus est compté (absents) : annuler n'arrive ici que si rien ne l'y
   *  ramènera (voir bilanArrivee). */
  private defaireArrivee(m: Envoi): { retirees: Forme[]; restes: number; absents: number; pageRetiree: boolean } {
    const b = this.formesDe(m.vers)
    const bilan = this.bilanArrivee(m)
    // bloques : seulement si Yjs a sauté l'étape d'en haut (sans effet) pour
    // défaire cet envoi-ci, plus ancien, sans qu'annuler l'ait regardé : on
    // le dit au moins
    const absents = bilan.absents + bilan.bloques
    if (!b) return { retirees: [], restes: 0, absents, pageRetiree: false }
    const retirees = bilan.telsQuels
    let pageRetiree = false
    if (retirees.length || m.nouvelle) {
      this.surLaPage(m.vers, () => this.doc.transact(() => {
        for (const f of retirees) b.delete(f.id)
        pageRetiree = this.retirerNouvelle(m.nouvelle)
      }))
    }
    return { retirees, restes: bilan.restes, absents, pageRetiree }
  }

  /** Avant de refaire un déplacement : ce qui était parti de l'arrivée y
   *  revient (les objets mêmes), et la nouvelle page, si elle avait quitté
   *  l'ordre, revient à sa place ; une transaction sans origine, notée sur
   *  l'arrivée. Rend ce qui a été reposé, et si la page est revenue. */
  private refaireArrivee(m: Envoi): { reposees: Forme[]; pageRemise: boolean } {
    const b = this.formesDe(m.vers)
    if (!b) return { reposees: [], pageRemise: false }
    const reposees = (m.retirees ?? []).filter(f => !b.has(f.id))
    const ordre = this.ordre.toArray()
    const remettre = !!m.pageRetiree && !!m.nouvelle && !ordre.includes(m.vers) && m.nouvelle.id === m.vers
    if (!reposees.length && !remettre) return { reposees, pageRemise: false }
    this.surLaPage(m.vers, () => this.doc.transact(() => {
      if (remettre) this.ordre.insert(Math.max(0, Math.min(m.nouvelle!.place, ordre.length)), [m.vers])
      for (const f of reposees) b.set(f.id, f)
    }))
    return { reposees, pageRemise: remettre }
  }

  /** L'étape que Ctrl+Z défera sur cette page : celle du haut de sa pile, si
   *  aucune marque ne passe avant elle (null sinon, ou si la pile est vide).
   *  Le bouton « Annuler » d'un envoi ne défait que son étape, si elle est
   *  encore la prochaine : sinon il défairait autre chose, qu'on ne voit pas. */
  prochaineAnnulation(page: string): EtapeDePile | null {
    const u = this.piles.get(page)
    const haut = u?.undoStack[u.undoStack.length - 1]
    if (!u || !haut) return null
    const m = this.derniereMarque(page)
    return m && u.undoStack.length <= m.profondeur ? null : haut
  }

  /** L'étape que Ctrl+Y refera sur cette page : celle du haut de sa pile à
   *  refaire (null si elle est vide). Yjs en pousse une neuve à chaque
   *  annulation : App y retrouve ce qui était pris (voir App.annuler). */
  prochainRetablissement(page: string): EtapeDePile | null {
    const u = this.piles.get(page)
    return u?.redoStack[u.redoStack.length - 1] ?? null
  }

  // ---------- Les marques d'annulation ----------
  /** Pose une marque sur une page (la plus récente en dernier) */
  private marquer(page: string, m: Marque) {
    const l = this.marques.get(page) ?? []
    l.push(m)
    this.marques.set(page, l)
  }

  /** Retire une marque de sa page */
  private oublierMarque(page: string, m: Marque) {
    const l = this.marques.get(page)
    const k = l ? l.indexOf(m) : -1
    if (k >= 0) l!.splice(k, 1)
    if (l && !l.length) this.marques.delete(page)
  }

  /** Toutes les marques qui parlent de cette page, où qu'elles soient */
  private oublierMarques(id: string) {
    for (const [p, l] of this.marques) {
      for (let k = l.length - 1; k >= 0; k--) if (l[k].id === id) l.splice(k, 1)
      if (!l.length) this.marques.delete(p)
    }
  }

  /** Une marque vaut-elle encore ? Une page jetée : tant qu'elle est hors de
   *  l'ordre, avec sa Y.Map, et pas supprimée définitivement. Une copie :
   *  tant qu'elle ET son original sont dans l'ordre ; sinon la retirer ne
   *  défairait plus une duplication, elle ferait disparaître le seul
   *  exemplaire visible (P et sa copie Q, P supprimée : retirer Q viderait le
   *  tableau). */
  private marqueValable(m: Marque, ordre: ReadonlySet<string>): boolean {
    if (m.genre === 'jetee') return !ordre.has(m.id) && this.pages.get(m.id) instanceof Y.Map && !this.entree(m.id)?.definitif
    const de = this.herite(m.id)
    // Une page reprise d'une séance passée : tant qu'elle est dans l'ordre
    // (son original est dans sa séance, en lecture : il ne la quitte pas)
    if (m.genre === 'reprise') return ordre.has(m.id) && de !== null
    return ordre.has(m.id) && de !== null && ordre.has(de)
  }

  /** Retire toutes les marques qui ne valent plus (l'ordre ou la corbeille
   *  vient de changer) ; ↶ se remet à jour s'il en est parti une */
  private elaguerMarques() {
    if (!this.marques.size) return
    const ordre = new Set(this.ordre.toArray())
    let parti = false
    for (const [p, l] of this.marques) {
      for (let k = l.length - 1; k >= 0; k--) if (!this.marqueValable(l[k], ordre)) { l.splice(k, 1); parti = true }
      if (!l.length) this.marques.delete(p)
    }
    if (parti) this.onPiles?.()
  }

  /** La dernière marque de cette page qui vaut encore (null : aucune). Celles
   *  qui ne valent plus (une page déjà revenue par le bouton du message, une
   *  copie partie autrement) s'en vont au passage. */
  private derniereMarque(page: string): Marque | null {
    const l = this.marques.get(page)
    if (!l) return null
    const ordre = new Set(this.ordre.toArray())
    for (let k = l.length - 1; k >= 0; k--) if (!this.marqueValable(l[k], ordre)) l.splice(k, 1)
    if (!l.length) { this.marques.delete(page); return null }
    return l[l.length - 1]
  }

  // ---------- Annulation : une pile par page ----------
  /** La pile d'annulation d'une page, créée à la demande (null : la page
   *  n'existe pas). Sa portée est la page elle-même : une transaction qui
   *  écrit sur la page P n'entre que dans la pile de P, et Ctrl+Z sur une
   *  page ne peut plus défaire, sans rien montrer, ce qu'on a fait sur une
   *  autre. Chaque pile a son propre ensemble d'origines suivies : Yjs y
   *  ajoute la pile elle-même (ce qu'elle défait, elle peut le refaire) ;
   *  partagé, chaque pile suivrait aussi les annulations des autres.
   *  poser, modifier et supprimer la demandent AVANT d'écrire : créée au
   *  milieu d'une transaction englobante (la figure reconnue qui remplace son
   *  tracé), elle la reçoit quand même, Yjs lisant ses écouteurs au moment de
   *  finir la transaction. Une pile qui naît pendant un geste long (le coup de
   *  gomme sur une page relue du disque, où rien n'a encore été écrit cette
   *  fois) prend la fenêtre du moment : le coup reste une seule étape. */
  annulationDe(page: string): Y.UndoManager | null {
    const p = this.pages.get(page)
    if (!(p instanceof Y.Map)) return null
    const deja = this.piles.get(page)
    if (deja && deja.scope[0] === p) return deja
    deja?.destroy()
    const u = new Y.UndoManager(p, { trackedOrigins: new Set([ORIGINE_LOCALE]), captureTimeout: this.capture })
    const prevenir = () => this.onPiles?.()
    // La note « reglage » suit l'étape de pile (voir Etape) : posée sur
    // l'étape d'un réglage (la transaction finit pendant avecNote), elle
    // passe sur celle que Yjs pousse dans l'autre pile quand on la défait ou
    // la refait (il ne recopie pas la méta), pour que Ctrl+Z et Ctrl+Y d'un
    // réglage n'en fassent pas un geste du film. Un geste visible que la
    // fenêtre de capture fond dans l'étape d'un réglage lui ôte la note :
    // défaire le tout se voit.
    u.on('stack-item-added', (ev: { stackItem: EtapeDePile; origin: unknown }) => {
      const source = ev.origin === u ? u.currStackItem : null
      if (source ? source.meta.get(META_REGLAGE) : this.noteDeLEtape === 'reglage') ev.stackItem.meta.set(META_REGLAGE, true)
      prevenir()
    })
    u.on('stack-item-updated', (ev: { stackItem: EtapeDePile }) => { if (this.noteDeLEtape !== 'reglage') ev.stackItem.meta.delete(META_REGLAGE) })
    u.on('stack-item-popped', prevenir)
    u.on('stack-cleared', prevenir)
    this.piles.set(page, u)
    return u
  }

  /** La pile de la page qu'on regarde (à défaut, de la première page) :
   *  gardée pour les tests et le code d'avant, qui écrivent et annulent sur
   *  la page qu'ils regardent. L'application passe par annuler(page). */
  get annulation(): Y.UndoManager {
    const u = this.annulationDe(this.pageVue) ?? this.annulationDe(this.ordre.get(0))
    if (!u) throw new Error('Le tableau n\'a pas encore de page.')
    return u
  }

  /** Défait le dernier geste de cette page, et d'elle seule. Rend null s'il
   *  n'y avait rien à défaire, un objet sinon : { page } quand c'est une page
   *  jetée depuis celle-ci qui revient ; { copie, retour } quand c'est la
   *  copie toute neuve qu'on regarde qui s'en va (on revient sur son
   *  original). Une marque passe avant les gestes faits sur la page avant
   *  elle, après ceux faits depuis : elle retient la longueur de la pile au
   *  moment où elle s'est posée. Une marque qu'on ne peut plus suivre (la
   *  remise ou le retrait refusé) s'en va, et l'on passe à la suivante, puis
   *  à la pile. Rétablir ne rejette jamais une page et ne recrée jamais une
   *  copie (on ne jette pas une page sans la voir).
   *  Le retrait d'un envoi (voir envoyer) : les objets reviennent (les mêmes
   *  identifiants, leur dernière version), PUIS ceux qui sont encore tels
   *  quels sur la page d'arrivée en partent (voir defaireArrivee) ; la
   *  réponse dit combien sont revenus et combien, modifiés là-bas, y restent.
   *  Yjs ne recopie pas la méta d'une étape sur celle qu'il pousse dans la
   *  pile à refaire : on la recopie, avec ce qui est parti de l'arrivée.
   *  Un envoi dont des objets ont quitté la page d'arrivée par une étape que
   *  la pile de celle-ci peut encore défaire (renvoyés ailleurs : l'aller-
   *  retour 1 → 2 → 1, ou la chaîne 1 → 2 → 3 ; ou effacés là-bas) ne se
   *  défait PAS encore : { envoiBloque }, rien ne change. Le défaire
   *  laisserait un doublon caché (l'objet revenu ici, et son exemplaire
   *  renvoyé ailleurs, superposé ici même pour un aller-retour), ou en
   *  préparerait un (Ctrl+Z là-bas ramènerait l'objet effacé). On défait
   *  d'abord cela sur la page d'arrivée (son propre envoi se défait alors,
   *  et retire l'exemplaire renvoyé), puis l'envoi ici. Une page d'arrivée
   *  supprimée définitivement ne bloque rien : sa pile ne servira plus ; ce
   *  qui n'y était plus est compté (absents) et dit. */
  annuler(page: string): Annulation | null {
    const u = this.piles.get(page)
    for (let m = this.derniereMarque(page); m && (u?.undoStack.length ?? 0) <= m.profondeur; m = this.derniereMarque(page)) {
      if (m.genre === 'jetee') { if (this.rendrePage(m.id) >= 0) return { page: m.id } }
      else if (m.genre === 'reprise') { const retour = this.retirerReprise(m.id); if (retour) return { reprise: m.id, retour } }
      else { const retour = this.retirerCopie(m.id); if (retour) return { copie: m.id, retour } }
      this.oublierMarque(page, m)
    }
    if (!u || !u.undoStack.length) return null
    const prevu = u.undoStack[u.undoStack.length - 1].meta.get(META_ENVOI) as Envoi | undefined
    if (prevu) {
      const bilan = this.bilanArrivee(prevu)
      if (bilan.bloques) return { envoiBloque: { vers: prevu.vers, n: bilan.bloques, total: prevu.posees.length } }
    }
    const avant = u.redoStack.length
    const e = u.undo()
    if (!e) return null
    const r = u.redoStack.length === avant + 1 ? u.redoStack[u.redoStack.length - 1] : null
    const envoi = e.meta.get(META_ENVOI) as Envoi | undefined
    if (envoi) {
      const fait = this.defaireArrivee(envoi)
      if (r) r.meta.set(META_ENVOI, { ...envoi, retirees: fait.retirees, pageRetiree: fait.pageRetiree } satisfies Envoi)
      return { envoi: { vers: envoi.vers, revenus: envoi.n, restes: fait.restes, ...(fait.absents ? { absents: fait.absents } : {}), pageRetiree: fait.pageRetiree } }
    }
    const copie = e.meta.get(META_COPIE) as CopieRecue | undefined
    if (copie) {
      if (r) r.meta.set(META_COPIE, copie)
      return { copieRecue: { ...copie } }
    }
    return {}
  }

  /** Refait le dernier geste défait sur cette page. Faux s'il n'y en avait
   *  pas ; vrai sinon, ou, pour un déplacement refait, ce qu'il a fait : ce
   *  qui était parti de l'arrivée y revient D'ABORD (et la nouvelle page à sa
   *  place, voir refaireArrivee), puis le retrait se refait (jamais un
   *  instant où l'objet n'est nulle part). La méta suit, sans ce qu'on vient
   *  de reposer : à la prochaine annulation, ces objets (les mêmes) sont de
   *  nouveau tels quels sur l'arrivée.
   *  Un déplacement dont la page d'arrivée est supprimée définitivement (ou
   *  effacée par l'ancienne suppression) ne se refait pas : les objets
   *  quitteraient cette page-ci pour une page qui ne revient jamais, et un
   *  rechargement (les piles ne sont qu'en mémoire) les perdrait pour de bon.
   *  L'étape reste à refaire, rien ne change : { envoiImpossible }. Une page
   *  seulement dans la corbeille, elle, les reçoit (on peut l'en remettre, et
   *  le message le dit). */
  retablir(page: string): Retablissement {
    const u = this.piles.get(page)
    if (!u || !u.redoStack.length) return false
    const haut = u.redoStack[u.redoStack.length - 1]
    const envoi = haut.meta.get(META_ENVOI) as Envoi | undefined
    if (envoi && (!this.formesDe(envoi.vers) || this.entree(envoi.vers)?.definitif)) return { envoiImpossible: { vers: envoi.vers } }
    const arrivee = envoi ? this.refaireArrivee(envoi) : null
    const avant = u.undoStack.length
    const e = u.redo()
    if (envoi && arrivee && e !== haut) {
      // Yjs a sauté l'étape (devenue sans effet) : ce qu'on vient de reposer
      // repart, rien ne reste en double
      const b = this.formesDe(envoi.vers)
      if (b && arrivee.reposees.length) this.surLaPage(envoi.vers, () => this.doc.transact(() => { for (const f of arrivee.reposees) if (b.get(f.id) === f) b.delete(f.id) }))
    }
    if (!e) return false
    const r = u.undoStack.length === avant + 1 ? u.undoStack[u.undoStack.length - 1] : null
    const refait = e.meta.get(META_ENVOI) as Envoi | undefined
    if (refait) {
      // L'étape refaite est un déplacement (celui d'en haut, ou un plus ancien
      // si Yjs a sauté celle d'en haut : on repose alors après coup)
      const a = e === haut && arrivee ? arrivee : this.refaireArrivee(refait)
      const m: Envoi = { vers: refait.vers, posees: refait.posees, n: refait.n }
      if (refait.nouvelle) m.nouvelle = refait.nouvelle
      if (r) r.meta.set(META_ENVOI, m)
      return { envoi: { vers: refait.vers, repartis: refait.n, pageRemise: a.pageRemise } }
    }
    const copie = e.meta.get(META_COPIE)
    if (copie && r) r.meta.set(META_COPIE, copie)
    return true
  }

  /** Y a-t-il un geste à défaire, à refaire, sur cette page ? Une page dont la
   *  pile n'existe pas encore n'a rien (on ne la crée pas pour le savoir) ;
   *  une marque qui vaut se défait (Ctrl+Z rend la page jetée depuis
   *  celle-ci, ou retire la copie toute neuve : ↶ s'allume dès la copie). */
  peutAnnuler(page: string): boolean { return (this.piles.get(page)?.undoStack.length ?? 0) > 0 || this.derniereMarque(page) !== null }
  peutRetablir(page: string): boolean { return (this.piles.get(page)?.redoStack.length ?? 0) > 0 }

  /** Un geste = une étape d'annulation, même s'il dure longtemps. Un geste
   *  long resté ouvert (un lever perdu) ne déborde pas sur le suivant. Toutes
   *  les piles : le geste suivant peut écrire sur une autre page (le point en
   *  attente se pose sur la sienne). */
  nouveauGeste() {
    this.capture = CAPTURE
    for (const u of this.piles.values()) { u.captureTimeout = CAPTURE; u.stopCapturing() }
  }

  /** Un geste qui écrit plusieurs fois, à son rythme (un coup de gomme lent
   *  qui passe sur trois traits) : tout ce qu'il fait, jusqu'à finGesteLong,
   *  ne fait qu'UNE étape d'annulation, quel que soit le temps entre deux
   *  changements. Le film, lui, garde une étape par changement. */
  gesteLong() {
    this.capture = Infinity
    for (const u of this.piles.values()) { u.stopCapturing(); u.captureTimeout = Infinity }
  }

  finGesteLong() { this.nouveauGeste() }

  /** Ajoute des morceaux à la piste des instruments. Hors des pages : le film
   *  n'en fait pas d'étape et l'annulation ne les voit pas. */
  noterPiste(m: Morceau | Morceau[]) {
    const l = Array.isArray(m) ? m : [m]
    if (l.length) this.doc.transact(() => this.piste.push(l), ORIGINE_PISTE)
  }
}

// ---------- Les pages : fonctions pures ----------

/** Un nom de page mis au propre : chaque suite de blancs (sauts de ligne,
 *  tabulations compris) devient une espace, les autres caractères de
 *  contrôle s'en vont, les bouts sont coupés, 60 caractères au plus (sans
 *  couper un caractère en deux). null : pas de nom. */
export function nomPropre(nom: string | null | undefined): string | null {
  if (typeof nom !== 'string') return null
  const n = nom.replace(/\s+/g, ' ').replace(/[\u0000-\u001f\u007f-\u009f]/g, '').replace(/ {2,}/g, ' ').trim()
  const court = [...n].slice(0, LONGUEUR_NOM).join('').trimEnd()
  return court || null
}

/** Le nom de la copie d'une page nommée N : « N (copie) », puis « N (copie 2) »,
 *  « N (copie 3) »… (jamais « (copie) (copie) ») ; 60 caractères au plus, en
 *  raccourcissant la base, jamais le suffixe. */
export function nomDeCopie(nom: string): string {
  const m = /^(.*?)\s*\(copie(?: (\d{1,9}))?\)$/.exec(nom)
  const base = m ? m[1] : nom
  const k = m ? (m[2] ? Number(m[2]) + 1 : 2) : 1
  const suffixe = k === 1 ? '(copie)' : `(copie ${k})`
  const court = [...base].slice(0, LONGUEUR_NOM - 1 - suffixe.length).join('').trimEnd()
  return court ? `${court} ${suffixe}` : suffixe
}

/** L'ordre après un déplacement : les pages ids (celles de l'ordre), dans
 *  leur ordre relatif, vont juste avant la page qui est à l'indice `avant`
 *  (à la fin si `avant` vaut la longueur ; si cette page est tirée aussi,
 *  avant la première page non tirée qui la suit). */
export function deplacerDans(ordre: readonly string[], ids: readonly string[], avant: number): string[] {
  const tirees = new Set(ids.filter(id => ordre.includes(id)))
  if (!tirees.size) return [...ordre]
  let ancre: string | null = null
  for (let i = Math.max(0, avant); i < ordre.length; i++) if (!tirees.has(ordre[i])) { ancre = ordre[i]; break }
  const reste = ordre.filter(id => !tirees.has(id))
  const bloc = ordre.filter(id => tirees.has(id))
  const k = ancre === null ? reste.length : reste.indexOf(ancre)
  return [...reste.slice(0, k), ...bloc, ...reste.slice(k)]
}

/** Le plus petit changement qui mène d'un ordre à un autre : on garde la plus
 *  longue sous-suite commune (calcul en n², rien pour quelques centaines de
 *  pages), on retire les autres pages (retirer : leurs indices dans `avant`,
 *  décroissants, à retirer dans cet ordre), puis on insère les pages
 *  manquantes (inserer : leur place dans `apres`, croissante, à insérer dans
 *  cet ordre). Le document garde tout ce qu'on retire (gc: false) : moins on
 *  retire, moins il grandit. */
export function changementsDOrdre(avant: readonly string[], apres: readonly string[]): { retirer: number[]; inserer: { i: number; id: string }[] } {
  const n = avant.length, m = apres.length
  // L[i][j] : la longueur de la plus longue sous-suite commune à avant[i..] et apres[j..]
  const L = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1))
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) {
    L[i][j] = avant[i] === apres[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1])
  }
  const gardesAvant = new Set<number>(), gardesApres = new Set<number>()
  for (let i = 0, j = 0; i < n && j < m;) {
    if (avant[i] === apres[j]) { gardesAvant.add(i); gardesApres.add(j); i++; j++ }
    else if (L[i + 1][j] >= L[i][j + 1]) i++
    else j++
  }
  const retirer: number[] = []
  for (let i = n - 1; i >= 0; i--) if (!gardesAvant.has(i)) retirer.push(i)
  const inserer: { i: number; id: string }[] = []
  for (let j = 0; j < m; j++) if (!gardesApres.has(j)) inserer.push({ i: j, id: apres[j] })
  return { retirer, inserer }
}

/** Les suites de pages tirées qui se touchent dans l'ordre : [début, longueur],
 *  croissantes (une suite se retire d'un coup) */
function plagesDe(ordre: readonly string[], tirees: ReadonlySet<string>): [number, number][] {
  const r: [number, number][] = []
  ordre.forEach((id, i) => {
    if (!tirees.has(id)) return
    const der = r[r.length - 1]
    if (der && der[0] + der[1] === i) der[1]++
    else r.push([i, 1])
  })
  return r
}

/** Deux entrées de corbeille disent-elles exactement la même chose ? */
function memeEntree(a: unknown, b: unknown): boolean {
  const texte = (x: unknown) => x && typeof x === 'object' ? JSON.stringify(x, Object.keys(x).sort()) : String(x)
  return texte(a) === texte(b)
}

/** Une page qui part vers un autre classeur (« Envoyer la page vers… »,
 *  lot 28 ; voir Tableau.donneesDePage) */
export interface PageEnvoyee {
  fond: Fond
  nuit: boolean
  nom: string | null
  origine: unknown
  formes: Forme[]
  /** Les images que ses formes montrent : identifiant → data: URL */
  images: Record<string, string>
}
