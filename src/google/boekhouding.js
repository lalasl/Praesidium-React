import { vraagDrive, zetOnderaan, leesMetadata, tabbladen, maakTab } from './api.js'
import { datum } from './kaart.js'

// De boekhouding van de quaestor, in hetzelfde formaat als de huidige app.
// Schrijven gebeurt ENKEL in de testkopie van de boekhouding (kopie.gid).

export const METHODES = { cash: 'Cash', payconiq: 'Payconiq', overschrijving: 'Overschrijving', schuld: 'Schuldenlijst', voorschot: 'Voorgeschoten', verrekening: 'Verrekening' }
// Zo heten ze op het scherm (zelfde woorden als de huidige app).
export const METHODE_LABEL = { cash: 'Cash', payconiq: 'Payconiq', overschrijving: 'Overschrijving', schuld: 'Later betalen', voorschot: 'Voorgeschoten', verrekening: 'Verrekend met voorschot' }
const TERUG = Object.fromEntries(Object.entries(METHODES).map(([k, v]) => [v.toLowerCase(), k]))
export const OUDE_H = 'Oude schulden'
const KOP_LEDEN = ['Naam', 'Status', 'Telefoon', 'Herinnerd', 'ID (niet aanpassen)', 'Testmodus', 'Rekeningnummer', 'Echte naam']

const tekst = (v) => String(v ?? '').replace(/^'/, '').trim()
const waar = (v) => v === true || /^(ja|true|waar|x|ok|✓)$/i.test(tekst(v))
const cel = (v) => (typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v)
const nieuwId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 9))
export const sleutel = (n) => tekst(n).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ')
export const rond = (x) => Math.round(x * 100) / 100
export const vandaag = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) }
export const bedrag = (v) => {
  if (v === '' || v == null) return null
  if (typeof v === 'number') return v
  let s = String(v).replace(/[€\s ]/g, '')
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.')
  const n = parseFloat(s)
  return isFinite(n) ? n : null
}

// Kolommen opzoeken op naam: zo maakt een andere volgorde niets uit.
function kolommen(kop) {
  const K = (kop || []).map((k) => tekst(k).toLowerCase())
  return (naam, std) => { const i = K.indexOf(naam.toLowerCase()); return i >= 0 ? i : std }
}

// ---------- lezen ----------

// De verborgen instellingen van de boekhouding. Enkel wat de app nodig heeft, de rest (bv. rekeningnummer) blijft weg.
export async function leesInstellingenBoek(gid) {
  let m = {}
  try {
    const x = (await leesMetadata(gid)).find((d) => d.metadataKey === 'quaestor-club')
    if (x) m = JSON.parse(x.metadataValue) || {}
  } catch { /* geen instellingen */ }
  return {
    catTab: tekst(m['Categorietabblad']) || 'Categorieën',
    statussen: Array.isArray(m['Statussen']) ? m['Statussen'].map(tekst).filter(Boolean) : [],
    werkjaar: tekst(m['Werkjaar start']),
    verwijderd: Array.isArray(m['Verwijderd']) ? m['Verwijderd'].map(String) : [],
    afgesloten: +m['Afgesloten'] || 0,
  }
}

export function leesLeden(w, statussen) {
  const k = kolommen(w[0])
  const iN = k('Naam', 0), iS = k('Status', 1), iT = k('Telefoon', 2), iId = k('ID (niet aanpassen)', 4), iTest = k('Testmodus', 5)
  return (w || []).slice(1).filter((r) => tekst(r[iN]) && !waar(r[iTest])).map((r) => ({
    id: tekst(r[iId]) || 'rij-' + sleutel(r[iN]),
    naam: tekst(r[iN]),
    status: tekst(r[iS]) || statussen[0] || '',
    tel: tekst(r[iT]),
  })).sort((a, b) => a.naam.localeCompare(b.naam, 'nl'))
}

// Prijzen: kolom A hoofdcategorie, B subcategorie, daarna één kolom per status.
export function leesPrijzen(w) {
  const kop = w?.[0] || []
  const cols = kop.map((x, j) => [j, tekst(x)]).filter(([j, t]) => j >= 2 && t)
  return (w || []).slice(1).filter((r) => tekst(r[0])).map((r) => ({
    h: tekst(r[0]), s: tekst(r[1]),
    p: Object.fromEntries(cols.map(([j, t]) => [t.toLowerCase(), bedrag(r[j])])),
  }))
}

