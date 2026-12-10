import { vraagDrive, tabbladen, leesBlad, schrijfCellen, voegRijToe, maakTab, kolom } from './api.js'

// Schrijven gebeurt ENKEL in de testkopie. Voor elke schrijfactie controleert de app eerst bij
// Google dat het bestand echt in de map van de testkopie staat. Zo niet, dan weigert ze.
// Het formaat (kolommen, "ja", datums) is hetzelfde als in de huidige app.

const veilig = new Set()
async function controleer(kopie) {
  const id = kopie?.pgid
  if (!id || !kopie.map) throw new Error('Er is geen testkopie om naar te schrijven.')
  if (veilig.has(id + kopie.map)) return id
  const f = await vraagDrive(id, 'parents,trashed')
  const mappen = kopie.mappen || [kopie.map]
  if (f.trashed || !(f.parents || []).some((p) => mappen.includes(p))) throw new Error('Dit bestand is geen testkopie. De app schrijft er niet naar.')
  veilig.add(id + kopie.map)
  return id
}

const tekst = (v) => String(v ?? '').replace(/^'/, '').trim()
const namen = (v) => tekst(v).split(/\s*,\s*/).filter(Boolean)
const zelfde = (a, b) => String(a).toLowerCase() === String(b).toLowerCase()
// Zoals de huidige app: tekst die met = + - @ begint, krijgt een ' ervoor.
const cel = (v) => (typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v)
const vandaag = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) }
const nieuwId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 9))

// Zoekt de rij met deze sleutel. Ontbreekt een kolom, dan zet de app de kolomnaam achteraan in de kop.
async function zoekRij(id, tab, sleutelKolom, sleutel, nodig) {
  const w = await leesBlad(id, tab)
  const kop = (w[0] || []).map((k) => String(k ?? '').trim())
  const nieuw = []
  const kol = {}
  for (const k of [sleutelKolom, ...nodig]) {
    let i = kop.indexOf(k)
    if (i < 0) { i = kop.length; kop.push(k); nieuw.push({ tab, cel: kolom(i) + '1', waarde: k }) }
    kol[k] = i
  }
  const i = w.findIndex((r, j) => j > 0 && tekst(r[kol[sleutelKolom]]) === sleutel)
  if (i < 0) throw new Error('Dit staat niet meer in de testkopie. Tik op "Opnieuw inlezen" bij Meer.')
  const rij = w[i]
  return {
    nr: i + 1,
    waarde: (k) => rij[kol[k]],
    cel: (k, waarde) => ({ tab, cel: kolom(kol[k]) + (i + 1), waarde }),
    nieuw,
  }
}

// Vinkt het deel van "naam" af (aan = true) of zet het terug (aan = false).
// Leest eerst de rij opnieuw, zodat wat een ander intussen afvinkte niet verloren gaat.
// alleNamen: wie onder "Iedereen" valt.
export async function zetTaakKlaar(kopie, taakId, naam, aan, alleNamen) {
  const id = await controleer(kopie)
  const r = await zoekRij(id, 'Taken', 'Taak-ID', taakId, ['Wie', 'Klaar', 'Klaar op', 'Klaar door', 'Tijdstip'])
  const wieTekst = tekst(r.waarde('Wie'))
  const iedereen = /^iedereen$/i.test(wieTekst)
  const wie = iedereen ? alleNamen : namen(wieTekst)
  const was = /^(ja|true|waar|1|x)$/i.test(tekst(r.waarde('Klaar'))) || r.waarde('Klaar') === true
  let klaar, door
  if (iedereen || wie.length > 1) {
    door = was ? wie.slice() : namen(r.waarde('Klaar door'))
    door = door.filter((n) => !zelfde(n, naam))
    if (aan) door.push(wie.find((n) => zelfde(n, naam)) || naam)
    klaar = wie.length > 0 && wie.every((n) => door.some((x) => zelfde(x, n)))
  } else {
    klaar = aan
    door = []
  }
  await schrijfCellen(id, [
    ...r.nieuw,
    r.cel('Klaar', klaar ? 'ja' : ''),
    r.cel('Klaar op', klaar ? vandaag() : ''),
    r.cel('Klaar door', cel(door.join(', '))),
    r.cel('Tijdstip', new Date().toISOString()),
  ])
  return { afgerond: klaar, klaar: klaar ? wie.slice() : door }
}

const KOP_OPM = ['Opmerking-ID', 'Taak-ID', 'Taak', 'Opmerking', 'Door', 'Tijdstip', 'Verwijderd', 'Testmodus']

