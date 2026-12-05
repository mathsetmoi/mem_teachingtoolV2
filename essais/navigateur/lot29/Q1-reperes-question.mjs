// ESSAI DES REPÈRES DE QUESTION (lot 29).
// Le serveur de développement (:5173, window.__app et window.__revoir).
// A. la barre du haut à 1366 et 1301 px : le bouton « Question » y est et la
//    barre tient sur une rangée ; à 1200 px il est caché et le menu ⋯ a
//    « Repère de question » ;
// B. un trait, la touche Q : le bandeau « Repère posé : Question 1 · page 1 »,
//    « Renommer » (la petite fenêtre), puis un trait (la correction) ; une
//    deuxième question laissée libre ; Q en séance passée : refusé ;
// C. Publier : la liste des questions (noms, « Cherche d'abord »), la frise ;
// D. le lecteur des élèves (téléphone 390 × 844) : la lecture s'arrête avant
//    la correction (« Question 1 sur 2 », « Cherche d'abord »), « Voir la
//    correction » la joue ; la liste « Pages et questions » ; la frise orange.
// Les captures vont dans SORTIE (par défaut essais/navigateur/sorties/lot29).
import { mkdirSync } from 'node:fs'
import { chromium } from '../commun/playwright.mjs'

const DEV = process.env.DEV ?? 'http://localhost:5173/'
const SORTIE = process.env.SORTIE ?? new URL('../sorties/lot29/', import.meta.url).pathname
mkdirSync(SORTIE, { recursive: true })
let echecs = 0
const ok = (c, m, d) => { if (!c) echecs++; console.log(c ? '✓' : '✗ ÉCHEC', m, !c && d !== undefined ? '— ' + JSON.stringify(d).slice(0, 1200) : '') }
const erreurs = []
const filtre = m => !/Failed to load resource|ERR_CERT|net::|accounts\.google|fonts\.g/.test(m)
const nav = await chromium.launch()

// ---------- A ----------
const barre = async (largeur) => {
  const c = await nav.newContext({ viewport: { width: largeur, height: 768 } })
  const p = await c.newPage()
  p.on('pageerror', e => erreurs.push(e.message))
  await p.goto(DEV)
  await p.waitForFunction(() => window.__app?.page); await p.waitForTimeout(500)
  const e = await p.evaluate(() => {
    const h = document.querySelector('.barre-haut'), b = document.querySelector('.bouton-question')
    const vis = [...h.querySelectorAll(':scope button, :scope > * button')].filter(x => x.offsetParent && x.getBoundingClientRect().width > 0)
    const hauts = new Set(vis.map(x => Math.round(x.getBoundingClientRect().top / 10)))
    const r = b?.getBoundingClientRect()
    return { visible: !!b?.offsetParent, dedans: !!r && r.right <= innerWidth && r.left >= 0, rangees: hauts.size, deborde: h.scrollWidth > h.clientWidth + 1, hauteur: Math.round(h.getBoundingClientRect().height) }
  })
  let menu = null
  if (!e.visible) {
    await p.click('button.points'); await p.waitForTimeout(150)
    menu = await p.evaluate(() => [...document.querySelectorAll('.menu-item')].filter(b => b.offsetParent).map(b => b.dataset.action))
  }
  await p.screenshot({ path: SORTIE + `barre-${largeur}.png`, clip: { x: 0, y: 0, width: largeur, height: 80 } })
  await c.close()
  return { ...e, menu }
}
for (const l of [1366, 1301]) {
  const e = await barre(l)
  ok(e.visible && e.dedans && e.rangees === 1 && !e.deborde, `A) ${l} px : le bouton « Question » est dans la barre, sur une seule rangée`, e)
}
{
  const e = await barre(1200)
  ok(!e.visible && e.menu?.includes('question'), 'A) 1200 px : le bouton est caché, le menu ⋯ a « Repère de question »', e)
}