export function prijsVoor(prijzen, h, s, status) {
  const st = String(status || '').toLowerCase()
  const zoek = (a, b) => prijzen.find((x) => x.h.toLowerCase() === a.toLowerCase() && x.s.toLowerCase() === b.toLowerCase())
  for (const r of [s && zoek(h, s), zoek(h, '')]) if (r && r.p[st] != null) return r.p[st]
  return null
}

// Categorieën, zoals de huidige app: (1) elke subcategorie op een rij met haar hoofdcategorie ernaast,
// of (2) twee losse lijsten met eventueel kolom C "Hoort bij".
export function leesCategorieen(w) {
  let R = (w || []).filter((r) => r.some((x) => tekst(x)))
  if (R.length && /^hoofd/i.test(tekst(R[0][0]))) R = R.slice(1)
  const h = [...new Set(R.map((r) => tekst(r[0])).filter(Boolean))]
  const s = [...new Set(R.map((r) => tekst(r[1])).filter(Boolean))]
  const m = {}
  const paar = R.some((r) => tekst(r[1])) && R.every((r) => !tekst(r[1]) || tekst(r[0]))
  R.forEach((r) => {
    const x = tekst(r[1]), a = tekst(r[0]), y = tekst(r[2])
    if (!x) return
    if (paar) { if (!m[x]) m[x] = a } else if (y && h.includes(y)) m[x] = y
  })
  return { h, s, m }
}
export const subsVoor = (cats, h) => cats.s.filter((x) => !cats.m[x] || !h || cats.m[x] === h)

export function leesBoekingen(w, inst) {
  const k = kolommen(w[0])
  const I = { id: k('ID', 0), d: k('Datum', 1), n: k('Lid', 2), o: k('Omschrijving', 3), h: k('Hoofdcategorie', 4), s: k('Subcategorie', 5), m: k('Betaalwijze', 6), v: k('Bedrag', 7), t: k('Type', 8), r: k('Verwijst naar', 9), w: k('Ingevoerd door', 10), ts: k('Tijdstip', 11), rol: k('Rol', 12), adv: k('Voorgeschoten door', 13), chk: k('Gecontroleerd', 14), test: k('Testmodus', 15) }
  const weg = new Set(inst?.verwijderd || [])
  const L = []
  ;(w || []).slice(1).forEach((r) => {
    const id = tekst(r[I.id])
    if (!id || weg.has(id) || waar(r[I.test])) return
    const v = bedrag(r[I.v]), methode = TERUG[tekst(r[I.m]).toLowerCase()]
    if (v == null || !methode) return
    const d = datum(r[I.d]) || ''
    const ts = Date.parse(tekst(r[I.ts])) || Date.parse(d + 'T12:00:00') || 0
    const type = tekst(r[I.t]).toLowerCase()
    let naam = tekst(r[I.n]), oms = tekst(r[I.o])
    const uitgave = type === 'uitgave' || type === 'terugbetaling'
    L.push({ id, datum: d, naam, oms, h: tekst(r[I.h]), s: tekst(r[I.s]), methode, v, type, ref: tekst(r[I.r]), wie: tekst(r[I.w]), ts, rol: tekst(r[I.rol]), adv: tekst(r[I.adv]), chk: waar(r[I.chk]), storno: type === 'storno', uitgave })
  })
  return koppel(L)
}

// Zet bij elke boeking of ze geannuleerd is en hoeveel er van een schuld al betaald is.
export function koppel(L) {
  const uit = L.map((t) => ({ ...t, weg: false, betaald: 0 }))
  const nu = new Map(uit.map((t) => [t.id, t]))
  uit.forEach((t) => { if (t.storno) { const o = nu.get(t.ref); if (o) { o.weg = true; if (o.uitgave) t.uitgave = true } } })
  uit.forEach((t) => {
    if (t.ref && !t.storno && !t.weg) { const d = nu.get(t.ref); if (d) d.betaald = rond(d.betaald + t.v) }
  })
  return uit
}