// Voegt een opmerking toe onderaan het tabblad Taakopmerkingen (maakt het tabblad als het ontbreekt).
export async function voegOpmerkingToe(kopie, taak, door, inhoud) {
  const id = await controleer(kopie)
  const tabs = await tabbladen(id)
  let kop = KOP_OPM
  if (!tabs.includes('Taakopmerkingen')) await maakTab(id, 'Taakopmerkingen', KOP_OPM)
  else {
    const w = await leesBlad(id, 'Taakopmerkingen')
    const k = (w[0] || []).map((x) => String(x ?? '').trim())
    if (KOP_OPM.every((x) => k.includes(x))) kop = k
    else if (k.some(Boolean)) throw new Error('Het tabblad Taakopmerkingen heeft andere kolommen dan verwacht.')
    else await schrijfCellen(id, KOP_OPM.map((x, i) => ({ tab: 'Taakopmerkingen', cel: kolom(i) + '1', waarde: x })))
  }
  const o = { id: nieuwId(), door, tijd: new Date().toISOString(), tekst: inhoud }
  const v = {
    'Opmerking-ID': "'" + o.id, 'Taak-ID': "'" + taak.id, Taak: cel(taak.titel), Opmerking: cel(inhoud),
    Door: cel(door), Tijdstip: o.tijd, Verwijderd: '', Testmodus: '',
  }
  await voegRijToe(id, 'Taakopmerkingen', kop.map((k) => v[k] ?? ''))
  return o
}

// Haalt een opmerking weg (of zet ze terug met weg = false). Er wordt niets gewist: de rij krijgt "ja" bij Verwijderd.
export async function zetOpmerkingWeg(kopie, opmerkingId, weg) {
  const id = await controleer(kopie)
  const r = await zoekRij(id, 'Taakopmerkingen', 'Opmerking-ID', opmerkingId, ['Verwijderd'])
  await schrijfCellen(id, [...r.nieuw, r.cel('Verwijderd', weg ? 'ja' : '')])
}

// ---------- taken toevoegen, aanpassen, verwijderen ----------
// Zelfde kolommen en formaat als de huidige app.
const KOP_TAKEN = ['Taak-ID', 'Activiteit-ID', 'Activiteit', 'Taak', 'Wie', 'Deadline', 'Klaar', 'Klaar op', 'Notitie', 'Door', 'Tijdstip', 'Verwijderd', 'Testmodus', 'Onderdeel', 'Bron', 'Klaar door', 'Voorstel']
const fdt = (d) => (d ? String(d).split('-').reverse().join('/') : '')

// Namen altijd alfabetisch en zonder dubbels, zoals de huidige app ("Iedereen" blijft "Iedereen").
export function wieTekst(iedereen, wie) {
  if (iedereen) return 'Iedereen'
  const L = []
  wie.forEach((n) => { n = String(n || '').trim(); if (n && !L.some((x) => zelfde(x, n))) L.push(n) })
  return L.sort((a, b) => a.localeCompare(b, 'nl', { sensitivity: 'base' })).join(', ')
}

// v = { titel, iedereen, wie, deadline, notitie, functie, activiteit: { id, titel, datum } | null }
export async function nieuweTaak(kopie, v, door) {
  const id = await controleer(kopie)
  const w = await leesBlad(id, 'Taken')
  const kop = (w[0] || []).map((k) => String(k ?? '').trim())
  if (!kop.includes('Taak-ID')) throw new Error('Het tabblad Taken heeft niet de verwachte kolommen.')
  const t = { id: v.id || nieuwId(), tijd: new Date().toISOString() }
  const a = v.activiteit
  const waarde = {
    'Taak-ID': "'" + t.id, 'Activiteit-ID': a ? "'" + a.id : '',
    Activiteit: cel(a ? a.titel + (a.datum ? ' (' + fdt(a.datum) + ')' : '') : ''),
    Taak: cel(v.titel), Wie: cel(wieTekst(v.iedereen, v.wie)), Deadline: v.deadline || '',
    Klaar: '', 'Klaar op': '', Notitie: cel(v.notitie || ''), Door: cel(door), Tijdstip: t.tijd,
    Verwijderd: '', Testmodus: '', Onderdeel: v.functie || '', Bron: '', 'Klaar door': '', Voorstel: '',
  }
  // Ontbrekende kolommen achteraan in de kop zetten, zoals bij afvinken.
  const extra = KOP_TAKEN.filter((k) => !kop.includes(k))
  if (extra.length) {
    await schrijfCellen(id, extra.map((k, i) => ({ tab: 'Taken', cel: kolom(kop.length + i) + '1', waarde: k })))
    kop.push(...extra)
  }
  await voegRijToe(id, 'Taken', kop.map((k) => waarde[k] ?? ''))
  return t
}

