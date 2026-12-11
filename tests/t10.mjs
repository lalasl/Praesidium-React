// Quaestor: pot (kroegentocht). Start eerst `npx vite preview --port 4173`.
import { start, BK } from './nep.mjs'
const T = await start()
const { p, ok, tekst, ga, sheets } = T
const P = () => sheets[BK].Potten || []
const B = () => sheets[BK].Boekingen

await ga('/functie/quaestor')
ok((await tekst()).includes('Kroegentocht of avond'), 'tegel Pot op de functiepagina')
await ga('/functie/quaestor/pot')
await p.getByRole('button', { name: 'Nieuwe pot' }).click()
await p.getByLabel('Inleg per lid').fill('10')
await p.getByLabel('Maximaal bedrag van de sponsoring').fill('20')
await p.getByRole('checkbox', { name: /gratis mee/ }).click()
await p.getByRole('button', { name: 'Pot starten' }).click(); await T.wacht(1500)
ok(P()[0]?.[0] === 'Pot-ID', 'tabblad Potten met de kolommen van de huidige app')
ok(P()[1][5] === 'Pot' && P()[1][2] === 'Kroegentocht' && P()[1][3] === 'Evenement' && P()[1][4] === 'Kroegentocht' && P()[1][7] === 10 && P()[1][8] === 'Open', 'regel van de pot ' + JSON.stringify(P()[1]))
ok(P().some((r) => r[5] === 'Sponsoring' && r[7] === 20) && P().some((r) => r[5] === 'Gratis meedrinkers' && r[8] === 'Ja'), 'sponsoring en gratis meedrinkers')

// Lid legt in
await p.getByRole('button', { name: 'Lid legt in' }).click()
await p.getByLabel('Naam').fill('Bra'); await p.getByRole('button', { name: /^Bram/ }).click()
await p.getByRole('button', { name: 'Cash', exact: true }).click(); await T.wacht(1500)
await p.getByLabel('Naam').fill('Wout'); await p.getByRole('button', { name: 'Later betalen', exact: true }).click(); await T.wacht(1500)
let b = B().slice(-2)
ok(b[0][2] === 'Bram' && b[0][3] === 'Pot Kroegentocht' && b[0][6] === 'Cash' && b[0][7] === 10 && b[0][8] === 'Boeking', 'inleg als boeking ' + JSON.stringify(b[0].slice(2, 9)))
ok(b[1][2] === 'Wout' && b[1][6] === 'Schuldenlijst' && sheets[BK].Leden.some((r) => r[0] === 'Wout'), 'nieuw lid met later betalen')
ok(P().filter((r) => r[5] === 'Inleg').length === 2 && P().find((r) => r[5] === 'Inleg')[9] === "'" + String(b[0][0]).slice(1), 'inleg in Potten met boeking-ID')
await p.getByLabel('Naam').fill('Bram'); await p.getByRole('button', { name: 'Cash', exact: true }).click(); await T.wacht(300)
ok((await tekst()).includes('legde al in voor deze pot'), 'waarschuwing bij dubbel inleggen')
await p.getByRole('button', { name: 'Klaar' }).click()

// Aspirant
await p.getByRole('button', { name: 'Aspirant of gast' }).click()
await p.getByLabel('Naam').fill('Gast Tine'); await p.getByRole('button', { name: 'Toevoegen: drinkt gratis mee' }).click(); await T.wacht(1500)
ok(P().some((r) => r[5] === 'Gratis' && r[6] === 'Gast Tine'), 'gratis meedrinker')
await p.getByRole('button', { name: 'Klaar' }).click()

// Uitgave
await p.getByRole('button', { name: 'Uitgave (rekening betaald)' }).click()
await p.getByLabel(/^Waar/).fill('Café De Kroeg'); await p.getByLabel('Bedrag van de rekening').fill('35')
await p.getByRole('button', { name: 'Uitgave opslaan' }).click(); await T.wacht(1500)
const u = B()[B().length - 1]
ok(u[2] === 'Café De Kroeg' && u[6] === 'Cash' && u[7] === -35 && u[8] === 'Uitgave', 'uitgave als negatieve boeking ' + JSON.stringify(u.slice(2, 9)))
let t = await tekst()
ok(t.includes('Nog te besteden | € 5,00') && t.includes('Uitgegeven | € 35,00'), 'cijfers (20 inleg + 20 sponsoring − 35) ' + t.slice(0, 300))
ok(t.includes('De club legt € 15,00 bij'), 'wat kost het de club')

// Afsluiten (quaestor) met telling
await p.getByRole('button', { name: 'Pot afsluiten' }).click()
await p.getByLabel(/Hoeveel cash/).fill('0')
await p.getByRole('button', { name: 'Afsluiten', exact: true }).click(); await T.wacht(1500)
ok(P().slice(-1)[0][8] === 'Afgesloten' && P().some((r) => r[5] === 'Telling' && r[7] === 0), 'afgesloten met telling')
await p.reload(); await T.wacht(1800)
t = await tekst()
ok(t.includes('Afgesloten') && t.includes('Gast Tine') && t.includes('Café De Kroeg'), 'na herladen dezelfde pot')
await p.getByRole('button', { name: 'Pot verwijderen' }).click(); await T.wacht(1200)
ok(P().slice(-1)[0][13] === 'Ja', 'pot verwijderd')
await p.getByRole('button', { name: 'Ongedaan maken' }).click(); await T.wacht(1200)
ok(P().slice(-1)[0][13] === '', 'ongedaan maken')
await T.einde()