// ---------- B ----------
const ctx = await nav.newContext({ viewport: { width: 1366, height: 768 } })
const p = await ctx.newPage()
p.on('pageerror', e => erreurs.push(e.message))
p.on('console', m => { if (m.type() === 'error' && filtre(m.text())) erreurs.push(m.text()) })
await p.goto(DEV)
await p.waitForFunction(() => window.__app?.page); await p.waitForTimeout(500)
const trait = async (x, y) => { await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + 90, y + 36, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(150) }
await trait(400, 250)                       // l'énoncé
await p.keyboard.press('q'); await p.waitForTimeout(200)
let e = await p.evaluate(() => {
  const a = window.__app, s = a.tableau.seancesDuClasseur().find(x => x.id === a.seanceVue.id)
  return { toast: document.querySelector('.toast')?.textContent ?? '', questions: s.questions }
})
ok(/Repère posé : Question 1 · page 1/.test(e.toast) && e.questions.length === 1 && !!e.questions[0].vue, 'B1) Touche Q : le bandeau « Repère posé : Question 1 · page 1 », le repère et sa vue', e)
await p.screenshot({ path: SORTIE + '1-bandeau.png' })
await p.evaluate(() => [...document.querySelectorAll('.toast button')].find(b => b.textContent === 'Renommer')?.click())
await p.waitForSelector('dialog.dialogue-nom-question[open]', { timeout: 3000 }).catch(() => {})
await p.fill('dialog.dialogue-nom-question .saisie-nom-question', 'Exercice 12 p. 45')
await p.screenshot({ path: SORTIE + '2-renommer.png' })
await p.keyboard.press('Enter'); await p.waitForTimeout(200)
e = await p.evaluate(() => {
  const a = window.__app
  return { nom: a.tableau.seancesDuClasseur().find(x => x.id === a.seanceVue.id).questions[0].nom, ouverte: !!document.querySelector('dialog.dialogue-nom-question[open]') }
})
ok(e.nom === 'Exercice 12 p. 45' && !e.ouverte, 'B2) « Renommer » : la question s\'appelle « Exercice 12 p. 45 »', e)
await trait(400, 350)                       // la correction
await trait(420, 400)
await p.evaluate(() => window.__app.nouvellePage()); await p.waitForTimeout(300)
await trait(400, 250)
await p.click('.bouton-question'); await p.waitForTimeout(200)
await trait(400, 350)
e = await p.evaluate(() => {
  const a = window.__app, s = a.tableau.seancesDuClasseur().find(x => x.id === a.seanceVue.id)
  return { n: s.questions.length, pages: s.questions.map(q => a.pages.indexOf(q.page) + 1), film: a.tableau.film.length }
})
ok(e.n === 2 && e.pages.join() === '1,2', 'B3) Le bouton « Question » : une deuxième question, page 2', e)

// ---------- C ----------
await p.evaluate(() => window.__app.ui.publication.ouvrir()); await p.waitForTimeout(600)
// La fenêtre en résumé (tout est retenu) : « Modifier… » la déplie
await p.evaluate(() => { const b = document.querySelector('dialog[open] .p-modifier'); if (b?.offsetParent) b.click() }); await p.waitForTimeout(300)
e = await p.evaluate(() => {
  const f = document.querySelector('dialog[open] .p-questions')
  return f && { visible: !!f.offsetParent, lignes: [...f.querySelectorAll('.p-question')].map(l => ({ nom: l.querySelector('input[type=text], input:not([type])')?.value ?? '', place: l.querySelector('input[type=text], input:not([type])')?.placeholder ?? '', cherche: l.querySelector('input[type=checkbox]')?.checked })),
    drapeaux: f.querySelectorAll('.p-frise .p-frise-drapeau, .p-frise [class*=drapeau]').length, frise: !!f.querySelector('.p-frise') }
})
ok(!!e && e.visible && e.lignes.length === 2 && e.lignes[0].nom === 'Exercice 12 p. 45' && e.lignes[1].place === 'Question 2' && e.lignes.every(l => l.cherche) && e.frise, 'C1) Publier : les deux questions, « Cherche d\'abord » coché, la frise', e)
await p.locator('dialog[open] .p-questions').scrollIntoViewIfNeeded().catch(() => {})
await p.screenshot({ path: SORTIE + '3-publier.png' })