// Past een taak aan. "Klaar door" houdt enkel wie nog op de taak staat (zoals de huidige app).
export async function pasTaakAan(kopie, taakId, v, metFunctie) {
  const id = await controleer(kopie)
  const nodig = ['Taak', 'Wie', 'Deadline', 'Notitie', 'Tijdstip', 'Klaar door', ...(metFunctie ? ['Onderdeel'] : [])]
  const r = await zoekRij(id, 'Taken', 'Taak-ID', taakId, nodig)
  const wie = v.iedereen ? null : v.wie
  const door = namen(r.waarde('Klaar door')).filter((n) => !wie || wie.some((x) => zelfde(x, n)))
  await schrijfCellen(id, [
    ...r.nieuw,
    r.cel('Taak', cel(v.titel)),
    r.cel('Wie', cel(wieTekst(v.iedereen, v.wie))),
    r.cel('Deadline', v.deadline || ''),
    r.cel('Notitie', cel(v.notitie || '')),
    r.cel('Klaar door', cel(door.join(', '))),
    r.cel('Tijdstip', new Date().toISOString()),
    ...(metFunctie ? [r.cel('Onderdeel', v.functie || '')] : []),
  ])
  return { klaarDoor: door }
}

// Verwijdert een taak (of zet ze terug met weg = false). Niets wordt gewist: "ja" bij Verwijderd.
export async function zetTaakWeg(kopie, taakId, weg) {
  const id = await controleer(kopie)
  const r = await zoekRij(id, 'Taken', 'Taak-ID', taakId, ['Verwijderd', 'Tijdstip'])
  await schrijfCellen(id, [...r.nieuw, r.cel('Verwijderd', weg ? 'ja' : ''), r.cel('Tijdstip', new Date().toISOString())])
}

// ---------- activiteiten ----------
const KOP_ACT = ['Activiteit-ID', 'Agenda-ID', 'Datum', 'Titel', 'Plaats', 'Notitie', 'Door', 'Tijdstip', 'Verwijderd', 'Uur', 'Tot en met', 'Alleen praesidium', 'Testmodus', 'Inschrijvingen', 'Max. plaatsen', 'Inschrijven tot', 'Prijs', 'Foto’s']

// Voegt rijen toe onderaan een tabblad, kolommen op naam. Ontbrekende kolommen komen achteraan in de kop.
async function voegToeOpNaam(id, tab, standaardKop, rijen) {
  const w = await leesBlad(id, tab)
  const kop = (w[0] || []).map((k) => String(k ?? '').trim())
  if (!kop.includes(standaardKop[0])) throw new Error(`Het tabblad ${tab} heeft niet de verwachte kolommen.`)
  const extra = standaardKop.filter((k) => !kop.includes(k))
  if (extra.length) {
    await schrijfCellen(id, extra.map((k, i) => ({ tab, cel: kolom(kop.length + i) + '1', waarde: k })))
    kop.push(...extra)
  }
  for (const r of rijen) await voegRijToe(id, tab, kop.map((k) => r[k] ?? ''))
}

// Zet "Verwijderd" (en Tijdstip) voor meerdere rijen in één keer.
async function zetVerwijderd(id, tab, sleutelKolom, ids, weg) {
  if (!ids.length) return
  const w = await leesBlad(id, tab)
  const kop = (w[0] || []).map((k) => String(k ?? '').trim())
  const ks = kop.indexOf(sleutelKolom), kv = kop.indexOf('Verwijderd'), kt = kop.indexOf('Tijdstip')
  if (ks < 0 || kv < 0) throw new Error(`Het tabblad ${tab} heeft niet de verwachte kolommen.`)
  const nu = new Date().toISOString(), cellen = []
  w.forEach((r, i) => {
    if (i === 0 || !ids.includes(tekst(r[ks]))) return
    cellen.push({ tab, cel: kolom(kv) + (i + 1), waarde: weg ? 'ja' : '' })
    if (kt >= 0) cellen.push({ tab, cel: kolom(kt) + (i + 1), waarde: nu })
  })
  if (cellen.length) await schrijfCellen(id, cellen)
}

// v = { id, titel, datum, uur, tot, plaats }
export async function nieuweActiviteit(kopie, v, door) {
  const id = await controleer(kopie)
  await voegToeOpNaam(id, 'Activiteiten', KOP_ACT, [{
    'Activiteit-ID': "'" + v.id, 'Agenda-ID': '', Datum: v.datum, Titel: cel(v.titel), Plaats: cel(v.plaats || ''),
    Notitie: '', Door: cel(door), Tijdstip: new Date().toISOString(), Verwijderd: '', Uur: v.uur || '',
    'Tot en met': v.tot || '', 'Alleen praesidium': '', Testmodus: '',
  }])
}

export async function pasActiviteitAan(kopie, actId, v) {
  const id = await controleer(kopie)
  const r = await zoekRij(id, 'Activiteiten', 'Activiteit-ID', actId, ['Titel', 'Datum', 'Uur', 'Tot en met', 'Plaats', 'Tijdstip'])
  await schrijfCellen(id, [
    ...r.nieuw,
    r.cel('Titel', cel(v.titel)), r.cel('Datum', v.datum), r.cel('Uur', v.uur || ''),
    r.cel('Tot en met', v.tot || ''), r.cel('Plaats', cel(v.plaats || '')), r.cel('Tijdstip', new Date().toISOString()),
  ])
}

