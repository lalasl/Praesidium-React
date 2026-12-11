// Gedeelde nagebootste Google voor de nieuwe tests (verzonnen namen, niets gaat naar het internet).
// Gebruik: const T = await start(); ... T.ok(voorwaarde, 'wat'); await T.einde()
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'

export const PG = 'PGTEST1234567890abcdefgh', BK = 'BKTEST1234567890abcdefgh', MAP = 'MAPTEST'
export const ECHT = 'ECHTEBOEKHOUDING1234567890' // staat nooit in de testkopie: hier mag nooit naar geschreven worden
export const U = 'http://localhost:4173/Praesidium-React/'

const dag = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) }
export const DAG = dag

export function basis() {
  const nu = dag(0)
  return {
    [BK]: {
      Gebruikers: [['Gebruikersnaam', 'Rol', 'Status', 'E-mail'], ['Jonas', 'q', 'actief', 'jonas@voorbeeld.be'], ['Lotte', 'p', 'actief', 'lotte@voorbeeld.be'], ['Ruben', 'h', 'actief', 'ruben@voorbeeld.be']],
      Leden: [['Naam', 'Status', 'Telefoon', 'Herinnerd', 'ID (niet aanpassen)', 'Testmodus', 'Rekeningnummer', 'Echte naam'], ['Bram', 'Schacht', '', '', 'm1', '', '', ''], ['Fien', 'Actief Student', '0470 11 22 33', '', 'm2', '', '', ''], ['Kobe', 'Oud Student', '', '', 'm3', '', '', '']],
      Prijzen: [['Hoofdcategorie', 'Subcategorie', 'Oud Student', 'Actief Student', 'Schacht'], ['Cantus', '', 5, 5, 2], ['Cantus', 'Kerstcantus', 8, 7, 3]],
      Categorieën: [['Hoofdcategorie', 'Subcategorie', 'Uitleg'], ['Cantus', 'Kerstcantus', 'iets'], ['Cantus', 'Introcantus'], ['Lidgeld', ''], ['Evenement', 'Kroegentocht']],
      Boekingen: [['ID', 'Datum', 'Lid', 'Omschrijving', 'Hoofdcategorie', 'Subcategorie', 'Betaalwijze', 'Bedrag', 'Type', 'Verwijst naar', 'Ingevoerd door', 'Tijdstip', 'Rol', 'Voorgeschoten door', 'Gecontroleerd', 'Testmodus', 'In kas-/bankboek'],
        ["'s1", '01/11/2026', 'Fien', '', 'Cantus', 'Introcantus', 'Schuldenlijst', 5, 'Boeking', '', 'Lotte', "'2026-11-01T20:00:00.000Z", 'Quaestor', '', '', '', false],
        ["'b1", nu, 'Bram', '', 'Cantus', 'Kerstcantus', 'Cash', 3, 'Boeking', '', 'Ruben', "'" + nu + 'T19:00:00.000Z', 'Helper', '', '', '', false]],
    },
    [PG]: {
      Taken: [['Taak-ID', 'Activiteit-ID', 'Activiteit', 'Taak', 'Wie', 'Deadline', 'Klaar', 'Klaar op', 'Notitie', 'Door', 'Tijdstip', 'Verwijderd', 'Testmodus', 'Onderdeel', 'Bron', 'Klaar door', 'Voorstel']],
      Activiteiten: [['Activiteit-ID', 'Agenda-ID', 'Datum', 'Titel', 'Plaats', 'Notitie', 'Door', 'Tijdstip', 'Verwijderd', 'Uur', 'Tot en met']],
      Onderdelen: [['Sleutel', 'Functie', 'Verantwoordelijke', 'Helpers', 'Praesidium', 'Actief'], ['praeses', 'Praeses', 'Lotte', '', 'K', 'ja'], ['quaestor', 'Quaestor', 'Jonas', 'Ruben', 'K', 'ja']],
      Liederen: [['Lied-ID']],
    },
  }
}

const L = (t) => t.replace(/^'|'$/g, '').replace(/''/g, "'")
function cellRef(a) { const m = a.match(/^([A-Z]+)(\d+)$/); let c = 0; for (const ch of m[1]) c = c * 26 + ch.charCodeAt(0) - 64; return [c - 1, +m[2] - 1] }
function parseRange(r) { const i = r.lastIndexOf('!'); return [L(r.slice(0, i)), r.slice(i + 1)] }

