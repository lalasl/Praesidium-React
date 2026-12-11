// Quaestor: verslag (enkel lezen). Start eerst `npx vite preview --port 4173`.
import { start, BK, basis } from './nep.mjs'
const S = basis()
S[BK].Boekingen.push(["'u1", '02/12/2026', 'Colruyt', 'Drank', 'Cantus', 'Kerstcantus', 'Cash', -20, 'Uitgave', '', 'Jonas', "'2026-12-02T20:00:00.000Z", 'Quaestor', '', '', '', false])
const T = await start({ sheets: S, pad: '#/functie/quaestor/rap' })
const { p, ok, tekst } = T
await T.ga('/functie/quaestor/rap'); await T.wacht(1200)
let t = await tekst()
ok(t.includes('financieel verslag') && t.includes('Alleen wat via de app geboekt is'), 'zonder kasboek: uit de app ' + t.slice(0, 200))
ok(t.includes('Ontvangen | € 3,00') && t.includes('Uitgegeven | € 20,00') && t.includes('Netto | € -17,00'), 'kerncijfers uit de app')
ok(t.includes('Cantus') && t.includes('Kerstcantus') && t.includes('nog te ontvangen € 5,00'), 'per activiteit met nog te ontvangen')
ok(t.includes('1 lid heeft nog een schuld') && t.includes('Fien'), 'openstaande schulden')
const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'CSV downloaden' }).click()])
ok(/verslag .*\.csv$/.test(dl.suggestedFilename()), 'CSV downloaden ' + dl.suggestedFilename())
await T.einde()

// Met een kas- en bankboek
const S2 = basis()
S2[BK].Kasboek = [['Datum', 'Omschrijving', 'Hoofdcategorie', 'Subcategorie', 'IN', 'UIT', 'Saldo'], ['01/09/2026', 'Startkas', '', '', 100, '', 100], ['02/12/2026', 'Drank', 'Cantus', 'Kerstcantus', '', 20, 80], ['03/12/2026', 'Inkom', 'Cantus', 'Kerstcantus', 50, '', 130]]
S2[BK].Bankboek = [['Datum', 'Omschrijving', 'IN', 'UIT', 'Hoofdcategorie'], ['01/09/2026', 'Beginsaldo', 500, '', ''], ['05/12/2026', 'Lidgeld Bram', 20, '', 'Lidgeld']]
const T2 = await start({ sheets: S2, pad: '#/functie/quaestor/rap' })
await T2.ga('/functie/quaestor/rap'); await T2.wacht(1500)
await T2.p.getByLabel('Van').fill('01/10/2026'); await T2.p.getByLabel('Van').press('Enter'); await T2.wacht(500)
t = (await T2.tekst()).replace(/\t/g, ' | ')
T2.ok(t.includes('Bron: Kasboek en Bankboek'), 'bron kas- en bankboek')
T2.ok(t.includes('Saldo begin | € 100,00 | € 500,00 | € 600,00') && t.includes('Saldo einde | € 130,00 | € 520,00 | € 650,00'), 'kerncijfers per boek')
await T2.einde()
