// Quaestor: kassa tellen. Start eerst `npx vite preview --port 4173`.
import { start, BK, basis } from './nep.mjs'
const S = basis()
S[BK].Kasboek = [['Kasboek 2026-2027'], [], ['Datum', 'Omschrijving', 'IN', 'UIT', 'Saldo'], ['01/12/2026', 'Startkas', 100, '', 100]]
const T = await start({ sheets: S, pad: '#/functie/quaestor/kas' })
const { p, ok, tekst, sheets } = T
const KT = () => sheets[BK].Kassatellingen || []
await T.ga('/functie/quaestor/kas'); await T.wacht(800)
let t = await tekst()
ok(t.includes('Kasboek: € 100,00 + 1 cashbetaling in de app') && t.includes('Hoort er te zijn: € 103,00'), 'verwacht = kasboek + cash in de app ' + t.slice(0, 300))
await p.getByRole('button', { name: 'Eén meer €100', exact: true }).click()
await p.getByLabel('Aantal €2', { exact: true }).fill('1')
await p.getByRole('button', { name: 'Eén meer 1c', exact: true }).click(); await p.getByRole('button', { name: 'Eén minder 1c', exact: true }).click()
await p.getByRole('button', { name: 'Eén meer €1', exact: true }).click()
t = await tekst()
ok(t.includes('Geteld | € 103,00') && t.includes('klopt'), 'telling klopt')
await p.getByRole('button', { name: 'Telling opslaan' }).click(); await T.wacht(1500)
ok(KT()[0]?.slice(0, 8).join('|') === 'ID|Datum|Tijdstip|Door|Geteld|Verwacht (kasboek + app)|Verschil|Testmodus' && KT()[0][8] === '€500' && KT()[0][22] === '1c', 'tabblad Kassatellingen met de kolommen van de huidige app')
const r = KT()[1]
ok(r[3] === 'Jonas' && r[4] === 103 && r[5] === 103 && r[6] === 0 && r[10] === 1 && r[15] === 1 && r[16] === 1 && r[22] === '', 'rij van de telling ' + JSON.stringify(r))
await p.reload(); await T.wacht(1800)
t = await tekst()
ok(t.includes('Je vertrekt van je vorige telling') && t.includes('Geteld | € 103,00'), 'vertrekt van de vorige telling')
await p.getByRole('button', { name: 'Eén meer €10', exact: true }).click()
t = await tekst()
ok(t.includes('te veel: € 10,00') && t.includes('+1'), 'verschil en +1 bij €10')
await p.getByRole('button', { name: /Helemaal opnieuw tellen/ }).click()
ok((await tekst()).includes('Geteld | € 0,00'), 'op nul')
await p.getByRole('button', { name: 'Ongedaan maken' }).click()
ok((await tekst()).includes('Geteld | € 113,00'), 'ongedaan maken zet de telling terug')
ok((await tekst()).includes('Vorige tellingen') && (await tekst()).includes('klopt'), 'vorige tellingen')
await T.einde()
