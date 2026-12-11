// Quaestor: naar kas- en bankboek. Start eerst `npx vite preview --port 4173`.
import { start, BK, basis, DAG } from './nep.mjs'
const S = basis()
const nu = DAG(0)
S[BK].Boekingen.push(["'p1", nu, 'Fien', 'Afbetaling: Cantus', 'Cantus', 'Introcantus', 'Payconiq', 5, 'Afbetaling', "'s1", 'Jonas', "'" + nu + 'T20:00:00.000Z', 'Quaestor', '', '', '', false])
S[BK].Boekingen.push(["'u1", '02/12/2026', 'Colruyt', 'Drank', 'Cantus', 'Kerstcantus', 'Cash', -20, 'Uitgave', '', 'Jonas', "'2026-12-02T20:00:00.000Z", 'Quaestor', '', '', '', false])
S[BK].Kasboek = [['Kasboek'], ['Datum', 'Omschrijving', 'Hoofdcategorie', 'Subcategorie', 'IN', 'UIT', 'Saldo', 'Nagekeken'], ['01/12/2026', 'Startkas', '', '', 100, '', 100, true], ['02/12/2026', 'Drank Colruyt', 'Cantus', '', '', 20, 80, true]]
S[BK].Bankboek = [['Datum', 'Omschrijving', 'IN', 'UIT'], ['01/12/2026', 'Beginsaldo', 500, '']]
const T = await start({ sheets: S, pad: '#/functie/quaestor/kb' })
const { p, ok, tekst, sheets } = T
await T.ga('/functie/quaestor/kb'); await T.wacht(1200)
let t = await tekst()
ok(t.includes('2 betalingen nog niet in je boeken'), 'twee betalingen nog niet in de boeken (Bram cash en Fien Payconiq) ' + t.slice(0, 500))
ok(t.includes('1 betaling uit de app staat al in je boeken'), 'uitgave Colruyt herkend in het kasboek (zelfde bedrag en datum)')
ok(t.includes('Bram betaalde € 3,00 cash') && t.includes('„Betaling Kerstcantus Bram”') && t.includes('„Afbetaling schuld Fien: Cantus”'), 'teksten zoals de huidige app')
await p.getByRole('button', { name: 'Overnemen' }).click()
ok((await tekst()).includes('Vink eerst de betalingen aan'), 'eerst aanvinken')
await p.getByRole('button', { name: 'Alles aanvinken' }).click()
await p.getByRole('button', { name: 'Overnemen (2)' }).click(); await T.wacht(500)
ok((await tekst()).includes('1 naar het kasboek, 1 naar het bankboek'), 'melding overgenomen')
await p.getByRole('button', { name: 'Ongedaan maken' }).click(); await T.wacht(7000)
ok(sheets[BK].Kasboek.length === 4 && sheets[BK].Bankboek.length === 2, 'ongedaan maken: niets geschreven')
ok((await tekst()).includes('2 betalingen nog niet in je boeken'), 'weer in de lijst')
await p.getByRole('button', { name: 'Alles aanvinken' }).click()
await p.getByRole('button', { name: 'Overnemen (2)' }).click(); await T.wacht(8500)
const k = sheets[BK].Kasboek[4] || [], b = sheets[BK].Bankboek[2] || []
ok(typeof k[0] === 'number' && k[1] === 'Betaling Kerstcantus Bram' && k[2] === 'Cantus' && k[3] === 'Kerstcantus' && k[4] === 3 && k[7] === true, 'regel in het kasboek onder de laatste regel ' + JSON.stringify(k))
ok(b[1] === 'Afbetaling schuld Fien: Cantus' && b[2] === 5, 'regel in het bankboek ' + JSON.stringify(b))
ok((sheets[BK].__notes || []).filter((n) => /Uit de Quaestor-app \(ID (b1|p1)\)/.test(n[2])).length === 2, 'notitie met het ID')
const Bo = sheets[BK].Boekingen
ok(Bo.find((r) => r[0] === "'b1")[16] === true && Bo.find((r) => r[0] === "'p1")[16] === true && Bo.find((r) => r[0] === "'s1")[16] === false, 'In kas-/bankboek aangevinkt bij de boekingen')
await p.reload(); await T.wacht(2000)
t = await tekst()
ok(t.includes('Alles staat in je kas- en bankboek') && t.includes('Al overgenomen'), 'na herladen alles in orde')
await T.einde()