export const rest = (t) => rond(t.v - (t.betaald || 0))
export const openSchulden = (B) => B.filter((t) => t.methode === 'schuld' && t.v > 0 && !t.weg && !t.storno && rest(t) > 0.005)

// Schulden per persoon, oudste eerst.
export function schuldenPerLid(B) {
  const M = new Map()
  openSchulden(B).forEach((t) => {
    const k = sleutel(t.naam)
    const o = M.get(k) || { naam: t.naam, schulden: [], totaal: 0 }
    o.schulden.push(t)
    o.totaal = rond(o.totaal + rest(t))
    M.set(k, o)
  })
  return [...M.values()].map((o) => ({ ...o, schulden: o.schulden.sort((a, b) => a.datum.localeCompare(b.datum) || a.ts - b.ts) }))
    .sort((a, b) => b.totaal - a.totaal || a.naam.localeCompare(b.naam, 'nl'))
}

export const typeVan = (t) => (t.storno ? 'Storno' : t.uitgave && t.ref ? 'Terugbetaling' : t.uitgave ? 'Uitgave' : t.ref ? 'Afbetaling' : 'Boeking')

// ---------- schrijven ----------

const veilig = new Set()
async function controleer(kopie) {
  const id = kopie?.gid
  if (!id || !kopie.map) throw new Error('Er is geen testkopie om naar te schrijven.')
  if (veilig.has(id)) return id
  const f = await vraagDrive(id, 'parents,trashed')
  const mappen = kopie.mappen || [kopie.map]
  if (f.trashed || !(f.parents || []).some((p) => mappen.includes(p))) throw new Error('Dit bestand is geen testkopie. De app schrijft er niet naar.')
  veilig.add(id)
  return id
}

// Precies de rij van de huidige app (zie rowOf daar).
export function rijVan(t) {
  return [
    "'" + t.id, t.datum, cel(t.naam || ''), cel(t.oms || ''), cel(t.h || ''), cel(t.s || ''), METHODES[t.methode], t.v, typeVan(t),
    t.ref ? "'" + t.ref : '', cel(t.wie || ''), "'" + new Date(t.ts).toISOString(), t.rol || 'Helper', cel(t.adv || ''), t.chk ? 'Ja' : '', '',
  ]
}

// Maakt een boeking (of afbetaling) klaar. v = { naam, oms, h, s, methode, v, ref?, datum? }
export const nieuweBoeking = (v, wie, rol) => ({
  id: nieuwId(), ts: Date.now(), datum: v.datum || vandaag(), naam: v.naam, oms: v.oms || '', h: v.h || '', s: v.s || '',
  methode: v.methode, v: rond(v.v), ref: v.ref || '', wie, rol, adv: '', chk: false, storno: false, uitgave: false,
})

// Tegenboeking: de oorspronkelijke rij blijft staan, er komt een rij met het tegengestelde bedrag bij.
export const tegenboeking = (t, wie, rol) => ({ ...t, id: nieuwId(), ts: Date.now(), datum: vandaag(), v: -t.v, storno: true, ref: t.id, wie, rol, chk: false })

export async function schrijfBoekingen(kopie, L) {
  const id = await controleer(kopie)
  await zetOnderaan(id, 'Boekingen', L.map(rijVan), 'USER_ENTERED')
}

export async function nieuwLid(kopie, lid) {
  const id = await controleer(kopie)
  await zetOnderaan(id, 'Leden', [[cel(lid.naam), cel(lid.status), '', '', lid.id, '', '', '']], 'RAW')
}

export const nieuwLidId = nieuwId
export { KOP_LEDEN }

// ---------- aanwezigheidslijsten (deurlijst) ----------
// Zelfde tabblad en kolommen als de huidige app: één regel per lijst (Lid leeg, met de notitie)
// en één regel per persoon. Bij elke lijst en elke persoon telt de regel met het laatste tijdstip.
// De app voegt bij elke wijziging een regel toe; ze wist of overschrijft nooit iets.
export const TAB_A = 'Aanwezigheid'
export const KOP_A = ['Activiteit-ID', 'Datum', 'Hoofdcategorie', 'Subcategorie', 'Lid', 'Tijdstip', 'Door', 'Notitie', 'Verwijderd', 'Testmodus']

