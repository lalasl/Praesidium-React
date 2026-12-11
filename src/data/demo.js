// Voorbeeldgegevens met verzonnen namen. Later komen hier de echte gegevens uit Google.
export const club = { naam: 'Voorbeeldclub', kort: 'VC', werkjaar: '2026–2027' }

export const ik = 'Pim'

export const leden = [
  { naam: 'Pim', functie: 'Quaestor' },
  { naam: 'Lynx', functie: 'Cantor' },
  { naam: 'Jan Peeters', functie: 'Praeses' },
  { naam: 'Lies Janssens', functie: 'Ab actis' },
]

export const activiteiten = [
  { id: 'a1', titel: 'Kerstcantus', datum: '2026-12-10', uur: '20:00', plaats: 'Zaal De Kroon' },
  { id: 'a2', titel: 'Kerstmarkt-shift', datum: '2026-12-19', uur: '14:00', plaats: 'Grote Markt' },
  { id: 'a3', titel: 'Nieuwjaarsreceptie', datum: '2027-01-08', uur: '19:30', plaats: 'Clublokaal' },
]

export const taken = [
  { id: 't1', titel: 'Vaten bestellen', wie: ['Pim'], deadline: '2026-12-07', activiteit: 'a1', klaar: [], opmerkingen: [] },
  { id: 't2', titel: 'Liedboekjes kopiëren', wie: ['Lynx', 'Pim'], deadline: '2026-12-10', activiteit: 'a1', klaar: [],
    opmerkingen: [
      { door: 'Lynx', tijd: '2026-12-07T21:14', tekst: 'Copyshop sluit om 18u, ik ga morgen na de les.' },
    ] },
  { id: 't3', titel: 'Affiche kerstcantus', wie: ['Pim'], deadline: '2026-12-11', activiteit: 'a1', klaar: [], opmerkingen: [] },
  { id: 't4', titel: 'Zaal afrekenen', wie: ['Jan Peeters', 'Pim'], deadline: '2026-12-14', activiteit: 'a1', klaar: [], opmerkingen: [] },
  { id: 't5', titel: 'Shiftlijst rondsturen', wie: ['Lies Janssens'], deadline: '2026-12-12', activiteit: 'a2', klaar: [], opmerkingen: [] },
  { id: 't6', titel: 'Drank tellen', wie: ['Jan Peeters'], deadline: '2026-12-05', activiteit: null, klaar: [], opmerkingen: [] },
]

export const liederen = [
  { id: 'l1', titel: 'Gaudeamus igitur', pagina: '12' },
  { id: 'l2', titel: 'Io vivat', pagina: '1' },
  { id: 'l3', titel: 'Stille nacht (studentikoos)', pagina: '214' },
]


export const kas = [840, 905, 880, 990, 1040, 1095, 1152]

// Voorbeeldrijen voor de lijsten per functie (verzonnen namen), in dezelfde kolommen als de spreadsheet.
export const tabellen = {
  Schachten: [
    { 'Schacht-ID': 's1', Naam: 'Bram', Peter: 'Lynx', Jaar: '1', Status: 'schacht', Liederen: '{"l1":1}' },
    { 'Schacht-ID': 's2', Naam: 'Fien', Peter: 'Pim', Jaar: '1', Status: 'schacht', Liederen: '{"l1":1,"l2":1}' },
    { 'Schacht-ID': 's3', Naam: 'Wout', Peter: 'Jan Peeters', Jaar: '1', Status: 'schacht', Liederen: '' },
  ],
  Liederen: [
    { 'Lied-ID': 'l1', Titel: 'Gaudeamus igitur', Nummer: '12', Categorie: 'Klassiekers', Verplicht: 'ja' },
    { 'Lied-ID': 'l2', Titel: 'Io vivat', Nummer: '1', Categorie: 'Klassiekers', Verplicht: 'ja' },
    { 'Lied-ID': 'l3', Titel: 'Stille nacht (studentikoos)', Nummer: '214', Categorie: 'Kerst', Verplicht: '' },
  ],
  Sponsors: [
    { 'Sponsor-ID': 'sp1', Naam: 'Bakkerij Het Gouden Brood', Contactpersoon: 'Mevr. Claes', Status: 'gevraagd', 'Wat ze geven': 'Broodjes voor de cantus', 'Opvolgen op': '2026-12-15' },
  ],
  Regels: [
    { 'Regel-ID': 'r1', Categorie: 'Cantus', Regel: 'Niet spreken tijdens een lied', Uitleg: 'Wie spreekt, krijgt een straf van de senior.', Volgorde: '1' },
  ],
}