// Verwijdert (of zet terug) een activiteit samen met de opgegeven taken ervan, zoals de huidige app.
export async function zetActiviteitWeg(kopie, actId, taakIds, weg) {
  const id = await controleer(kopie)
  await zetVerwijderd(id, 'Activiteiten', 'Activiteit-ID', [actId], weg)
  await zetVerwijderd(id, 'Taken', 'Taak-ID', taakIds, weg)
}

// Taken van een vorige activiteit overnemen: nieuwe taken bij deze activiteit (zelfde kolommen als nieuweTaak).
export async function nieuweTaken(kopie, act, taken, door) {
  const id = await controleer(kopie)
  const nu = new Date().toISOString()
  await voegToeOpNaam(id, 'Taken', KOP_TAKEN, taken.map((t) => ({
    'Taak-ID': "'" + t.id, 'Activiteit-ID': "'" + act.id,
    Activiteit: cel(act.titel + (act.datum ? ' (' + fdt(act.datum) + ')' : '')),
    Taak: cel(t.titel), Wie: cel(wieTekst(t.iedereen, t.wie)), Deadline: t.deadline || '', Notitie: cel(t.notitie || ''),
    Door: cel(door), Tijdstip: nu, Onderdeel: '',
  })))
}

// Taken terug weghalen (ongedaan maken van overnemen).
export async function zetTakenWeg(kopie, taakIds, weg) {
  const id = await controleer(kopie)
  await zetVerwijderd(id, 'Taken', 'Taak-ID', taakIds, weg)
}

// ---------- algemene lijsten (zie data/modules.js) ----------
// waarden: kolomnaam → al omgezette waarde (tekst, 'ja', datum, ...). ID's krijgen een ' ervoor, zoals de huidige app.
export async function nieuweRij(kopie, lijst, id, waarden, door) {
  const sid = await controleer(kopie)
  const nu = new Date().toISOString()
  const rij = { [lijst.id]: "'" + id, Door: cel(door), Tijdstip: nu, Verwijderd: '', Testmodus: '' }
  for (const [k, v] of Object.entries(waarden)) rij[k] = typeof v === 'string' ? cel(v) : v
  const tabs = await tabbladen(sid)
  if (!tabs.includes(lijst.tab)) await maakTab(sid, lijst.tab, lijst.kop)
  await voegToeOpNaam(sid, lijst.tab, lijst.kop, [rij])
}

export async function pasRijAan(kopie, lijst, id, waarden) {
  const sid = await controleer(kopie)
  const r = await zoekRij(sid, lijst.tab, lijst.id, id, [...Object.keys(waarden), 'Tijdstip'])
  await schrijfCellen(sid, [
    ...r.nieuw,
    ...Object.entries(waarden).map(([k, v]) => r.cel(k, typeof v === 'string' ? cel(v) : v)),
    r.cel('Tijdstip', new Date().toISOString()),
  ])
}

export async function zetRijWeg(kopie, lijst, id, weg) {
  const sid = await controleer(kopie)
  await zetVerwijderd(sid, lijst.tab, lijst.id, [id], weg)
}

// Aanwezigheid van schachten: één rij per activiteit met een JSON {schacht-ID: 'a'|'v'|'x'}.
export async function zetAanwezigheid(kopie, act, kaart) {
  const sid = await controleer(kopie)
  const tab = 'Schachten aanwezig', kop = ['Activiteit-ID', 'Activiteit', 'Aanwezigheid', 'Tijdstip', 'Testmodus']
  const tabs = await tabbladen(sid)
  if (!tabs.includes(tab)) await maakTab(sid, tab, kop)
  const w = await leesBlad(sid, tab)
  const k = (w[0] || []).map((x) => String(x ?? '').trim())
  const i = w.findIndex((r, j) => j > 0 && tekst(r[k.indexOf('Activiteit-ID')]) === act.id)
  const nu = new Date().toISOString()
  if (i < 0) {
    await voegToeOpNaam(sid, tab, kop, [{ 'Activiteit-ID': "'" + act.id, Activiteit: cel(act.titel + (act.datum ? ' (' + fdt(act.datum) + ')' : '')), Aanwezigheid: JSON.stringify(kaart), Tijdstip: nu, Testmodus: '' }])
  } else {
    await schrijfCellen(sid, [
      { tab, cel: kolom(k.indexOf('Aanwezigheid')) + (i + 1), waarde: JSON.stringify(kaart) },
      { tab, cel: kolom(k.indexOf('Tijdstip')) + (i + 1), waarde: nu },
    ])
  }
}
