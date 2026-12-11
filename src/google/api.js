import { haalToken } from './auth.js'

// ---------- beveiliging: schrijven enkel naar de testkopie ----------
// ELKE vraag aan Google die iets verandert, passeert hier. De app mag enkel schrijven naar:
//  - bestanden en mappen die ze zelf maakte voor de testkopie (lijst "toegelaten"),
//  - haar eigen instellingenbestand pr2-config.json in de verborgen app-map,
//  - een nieuwe, lege map bovenaan in je Drive (de map van een nieuwe testkopie).
// Alles anders wordt geweigerd voor het Google bereikt. De echte bestanden (lijst "verboden")
// worden altijd geweigerd, ook als ze per vergissing toch in de lijst zouden staan.
const toegelaten = new Set()
const verboden = new Set()
let cfgId = ''
export const sta = (ids) => ids.forEach((i) => i && toegelaten.add(String(i)))
export const verbied = (ids) => ids.forEach((i) => i && verboden.add(String(i)))
export const vergeetToegang = () => toegelaten.clear()
const MAP = 'application/vnd.google-apps.folder'

export function magSchrijven(url, opties = {}) {
  const m = String(opties.method || 'GET').toUpperCase()
  if (m === 'GET') return true
  const ok = (id) => !!id && toegelaten.has(id) && !verboden.has(id)
  let u
  try { u = new URL(url) } catch { return false }
  let body = {}
  try { body = typeof opties.body === 'string' && opties.body.startsWith('{') ? JSON.parse(opties.body) : {} } catch { /* geen JSON */ }
  const p = u.pathname
  let r
  if (u.hostname === 'sheets.googleapis.com') {
    r = p.match(/^\/v4\/spreadsheets\/([^/:]+)/)
    return !!r && ok(r[1])
  }
  if (u.hostname !== 'www.googleapis.com') return false
  if (p === '/drive/v3/files' && m === 'POST') {
    const ouders = body.parents || []
    return body.mimeType === MAP && (ouders.length === 0 || ouders.every(ok))
  }
  if ((r = p.match(/^\/drive\/v3\/files\/([^/]+)\/copy$/)) && m === 'POST') {
    const ouders = body.parents || []
    return ouders.length > 0 && ouders.every(ok) && !ok(r[1])
  }
  if ((r = p.match(/^\/drive\/v3\/files\/([^/]+)$/)) && m === 'PATCH') return ok(r[1])
  if (p === '/upload/drive/v3/files' && m === 'POST') {
    // enkel het eigen instellingenbestand, in de verborgen app-map
    return String(opties.body || '').includes(`{"name":"${CFG}","parents":["appDataFolder"]}`)
  }
  if ((r = p.match(/^\/upload\/drive\/v3\/files\/([^/]+)$/)) && m === 'PATCH') return !!cfgId && r[1] === cfgId
  return false
}

async function vraag(url, opties = {}) {
  if (!magSchrijven(url, opties)) throw new Error('Geweigerd: de app schrijft enkel naar je testkopie, nooit naar de echte bestanden.')
  const token = await haalToken({ stil: true })
  const r = await fetch(url, { ...opties, headers: { ...(opties.headers || {}), Authorization: 'Bearer ' + token } })
  if (!r.ok) {
    let m = ''
    try { m = (await r.json()).error.message } catch { /* geen tekst */ }
    const e = new Error(m || 'Google gaf fout ' + r.status)
    e.status = r.status
    throw e
  }
  return r.status === 204 ? {} : r.json()
}

export const gebruiker = () => vraag('https://www.googleapis.com/oauth2/v3/userinfo')

// De clubs van deze gebruiker staan in de verborgen app-map van zijn Google Drive (dezelfde als de huidige app).
export async function mijnClubs() {
  const l = await vraag('https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=' + encodeURIComponent("name='clubs.json'") + '&fields=files(id)')
  const f = (l.files || [])[0]
  if (!f) return []
  const j = await vraag(`https://www.googleapis.com/drive/v3/files/${f.id}?alt=media`)
  return Array.isArray(j.clubs) ? j.clubs.filter((c) => c && /^[\w-]{20,}$/.test(String(c.gid || ''))) : []
}

