// ESSAI DU REPLAY SANS FUITE DE CORRECTION (lot 31).
// Le serveur de développement (:5173, window.__app et window.__revoir).
// A. au tableau : Q AVANT tout geste (la question 1), sa correction, puis
//    page 2 : un énoncé, Q (la question 2) et sa correction ;
// B. Publier : le lien de chaque question porte &q= (sa clé) et &c= (son
//    rang), même la première ; la case « énoncés seuls » est là ; la fiche
//    de l'élève absent : 3 feuilles avec les corrections, 2 en énoncés seuls
//    (la page 1 n'est que la correction de la question 1) ;
// C. le lecteur des élèves (téléphone 390 × 844) : sans lien, il s'ouvre
//    AVANT la question 1 (l'image 0), pas sur la fin ; « Voir toute la
//    séance, corrections comprises » mène à la fin ; le lien &q= de la
//    question 1 et celui de la question 2 ouvrent leur énoncé ; un ancien
//    lien &c= aussi ; une séance sans question s'ouvre toujours sur la fin.
// Les captures vont dans SORTIE (par défaut essais/navigateur/sorties/lot31).
import { mkdirSync, readFileSync } from 'node:fs'
import { chromium } from '../commun/playwright.mjs'

const DEV = process.env.DEV ?? 'http://localhost:5173/'
const SORTIE = process.env.SORTIE ?? new URL('../sorties/lot31/', import.meta.url).pathname
mkdirSync(SORTIE, { recursive: true })
let echecs = 0
const ok = (c, m, d) => { if (!c) echecs++; console.log(c ? '✓' : '✗ ÉCHEC', m, !c && d !== undefined ? '— ' + JSON.stringify(d).slice(0, 1200) : '') }
const erreurs = []
const filtre = m => !/Failed to load resource|ERR_CERT|net::|accounts\.google|fonts\.g/.test(m)
const nav = await chromium.launch()

// ---------- A ----------
const ctx = await nav.newContext({ viewport: { width: 1366, height: 768 }, permissions: ['clipboard-read', 'clipboard-write'] })
const p = await ctx.newPage()
p.on('pageerror', e => erreurs.push(e.message))
p.on('console', m => { if (m.type() === 'error' && filtre(m.text())) erreurs.push(m.text()) })
await p.goto(DEV)
await p.waitForFunction(() => window.__app?.page); await p.waitForTimeout(500)
const trait = async (x, y) => { await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + 90, y + 36, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(150) }
await p.keyboard.press('q'); await p.waitForTimeout(200)   // la question 1, avant tout geste
await trait(400, 250)                                       // sa correction
await trait(420, 300)
await p.evaluate(() => window.__app.nouvellePage()); await p.waitForTimeout(300)
await trait(400, 420)                                       // page 2 : l'énoncé de la question 2
await p.keyboard.press('q'); await p.waitForTimeout(200)
await trait(600, 420)                                       // sa correction
let e = await p.evaluate(() => {
  const a = window.__app, s = a.tableau.seancesDuClasseur().find(x => x.id === a.seanceVue.id)
  return { questions: s.questions.map(q => q.t), film: a.tableau.film.length }
})
ok(e.questions.length === 2, 'A) Deux repères, le premier avant tout geste', e)
const cles = e.questions

