import { vraagDrive, zetOnderaan, leesMetadata, tabbladen, maakTab, leesBlad, leesBereik, schrijfCellen, kolom, sheetVerzoeken, tabInfo } from './api.js'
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
    // Schuldlimiet per status (0 = moet afbetalen) en de teksten voor herinneringen, zoals de huidige app ze bewaart.
    lim: m['Schuldlimieten'] && typeof m['Schuldlimieten'] === 'object' ? m['Schuldlimieten'] : {},
    rmd: m['Herinnering'] && typeof m['Herinnering'] === 'object' ? m['Herinnering'] : {},
  }
}

export function leesLeden(w, statussen) {
  const k = kolommen(w[0])
  const iN = k('Naam', 0), iS = k('Status', 1), iT = k('Telefoon', 2), iH = k('Herinnerd', 3), iId = k('ID (niet aanpassen)', 4), iTest = k('Testmodus', 5), iRn = k('Echte naam', 7)
  // Het rekeningnummer (kolom G) wordt bewust niet ingelezen.
  return (w || []).slice(1).filter((r) => tekst(r[iN]) && !waar(r[iTest])).map((r) => ({
    id: tekst(r[iId]) || 'rij-' + sleutel(r[iN]),
    naam: tekst(r[iN]),
    status: tekst(r[iS]) || statussen[0] || '',
    tel: tekst(r[iT]),
    rem: leesHerinnerd(r[iH]),
    rn: tekst(r[iRn]).replace(/\s+/g, ' ').slice(0, 80),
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
  const I = { id: k('ID', 0), d: k('Datum', 1), n: k('Lid', 2), o: k('Omschrijving', 3), h: k('Hoofdcategorie', 4), s: k('Subcategorie', 5), m: k('Betaalwijze', 6), v: k('Bedrag', 7), t: k('Type', 8), r: k('Verwijst naar', 9), w: k('Ingevoerd door', 10), ts: k('Tijdstip', 11), rol: k('Rol', 12), adv: k('Voorgeschoten door', 13), chk: k('Gecontroleerd', 14), test: k('Testmodus', 15), inb: k('In kas-/bankboek', 16) }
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
    // Bij een uitgave verwijst de kolom naar het bonnetje, anders naar de boeking (afbetaling, storno).
    const ver = tekst(r[I.r]), bon = type === 'uitgave' ? ver : ''
    L.push({ id, datum: d, naam, oms, h: tekst(r[I.h]), s: tekst(r[I.s]), methode, v, type, ref: bon ? '' : ver, bon, wie: tekst(r[I.w]), ts, rol: tekst(r[I.rol]), adv: tekst(r[I.adv]), chk: waar(r[I.chk]), inb: waar(r[I.inb]), storno: type === 'storno', uitgave })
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
    t.ref ? "'" + t.ref : t.bon ? "'" + t.bon : '', cel(t.wie || ''), "'" + new Date(t.ts).toISOString(), t.rol || 'Helper', cel(t.adv || ''), t.chk ? 'Ja' : '', '',
  ]
}

// Maakt een boeking (of afbetaling) klaar. v = { naam, oms, h, s, methode, v, ref?, datum? }
export const nieuweBoeking = (v, wie, rol) => ({
  id: nieuwId(), ts: Date.now(), datum: v.datum || vandaag(), naam: v.naam, oms: v.oms || '', h: v.h || '', s: v.s || '',
  methode: v.methode, v: rond(v.v), ref: v.ref || '', bon: v.bon || '', wie, rol, adv: v.adv || '', chk: false, storno: false, uitgave: !!v.uitgave,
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

// ---------- leden: schuldlimiet, herinneringen en gegevens ----------

// Limiet voor een status, zoals de huidige app: ingesteld per status, anders 0 (moet afbetalen) voor oud-leden.
export function limietVoor(lim, st) {
  const k = Object.keys(lim || {}).find((x) => sleutel(x) === sleutel(st))
  if (k != null && lim[k] !== '' && lim[k] != null) return +lim[k]
  return /oud/i.test(st || '') ? 0 : null
}
export function waarschuwing(lim, st, tot) {
  const l = limietVoor(lim, st)
  return l === 0 && tot > 0 ? 'Moet afbetalen' : l > 0 && tot > l ? 'Boven limiet ' + new Intl.NumberFormat('nl-BE', { style: 'currency', currency: 'EUR' }).format(l) : ''
}

// Kolom Herinnerd, zelfde tekst als de huidige app: "11/12/2026 (3x, € 12,00, reactie), eerder: 01/12/2026 (gebeld, opgenomen)".
export function leesHerinnerd(v) {
  const S0 = String(v ?? ''), rx = /(\d{1,2})\/(\d{1,2})\/(\d{4})\s*(?:\(([^)]*)\))?/g, h = []
  let m, n = 0
  while ((m = rx.exec(S0))) {
    const d = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`, p = m[4] || '', x = p.match(/(\d+)\s*x/i), am = p.match(/€\s*([\d.]*\d(?:,\d{1,2})?)/)
    if (x && !n) n = +x[1]
    const e = { d, a: am ? +am[1].replace(/\./g, '').replace(',', '.') : null }
    if (/gebeld/i.test(p)) e.t = 'c'
    if (/geen reactie|niet opgenomen/i.test(p)) e.r = 0
    else if (/reactie|opgenomen/i.test(p)) e.r = 1
    h.push(e)
  }
  if (!h.length) return null
  h.reverse()
  h.sort((a, b) => a.d.localeCompare(b.d))
  return { d: h[h.length - 1].d, n: Math.max(n, h.length), h }
}
const twee = (v) => (Math.round(v * 100) / 100).toFixed(2).replace('.', ',')
const remInfo = (e) => [e.t === 'c' ? 'gebeld' : '', e.a != null ? '€ ' + twee(e.a) : '', e.r == null ? '' : e.t === 'c' ? (e.r ? 'opgenomen' : 'niet opgenomen') : (e.r ? 'reactie' : 'geen reactie')].filter(Boolean)
export function herinnerdTekst(r) {
  if (!r || !r.d) return ''
  const H = (r.h && r.h.length ? r.h : [{ d: r.d, a: null }]).slice().reverse().sort((a, b) => b.d.localeCompare(a.d)), f = (d) => d.split('-').reverse().join('/')
  const L = H[0]
  return `${f(L.d)} (${[(r.n || H.length) + 'x'].concat(remInfo(L)).join(', ')})` + (H.length > 1 ? ', eerder: ' + H.slice(1).map((e) => { const i = remInfo(e); return f(e.d) + (i.length ? ` (${i.join(', ')})` : '') }).join(', ') : '')
}
// Een herinnering of telefoontje erbij (samen = een tweede bericht op dezelfde dag telt niet dubbel).
export function herinneringErbij(r, e, samen) {
  r = r || {}
  const H = (r.h && r.h.length ? r.h : (r.d ? [{ d: r.d, a: null }] : [])).map((x) => ({ ...x })), L = H[H.length - 1]
  const zelfde = samen && L && L.d === e.d && (L.t || 'b') === (e.t || 'b')
  if (zelfde) Object.assign(L, { a: e.a }); else H.push(e)
  return { d: H.reduce((a, x) => (x.d > a ? x.d : a), ''), n: zelfde ? (r.n || H.length) : (r.n || H.length - 1) + 1, h: H.slice(-30) }
}

// Gsm-nummer voor WhatsApp of sms, zoals de huidige app.
export function gsm(s) {
  s = String(s || '').trim()
  if (!s) return { waarom: 'Geen gsm-nummer bekend.' }
  if (/geen\s*contact/i.test(s)) return { geen: 1, waarom: 'Wenst geen contact.' }
  let d = s.replace(/\(0\)/g, '').replace(/\D/g, '')
  if (d.length < 8) return { waarom: 'Geen geldig gsm-nummer (' + s + ').' }
  if (d.startsWith('00')) d = d.slice(2); else if (d[0] === '0') d = '32' + d.slice(1); else if (d.length === 9 && d[0] === '4') d = '32' + d
  if (d.startsWith('32') && d[2] !== '4') return { waarom: 'Vast nummer, geen gsm (' + s + ').' }
  return { n: d }
}

export const RMD_T1 = ['De kas van {club} mist je nog even! Er staat nog {bedrag} open voor {lijst}.\nHoe sneller de kas vol, hoe sneller het volgende vat er staat! 🍻', 'Pluk de dag… en betaal je schuld 😉 Nog {bedrag} voor {lijst}. Je bent er in een halve minuut vanaf!', 'Je Quaestor hier met goed nieuws: je kan vandaag schuldenvrij worden! Nog {bedrag} te gaan voor {lijst}. Je bent een topper!', 'Even een seintje van de kas: er staat nog {bedrag} op jouw naam voor {lijst}. Regel je het vandaag nog? Dan drinken we er straks eentje op! 🍻']
export const RMD_T2 = ['Vorige keer stuurde ik je al een berichtje, maar de {bedrag} voor {lijst} staat nog open. Zou je het vandaag even regelen? Dan kan ik je uit mijn lijstje schrappen 😄', 'Ik weet het, betalen is minder leuk dan cantussen 😉 Maar de {bedrag} voor {lijst} staat nog altijd open. Doe je het vandaag nog even?', 'Nog eens je Quaestor! De {bedrag} voor {lijst} wacht nog op je. Twee minuten werk, en de kas is je eeuwig dankbaar 🙏']

// Zoekt de rij van een lid (op ID in kolom E, anders op naam) en past enkel de gegeven kolommen aan.
// wijz: { status?, tel?, rem?, rn? }
export async function pasLidAan(kopie, lid, wijz) {
  const id = await controleer(kopie)
  const w = await leesBlad(id, 'Leden')
  const k = kolommen(w[0])
  const iN = k('Naam', 0), iId = k('ID (niet aanpassen)', 4)
  let i = w.findIndex((r, j) => j > 0 && tekst(r[iId]) && tekst(r[iId]) === lid.id)
  if (i < 0) i = w.findIndex((r, j) => j > 0 && sleutel(r[iN]) === sleutel(lid.naam))
  if (i < 0) throw new Error('Dit lid staat niet meer in de testkopie. Tik op "Opnieuw inlezen" bij Meer.')
  const cel2 = (naam, std, waarde) => ({ tab: 'Leden', cel: kolom(k(naam, std)) + (i + 1), waarde })
  const C = []
  if ('status' in wijz) C.push(cel2('Status', 1, cel(wijz.status)))
  if ('tel' in wijz) C.push(cel2('Telefoon', 2, cel(wijz.tel)))
  if ('rem' in wijz) C.push(cel2('Herinnerd', 3, herinnerdTekst(wijz.rem)))
  if ('rn' in wijz) C.push(cel2('Echte naam', 7, cel(wijz.rn)))
  if (C.length) await schrijfCellen(id, C, 'RAW')
}

// Vinkt "Gecontroleerd" aan of uit bij een boeking (zoals de quaestor in de huidige app doet).
export async function zetGecontroleerd(kopie, boekingId, aan) {
  const id = await controleer(kopie)
  const w = await leesBlad(id, 'Boekingen')
  const k = kolommen(w[0])
  const i = w.findIndex((r, j) => j > 0 && tekst(r[k('ID', 0)]) === boekingId)
  if (i < 0) throw new Error('Deze boeking staat niet meer in de testkopie.')
  let c = k('Gecontroleerd', -1)
  const C = []
  if (c < 0) { c = Math.max(14, (w[0] || []).length); C.push({ tab: 'Boekingen', cel: kolom(c) + '1', waarde: 'Gecontroleerd' }) }
  C.push({ tab: 'Boekingen', cel: kolom(c) + (i + 1), waarde: aan ? 'Ja' : '' })
  await schrijfCellen(id, C, 'RAW')
}

// ---------- potten (kroegentocht of avond) ----------
// Zelfde tabblad en kolommen als de huidige app. Eén regel "Pot" met naam, inleg en status, en één regel
// per onderdeel (inleg, bijdrage, uitgave, gratis meedrinker, sponsoring, telling). Bij elke sleutel telt
// de regel met het laatste tijdstip; de app voegt bij elke wijziging een regel toe.
export const TAB_PT = 'Potten'
export const KOP_PT = ['Pot-ID', 'Datum', 'Pot', 'Hoofdcategorie', 'Subcategorie', 'Soort', 'Persoon', 'Bedrag', 'Betaalwijze of status', 'Boeking-ID', 'Tijdstip', 'Door', 'Info', 'Verwijderd', 'Testmodus']
export const POT_ST = { open: 'Open', wacht: 'Ingediend, wacht op goedkeuring', dicht: 'Afgesloten' }
export const potSleutel = (x) => (x.t === 'g' ? 'g|' + sleutel(x.n) : x.t === 'x' ? 'x|' + x.txid : x.t)

export function leesPotten(w) {
  const M = new Map()
  ;(w || []).slice(1).forEach((r) => {
    const id = tekst(r[0]), so = tekst(r[5]).toLowerCase()
    if (!id || !so || waar(r[14])) return
    const d = datum(r[1]) || ''
    const ts = Date.parse(tekst(r[10])) || Date.parse((d || '1970-01-01') + 'T12:00:00') || 0
    let p = M.get(id)
    if (!p) { p = { id, datum: d, naam: tekst(r[2]), h: tekst(r[3]), s: tekst(r[4]), inleg: 0, st: 'open', door: '', notitie: '', weg: false, ts: 0, c: [] }; M.set(id, p) }
    if (so === 'pot') {
      if (ts >= p.ts) {
        const st = tekst(r[8])
        Object.assign(p, { datum: d || p.datum, naam: tekst(r[2]), h: tekst(r[3]), s: tekst(r[4]), inleg: bedrag(r[7]) || 0, st: /afgesloten/i.test(st) ? 'dicht' : /goedkeuring/i.test(st) ? 'wacht' : 'open', door: tekst(r[11]), notitie: String(r[12] ?? '').replace(/^'/, ''), weg: waar(r[13]), ts })
      }
      return
    }
    const t = so === 'gratis' ? 'g' : so === 'sponsoring' ? 'sp' : so === 'telling' ? 'cnt' : so === 'gratis meedrinkers' ? 'opt' : 'x'
    const o = { t, n: tekst(r[6]), v: t === 'cnt' && tekst(r[7]) === '' ? '' : bedrag(r[7]) || 0, ts, weg: waar(r[13]) }
    if (t === 'x') { o.txid = tekst(r[9]); o.so = so === 'uitgave' ? 'Uitgave' : so === 'bijdrage' ? 'Bijdrage' : 'Inleg'; o.cp = /overgenomen/i.test(tekst(r[12])); if (!o.txid) return }
    const k = potSleutel(o), i = p.c.findIndex((y) => potSleutel(y) === k)
    if (i < 0) p.c.push(o); else if (ts >= p.c[i].ts) p.c[i] = o
  })
  return [...M.values()]
}

const r2 = rond
export const potC = (p, t) => p.c.filter((x) => x.t === t && !x.weg)
export const potGratisAan = (p) => { const o = potC(p, 'opt')[0]; return !!(o && +o.v) || potC(p, 'g').length > 0 }

// Alle cijfers van een pot, zoals potCalc in de huidige app.
export function potReken(p, B) {
  const ids = new Set(potC(p, 'x').map((x) => x.txid)), X = B.filter((t) => ids.has(t.id) && !t.weg && !t.storno)
  const I = X.filter((t) => !t.uitgave), O = X.filter((t) => t.uitgave), som = (a) => r2(a.reduce((s, t) => s + Math.abs(t.v), 0)), per = (m) => som(I.filter((t) => t.methode === m))
  const sp = potC(p, 'sp')[0], spon = sp ? +sp.v || 0 : 0, inl = som(I), uit = som(O)
  const schuld = r2(I.filter((t) => t.methode === 'schuld').reduce((s, t) => s + Math.max(0, t.v - (t.betaald || 0)), 0))
  const cash = r2(per('cash') - som(O.filter((t) => t.methode === 'cash')))
  const bj = new Set(potC(p, 'x').filter((x) => x.so === 'Bijdrage').map((x) => x.txid)), IL = I.filter((t) => !bj.has(t.id)), IB = I.filter((t) => bj.has(t.id))
  const betalers = new Set(IL.map((t) => sleutel(t.naam))), gratis = potC(p, 'g').filter((x) => !betalers.has(sleutel(x.n)))
  const kost = r2(uit - inl), gebruikt = sp ? r2(Math.min(Math.max(kost, 0), spon)) : 0
  return { X, I, IL, IB, bij: som(IB), O, spon, sp: !!sp, inl, schuld, uit, over: r2(inl + spon - uit), cash, kost, gebruikt, teveel: r2(Math.max(0, kost - (sp ? spon : 0))), betalers: betalers.size, gratis, telling: potC(p, 'cnt')[0] || null }
}

export const potRij = (p) => ["'" + p.id, p.datum, cel(p.naam || ''), cel(p.h || ''), cel(p.s || ''), 'Pot', '', p.inleg || 0, POT_ST[p.st] || 'Open', '', iso(p.ts), cel(p.door || ''), cel(p.notitie || ''), p.weg ? 'Ja' : '', '']
export function potDeelRij(p, x, t) {
  const W = (so, n, v, m, tx, info) => ["'" + p.id, p.datum, cel(p.naam || ''), cel(p.h || ''), cel(p.s || ''), so, cel(n || ''), v, cel(m || ''), tx ? "'" + tx : '', iso(x.ts), '', cel(info || ''), x.weg || p.weg ? 'Ja' : '', '']
  if (x.t === 'g') return W('Gratis', x.n, '', '', '')
  if (x.t === 'sp') return W('Sponsoring', 'Club', x.v || 0, '', '')
  if (x.t === 'opt') return W('Gratis meedrinkers', '', x.v ? 1 : 0, x.v ? 'Ja' : 'Nee', '')
  if (x.t === 'cnt') return W('Telling', x.n || '', x.v === '' || x.v == null ? '' : x.v, 'Geteld bij afsluiten', '')
  return W(t ? (t.uitgave ? 'Uitgave' : x.so === 'Bijdrage' ? 'Bijdrage' : 'Inleg') : x.so || 'Inleg', t ? t.naam : x.n, t ? t.v : x.v, t ? METHODES[t.methode] + (t.weg || t.storno ? ' (geannuleerd)' : '') : '', x.txid, '')
}
export const nieuwPotId = nieuwId

export async function schrijfPotten(kopie, rijen) {
  const id = await controleer(kopie)
  await zorgTab(id, TAB_PT, KOP_PT)
  await zetOnderaan(id, TAB_PT, rijen, 'USER_ENTERED')
}

// ---------- bonnetjes en facturen ----------
// Zelfde tabbladen en kolommen als de huidige app. De foto staat (verkleind) in het verborgen tabblad
// Bonnetjes-foto: kolom A het ID, daarna de foto in stukken van 40.000 tekens.
export const TAB_BN = 'Bonnetjes'
export const TAB_BF = 'Bonnetjes-foto'
export const KOP_BN = ['ID', 'Datum', 'Winkel', 'Totaal', 'Artikelen', 'Omschrijving', 'Ingediend door', 'Ingediend op', 'Status', 'Boeking-ID', 'Voorgeschoten door', 'Testmodus', 'Subcategorie', 'Soort', 'Bestand', 'Map', 'Vervaldatum', 'Rekeningnummer', 'Mededeling', 'Factuurnummer', 'Betaald op', 'Bestand-ID', 'In kas-/bankboek', 'Betaald met', 'Totaal bonnetje (met privé)']
const KOP_BF = ['ID', 'Foto (gebruikt door de app, niet aanpassen)']
const BETAALD_MET = { club: 'Clubgeld', adv: 'Voorschot', open: 'Nog te betalen' }
const BETAALD_TERUG = Object.fromEntries(Object.entries(BETAALD_MET).map(([k, v]) => [v.toLowerCase(), k]))
export const nieuwBonId = nieuwId

export function leesBonnetjes(w, cats) {
  const k = kolommen(w?.[0] || KOP_BN)
  const c = (r, naam, std) => r[k(naam, std)]
  return (w || []).slice(1).map((r) => {
    const id = tekst(c(r, 'ID', 0))
    if (!id || waar(c(r, 'Testmodus', 11))) return null
    const s = tekst(c(r, 'Subcategorie', 12))
    const fid = tekst(c(r, 'Bestand-ID', 21))
    return {
      id, datum: datum(c(r, 'Datum', 1)) || '', winkel: tekst(c(r, 'Winkel', 2)), totaal: bedrag(c(r, 'Totaal', 3)) || 0,
      items: tekst(c(r, 'Artikelen', 4)), oms: tekst(c(r, 'Omschrijving', 5)), wie: tekst(c(r, 'Ingediend door', 6)),
      ts: Date.parse(tekst(c(r, 'Ingediend op', 7))) || 0, status: tekst(c(r, 'Status', 8)) || 'Nieuw', txid: tekst(c(r, 'Boeking-ID', 9)),
      adv: tekst(c(r, 'Voorgeschoten door', 10)), s, h: (cats && cats.m[s]) || '', soort: tekst(c(r, 'Soort', 13)) === 'Factuur' ? 'f' : '',
      fid, fdir: fid ? (tekst(c(r, 'Map', 15)) === 'Betaald' ? 'paid' : 'open') : '', due: datum(c(r, 'Vervaldatum', 16)) || '',
      iban: tekst(c(r, 'Rekeningnummer', 17)), ogm: tekst(c(r, 'Mededeling', 18)), inv: tekst(c(r, 'Factuurnummer', 19)),
      paid: datum(c(r, 'Betaald op', 20)) || '', cp: waar(c(r, 'In kas-/bankboek', 22)),
      pay: BETAALD_TERUG[tekst(c(r, 'Betaald met', 23)).toLowerCase()] || '', full: bedrag(c(r, 'Totaal bonnetje (met privé)', 24)) || 0,
    }
  }).filter(Boolean)
}

// Precies de rij van de huidige app (bonRow).
export const bonRij = (b) => ["'" + b.id, b.datum, cel(b.winkel || ''), b.totaal, cel(b.items || ''), cel(b.oms || ''), cel(b.wie || ''), "'" + new Date(b.ts || Date.now()).toISOString(), b.status || 'Nieuw', b.txid ? "'" + b.txid : '', cel(b.adv || ''), '', cel(b.s || ''), b.soort === 'f' ? 'Factuur' : 'Bonnetje', b.fid ? 'https://drive.google.com/file/d/' + b.fid + '/view' : '', b.fid ? (b.fdir === 'paid' ? 'Betaald' : 'Nog niet betaald') : '', b.due || '', b.iban || '', cel(b.ogm || ''), cel(b.inv || ''), b.paid || '', b.fid || '', b.cp ? 'Ja' : '', b.soort === 'f' ? '' : (BETAALD_MET[b.pay] || ''), b.full > 0 ? b.full : '']

// Te verwerken: niet afgewezen, en nog niet ingeboekt (of de boeking werd geannuleerd).
export function bonTeDoen(L, B) {
  return L.filter((b) => {
    if (b.status === 'Afgewezen') return false
    if (b.status !== 'Ingeboekt') return true
    const x = B.find((t) => t.id === b.txid)
    return !!x && x.weg
  })
}
export const bonTeBetalen = (b) => b.status === 'Nieuw' && (b.soort === 'f' || b.pay === 'open')
// Voorschotten die de club nog moet teruggeven.
export const voorschottenOpen = (B) => B.filter((t) => t.methode === 'voorschot' && t.uitgave && !t.weg && !t.storno && rond(-t.v + (t.betaald || 0)) > 0.005)
export function voorschottenPerPersoon(B) {
  const M = new Map()
  voorschottenOpen(B).forEach((t) => {
    const k = sleutel(t.adv || '')
    if (!k) return
    const o = M.get(k) || { naam: t.adv, L: [], X: 0 }
    o.L.push(t)
    o.X = rond(o.X + rond(-t.v + (t.betaald || 0)))
    M.set(k, o)
  })
  return [...M.values()].sort((a, b) => a.naam.localeCompare(b.naam, 'nl'))
}

export async function schrijfBonnetje(kopie, b, foto) {
  const id = await controleer(kopie)
  await zorgTab(id, TAB_BN, KOP_BN)
  await zorgTab(id, TAB_BF, KOP_BF)
  if (foto) {
    const v = [b.id]
    for (let i = 0; i < foto.length; i += 40000) v.push(foto.slice(i, i + 40000))
    await zetOnderaan(id, TAB_BF, [v], 'RAW')
  }
  await zetOnderaan(id, TAB_BN, [bonRij(b)], 'USER_ENTERED')
}

// Past de hele rij van een bonnetje aan (op ID), zoals de huidige app.
export async function pasBonnetjeAan(kopie, b) {
  const id = await controleer(kopie)
  const A = await leesBereik(id, TAB_BN, 'A:A')
  const i = A.findIndex((r, j) => j > 0 && tekst(r[0]) === b.id)
  if (i < 0) throw new Error('Dit bonnetje staat niet meer in de testkopie.')
  await schrijfCellen(id, bonRij(b).map((waarde, j) => ({ tab: TAB_BN, cel: kolom(j) + (i + 1), waarde })), 'USER_ENTERED')
}

// De foto van een bonnetje ophalen (enkel lezen).
export async function leesBonFoto(gid, bonId) {
  const A = await leesBereik(gid, TAB_BF, 'A:A')
  const i = A.findIndex((r) => tekst(r[0]) === bonId)
  if (i < 0) return ''
  const r = (await leesBereik(gid, TAB_BF, `A${i + 1}:AZ${i + 1}`))[0] || []
  return r.slice(1).join('')
}

// ---------- kassa tellen ----------
export const TAB_KT = 'Kassatellingen'
// Briefjes en munten in eurocent, zoals de huidige app (één kolom per soort, I tot W).
export const KDEN = [50000, 20000, 10000, 5000, 2000, 1000, 500, 200, 100, 50, 20, 10, 5, 2, 1]
export const kLabel = (c) => (c >= 100 ? '€' + c / 100 : c + 'c')
export const KOP_KT = ['ID', 'Datum', 'Tijdstip', 'Door', 'Geteld', 'Verwacht (kasboek + app)', 'Verschil', 'Testmodus', ...KDEN.map(kLabel)]
export const kTotaal = (c) => KDEN.reduce((a, d) => a + d * (+(c || {})[d] || 0), 0)
export const nieuwKtId = nieuwId

export function leesTellingen(w) {
  const rows = (w || []).slice(1)
  return rows.map((r) => {
    const id = tekst(r[0])
    if (!id || waar(r[7])) return null
    const c = {}
    KDEN.forEach((d, i) => { const v = +r[8 + i]; if (v > 0) c[d] = v })
    const d = datum(r[1]) || ''
    return { id, datum: d, ts: Date.parse(tekst(r[2])) || Date.parse(d + 'T12:00:00') || 0, door: tekst(r[3]), tot: Math.round((+r[4] || 0) * 100), exp: r[5] === '' || r[5] == null ? null : Math.round(+r[5] * 100), c }
  }).filter(Boolean).sort((a, b) => b.ts - a.ts)
}
export const tellingRij = (k) => ["'" + k.id, k.datum, "'" + new Date(k.ts).toISOString(), cel(k.door || ''), k.tot / 100, k.exp == null ? '' : k.exp / 100, k.exp == null ? '' : (k.tot - k.exp) / 100, '', ...KDEN.map((d) => +(k.c || {})[d] || '')]

export async function schrijfTelling(kopie, k) {
  const id = await controleer(kopie)
  await zorgTab(id, TAB_KT, KOP_KT)
  await zetOnderaan(id, TAB_KT, [tellingRij(k)], 'USER_ENTERED')
}

// ---------- kas- en bankboek lezen (enkel lezen) ----------
// Zoals de huidige app: een tabblad is een kas- of bankboek als het een kolom Datum heeft met IN en UIT
// (of Bedrag en Categorie). Tabbladen van de app zelf worden overgeslagen.
const BKRX = { date: /^(datum|date|dag)$/, desc: /omschrijving|beschrijving|mededeling|description|detail/, h: /^(hoofdcategorie|hoofd|categorie|category|rubriek|post)$/, s: /^(subcategorie|sub|subcategory|activiteit)$/, inn: /^(in|inkomsten|ontvangen|ontvangst|ontvangsten|credit|bedrag in|in \(€\)|in €)$/, out: /^(uit|uitgaven|uitgegeven|betaald|debet|debit|bedrag uit|uit \(€\)|uit €)$/, amt: /^(bedrag|amount|bedrag \(€\)|bedrag €)$/, saldo: /^saldo$/, nk: /^(nagekeken|gecontroleerd|gecheckt|check|ok)$/ }
const APP_TABS = ['Boekingen', 'Leden', 'Prijzen', 'Gebruikers', 'Overzicht', TAB_BN, TAB_BF, TAB_A, TAB_PT, TAB_KT, 'Evenementkassa', 'Artikels', 'Voorraad', 'Winkellijsten', 'Wijzigingen', 'Schulden (overzicht)', 'Aanwezigheidslijsten']
export function boekKop(rows) {
  for (let r = 0; r < rows.length; r++) {
    const c = (rows[r] || []).map((x) => String(x ?? '').trim().toLowerCase())
    const o = { row: r }
    for (const k in BKRX) o[k] = c.findIndex((x) => BKRX[k].test(x))
    if (o.date >= 0 && ((o.inn >= 0 && o.out >= 0) || (o.amt >= 0 && o.h >= 0))) return o
  }
  return null
}
const bkN = (v) => { if (typeof v === 'number') return v; let t = String(v ?? '').replace(/[^\d,.-]/g, ''); if (!t) return 0; if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.'); const n = parseFloat(t); return isFinite(n) ? n : 0 }
export function boekRijen(b, vals) {
  const g = (r, k) => (b[k] >= 0 ? r[b[k]] : '')
  const R = []
  let open = null
  vals.forEach((r, vi) => {
    let inn = b.inn >= 0 ? bkN(g(r, 'inn')) : 0, out = b.out >= 0 ? bkN(g(r, 'out')) : 0
    if (b.inn < 0 && b.amt >= 0) { const a = bkN(g(r, 'amt')); inn = a > 0 ? a : 0; out = a < 0 ? -a : 0 }
    const sal = b.saldo >= 0 && String(g(r, 'saldo')).trim() !== '' ? bkN(g(r, 'saldo')) : null
    if (open == null && sal != null) open = rond(sal - inn + out)
    const d = datum(g(r, 'date')) || ''
    if (!d || (!inn && !out)) return
    R.push({ rw: (b.row || 0) + 2 + vi, datum: d, oms: String(g(r, 'desc') || ''), h: tekst(g(r, 'h')), s: tekst(g(r, 's')), inn, out })
  })
  return { t: b.t, rows: R, open: open || 0, hasSaldo: open != null }
}
export async function leesKasEnBank(gid, catTab) {
  const titels = (await tabbladen(gid)).filter((t) => !APP_TABS.includes(t) && t !== catTab).slice(0, 30)
  if (!titels.length) return []
  const koppen = await Promise.all(titels.map((t) => leesBereik(gid, t, 'A1:Z15')))
  const gevonden = titels.map((t, i) => { const o = boekKop(koppen[i]); return o ? { t, ...o } : null }).filter(Boolean)
  const data = await Promise.all(gevonden.map((x) => leesBereik(gid, x.t, `A${x.row + 2}:Z`)))
  return gevonden.map((x, i) => boekRijen(x, data[i]))
}
// Wat er volgens de boeken in de kassa hoort: saldo van het kasboek + cash die na de laatste regel van het kasboek in de app geboekt werd (in eurocent).
export function verwachtInKas(boeken, B) {
  const K = (boeken || []).find((b) => /kas/i.test(b.t))
  if (!K) return null
  const laatste = K.rows.reduce((m, r) => (r.datum > m ? r.datum : m), '')
  const kas = Math.round((K.open + K.rows.reduce((a, r) => a + r.inn - r.out, 0)) * 100)
  const T = B.filter((t) => t.methode === 'cash' && !t.weg && !t.storno && (t.datum || '') > laatste)
  const app = Math.round(T.reduce((a, t) => a + t.v, 0) * 100)
  return { kas, app, n: T.length, laatste, tot: kas + app }
}

// ---------- naar kas- en bankboek ----------
// Zoals de huidige app: betalingen uit de app (cash naar het kasboek, Payconiq en overschrijving naar het bankboek)
// die nog niet in een boek staan. Overnemen zet ze als gewone regels onder de laatste regel, met een notitie met het ID,
// en vinkt "In kas-/bankboek" aan bij de boeking. Alles enkel in de testkopie.
export const KBM = { cash: 'kas', payconiq: 'bank', overschrijving: 'bank' }
const kbDag = (d) => Math.round(Date.parse(String(d).slice(0, 10) + 'T12:00:00Z') / 864e5)
const kbSer = (d) => { const [y, m, x] = String(d).slice(0, 10).split('-').map(Number); return Math.round((Date.UTC(y, m - 1, x) - Date.UTC(1899, 11, 30)) / 864e5) }
export const kbNotitieId = (n) => { const m = /\(ID ([^)\s]+)\)/.exec(String(n || '')); return m ? m[1] : '' }
const isWinkel = (t) => t.uitgave && !t.ref
export function kbTekst(t) {
  const ty = typeVan(t), lid = isWinkel(t) ? '' : t.naam || ''
  const om = String(isWinkel(t) ? t.oms || t.naam : t.oms || '').replace(/^(afbetaling|terugbetaling)\s*:?\s*/i, '')
  const sub = t.s || '', wat = om || (sub && !/ - \d+$/.test(sub) ? sub : String(t.h || '').toLowerCase())
  const d = ty === 'Afbetaling' ? 'Afbetaling schuld ' + lid + (om ? ': ' + om : '') : ty === 'Uitgave' ? (om || lid) : ty === 'Terugbetaling' ? 'Terugbetaling voorschot ' + (lid || t.adv || '') + (om ? ': ' + om : '') : 'Betaling ' + wat + (lid ? ' ' + lid : '')
  return t.storno ? 'Correctie (geannuleerd in de app): ' + d : d
}
export const kbBoeken = (boeken) => { const o = {}; (boeken || []).forEach((b) => { const k = /kas/i.test(b.t) ? 'kas' : /bank/i.test(b.t) ? 'bank' : ''; if (k && !o[k]) o[k] = b }); return o }

// Welke betalingen nog niet in een boek staan. Bestaande regels in het boek met hetzelfde bedrag, een datum
// dicht bij en de naam in de omschrijving tellen als "staat er al" (zelfde rondes als de huidige app).
export function kbLijst(boeken, B) {
  const bk = kbBoeken(boeken)
  if (!bk.kas && !bk.bank) return { klaar: false, todo: [] }
  let start = ''
  Object.values(bk).forEach((b) => b.rows.forEach((r) => { if (!start || r.datum < start) start = r.datum }))
  const gestorneerd = new Set(B.filter((t) => t.storno && t.ref).map((t) => t.ref))
  const kand = B.filter((t) => KBM[t.methode] && !t.inb && !t.storno && !t.weg && !gestorneerd.has(t.id) && t.v && (!start || t.datum >= start))
  const rijen = {}
  ;['kas', 'bank'].forEach((k) => { rijen[k] = bk[k] ? bk[k].rows.filter((r) => !r.app).map((r) => ({ rw: r.rw, d: kbDag(r.datum), o: sleutel(r.oms), inC: Math.round(r.inn * 100), uitC: Math.round(r.out * 100) })) : [] })
  const gebruikt = new Set(), klaar = new Set()
  const K = kand.map((t) => ({ t, b: KBM[t.methode], d: kbDag(t.datum), lid: isWinkel(t) ? '' : sleutel(t.naam), ty: typeVan(t) }))
  const past = (k, x, los) => {
    if (k.lid && !x.o.includes(k.lid)) return false
    if (los) return true
    const af = /afbetal|schuld/.test(x.o)
    if (k.ty === 'Afbetaling' && !af) return false
    if (k.ty === 'Boeking' && /afbetal/.test(x.o)) return false
    return true
  }
  const zoek = (k, c, max, los) => {
    let best = null, bd = 1e9
    rijen[k.b].forEach((x) => { if (gebruikt.has(k.b + x.rw)) return; if ((c > 0 ? x.inC : x.uitC) !== Math.abs(c)) return; const dd = Math.abs(x.d - k.d); if (dd > max || dd >= bd || !past(k, x, los)) return; best = x; bd = dd })
    return best
  }
  const ronde = (max, los) => {
    K.forEach((k) => { if (klaar.has(k.t.id)) return; const x = zoek(k, Math.round(k.t.v * 100), max, los); if (x) { gebruikt.add(k.b + x.rw); klaar.add(k.t.id) } })
    const G = {}
    K.forEach((k) => { if (klaar.has(k.t.id) || !k.lid) return; const g = [k.b, k.lid, k.d, k.t.v > 0 ? 1 : -1, k.ty === 'Afbetaling' ? 'a' : 'b'].join('|'); (G[g] = G[g] || []).push(k) })
    Object.values(G).forEach((L) => { if (L.length < 2) return; const x = zoek(L[0], L.reduce((a, k) => a + Math.round(k.t.v * 100), 0), max, los); if (x) { gebruikt.add(L[0].b + x.rw); L.forEach((k) => klaar.add(k.t.id)) } })
  }
  ronde(0, false); ronde(0, true); ronde(14, false); ronde(14, true)
  return { klaar: true, todo: kand.filter((t) => !klaar.has(t.id)).sort((a, b) => a.datum.localeCompare(b.datum) || a.ts - b.ts), gevonden: klaar.size, start }
}

// Zet de gekozen betalingen in het kas- of bankboek van de testkopie en vinkt ze aan bij de boekingen.
export async function kbOvernemen(kopie, T) {
  const id = await controleer(kopie)
  const P = (await tabInfo(id)).filter((p) => !p.hidden && /kas|bank/i.test(p.title))
  const B = {}
  for (const p of P) {
    const o = boekKop(await leesBereik(id, p.title, 'A1:Z15'))
    const k = /kas/i.test(p.title) ? 'kas' : 'bank'
    if (o && o.desc >= 0 && !B[k]) B[k] = { t: p.title, sid: p.sheetId, rc: p.gridProperties?.rowCount || 1000, ...o }
  }
  const reqs = []
  for (const k of Object.keys(B)) {
    const W = T.filter((t) => KBM[t.methode] === k).sort((a, b) => a.datum.localeCompare(b.datum) || a.ts - b.ts)
    if (!W.length) continue
    const b = B[k], f = b.row + 2
    const vals = await leesBereik(id, b.t, `A${f}:Z`)
    const cols = ['date', 'desc', 'h', 's', 'inn', 'out', 'amt'].map((x) => b[x]).filter((x) => x >= 0)
    let last = f - 1
    vals.forEach((r, j) => { if (cols.some((ci) => String(r[ci] ?? '').trim() !== '')) last = f + j })
    if (last + W.length > b.rc) reqs.push({ appendDimension: { sheetId: b.sid, dimension: 'ROWS', length: W.length + 100 } })
    W.forEach((t, j) => {
      const rw = last + 1 + j
      const zet = (ci, v, x) => { if (ci < 0) return; reqs.push({ updateCells: { start: { sheetId: b.sid, rowIndex: rw - 1, columnIndex: ci }, rows: [{ values: [{ userEnteredValue: v, ...(x || {}) }] }], fields: 'userEnteredValue' + (x?.note ? ',note' : '') + (x?.userEnteredFormat ? ',userEnteredFormat.numberFormat' : '') } }) }
      zet(b.date, { numberValue: kbSer(t.datum) }, { userEnteredFormat: { numberFormat: { type: 'DATE', pattern: 'dd/mm/yyyy' } } })
      zet(b.desc, { stringValue: kbTekst(t) }, { note: `Uit de Quaestor-app (ID ${t.id}). Laat deze notitie staan: zo weet de app dat deze betaling al in je boek staat.` })
      if (t.h) zet(b.h, { stringValue: t.h })
      if (t.s) zet(b.s, { stringValue: t.s })
      if (b.inn >= 0) { if (t.v > 0) zet(b.inn, { numberValue: rond(t.v) }); else zet(b.out, { numberValue: rond(-t.v) }) } else zet(b.amt, { numberValue: rond(t.v) })
      zet(b.nk, { boolValue: true })
    })
  }
  if (!reqs.length) throw new Error('Geen kas- of bankboek gevonden om in te schrijven.')
  await sheetVerzoeken(id, reqs)
  // "In kas-/bankboek" aanvinken bij de boekingen.
  const w = await leesBlad(id, 'Boekingen')
  const kk = kolommen(w[0])
  let c = kk('In kas-/bankboek', -1)
  const C = []
  if (c < 0) { c = Math.max(16, (w[0] || []).length); C.push({ tab: 'Boekingen', cel: kolom(c) + '1', waarde: 'In kas-/bankboek' }) }
  const ids = new Set(T.map((t) => t.id))
  w.forEach((r, i) => { if (i > 0 && ids.has(tekst(r[kk('ID', 0)]))) C.push({ tab: 'Boekingen', cel: kolom(c) + (i + 1), waarde: true }) })
  await schrijfCellen(id, C, 'USER_ENTERED')
}

// ---------- boeking aanpassen en wijzigingen ----------
export const TAB_W = 'Wijzigingen'
export const KOP_W = ['Tijdstip', 'Door', 'Soort', 'Wat', 'Veld', 'Oud', 'Nieuw', 'ID']
export const SOORT_W = { tx: 'Boekingen', lid: 'Leden', bon: 'Bonnetjes en facturen', acc: 'Accounts', kt: 'Kassa' }
export const TXF = { datum: 'Datum', naam: 'Lid', oms: 'Omschrijving', h: 'Hoofdcategorie', s: 'Subcategorie', v: 'Bedrag', methode: 'Betaalwijze' }
export function leesWijzigingen(w) {
  return (w || []).slice(1).filter((r) => tekst(r[0]) || tekst(r[3])).map((r, i) => ({ i, tijd: tekst(r[0]), door: tekst(r[1]), soort: tekst(r[2]), wat: tekst(r[3]), veld: tekst(r[4]), oud: tekst(r[5]), nieuw: tekst(r[6]), ref: tekst(r[7]) })).reverse()
}
// Zelfde rij als de huidige app: tijdstip als tekst (nl-BE), wie, soort, wat, veld, oud, nieuw, ID.
export const wijzigingRij = (x) => ["'" + new Date(x.ts || Date.now()).toLocaleString('nl-BE'), cel(x.door || ''), SOORT_W[x.soort] || x.soort, cel(x.wat || ''), cel(x.veld || ''), cel(String(x.oud ?? '')), cel(String(x.nieuw ?? '')), "'" + (x.ref || '')]
export async function schrijfWijzigingen(kopie, L) {
  const id = await controleer(kopie)
  await zorgTab(id, TAB_W, KOP_W)
  await zetOnderaan(id, TAB_W, L.map(wijzigingRij), 'RAW')
}
// Past de gegeven velden van een boeking aan in de testkopie (op ID).
export async function pasBoekingAan(kopie, t) {
  const id = await controleer(kopie)
  const w = await leesBlad(id, 'Boekingen')
  const k = kolommen(w[0])
  const i = w.findIndex((r, j) => j > 0 && tekst(r[k('ID', 0)]) === t.id)
  if (i < 0) throw new Error('Deze boeking staat niet meer in de testkopie.')
  const c = (naam, std, waarde) => ({ tab: 'Boekingen', cel: kolom(k(naam, std)) + (i + 1), waarde })
  await schrijfCellen(id, [c('Datum', 1, t.datum), c('Lid', 2, cel(t.naam || '')), c('Omschrijving', 3, cel(t.oms || '')), c('Hoofdcategorie', 4, cel(t.h || '')), c('Subcategorie', 5, cel(t.s || '')), c('Betaalwijze', 6, METHODES[t.methode]), c('Bedrag', 7, t.v)], 'USER_ENTERED')
}