// ---------- D ----------
const fichier = await p.evaluate(async () => {
  const { exporter } = await import('/src/revoir/exporter.ts')
  const { ecrireFilm } = await import('/src/revoir/format.ts')
  const a = window.__app, t = a.tableau
  return ecrireFilm(exporter(t, { de: 0, a: t.film.length - 1, pages: [...a.pages], titre: 'Repères' }))
})
await p.keyboard.press('Escape'); await p.waitForTimeout(200)
const tel = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
const r = await tel.newPage()
r.on('pageerror', x => erreurs.push('revoir : ' + x.message))
await r.goto(DEV + 'revoir.html')
await r.locator('input[type=file]').setInputFiles({ name: 'seance.mem', mimeType: 'application/json', buffer: Buffer.from(fichier) })
await r.waitForFunction(() => window.__revoir && window.__revoir.bobine)
await r.waitForTimeout(300)
e = await r.evaluate(() => ({ chapitres: window.__revoir.bobine.chapitres.map(c => ({ i: c.i, titre: c.titre, q: !!c.question, cherche: !!c.question?.cherche })),
  marques: document.querySelectorAll('.marques span.question').length }))
ok(e.chapitres.filter(c => c.q).map(c => c.titre).join('|') === 'Exercice 12 p. 45|Question 2' && e.chapitres.every(c => !c.q || c.cherche) && e.marques === 2, 'D1) Le film : deux chapitres « question », deux marques orange sur la frise', e)
await r.click('.carte [data-a="lire"]')
await r.waitForFunction(() => document.querySelector('.carte.question:not([hidden])'), null, { timeout: 30000 }).catch(() => {})
e = await r.evaluate(() => {
  const c = document.querySelector('.carte'), b = window.__revoir.bobine
  return { question: c.classList.contains('question'), texte: c.textContent.replace(/\s+/g, ' '), k: window.__revoir.k, debut: b.chapitres.find(x => x.question).i, marche: window.__revoir.enMarche }
})
ok(e.question && /Question 1 sur 2/.test(e.texte) && /Exercice 12 p\. 45/.test(e.texte) && /Cherche d'abord/.test(e.texte) && /Voir la correction/.test(e.texte) && e.k === e.debut - 1 && !e.marche, 'D2) La lecture s\'arrête avant la correction : « Question 1 sur 2 », « Cherche d\'abord »', e)
await r.screenshot({ path: SORTIE + '4-eleve-cherche.png' })
await r.click('.carte [data-a="continuer"]'); await r.waitForTimeout(1500)
e = await r.evaluate(() => ({ k: window.__revoir.k, marche: window.__revoir.enMarche, carte: !document.querySelector('.carte').hidden }))
ok(e.k >= 1 && (e.marche || e.carte), 'D3) « Voir la correction » : la correction se joue', e)
await r.evaluate(() => document.querySelectorAll('.liste-chapitres li.question')[1]?.querySelector('button, a')?.click() ?? document.querySelectorAll('.liste-chapitres li.question')[1]?.click())
await r.waitForTimeout(300)
e = await r.evaluate(() => ({ items: document.querySelectorAll('.liste-chapitres li.question').length, texte: document.querySelector('.carte')?.textContent.replace(/\s+/g, ' ') ?? '', question: document.querySelector('.carte')?.classList.contains('question') }))
ok(e.items === 2 && e.question && /Question 2 sur 2/.test(e.texte), 'D4) La liste : deux questions, la deuxième ouvre son énoncé avant la correction', e)
await r.screenshot({ path: SORTIE + '5-eleve-question2.png' })

ok(!erreurs.filter(filtre).length, 'Aucune erreur dans la console', erreurs)
await nav.close()
console.log(echecs ? `${echecs} échec(s)` : 'Tout est bon')
process.exit(echecs ? 1 : 0)