// Leest meerdere tabbladen in één keer. Ontbrekende tabbladen geven een lege lijst.
export async function leesTabs(id, tabs) {
  const meta = await vraag(`https://sheets.googleapis.com/v4/spreadsheets/${id}?fields=sheets.properties.title`)
  const bestaat = new Set((meta.sheets || []).map((s) => s.properties.title))
  const L = tabs.filter((t) => bestaat.has(t))
  const uit = Object.fromEntries(tabs.map((t) => [t, []]))
  if (!L.length) return uit
  const q = L.map((t) => 'ranges=' + encodeURIComponent(`'${t}'!A1:AZ`)).join('&')
  const r = await vraag(`https://sheets.googleapis.com/v4/spreadsheets/${id}/values:batchGet?${q}&valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=FORMATTED_STRING`)
  ;(r.valueRanges || []).forEach((v, i) => { uit[L[i]] = v.values || [] })
  return uit
}

// ---------- eigen instellingen van deze app ----------
// Bewaard in een apart bestand in de verborgen app-map. Het bestand van de huidige app (clubs.json) wordt nooit aangepast.
const CFG = 'pr2-config.json'

async function cfgBestand() {
  const l = await vraag('https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=' + encodeURIComponent(`name='${CFG}'`) + '&fields=files(id)')
  cfgId = (l.files || [])[0]?.id || ''
  return cfgId
}

export async function leesInstellingen() {
  const id = await cfgBestand()
  if (!id) return {}
  try { return await vraag(`https://www.googleapis.com/drive/v3/files/${id}?alt=media`) } catch { return {} }
}

export async function bewaarInstellingen(o) {
  const id = await cfgBestand(), body = JSON.stringify({ v: 1, ...o })
  if (id) return vraag(`https://www.googleapis.com/upload/drive/v3/files/${id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body })
  const bd = 'pr2' + Date.now()
  const mp = `--${bd}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: CFG, parents: ['appDataFolder'] })}\r\n--${bd}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${bd}--`
  return vraag('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + bd }, body: mp })
}

// ---------- testkopie ----------
// Wat de app hier maakt, komt meteen op de lijst "toegelaten".
export async function maakMap(naam, ouder) {
  const f = await vraag('https://www.googleapis.com/drive/v3/files?fields=id,webViewLink', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: naam, mimeType: MAP, ...(ouder ? { parents: [ouder] } : {}) }),
  })
  sta([f.id])
  return f
}

export async function kopieer(id, naam, map) {
  const f = await vraag(`https://www.googleapis.com/drive/v3/files/${id}/copy?fields=id`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: naam, parents: [map] }),
  })
  sta([f.id])
  return f
}

export const naarPrullenbak = (id) =>
  vraag(`https://www.googleapis.com/drive/v3/files/${id}`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ trashed: true }),
  }).catch(() => null)

// Probeert naam en bovenliggende map van een bestand of map te lezen. Mag de app het niet zien, dan null.
export const probeerInfo = (id) =>
  vraag(`https://www.googleapis.com/drive/v3/files/${id}?fields=id,name,mimeType,parents,trashed`).catch(() => null)

// Verborgen instellingen van de huidige app in een spreadsheet (enkel lezen).
export async function leesMetadata(id) {
  const r = await vraag(`https://sheets.googleapis.com/v4/spreadsheets/${id}?fields=developerMetadata(metadataKey,metadataValue)`)
  return r.developerMetadata || []
}

// Past één verborgen instelling aan (enkel in een testkopie: de beveiliging hierboven bewaakt dat).
export function zetMetadata(id, sleutel, waarde) {
  return vraag(`https://sheets.googleapis.com/v4/spreadsheets/${id}:batchUpdate`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ requests: [{ updateDeveloperMetadata: {
      dataFilters: [{ developerMetadataLookup: { metadataKey: sleutel } }],
      developerMetadata: { metadataValue: waarde }, fields: 'metadataValue',
    } }] }),
  })
}

// ---------- schrijven naar een spreadsheet ----------
// Enkel gebruikt voor de testkopie (zie schrijven.js). Alles gaat als gewone tekst (RAW):
// Sheets rekent niets uit van wat iemand typt.
const blad = (tab, a1) => encodeURIComponent(`'${String(tab).replace(/'/g, "''")}'!${a1}`)

export function kolom(i) {
  let s = ''
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s
  return s
}

export async function tabbladen(id) {
  const m = await vraag(`https://sheets.googleapis.com/v4/spreadsheets/${id}?fields=sheets.properties.title`)
  return (m.sheets || []).map((s) => s.properties.title)
}

