// Zet rijen uit de spreadsheets om naar gewone objecten. Werkt op kolomnamen, niet op posities,
// zodat extra kolommen of een andere volgorde niets breken.

export function rijen(waarden) {
  const [kop, ...rest] = waarden || []
  if (!kop) return []
  const K = kop.map((k) => String(k || '').trim())
  return rest
    .filter((r) => r && r.some((c) => c !== '' && c != null))
    .map((r) => Object.fromEntries(K.map((k, i) => [k, r[i] ?? ''])))
}

const tekst = (v) => String(v ?? '').replace(/^'/, '').trim()
const waar = (v) => v === true || /^(ja|true|waar|1|x)$/i.test(tekst(v))

// Datum als JJJJ-MM-DD, uit tekst, Belgische notatie of een getal van Sheets.
export function datum(v) {
  if (v === '' || v == null) return ''
  if (typeof v === 'number') {
    const d = new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 86400000)
    return d.toISOString().slice(0, 10)
  }
  const s = tekst(v)
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (m) return `${m[1]}-${m[2]}-${m[3]}`
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/)
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`
  return ''
}

// Tijdstip in de spreadsheet staat in UTC (eindigt op Z). Toon het in de eigen tijdzone.
export function lokaal(v) {
  const s = tekst(v)
  const d = /(Z|[+-]\d\d:?\d\d)$/.test(s) ? new Date(s) : null
  if (!d || isNaN(d)) return s.slice(0, 16)
  return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16)
}

const namen = (v) => tekst(v).split(/\s*,\s*/).filter(Boolean)
const levend = (r) => !waar(r['Verwijderd']) && !waar(r['Testmodus'])

export function activiteiten(w) {
  return rijen(w).filter(levend).map((r) => ({
    id: tekst(r['Activiteit-ID']),
    titel: tekst(r['Titel']),
    datum: datum(r['Datum']),
    tot: datum(r['Tot en met']),
    uur: tekst(r['Uur']),
    plaats: tekst(r['Plaats']),
    enkelPraesidium: waar(r['Alleen praesidium']),
    notitie: tekst(r['Notitie']),
    door: tekst(r['Door']),
  })).filter((a) => a.id && a.datum).sort((a, b) => a.datum.localeCompare(b.datum))
}

export function taken(w, opm = []) {
  const O = rijen(opm).filter(levend)
  return rijen(w).filter(levend).map((r) => {
    const id = tekst(r['Taak-ID'])
    const wie = /^iedereen$/i.test(tekst(r['Wie'])) ? [] : namen(r['Wie'])
    const allesKlaar = waar(r['Klaar'])
    return {
      id,
      titel: tekst(r['Taak']),
      wie,
      iedereen: /^iedereen$/i.test(tekst(r['Wie'])),
      deadline: datum(r['Deadline']),
      activiteit: tekst(r['Activiteit-ID']) || null,
      functie: tekst(r['Onderdeel']),
      door: tekst(r['Door']),
      notitie: tekst(r['Notitie']),
      klaar: allesKlaar ? wie.slice() : namen(r['Klaar door']),
      afgerond: allesKlaar,
      opmerkingen: O.filter((o) => tekst(o['Taak-ID']) === id).map((o) => ({
        id: tekst(o['Opmerking-ID']),
        door: tekst(o['Door']), tijd: lokaal(o['Tijdstip']), tekst: tekst(o['Opmerking']),
      })).sort((a, b) => a.tijd.localeCompare(b.tijd)),
    }
  }).filter((t) => t.id && t.titel)
}

export function functies(w) {
  return rijen(w).filter((r) => /^ja$/i.test(tekst(r['Actief'])) || waar(r['Actief'])).map((r) => ({
    k: tekst(r['Sleutel']),
    titel: tekst(r['Functie']),
    wie: tekst(r['Verantwoordelijke']),
    helpers: namen(r['Helpers']),
    rest: tekst(r['Praesidium']) || 'K',
    uitleg: tekst(r['Omschrijving']),
    map: tekst(r['Map']),
    instellingen: (() => { try { const o = JSON.parse(tekst(r['Instellingen']) || '{}'); return o && typeof o === 'object' ? o : {} } catch { return {} } })(),
  }))
}

export function liederen(w) {
  return rijen(w).filter(levend).map((r) => ({
    id: tekst(r['Lied-ID']),
    titel: tekst(r['Titel']),
    pagina: tekst(r['Nummer']),
    nieuw: tekst(r['Nummer nieuwe codex']),
  })).filter((l) => l.titel)
}

export function gebruikers(w) {
  return rijen(w).map((r) => ({
    naam: tekst(r['Gebruikersnaam']),
    rol: tekst(r['Rol']),
    status: tekst(r['Status']),
    email: tekst(r['E-mail']).toLowerCase(),
  })).filter((u) => u.naam)
}

// Een willekeurig tabblad als lijst van rijen (kolomnaam → tekst). Verwijderde en testrijen vallen weg.
// Datums (ook als getal van Sheets) worden JJJJ-MM-DD, uren UU:MM.
const DATUMKOL = /^(Datum|Deadline|Dag|Opvolgen op|Posten op|Geboortedatum)$/
const UURKOL = /^(Van|Tot)$/
function uur(v) {
  if (typeof v === 'number') { const m = Math.round(v * 1440); return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` }
  const s = tekst(v), x = s.match(/^(\d{1,2})[:.u](\d{2})/)
  return x ? `${x[1].padStart(2, '0')}:${x[2]}` : s
}
export function tabel(w) {
  return rijen(w).filter(levend).map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k,
    DATUMKOL.test(k) ? (datum(v) || tekst(v)) : UURKOL.test(k) ? uur(v) : tekst(v)])))
}
