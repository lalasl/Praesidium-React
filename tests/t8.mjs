// Quaestor: aanwezigheidslijsten (deurlijst) en per dag. Start eerst `npx vite preview --port 4173`.
import { start, BK, DAG } from './nep.mjs'
const T = await start()
const { p, ok, tekst, ga, sheets } = T
const A = () => sheets[BK].Aanwezigheid || []

await ga('/functie/quaestor/att')
ok((await tekst()).includes('Nieuwe aanwezigheidslijst'), 'lijstenpagina')
await p.getByRole('button', { name: 'Nieuwe aanwezigheidslijst' }).click()
await p.getByRole('combobox', { name: /Subcategorie/ }).click(); await p.getByRole('option', { name: 'Kerstcantus' }).click()
await p.getByRole('button', { name: 'Lijst starten' }).click(); await T.wacht(1500)
ok(A()[0]?.[0] === 'Activiteit-ID', 'tabblad Aanwezigheid gemaakt met de kolommen van de huidige app')
const kop = A()[1]
ok(kop && String(kop[0]).startsWith("'") && kop[1] === DAG(0) && kop[2] === 'Cantus' && kop[3] === 'Kerstcantus' && kop[4] === '' && kop[6] === 'Jonas', 'regel van de lijst ' + JSON.stringify(kop))
let t = await tekst()
ok(/Aanwezig \| 1 \|/.test(t) && t.includes('Bram') && t.includes('Betaald, € 3,00, Cash'), 'wie al geboekt is staat er vanzelf op')

await p.getByLabel('Wie komt er binnen?').fill('Fi'); await T.wacht(200)
await p.getByRole('button', { name: /^Fien/ }).click(); await T.wacht(1200)
await p.getByLabel('Wie komt er binnen?').fill('=Gast Jan'); await p.keyboard.press('Enter'); await T.wacht(1200)
const pers = A().slice(2)
ok(pers.length === 2 && pers[0][4] === 'Fien' && pers[1][4] === "'=Gast Jan", 'personen als eigen regel, formule onschadelijk ' + JSON.stringify(pers.map((r) => r[4])))
t = await tekst()
ok(/Nog niet geboekt \| 2/.test(t), 'twee nog niet geboekt')

// Boeken vanuit de lijst: lid en categorie staan klaar, daarna terug naar de lijst
await p.getByRole('listitem').filter({ hasText: 'Fien' }).getByRole('button', { name: 'Boeken' }).click(); await T.wacht(600)
ok(await p.getByLabel('Bedrag in euro').inputValue() === '7,00', 'prijs volgens status en subcategorie')
await p.getByRole('button', { name: 'Boeken', exact: true }).click(); await T.wacht(1500)
ok(p.url().includes('/functie/quaestor/att/'), 'terug op de lijst na het boeken')
t = await tekst()
ok(t.includes('Betaald, € 7,00, Cash'), 'Fien staat nu als betaald')

// Van de lijst halen
await p.getByRole('button', { name: /=Gast Jan van de lijst/ }).click(); await T.wacht(1200)
ok(A().slice(-1)[0][8] === 'Ja' && A().slice(-1)[0][4] === "'=Gast Jan", 'van de lijst = nieuwe regel met Verwijderd Ja')

// Notitie
await p.getByRole('button', { name: 'Notitie toevoegen' }).click()
await p.getByLabel('Notitie').fill('2 vaten gebruikt'); await p.getByLabel('Wie komt er binnen?').click(); await T.wacht(1200)
ok(A().slice(-1)[0][7] === '2 vaten gebruikt' && A().slice(-1)[0][4] === '', 'notitie op de regel van de lijst')

// Verwijderen met Ongedaan maken
await p.getByRole('button', { name: 'Lijst verwijderen' }).click(); await T.wacht(1200)
ok(A().slice(-1)[0][8] === 'Ja', 'lijst verwijderd (regel met Verwijderd Ja)')
await p.getByRole('button', { name: 'Ongedaan maken' }).click(); await T.wacht(1200)
ok(A().slice(-1)[0][8] === '' && (await tekst()).includes('Op de lijst'), 'ongedaan maken zet de lijst terug')

// Herladen: de lijst wordt zo ingelezen als de huidige app ze leest (laatste regel telt)
await p.reload(); await T.wacht(1800)
t = await tekst()
ok(t.includes('Fien') && !t.includes('=Gast Jan') && (await p.getByLabel('Notitie').inputValue()) === '2 vaten gebruikt', 'na herladen dezelfde lijst ' + t.slice(0, 400))

// Boeken toont de lijst van vandaag
await ga('/functie/quaestor/bk')
ok((await tekst()).includes('Aanwezigheidslijst: Kerstcantus'), 'lijst van vandaag bovenaan Boeken')

// Per dag
await ga('/functie/quaestor/bd')
t = await tekst()
ok(/Cash \| € 10,00/.test(t) && /Totaal ontvangen \| € 10,00/.test(t), 'totalen per betaalwijze ' + t.slice(0, 250))
ok(t.includes('Per medewerker') && t.includes('Ruben') && t.includes('Jonas'), 'per medewerker')
ok(t.includes('Nog niet geboekt op deze dag (1)') && t.includes('Kobe'), 'nog niet geboekt: Kobe')
await T.einde()