// ---------- B ----------
await p.evaluate(() => window.__app.ui.publication.ouvrir()); await p.waitForTimeout(600)
await p.evaluate(() => { const b = document.querySelector('dialog[open] .p-modifier'); if (b?.offsetParent) b.click() }); await p.waitForTimeout(300)
e = await p.evaluate(() => {
  const pub = window.__app.ui.publication
  // Comme une séance déjà publiée par code (le lien n'a pas besoin du Drive ici)
  pub.lienDeja = () => 'https://mathsetmoi.github.io/mem_teachingtoolV2/revoir.html?r=mem&code=k7f3q'
  const a = window.__app, s = a.tableau.seancesDuClasseur().find(x => x.id === a.seanceVue.id)
  const film = pub.film()
  const liens = s.questions.map(q => pub.lienDeQuestion(q, film))
  const caseEnonces = document.querySelector('dialog[open] .p-q-enonces')
  return { liens, caseVisible: !!caseEnonces?.offsetParent, coche: caseEnonces?.querySelector('input').checked }
})
const lienQ = e.liens.map(l => l && new URL(l).searchParams)
ok(lienQ[0]?.get('c') === '1' && lienQ[0]?.get('q') === String(cles[0]) && lienQ[1]?.get('q') === String(cles[1]) && lienQ[1]?.get('c') === '3', 'B1) Les liens des questions : &q= (la clé) et &c=, même la première', e)
ok(e.caseVisible && !e.coche, 'B2) La case « énoncés seuls » est là, décochée', e)
await p.locator('dialog[open] .p-q-enonces').scrollIntoViewIfNeeded().catch(() => {})
await p.screenshot({ path: SORTIE + '1-publier-enonces-seuls.png' })

const fichier = await p.evaluate(async () => {
  const { exporter } = await import('/src/revoir/exporter.ts')
  const { ecrireFilm } = await import('/src/revoir/format.ts')
  const a = window.__app, t = a.tableau
  return ecrireFilm(exporter(t, { de: 0, a: t.film.length - 1, pages: [...a.pages], titre: 'Sans fuite' }))
})
// Les énoncés seuls : la page de la fiche sans les corrections
e = await p.evaluate(async () => {
  const { formesDesCorrections, sansLesCorrections } = await import('/src/publication/enonces.ts')
  const { Bobine } = await import('/src/revoir/bobine.ts')
  const a = window.__app, pub = a.ui.publication
  const corr = formesDesCorrections(new Bobine(pub.film()))
  return a.pages.map(id => { const toutes = [...a.tableau.formesDe(id).values()]; return { toutes: toutes.length, restent: sansLesCorrections(toutes, corr).length } })
})
ok(e[0]?.toutes === 2 && e[0]?.restent === 0 && e[1]?.toutes === 2 && e[1]?.restent === 1, 'B3) Énoncés seuls : page 1 sans sa correction, page 2 avec son seul énoncé', e)
// La fiche : avec les corrections, 3 feuilles (la garde et les 2 pages) ;
// énoncés seuls, la page 1 n'a plus rien (sa correction) : 2 feuilles
const fiche = async () => {
  const attente = p.waitForEvent('download', { timeout: 30000 })
  await p.evaluate(() => window.__app.ui.publication.ficheAbsent('https://mathsetmoi.github.io/mem_teachingtoolV2/revoir.html?r=mem&code=k7f3q'))
  const t = await attente.catch(() => null)
  if (!t) return null
  const pdf = readFileSync(await t.path()).toString('latin1')
  await p.waitForFunction(() => /Fiche téléchargée/.test(document.querySelector('dialog[open] .p-etat')?.textContent ?? ''), null, { timeout: 10000 }).catch(() => {})
  return { nom: t.suggestedFilename(), feuilles: (pdf.match(/\/Type\s*\/Page\b/g) ?? []).length, message: await p.evaluate(() => navigator.clipboard.readText()) }
}
const avec = await fiche()
await p.check('dialog[open] .p-q-enonces input')
const seuls = await fiche()
ok(avec?.feuilles === 3 && /pages du tableau/.test(avec.message), 'B4) La fiche avec les corrections : la garde et les deux pages', avec)
ok(seuls?.feuilles === 2 && /énoncés sont dans le PDF joint/.test(seuls.message), 'B5) Énoncés seuls : la page 1 (toute en correction) n\'y est plus, le message le dit', seuls)
await p.keyboard.press('Escape'); await p.waitForTimeout(200)

