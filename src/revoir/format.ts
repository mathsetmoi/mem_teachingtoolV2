// =============================================================
// LE FILM ÉLÈVE (format « mem-revoir », version 1)
// Ce qu'on publie pour les élèves n'est JAMAIS le document du tableau :
// celui-ci garde tout ce qui a été effacé (gc: false), un prénom compris.
// On publie un film aplati : l'état de départ des pages, puis, geste
// après geste, ce qui apparaît, change ou disparaît. Rien d'autre.
//
// Le fichier est un texte JSON : { format, v, titre, date, gz }, où gz est
// le film compressé (gzip, en base64). C'est ce que le relais Apps Script
// sert tel quel, et ce qu'un lecteur plus récent saura toujours relire.
//
// La version ne monte que le jour où un champ qui existe change de sens : un
// lecteur refuse une version plus récente que la sienne. Les ajouts sont
// facultatifs et gardent la version 1 (le rythme de la main, ms ; les
// instruments, inst, apres, instruments et avant ; depuis le lot 5, dans les
// formes, le verrou, la fixation en fond, le groupe et la rotation d'une
// formule) : un lecteur plus ancien les ignore et rejoue le film comme avant,
// sans planter (une image fixée, rangée sous les autres par son rang, y reste
// dessous ; une formule tournée y paraît droite) ; et, dans les gestes, la
// coupe d'un trait par la gomme qui efface là où elle passe (coupe : voir
// EtapeFilm) ; et le mode nuit d'une page (nuit dans PageFilm, la cinquième
// valeur de l'opération 'f' : voir Op), qu'un lecteur d'avant ignore (il
// montre la page de jour). Les étapes « réglage » du
// tableau (verrouiller, grouper : voir document.ts, Etape) ne sont pas des
// gestes du film élève : leur changement part avec le geste visible suivant
// de leur page.
// =============================================================
import type { Fond, Forme } from '../types'
import type { Morceau } from './instruments-film'

export const FORMAT = 'mem-revoir'
export const VERSION = 1

/** Le classeur complet que le professeur enregistre (« .memc », voir
 *  src/fichier.ts) : tout le document, effacements compris. Il n'est PAS pour
 *  les élèves ; le lecteur n'en importe rien d'autre que ce début, pour le
 *  refuser avec une phrase claire. Les deux fichiers commencent par
 *  {"format": — chacun se reconnaît à ses premiers octets. */
export const FORMAT_TABLEAU = 'mem-tableau'
export const DEBUT_TABLEAU = '{"format":"mem-tableau"'

/** Ce qui se passe sur une page à un geste :
 *  ['=', forme]            la forme apparaît, ou change (elle remplace l'ancienne)
 *  ['-', id]               la forme disparaît
 *  ['f', fond, ox, oy]     le fond de la page change (et l'origine du repère)
 *  ['f', fond, ox, oy, n]  de même, et la page passe en mode nuit (n = 1) ou
 *                          revient de jour (n = 0) ; sans n, de jour
 *  ['x']                   la page est supprimée */
export type Op = ['=', Forme] | ['-', string] | ['f', Fond, number, number] | ['f', Fond, number, number, 0 | 1] | ['x']

/** Un geste du film : son écart avec le précédent (ms), la page où il a
 *  lieu, et ce qu'il change. coupe (lot 5) : le geste coupe un trait à la
 *  gomme qui efface là où elle passe ; le plus long morceau garde
 *  l'identifiant du trait (il change), les autres sont neufs (ils
 *  apparaissent) ; le lecteur les montre d'un coup, sans réinventer leur
 *  écriture (un lecteur d'avant, qui ignore ce champ, dessine les morceaux
 *  neufs à vitesse de plume, sans planter). ms : si le geste pose un trait tracé à la main,
 *  le temps passé sur chacun de ses points, jusqu'au lever (voir
 *  main-levee.ts). inst : ce que les instruments ont fait sur cette page
 *  depuis l'image d'avant (t : ms depuis elle, de 0 à dt ; voir
 *  instruments-film.ts). apres : au dernier geste d'une page (on la quitte
 *  ensuite, ou le film finit), ce que les instruments y font encore avant
 *  qu'on la quitte (t : ms depuis la fin de inst, c'est-à-dire depuis dt).
 *  Facultatifs : un film sans eux, ou un lecteur qui les ignore, rejoue le
 *  geste comme avant. */
export interface EtapeFilm { dt: number; p: string; o: Op[]; ms?: number[]; inst?: Morceau[]; apres?: Morceau[]; coupe?: true }

/** L'état d'une page au début du film ; nuit : en mode nuit (facultatif) */
export interface PageFilm { id: string; fond: Fond; nuit?: true; origine: { x: number; y: number }; formes: Forme[] }

/** Un chapitre commence à l'image i (0 : l'état de départ). question
 *  (facultatif) : il commence à un repère de question posé en classe (voir
 *  seances.ts) ; un lecteur d'avant y voit un chapitre comme les autres. */
export interface Chapitre { i: number; titre: string; question?: QuestionFilm }

/** Un repère de question dans le film : cle, l'heure du repère (Publier y
 *  retrouve le lien de la question) ; cherche : l'élève cherche avant la
 *  correction (elle attend qu'il la demande) ; vue : ce que le professeur
 *  voyait à l'écran, en coordonnées de la page (le lecteur s'y cadre) */
