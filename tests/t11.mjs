// Quaestor: bonnetjes en facturen. Start eerst `npx vite preview --port 4173`.
import { start, BK } from './nep.mjs'
const T = await start({ pad: '#/functie/quaestor/bon' })
const { p, ok, tekst, ga, sheets } = T
await p.route(/cdn\.jsdelivr\.net/, (r) => r.abort()) // tekstherkenning niet laden in de test
const BN = () => sheets[BK].Bonnetjes || []
const BF = () => sheets[BK]['Bonnetjes-foto'] || []
const B = () => sheets[BK].Boekingen

await ga('/functie/quaestor/bon')
ok((await tekst()).includes('Bonnetje of factuur indienen'), 'pagina bonnetjes')
await p.locator('input[type=file]').nth(1).setInputFiles('/tmp/bon.png'); await T.wacht(1500)
ok((await tekst()).includes('Vul de gegevens zelf in') || (await tekst()).includes('Gelezen'), 'leest het bonnetje (of zegt dat het niet lukte)')
await p.getByRole('button', { name: 'Indienen' }).click(); await T.wacht(200)
ok((await tekst()).includes('Vul de winkel in') && (await tekst()).includes('Kies wie betaalde'), 'controle op lege velden')
await p.getByLabel('Winkel').fill('=Brouwerij De Zon')
await p.getByLabel('Bedrag voor de club').fill('42,50')
await p.getByRole('button', { name: 'Iemand anders' }).click()
await p.getByLabel('Wie schoot het voor?').fill('Fi'); await p.getByRole('button', { name: 'Fien', exact: true }).click()
await p.getByRole('combobox', { name: /^Hoofdcategorie/ }).click(); await T.wacht(600); await p.getByRole('option', { name: 'Cantus' }).click(); await T.wacht(600)
await p.getByRole('combobox', { name: /^Subcategorie/ }).click(); await T.wacht(600); await p.getByRole('option', { name: 'Kerstcantus' }).click(); await T.wacht(400)
await p.getByRole('button', { name: 'Indienen' }).click(); await T.wacht(1800)
ok(BN()[0]?.join('|') === 'ID|Datum|Winkel|Totaal|Artikelen|Omschrijving|Ingediend door|Ingediend op|Status|Boeking-ID|Voorgeschoten door|Testmodus|Subcategorie|Soort|Bestand|Map|Vervaldatum|Rekeningnummer|Mededeling|Factuurnummer|Betaald op|Bestand-ID|In kas-/bankboek|Betaald met|Totaal bonnetje (met privé)', 'tabblad Bonnetjes met de kolommen van de huidige app')
const r = BN()[1] || []
ok(r[2] === "'=Brouwerij De Zon" && r[3] === 42.5 && r[6] === 'Jonas' && r[8] === 'Nieuw' && r[10] === 'Fien' && r[12] === 'Kerstcantus' && r[13] === 'Bonnetje' && r[23] === 'Voorschot', 'rij van het bonnetje ' + JSON.stringify(r))
const id = String(r[0]).slice(1)
ok(BF()[1]?.[0] === id && String(BF()[1]?.[1]).startsWith('data:image/jpeg'), 'foto in Bonnetjes-foto')
ok((await tekst()).includes('Bonnetje ingediend'), 'melding ingediend')
ok((await tekst()).includes('Te verwerken (1)'), 'staat bij te verwerken')

// Bekijken en inboeken
await p.getByRole('button', { name: 'Bekijken' }).first().click(); await T.wacht(800)
ok(await p.getByRole('img', { name: /Bonnetje van/ }).count() === 1, 'foto bekijken')
await p.getByRole('button', { name: 'Inboeken' }).first().click(); await T.wacht(300)
await p.getByRole('button', { name: 'Inboeken', exact: true }).last().click(); await T.wacht(1800)
const u = B()[B().length - 1]
ok(u[2] === "'=Brouwerij De Zon" && u[4] === 'Cantus' && u[5] === 'Kerstcantus' && u[6] === 'Voorgeschoten' && u[7] === -42.5 && u[8] === 'Uitgave' && u[9] === "'" + id && u[13] === 'Fien', 'uitgave in Boekingen ' + JSON.stringify(u))
ok(BN()[1][8] === 'Ingeboekt' && BN()[1][9] === "'" + String(u[0]).slice(1), 'bonnetje ingeboekt met boeking-ID')
ok((await tekst()).includes('Ingeboekt als uitgave: € 42,50') && await p.getByRole('button', { name: 'Ongedaan maken' }).count() === 1, 'melding met Ongedaan maken')
await p.getByRole('button', { name: /Terug te betalen \(1\)/ }).click(); await T.wacht(300)
ok((await tekst()).includes('Fien') && (await tekst()).includes('€ 42,50'), 'Fien krijgt 42,50 terug')

// Nog niet betaald, afwijzen en ongedaan maken
await p.locator('input[type=file]').nth(1).setInputFiles('/tmp/bon.png'); await T.wacht(1000)
await p.getByLabel('Winkel').fill('Zaal Ter Heide'); await p.getByLabel('Bedrag voor de club').fill('150')
await p.getByRole('button', { name: 'Nog niet betaald' }).click()
await p.getByRole('button', { name: 'Indienen' }).click(); await T.wacht(1800)
await p.getByRole('button', { name: /^Te betalen \(1\)/ }).click(); await T.wacht(300)
ok((await tekst()).includes('Zaal Ter Heide') && (await tekst()).includes('samen € 150,00'), 'staat bij te betalen')
await p.getByRole('button', { name: 'Afwijzen' }).click(); await T.wacht(1500)
ok(BN()[2][8] === 'Afgewezen', 'afgewezen')
await p.getByRole('button', { name: 'Ongedaan maken' }).click(); await T.wacht(1500)
ok(BN()[2][8] === 'Nieuw', 'afwijzen ongedaan gemaakt')

// Na herladen staat alles er nog (gelezen uit de testkopie)
await p.reload(); await T.wacht(1800)
ok((await tekst()).includes('Te verwerken (0)') && (await tekst()).includes('Te betalen (1)') && (await tekst()).includes('Terug te betalen (1)'), 'na herladen ' + (await tekst()).slice(0, 200))
await ga('/')
ok((await tekst()).includes('Facturen te betalen') && (await tekst()).includes('Voorschotten terug te betalen'), 'wacht op jou op het startscherm')
await T.einde()

// Iemand zonder functie: Voor iedereen
const T2 = await start({ wie: 'lotte@voorbeeld.be', pad: '#/' })
await T2.p.route(/cdn\.jsdelivr\.net/, (r) => r.abort())
T2.ok((await T2.tekst()).includes('Voor iedereen') && (await T2.tekst()).includes('Bonnetje indienen'), 'Voor iedereen op het startscherm')
await T2.ga('/functie/quaestor/bon')
T2.ok((await T2.tekst()).includes('Wat ik indiende') && !(await T2.tekst()).includes('Te verwerken'), 'praesidiumlid ziet enkel wat hij indiende')
await T2.einde()