export function leesAanwezigheid(w) {
  const M = new Map()
  const tijd = (v, d) => Date.parse(tekst(v)) || Date.parse((d || '1970-01-01') + 'T12:00:00') || 0
  ;(w || []).slice(1).forEach((r) => {
    const id = tekst(r[0])
    if (!id || waar(r[9])) return
    const d = datum(r[1]) || ''
    const ts = tijd(r[5], d)
    let a = M.get(id)
    if (!a) { a = { id, datum: d, h: tekst(r[2]), s: tekst(r[3]), door: '', notitie: '', weg: false, ts: 0, p: [] }; M.set(id, a) }
    const n = tekst(r[4])
    if (!n) {
      if (ts >= a.ts) Object.assign(a, { datum: d || a.datum, h: tekst(r[2]), s: tekst(r[3]), door: tekst(r[6]), notitie: String(r[7] ?? '').replace(/^'/, ''), weg: waar(r[8]), ts })
      return
    }
    const p = a.p.find((x) => sleutel(x.n) === sleutel(n))
    if (!p) a.p.push({ n, ts, door: tekst(r[6]), weg: waar(r[8]) })
    else if (ts >= p.ts) Object.assign(p, { n, ts, door: tekst(r[6]), weg: waar(r[8]) })
  })
  return [...M.values()]
}

const dagErbij = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10)

// Wie staat op de lijst en heeft die al betaald? Zoals de huidige app: met subcategorie telt een boeking
// tot 14 dagen voor of na de activiteit (vooraf of later overgeschreven), zonder enkel dezelfde dag en de dag erna.
export function aanwezigen(a, B) {
  const lo = a.s ? dagErbij(a.datum, -14) : a.datum, hi = dagErbij(a.datum, a.s ? 14 : 1)
  const T = B.filter((t) => !t.weg && !t.storno && !t.uitgave && !t.ref && t.v > 0 && t.h === a.h && (!a.s || t.s === a.s) && t.datum >= lo && t.datum <= hi)
  const M = new Map()
  a.p.filter((p) => !p.weg).forEach((p) => M.set(sleutel(p.n), { n: p.n, lijst: true, tx: [] }))
  T.forEach((t) => { const k = sleutel(t.naam); const o = M.get(k) || { n: t.naam, lijst: false, tx: [] }; o.tx.push(t); M.set(k, o) })
  const P = [...M.values()].map((o) => {
    const betaald = o.tx.filter((t) => t.methode !== 'schuld'), schuld = o.tx.filter((t) => t.methode === 'schuld')
    return { ...o, v: rond(o.tx.reduce((s, t) => s + t.v, 0)), st: betaald.length ? 'ok' : schuld.length ? 'schuld' : 'open', m: [...new Set(betaald.map((t) => METHODE_LABEL[t.methode]))].join(', ') }
  })
  const ord = { open: 0, schuld: 1, ok: 2 }
  return P.sort((x, y) => ord[x.st] - ord[y.st] || x.n.localeCompare(y.n, 'nl'))
}
export const lijstNaam = (a) => a.s || a.h || 'Activiteit'

const iso = (ts) => "'" + new Date(ts || Date.now()).toISOString()
export const lijstRij = (a) => ["'" + a.id, a.datum, cel(a.h || ''), cel(a.s || ''), '', iso(a.ts), cel(a.door || ''), cel(a.notitie || ''), a.weg ? 'Ja' : '', '']
export const persoonRij = (a, p) => ["'" + a.id, a.datum, cel(a.h || ''), cel(a.s || ''), cel(p.n), iso(p.ts), cel(p.door || ''), '', p.weg ? 'Ja' : '', '']
export const nieuwLijstId = nieuwId

// Zorgt dat een tabblad bestaat in de testkopie (met de kolomnamen van de huidige app).
const tabOk = new Set()
async function zorgTab(id, tab, kop) {
  if (tabOk.has(id + '|' + tab)) return
  if (!(await tabbladen(id)).includes(tab)) await maakTab(id, tab, kop)
  tabOk.add(id + '|' + tab)
}

export async function schrijfAanwezigheid(kopie, rijen) {
  const id = await controleer(kopie)
  await zorgTab(id, TAB_A, KOP_A)
  await zetOnderaan(id, TAB_A, rijen, 'USER_ENTERED')
}