export async function start({ sheets = basis(), wie = 'jonas@voorbeeld.be', pad = '#/functie/quaestor' } = {}) {
  const log = [], schrijf = []
  let fouten = 0, goed = 0
  const b = await chromium.launch()
  const p = await b.newPage({ viewport: { width: 390, height: 844 } })
  p.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text()) })
  p.on('pageerror', (e) => { fouten++; console.log('FAIL paginafout', e.message) })
  await p.route('https://accounts.google.com/**', (r) => r.fulfill({ body: '' }))
  await p.route(/googleapis\.com/, async (r) => {
    const u = new URL(r.request().url()), m = r.request().method(), body = r.request().postData()
    const J = (o) => r.fulfill({ contentType: 'application/json', body: JSON.stringify(o) })
    if (m !== 'GET') schrijf.push([m, u.pathname])
    if (u.pathname.includes('userinfo')) return J({ email: wie })
    if (u.pathname === '/drive/v3/files' && u.searchParams.get('spaces')) { const q = u.searchParams.get('q'); return J({ files: q.includes('pr2-config') ? [{ id: 'CFG' }] : [] }) }
    if (u.pathname === '/drive/v3/files/CFG') return J({ v: 1, kopie: { bron: ECHT, naam: 'Testclub', gid: BK, pgid: PG, map: MAP } })
    if (u.pathname === `/drive/v3/files/${BK}` || u.pathname === `/drive/v3/files/${PG}`) return J({ parents: [MAP], trashed: false })
    const mm = u.pathname.match(/\/v4\/spreadsheets\/([^/:]+)(.*)$/)
    if (!mm || !sheets[mm[1]]) { console.log('ONBEKEND', m, u.href); return r.fulfill({ status: 404, body: '{}' }) }
    const S = sheets[mm[1]], rest = decodeURIComponent(mm[2])
    if (rest === '' && m === 'GET') {
      if (u.searchParams.get('fields')?.includes('developerMetadata')) return J({ developerMetadata: [] })
      return J({ sheets: Object.keys(S).filter((t) => t !== '__notes').map((t, i) => ({ properties: { title: t, sheetId: i, gridProperties: { rowCount: 1000 } } })) })
    }
    if (rest === ':batchUpdate') {
      const q = JSON.parse(body), titels = Object.keys(S)
      q.requests.forEach((x) => {
        if (x.addSheet) S[x.addSheet.properties.title] = []
        if (x.updateCells?.start) { const st = x.updateCells.start, T = S[titels[st.sheetId]], v = x.updateCells.rows[0].values[0]; while (T.length <= st.rowIndex) T.push([]); while (T[st.rowIndex].length <= st.columnIndex) T[st.rowIndex].push(''); const u = v.userEnteredValue || {}; T[st.rowIndex][st.columnIndex] = u.numberValue ?? u.stringValue ?? u.boolValue ?? ''; if (v.note) (S.__notes ||= []).push([titels[st.sheetId], st.rowIndex, v.note]) }
      })
      log.push(['batch', mm[1], q.requests.map((x) => Object.keys(x)[0])]); return J({ replies: [] })
    }
    if (rest === '/values:batchGet') return J({ valueRanges: u.searchParams.getAll('ranges').map((x) => ({ values: S[parseRange(x)[0]] })) })
    if (rest === '/values:batchUpdate') { const q = JSON.parse(body); log.push(['update', mm[1], q.data.map((d) => d.range)]); q.data.forEach((d) => { const [t, a] = parseRange(d.range); const [c, rr] = cellRef(a); const T = S[t]; while (T.length <= rr) T.push([]); while (T[rr].length <= c) T[rr].push(''); T[rr][c] = d.values[0][0] }); return J({}) }
    if (rest.startsWith('/values/') && rest.endsWith(':append')) { const [t] = parseRange(rest.slice(8, -7)); const q = JSON.parse(body); S[t].push(q.values[0]); log.push(['append', mm[1], t]); return J({}) }
    if (rest.startsWith('/values/') && m === 'PUT') { const [t, a] = parseRange(rest.slice(8)); const v = JSON.parse(body).values; const r0 = +(a.match(/^[A-Z]+(\d+)/) || [0, 1])[1] - 1; log.push(['put', mm[1], t, a, u.searchParams.get('valueInputOption')]); v.forEach((x, i) => { S[t][r0 + i] = x }); return J({}) }
    if (rest.startsWith('/values/')) { const [t, a] = parseRange(rest.slice(8)); const rr = a.match(/^[A-Z]+(\d+):[A-Z]+(\d*)$/); return J({ values: rr ? (S[t] || []).slice(+rr[1] - 1, rr[2] ? +rr[2] : undefined) : (S[t] || []) }) }
    console.log('ONBEKEND', m, u.href); return r.fulfill({ status: 404, body: '{}' })
  })
  await p.goto(U)
  await p.evaluate(() => sessionStorage.setItem('pr2:tok', JSON.stringify({ token: 'x', exp: Date.now() + 3e6 })))
  await p.goto(U + pad); await p.reload()
  await p.waitForTimeout(1800)
  const ok = (v, wat) => { if (v) { goed++; console.log('ok  ', wat) } else { fouten++; console.log('FAIL', wat) } }
  const tekst = async () => (await p.locator('main').innerText()).replace(/\u00a0|\u202f/g, ' ').replace(/\n+/g, ' | ')
  const ga = async (pad2) => { await p.goto(U + '#' + pad2); await p.waitForTimeout(700) }
  const einde = async () => {
    // Beveiliging: er is enkel naar de testkopie (en het eigen instellingenbestand) geschreven.
    const buiten = schrijf.filter(([, pad2]) => !pad2.includes(BK) && !pad2.includes(PG) && !pad2.includes('CFG'))
    ok(!buiten.length, 'geen schrijfacties buiten de testkopie ' + JSON.stringify(buiten))
    ok(!schrijf.some(([, pad2]) => pad2.includes(ECHT)), 'nooit geschreven naar de echte boekhouding')
    ok(!(await p.getByText(/niet bewaard/).count()), 'geen foutmelding "niet bewaard"')
    await b.close()
    console.log(`${goed}/${goed + fouten} goed`)
    if (fouten) process.exitCode = 1
  }
  return { p, b, log, schrijf, sheets, ok, tekst, ga, einde, wacht: (ms) => p.waitForTimeout(ms) }
}
