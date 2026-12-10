import { haalToken } from './auth.js'

async function vraag(url, opties = {}) {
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
  return (l.files || [])[0]?.id || ''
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
export const maakMap = (naam) =>
  vraag('https://www.googleapis.com/drive/v3/files?fields=id,webViewLink', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: naam, mimeType: 'application/vnd.google-apps.folder' }),
  })

export const kopieer = (id, naam, map) =>
  vraag(`https://www.googleapis.com/drive/v3/files/${id}/copy?fields=id`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: naam, ...(map ? { parents: [map] } : {}) }),
  })

export const naarPrullenbak = (id) =>
  vraag(`https://www.googleapis.com/drive/v3/files/${id}`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ trashed: true }),
  }).catch(() => null)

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

// cellen = [{ tab, cel: 'B7', waarde }]
export function schrijfCellen(id, cellen) {
  return vraag(`https://sheets.googleapis.com/v4/spreadsheets/${id}/values:batchUpdate`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      valueInputOption: 'RAW',
      data: cellen.map((c) => ({ range: `'${String(c.tab).replace(/'/g, "''")}'!${c.cel}`, values: [[c.waarde]] })),
    }),
  })
}

export function voegRijToe(id, tab, rij) {
  return vraag(`https://sheets.googleapis.com/v4/spreadsheets/${id}/values/${blad(tab, 'A1')}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ values: [rij] }),
  })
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
