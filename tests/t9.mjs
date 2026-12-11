// Quaestor: leden en schulden, herinneringen, gecontroleerd, gegevens. Start eerst `npx vite preview --port 4173`.
import { start, BK } from './nep.mjs'
const T = await start()
const { p, ok, tekst, ga, sheets } = T
const Ld = () => sheets[BK].Leden
const fien = () => Ld().find((r) => r[0] === 'Fien')
const B = () => sheets[BK].Boekingen
const nu = new Date().toLocaleDateString('nl-BE', { day: '2-digit', month: '2-digit', year: 'numeric' })

await ga('/functie/quaestor/sd')
let t = await tekst()
ok(t.includes('Totaal openstaand | € 5,00') && t.includes('Fien'), 'schuldenlijst ' + t.slice(0, 200))
ok(t.includes('Herinneringen sturen (1)'), 'één herinnering te sturen (Fien heeft een gsm-nummer)')
await p.getByLabel('Zoek een lid').fill('kob'); await T.wacht(300)
ok((await tekst()).includes('Kobe') && (await tekst()).includes('geen schuld'), 'zoeken vindt ook leden zonder schuld')
await p.getByLabel('Zoek een lid').fill('')

await p.getByRole('button', { name: /Herinneringen sturen/ }).click(); await T.wacht(600)
t = await tekst()
ok(t.includes('Herinnering 1 van 1') && t.includes('Waarde Fien') && t.includes('Introcantus'), 'herinnering met bericht')
const wa = await p.getByRole('link', { name: 'WhatsApp' }).getAttribute('href')
ok(wa.startsWith('https://wa.me/32470112233?text='), 'WhatsApp-link naar het gsm-nummer')
await p.context().route('https://wa.me/**', (r) => r.fulfill({ body: 'wa' }))
const [pop] = await Promise.all([p.waitForEvent('popup'), p.getByRole('link', { name: 'WhatsApp' }).click()])
await pop.close(); await T.wacht(1500)
ok(fien()[3] === `${nu} (1x, € 5,00)`, 'kolom Herinnerd zoals de huidige app: ' + fien()[3])
await p.getByRole('button', { name: 'Opgenomen', exact: true }).click(); await T.wacht(1500)
ok(fien()[3] === `${nu} (2x, gebeld, € 5,00, opgenomen), eerder: ${nu} (€ 5,00)`, 'telefoontje genoteerd: ' + fien()[3])
await p.getByRole('button', { name: /Weghalen: telefoontje/ }).click(); await T.wacht(1500)
ok(fien()[3] === `${nu} (1x, € 5,00)`, 'telefoontje weggehaald: ' + fien()[3])
await p.getByRole('button', { name: 'Ongedaan maken' }).first().click(); await T.wacht(1500)
ok(fien()[3].startsWith(`${nu} (2x, gebeld`), 'ongedaan maken: terug: ' + fien()[3])
await p.getByRole('button', { name: 'Ja', exact: true }).click(); await T.wacht(1500)
ok(/eerder: .*\(€ 5,00, reactie\)/.test(fien()[3]), 'gereageerd: ' + fien()[3])

// Gecontroleerd
await p.getByRole('checkbox', { name: /Gecontroleerd/ }).click(); await T.wacht(1500)
const s1 = B().find((r) => r[0] === "'s1")
ok(s1[14] === 'Ja', 'gecontroleerd in kolom O')

// Eén schuld deels betalen
await p.getByRole('button', { name: 'Betaald', exact: true }).click(); await T.wacht(300)
await p.getByLabel('Bedrag in euro').fill('2'); await p.getByRole('button', { name: 'Betaling opslaan' }).click(); await T.wacht(1500)
const af = B()[B().length - 1]
ok(af[2] === 'Fien' && af[7] === 2 && af[8] === 'Afbetaling' && af[9] === "'s1", 'afbetaling op die schuld ' + JSON.stringify(af.slice(2, 10)))
t = await tekst()
ok(t.includes('Nog te betalen | € 3,00') && t.includes('(deels betaald)'), 'nog € 3,00 open')

// Gegevens
await p.getByLabel(/^Echte naam/).fill('Fien Claes')
await p.getByRole('combobox', { name: /^Status/ }).focus(); await p.keyboard.type('Oud'); await T.wacht(300)
await p.getByRole('button', { name: 'Gegevens opslaan' }).click(); await T.wacht(1500)
ok(fien()[1] === 'Oud Student' && fien()[7] === 'Fien Claes' && fien()[2] === '0470 11 22 33', 'status en echte naam aangepast, gsm ongewijzigd ' + JSON.stringify(fien()))
ok((await tekst()).includes('Moet afbetalen'), 'oud-student met schuld: moet afbetalen')
await p.locator('section').filter({ hasText: 'Gegevens opslaan' }).getByRole('button', { name: 'Ongedaan maken' }).click(); await T.wacht(1500)
ok(fien()[1] === 'Actief Student' && fien()[7] === '', 'gegevens ongedaan gemaakt ' + JSON.stringify(fien()))

// Herladen leest alles terug
await p.reload(); await T.wacht(1800)
t = await tekst()
ok(t.includes('Contact met Fien (2×)') && t.includes('Bericht gestuurd'), 'na herladen: contactgeschiedenis ' + t.slice(0, 120))
await T.einde()
