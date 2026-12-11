// Quaestor: boeking aanpassen en wijzigingen. Start eerst `npx vite preview --port 4173`.
import { start, BK } from './nep.mjs'
const T = await start({ pad: '#/functie/quaestor/bd' })
const { p, ok, tekst, sheets } = T
const B = () => sheets[BK].Boekingen
const W = () => sheets[BK].Wijzigingen || []
await T.ga('/functie/quaestor/bd'); await T.wacht(800)
await p.getByRole('link', { name: /Pas Bram/ }).click(); await T.wacht(600)
ok((await tekst()).includes('Boeking aanpassen') && (await tekst()).includes('Geboekt door Ruben'), 'eigen pagina om aan te passen')
await p.getByLabel(/^Bedrag/).fill('4')
await p.getByRole('button', { name: 'Payconiq', exact: true }).click()
await p.getByLabel(/^Omschrijving/).fill('=drank')
await p.getByRole('button', { name: 'Opslaan' }).click(); await T.wacht(1800)
const r = B().find((x) => x[0] === "'b1")
ok(r[6] === 'Payconiq' && r[7] === 4 && r[3] === "'=drank" && r[2] === 'Bram', 'boeking aangepast in de testkopie ' + JSON.stringify(r))
ok(W()[0]?.join('|') === 'Tijdstip|Door|Soort|Wat|Veld|Oud|Nieuw|ID', 'tabblad Wijzigingen met de kolommen van de huidige app')
const w = W().slice(1).map((x) => x.map((y) => String(y).replace(/\u00a0|\u202f/g, ' ')))
ok(w.length === 3 && w.some((x) => x[4] === 'Bedrag' && x[5] === '€ 3,00' && x[6] === '€ 4,00') && w.some((x) => x[4] === 'Betaalwijze' && x[5] === 'Cash' && x[6] === 'Payconiq') && w.every((x) => x[1] === 'Jonas (quaestor)' && x[2] === 'Boekingen' && x[7] === "'b1"), 'een regel per veld ' + JSON.stringify(w))
ok((await tekst()).includes('Boeking aangepast (omschrijving, bedrag, betaalwijze)'), 'melding')
await p.getByRole('button', { name: 'Ongedaan maken' }).click(); await T.wacht(1800)
const r2 = B().find((x) => x[0] === "'b1")
ok(r2[6] === 'Cash' && r2[7] === 3 && r2[3] === '', 'ongedaan maken zet alles terug ' + JSON.stringify(r2))
await T.ga('/functie/quaestor/wijz'); await T.wacht(600)
const t = await tekst()
ok(t.includes('Bedrag: | € 3,00 | → | € 4,00') || (t.includes('Bedrag:') && t.includes('€ 4,00')), 'wijzigingen zichtbaar ' + t.slice(0, 300))
ok(t.includes('door Jonas (quaestor)') && !t.includes('Lid: Bram → Bram'), 'door wie, en geen lege wijzigingen bij ongedaan maken')
await T.einde()