export async function leesBlad(id, tab) {
  const r = await vraag(`https://sheets.googleapis.com/v4/spreadsheets/${id}/values/${blad(tab, 'A1:AZ')}?valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=FORMATTED_STRING`)
  return r.values || []
}

// Een stuk van een tabblad lezen, bv. 'A:A' of 'A12:AZ12'.
export async function leesBereik(id, tab, a1) {
  const r = await vraag(`https://sheets.googleapis.com/v4/spreadsheets/${id}/values/${blad(tab, a1)}?valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=FORMATTED_STRING`)
  return r.values || []
}

// cellen = [{ tab, cel: 'B7', waarde }]
export function schrijfCellen(id, cellen, invoer = 'RAW') {
  return vraag(`https://sheets.googleapis.com/v4/spreadsheets/${id}/values:batchUpdate`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      valueInputOption: invoer,
      data: cellen.map((c) => ({ range: `'${String(c.tab).replace(/'/g, "''")}'!${c.cel}`, values: [[c.waarde]] })),
    }),
  })
}

export function voegRijToe(id, tab, rij) {
  return vraag(`https://sheets.googleapis.com/v4/spreadsheets/${id}/values/${blad(tab, 'A1')}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ values: [rij] }),
  })
}

// Zet rijen onder de laatste gevulde rij, zoals de huidige app (die vond "append" onbetrouwbaar:
// rijen schoven soms een kolom op). invoer 'USER_ENTERED' laat Sheets datums en bedragen herkennen;
// de app zet zelf een ' voor tekst die met = + - @ begint, zodat er nooit een formule ontstaat.
// Meerdere wijzigingen aan een spreadsheet in één keer (Sheets batchUpdate), bv. regels in het kasboek zetten.
export function sheetVerzoeken(id, requests) {
  if (!requests.length) return Promise.resolve({})
  return vraag(`https://sheets.googleapis.com/v4/spreadsheets/${id}:batchUpdate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ requests }) })
}
// Titels, sheetId en aantal rijen van de tabbladen.
export async function tabInfo(id) {
  const m = await vraag(`https://sheets.googleapis.com/v4/spreadsheets/${id}?fields=sheets.properties(sheetId,title,hidden,gridProperties.rowCount)`)
  return (m.sheets || []).map((s) => s.properties || {})
}

export async function zetOnderaan(id, tab, rijen, invoer = 'RAW') {
  if (!rijen.length) return
  const a = await vraag(`https://sheets.googleapis.com/v4/spreadsheets/${id}/values/${blad(tab, 'A:A')}`)
  const n = (a.values || []).length
  const m = await vraag(`https://sheets.googleapis.com/v4/spreadsheets/${id}?fields=sheets.properties(sheetId,title,gridProperties.rowCount)`)
  const x = (m.sheets || []).find((s) => s.properties.title === tab)
  const rc = x?.properties?.gridProperties?.rowCount
  if (x && rc && n + rijen.length > rc) {
    await vraag(`https://sheets.googleapis.com/v4/spreadsheets/${id}:batchUpdate`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requests: [{ appendDimension: { sheetId: x.properties.sheetId, dimension: 'ROWS', length: rijen.length + 100 } }] }),
    })
  }
  const breed = Math.max(...rijen.map((r) => r.length))
  await vraag(`https://sheets.googleapis.com/v4/spreadsheets/${id}/values/${blad(tab, `A${n + 1}:${kolom(breed - 1)}${n + rijen.length}`)}?valueInputOption=${invoer}`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ values: rijen }),
  })
  return n + 1
}

export async function maakTab(id, tab, kop) {
  await vraag(`https://sheets.googleapis.com/v4/spreadsheets/${id}:batchUpdate`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ requests: [{ addSheet: { properties: { title: tab, gridProperties: { frozenRowCount: 1 } } } }] }),
  })
  await vraag(`https://sheets.googleapis.com/v4/spreadsheets/${id}/values/${blad(tab, 'A1')}?valueInputOption=RAW`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ values: [kop] }),
  })
}

// Gegevens over één bestand in Drive (bv. in welke map het staat).
export const vraagDrive = (id, velden) => vraag(`https://www.googleapis.com/drive/v3/files/${id}?fields=${encodeURIComponent(velden)}`)