// ---------- C ----------
const tel = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
const ouvrir = async (requete, contenu = fichier) => {
  const r = await tel.newPage()
  r.on('pageerror', x => erreurs.push('revoir : ' + x.message))
  await r.goto(DEV + 'revoir.html' + requete)
  await r.locator('input[type=file]').setInputFiles({ name: 'seance.mem', mimeType: 'application/json', buffer: Buffer.from(contenu) })
  await r.waitForFunction(() => window.__revoir && window.__revoir.bobine)
  await r.waitForTimeout(300)
  return r
}
const etat = r => r.evaluate(() => {
  const b = window.__revoir.bobine, c = document.querySelector('.carte')
  return { k: window.__revoir.k, n: b.n, texte: c.hidden ? '' : c.textContent.replace(/\s+/g, ' '), question: c.classList.contains('question'),
    formes: b.image(window.__revoir.k).formes.length, chapitres: b.chapitres.map(x => ({ i: x.i, q: !!x.question })) }
})
let r = await ouvrir('')
e = await etat(r)
ok(e.k === 0 && e.formes === 0 && /Rejouer la séance/.test(e.texte) && /Voir toute la séance, corrections comprises/.test(e.texte), 'C1) Sans lien : le replay s\'ouvre avant la question 1, pas sur la fin', e)
await r.screenshot({ path: SORTIE + '2-eleve-ouverture.png' })
await r.click('.carte [data-a="voir"]'); await r.waitForTimeout(300)
e = await etat(r)
ok(e.k === e.n - 1 && !e.texte, 'C2) « Voir toute la séance, corrections comprises » : la fin, à la demande', e)
await r.close()

r = await ouvrir(`?q=${cles[0]}`)
e = await etat(r)
ok(e.question && /Question 1 sur 2/.test(e.texte) && e.k === 0, 'C3) Le lien &q= de la question 1 ouvre son énoncé (avant tout geste)', e)
await r.screenshot({ path: SORTIE + '3-eleve-lien-question-1.png' })
await r.close()

r = await ouvrir(`?c=1&q=${cles[1]}`)
e = await etat(r)
const i2 = e.chapitres.filter(x => x.q)[1]?.i
ok(e.question && /Question 2 sur 2/.test(e.texte) && e.k === i2 - 1, 'C4) &q= gagne sur &c= : la question 2, avant sa correction', e)
await r.close()

r = await ouvrir('?c=3')
e = await etat(r)
ok(e.question && /Question 2 sur 2/.test(e.texte), 'C5) Un ancien lien &c=3 (son rang) ouvre toujours la question 2', e)
await r.close()

r = await ouvrir('?q=123')
e = await etat(r)
ok(e.k === 0 && /Voir toute la séance/.test(e.texte), 'C6) Une clé inconnue : l\'affiche protégée', e)
await r.close()

// Une séance sans question : l'affiche montre la fin, comme avant
const sansQuestion = await p.evaluate(async () => {
  const { exporter } = await import('/src/revoir/exporter.ts')
  const { ecrireFilm, lireFilm } = await import('/src/revoir/format.ts')
  const a = window.__app, t = a.tableau
  const f = await lireFilm(await ecrireFilm(exporter(t, { de: 0, a: t.film.length - 1, pages: [...a.pages], titre: 'Sans question' })))
  f.chapitres = f.chapitres.filter(c => !c.question)
  return await ecrireFilm(f)
}).catch(err => { erreurs.push(String(err)); return null })
if (sansQuestion) {
  r = await ouvrir('', sansQuestion)
  e = await etat(r)
  ok(e.k === e.n - 1 && /Voir la fin/.test(e.texte) && !/corrections comprises/.test(e.texte), 'C7) Sans question : l\'affiche montre la fin, comme avant', e)
  await r.close()
}

ok(!erreurs.filter(filtre).length, 'Aucune erreur dans la console', erreurs)
await nav.close()
console.log(echecs ? `${echecs} échec(s)` : 'Tout est bon')
process.exit(echecs ? 1 : 0)