export interface QuestionFilm { cle: number; cherche?: true; vue?: { x: number; y: number; l: number; h: number } }

export interface FilmEleve {
  format: typeof FORMAT
  v: number
  titre: string
  /** Heure du premier geste (ms depuis 1970) */
  date: number
  /** L'ordre des pages, pour les numéroter comme à l’écran */
  ordre: string[]
  pages: PageFilm[]
  etapes: EtapeFilm[]
  chapitres: Chapitre[]
  /** Les images utilisées, et elles seules : identifiant → data: URL */
  images: Record<string, string>
  /** Les instruments visibles à l'image 0 (une pose chacun). Facultatif, comme avant : */
  instruments?: Morceau[]
  /** le temps (ms) d'avant le premier geste où les instruments se mettent en
   *  place ; les morceaux du premier geste sont datés depuis ce début */
  avant?: number
}

/** L'enveloppe écrite dans le fichier séance (« .mem ») ; elle commence
 *  toujours par {"format":"mem-revoir" — le relais s'en sert pour refuser le reste */
/** seance (facultatif, lot 18) : le début de la séance dans le classeur,
 *  qui ne dépend pas des pages choisies ; le fichier séance enregistré dans
 *  le dossier du chapitre le porte, pour être repris par la même séance */
export interface Enveloppe { format: typeof FORMAT; v: number; titre: string; date: number; gz: string; seance?: number }

// ---------- Écrire ----------
async function compresser(texte: string): Promise<Uint8Array> {
  const flux = new Blob([texte]).stream().pipeThrough(new CompressionStream('gzip'))
  return new Uint8Array(await new Response(flux).arrayBuffer())
}
async function decompresser(octets: Uint8Array): Promise<string> {
  // Les iPhone et iPad d'avant iOS 16.4 n'ont pas DecompressionStream : on
  // charge alors un petit décompresseur (fflate, 8 Ko), seulement pour eux
  if (typeof DecompressionStream !== 'function') {
    const { gunzipSync, strFromU8 } = await import('fflate')
    return strFromU8(gunzipSync(octets))
  }
  const flux = new Blob([octets as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Response(flux).text()
}
function versBase64(o: Uint8Array): string {
  let s = ''
  for (let i = 0; i < o.length; i += 0x8000) s += String.fromCharCode(...o.subarray(i, i + 0x8000))
  return btoa(s)
}
function depuisBase64(b: string): Uint8Array {
  const s = atob(b), o = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) o[i] = s.charCodeAt(i)
  return o
}

/** Le texte du fichier à publier */
export async function ecrireFilm(film: FilmEleve, o: { seance?: number } = {}): Promise<string> {
  const env: Enveloppe = { format: FORMAT, v: VERSION, titre: film.titre, date: film.date, gz: versBase64(await compresser(JSON.stringify(film))), ...(o.seance !== undefined ? { seance: o.seance } : {}) }
  return JSON.stringify(env)
}

// ---------- Lire ----------
/** Une erreur qu'on peut montrer telle quelle à un élève */
export class ErreurFilm extends Error {}

/** Lit un fichier séance (texte ou objet déjà lu). Refuse, avec une phrase
 *  claire, tout ce qui n'est pas un film élève qu'on sait lire. */
export async function lireFilm(source: string | unknown): Promise<FilmEleve> {
  let objet: unknown = source
  if (typeof source === 'string') {
    // Un classeur complet (.memc) : son début est du texte, la suite des octets
    // compressés, que f.text() lit tant bien que mal ; on ne va pas plus loin
    if (source.startsWith(DEBUT_TABLEAU)) throw new ErreurFilm('Ce fichier est un classeur complet enregistré par l\'enseignant (.memc) : il s\'ouvre dans MEM teachingtool, pas ici. Pour revoir la séance, ouvrez le fichier séance (.mem) ou le lien donné par votre enseignant.')
    try { objet = JSON.parse(source) } catch { throw new ErreurFilm('Ce fichier n\'est pas une séance de MEM teachingtool.') }
  }
  const e = objet as Partial<Enveloppe> & Partial<FilmEleve>
  if (!e || typeof e !== 'object' || e.format !== FORMAT) throw new ErreurFilm('Ce fichier n\'est pas une séance de MEM teachingtool.')
  if (typeof e.v !== 'number' || e.v > VERSION) throw new ErreurFilm('Cette séance a été publiée par une version plus récente de MEM teachingtool : rechargez la page.')
  let film: Partial<FilmEleve>
  if (typeof e.gz === 'string') {
    try { film = JSON.parse(await decompresser(depuisBase64(e.gz))) } catch { throw new ErreurFilm('Le fichier de la séance est abîmé : demandez à votre enseignant de la publier à nouveau.') }
  } else film = e
  const valide = film && film.format === FORMAT && Array.isArray(film.pages) && Array.isArray(film.etapes)
    && Array.isArray(film.ordre) && Array.isArray(film.chapitres) && film.images && typeof film.images === 'object'
  if (!valide) throw new ErreurFilm('Le fichier de la séance est abîmé : demandez à votre enseignant de la publier à nouveau.')
  return film as FilmEleve
}
