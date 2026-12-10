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

export const bonnetjes = [
  { id: 'b1', winkel: 'Colruyt', activiteit: 'a1', bedrag: 189.13, status: 'wacht op goedkeuring' },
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