// Voorbeeldboekhouding (verzonnen). In het echt komt dit uit de testkopie van de boekhouding.
const d0 = new Date(), dag = (n) => { const x = new Date(d0 - d0.getTimezoneOffset() * 6e4); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10) }
const bk = (id, n, naam, h, s, methode, v, extra = {}) => ({ id, datum: dag(n), naam, oms: '', h, s, methode, v, type: 'boeking', ref: '', wie: 'Pim', ts: Date.parse(dag(n) + 'T20:00:00'), rol: 'Quaestor', adv: '', chk: false, storno: false, uitgave: false, ...extra })
export const boekhouding = {
  rol: 'Quaestor',
  afgesloten: false,
  werkjaar: '',
  lim: {},
  rmd: {},
  statussen: ['Actief lid', 'Schacht', 'Oud-lid'],
  leden: [
    { id: 'm1', naam: 'Bram', status: 'Schacht', tel: '' },
    { id: 'm2', naam: 'Fien', status: 'Schacht', tel: '' },
    { id: 'm3', naam: 'Jonas', status: 'Actief lid', tel: '0470 12 34 56', rem: null, rn: 'Jonas Verlinden' },
    { id: 'm4', naam: 'Lotte', status: 'Oud-lid', tel: '' },
  ],
  prijzen: [
    { h: 'Cantus', s: '', p: { 'actief lid': 5, schacht: 2, 'oud-lid': 6 } },
    { h: 'Cantus', s: 'Kerstcantus', p: { 'actief lid': 7, schacht: 3, 'oud-lid': 8 } },
    { h: 'Lidgeld', s: '', p: { 'actief lid': 20, schacht: 20, 'oud-lid': 10 } },
  ],
  cats: { h: ['Cantus', 'Lidgeld', 'Andere'], s: ['Kerstcantus', 'Introcantus'], m: { Kerstcantus: 'Cantus', Introcantus: 'Cantus' } },
  bonnetjes: [
    { id: 'bn1', datum: dag(-2), winkel: 'Colruyt', totaal: 48.6, items: '', oms: 'Drank kerstcantus', wie: 'Lynx', ts: Date.parse(dag(-2) + 'T18:00:00'), status: 'Nieuw', txid: '', adv: 'Lynx', s: 'Kerstcantus', h: 'Cantus', soort: '', pay: 'adv', full: 0 },
    { id: 'bn2', datum: dag(-1), winkel: 'Drukkerij De Pers', totaal: 120, items: '', oms: 'Affiches', wie: 'Pim', ts: Date.parse(dag(-1) + 'T10:00:00'), status: 'Nieuw', txid: '', adv: '', s: '', h: 'Andere', soort: '', pay: 'open', full: 0 },
  ],
  boekingen: [
    bk('b1', -30, 'Jonas', 'Cantus', 'Introcantus', 'schuld', 5),
    bk('b2', -30, 'Lotte', 'Cantus', 'Introcantus', 'cash', 6),
    bk('b3', 0, 'Bram', 'Cantus', 'Kerstcantus', 'cash', 3),
  ],
  potten: [],
  aanw: [
    { id: 'a1', datum: dag(0), h: 'Cantus', s: 'Kerstcantus', door: 'Pim', notitie: '', weg: false, ts: Date.parse(dag(0) + 'T19:00:00'), p: [{ n: 'Fien', ts: Date.parse(dag(0) + 'T19:30:00'), door: 'Pim', weg: false }] },
  ],
}
