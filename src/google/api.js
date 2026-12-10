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
