// Alle lijsten per functie, zoals in de huidige app: welk tabblad, welke kolommen, welke velden.
// Eén bouwsteen (Lijst, Formulier) toont en bewaart ze allemaal. Kolomnamen en waarden zijn
// exact die van de huidige app, zodat beide apps dezelfde spreadsheet kunnen lezen.
//
// Veldtypes: tekst, lang (meerdere regels), datum, uur, getal, ja (vinkje), keuze, persoon,
// personen, activiteit, ref (rij uit een andere lijst), liederen (meerdere liederen).

const ja = (v) => /^(ja|true|waar|1|x)$/i.test(String(v ?? '').trim()) || v === true

export const SCHACHT_STATUS = [['schacht', 'Schacht'], ['ontgroend', 'Ontgroend'], ['gestopt', 'Gestopt']]
export const SPONSOR_STATUS = [['vragen', 'Nog te vragen'], ['gevraagd', 'Gevraagd, wacht op antwoord'], ['akkoord', 'Akkoord'], ['ontvangen', 'Ontvangen'], ['nee', 'Zegt nee']]
export const POST_SOORT = [['Affiche', 'Affiche'], ['Post', 'Post'], ['Story', 'Story'], ['Evenement', 'Evenement']]
export const POST_STATUS = [['maken', 'Nog te maken'], ['klaar', 'Klaar'], ['gepost', 'Gepost']]
export const WERK_STATUS = [['zoeken', 'Nog te zoeken'], ['aangevraagd', 'Aangevraagd'], ['bevestigd', 'Bevestigd'], ['gedaan', 'Gedaan, wacht op betaling'], ['betaald', 'Betaald']]
export const KANAAL = ['WhatsApp', 'Instagram', 'Facebook', 'Mail', 'Website', 'Andere'].map((x) => [x, x])
export const BERICHT_STATUS = [['idee', 'Idee'], ['klaar', 'Klaar om te posten'], ['verstuurd', 'Verstuurd']]
export const REGEL_CAT = ['Cantus', 'Kledij', 'Schachten', 'Club'].map((x) => [x, x])
export const RESULTAAT = [['gewonnen', 'Gewonnen'], ['verloren', 'Verloren'], ['gelijk', 'Gelijk']]
export const NOTITIE_SOORT = [['goed', 'Goed'], ['werkpunt', 'Werkpunt']]

const label = (opties, v) => (opties.find((o) => o[0] === v) || [, v])[1]

// Elke lijst: tab, id (ID-kolom), kop (alle kolommen in volgorde, voor een nieuw tabblad),
// velden (wat je invult), titel/sub (hoe een rij in de lijst verschijnt), sorteer.
export const LIJSTEN = {
  cm: {
    titel: 'Communicatie', enkel: 'bericht', tab: 'Communicatie', id: 'Bericht-ID',
    kop: ['Bericht-ID', 'Activiteit-ID', 'Kanaal', 'Titel', 'Tekst', 'Posten op', 'Status', 'Wie', 'Door', 'Tijdstip', 'Verwijderd', 'Testmodus'],
    velden: [
      { k: 'Titel', label: 'Titel', type: 'tekst', verplicht: true, max: 120 },
      { k: 'Kanaal', label: 'Kanaal', type: 'keuze', opties: KANAAL },
      { k: 'Activiteit-ID', label: 'Voor activiteit', type: 'activiteit' },
      { k: 'Tekst', label: 'Tekst', type: 'lang' },
      { k: 'Posten op', label: 'Posten op', type: 'datum' },
      { k: 'Status', label: 'Status', type: 'keuze', opties: BERICHT_STATUS, standaard: 'idee' },
      { k: 'Wie', label: 'Wie post het?', type: 'persoon' },
    ],
    rij: (r) => ({ titel: r['Titel'] || 'Bericht', sub: [r['Kanaal'], label(BERICHT_STATUS, r['Status'] || 'idee'), r['Posten op'] && 'posten ' + r['Posten op']] }),
    sorteer: (a, b) => (a['Posten op'] || '9').localeCompare(b['Posten op'] || '9'),
  },
  ins: {
    titel: 'Inschrijvingen', enkel: 'inschrijving', tab: 'Inschrijvingen', id: 'Inschrijving-ID',
    kop: ['Inschrijving-ID', 'Activiteit-ID', 'Activiteit', 'Naam', 'Betaald', 'Notitie', 'Door', 'Tijdstip', 'Verwijderd', 'Testmodus', 'Ingeschreven op'],
    velden: [
      { k: 'Activiteit-ID', label: 'Activiteit', type: 'activiteit', labelKol: 'Activiteit', verplicht: true },
      { k: 'Naam', label: 'Naam', type: 'tekst', verplicht: true, max: 80 },
      { k: 'Betaald', label: 'Betaald', type: 'ja' },
      { k: 'Notitie', label: 'Notitie', type: 'tekst', max: 200 },
    ],
    bijNieuw: (nu) => ({ 'Ingeschreven op': nu }),
    rij: (r, d) => ({ titel: r['Naam'], sub: [d.actNaam(r['Activiteit-ID']), ja(r['Betaald']) ? 'betaald' : 'nog niet betaald'] }),
    groep: (r, d) => d.actNaam(r['Activiteit-ID']) || 'Zonder activiteit',
  },
  sch: {
    titel: 'Schachten', enkel: 'schacht', tab: 'Schachten', id: 'Schacht-ID',
    kop: ['Schacht-ID', 'Naam', 'Peter', 'Jaar', 'Status', 'Examen', 'Notitie', 'Door', 'Tijdstip', 'Verwijderd', 'Testmodus', 'Liederen'],
    velden: [
      { k: 'Naam', label: 'Naam', type: 'tekst', verplicht: true, max: 80 },
      { k: 'Peter', label: 'Peter of meter', type: 'tekst', max: 80 },
      { k: 'Jaar', label: 'Schachtenjaar', type: 'getal', standaard: '1' },
      { k: 'Status', label: 'Status', type: 'keuze', opties: SCHACHT_STATUS, standaard: 'schacht' },
      { k: 'Notitie', label: 'Notitie', type: 'lang' },
    ],
    rij: (r) => ({ titel: r['Naam'], sub: [label(SCHACHT_STATUS, r['Status'] || 'schacht'), r['Peter'] && 'peter/meter ' + r['Peter']] }),
    sorteer: (a, b) => String(a['Naam']).localeCompare(String(b['Naam']), 'nl'),
  },
  op: {
    titel: 'Opdrachten', enkel: 'opdracht', tab: 'Opdrachten', id: 'Opdracht-ID',
    kop: ['Opdracht-ID', 'Titel', 'Omschrijving', 'Voor', 'Deadline', 'Klaar door', 'Door', 'Tijdstip', 'Verwijderd', 'Testmodus'],
    velden: [
      { k: 'Titel', label: 'Opdracht', type: 'tekst', verplicht: true, max: 120 },
      { k: 'Omschrijving', label: 'Omschrijving', type: 'lang' },
      { k: 'Voor', label: 'Voor wie', type: 'tekst', max: 120 },
      { k: 'Deadline', label: 'Deadline', type: 'datum' },
      { k: 'Klaar door', label: 'Klaar door (schachten)', type: 'schachten' },
    ],
    rij: (r) => ({ titel: r['Titel'], sub: [r['Voor'], r['Deadline'] && 'vóór ' + r['Deadline'], r['Klaar door'] && `klaar: ${r['Klaar door']}`] }),
    sorteer: (a, b) => (a['Deadline'] || '9').localeCompare(b['Deadline'] || '9'),
  },
  stp: {
    titel: 'Doop en schachtenweek', enkel: 'stap', tab: 'Stappenplan', id: 'Stap-ID',
    kop: ['Stap-ID', 'Titel', 'Activiteit-ID', 'Klaar', 'Notitie', 'Volgorde', 'Door', 'Tijdstip', 'Verwijderd', 'Testmodus'],
    velden: [
      { k: 'Titel', label: 'Stap', type: 'tekst', verplicht: true, max: 120 },
      { k: 'Activiteit-ID', label: 'Bij activiteit', type: 'activiteit' },
      { k: 'Klaar', label: 'Klaar', type: 'ja' },
      { k: 'Notitie', label: 'Notitie', type: 'lang' },
      { k: 'Volgorde', label: 'Volgorde', type: 'getal' },
    ],
    rij: (r, d) => ({ titel: r['Titel'], sub: [ja(r['Klaar']) ? 'klaar' : 'nog te doen', d.actNaam(r['Activiteit-ID'])] }),
    sorteer: (a, b) => (+a['Volgorde'] || 0) - (+b['Volgorde'] || 0),
  },
  sh: {
    titel: 'Shiften', enkel: 'shift', tab: 'Shiften', id: 'Shift-ID', perFunctie: 'Onderdeel',
    kop: ['Shift-ID', 'Activiteit-ID', 'Activiteit', 'Shift', 'Van', 'Tot', 'Plaatsen', 'Wie', 'Onderdeel', 'Door', 'Tijdstip', 'Verwijderd', 'Testmodus', 'Dag'],
    velden: [
      { k: 'Shift', label: 'Shift', type: 'tekst', verplicht: true, max: 80 },
      { k: 'Activiteit-ID', label: 'Activiteit', type: 'activiteit', labelKol: 'Activiteit' },
      { k: 'Dag', label: 'Dag', type: 'datum' },
      { k: 'Van', label: 'Van', type: 'uur' },
      { k: 'Tot', label: 'Tot', type: 'uur' },
      { k: 'Plaatsen', label: 'Aantal plaatsen', type: 'getal' },
      { k: 'Wie', label: 'Wie', type: 'personen' },
    ],
    rij: (r, d) => ({ titel: r['Shift'], sub: [d.actNaam(r['Activiteit-ID']), [r['Van'], r['Tot']].filter(Boolean).join(' tot '), r['Wie'] ? r['Wie'] : r['Plaatsen'] ? `${r['Plaatsen']} plaatsen vrij` : ''] }),
    sorteer: (a, b) => `${a['Dag']}${a['Van']}`.localeCompare(`${b['Dag']}${b['Van']}`),
  },
  sp: {
    titel: 'Sponsors', enkel: 'sponsor', tab: 'Sponsors', id: 'Sponsor-ID',
    kop: ['Sponsor-ID', 'Naam', 'Contactpersoon', 'Telefoon', 'E-mail', 'Wat ze geven', 'Bedrag', 'Wat wij doen', 'Status', 'Opvolgen op', 'Notitie', 'Werkjaar', 'Door', 'Tijdstip', 'Verwijderd', 'Testmodus'],
    velden: [
      { k: 'Naam', label: 'Naam', type: 'tekst', verplicht: true, max: 80 },
      { k: 'Status', label: 'Status', type: 'keuze', opties: SPONSOR_STATUS, standaard: 'vragen' },
      { k: 'Contactpersoon', label: 'Contactpersoon', type: 'tekst', max: 80 },
      { k: 'Telefoon', label: 'Telefoon', type: 'tekst', max: 40 },
      { k: 'E-mail', label: 'E-mail', type: 'tekst', max: 120 },
      { k: 'Wat ze geven', label: 'Wat ze geven', type: 'tekst', max: 200 },
      { k: 'Bedrag', label: 'Bedrag', type: 'tekst', max: 40 },
      { k: 'Wat wij doen', label: 'Wat wij in ruil doen', type: 'tekst', max: 200 },
      { k: 'Opvolgen op', label: 'Opvolgen op', type: 'datum' },
      { k: 'Notitie', label: 'Notitie', type: 'lang' },
    ],
    rij: (r) => ({ titel: r['Naam'], sub: [label(SPONSOR_STATUS, r['Status'] || 'vragen'), r['Wat ze geven'], r['Opvolgen op'] && 'opvolgen ' + r['Opvolgen op']] }),
    sorteer: (a, b) => String(a['Naam']).localeCompare(String(b['Naam']), 'nl'),
  },
  po: {
    titel: 'Posts en affiches', enkel: 'post', tab: 'Posts', id: 'Post-ID',
    kop: ['Post-ID', 'Activiteit-ID', 'Activiteit', 'Soort', 'Posten op', 'Status', 'Tekst', 'Door', 'Tijdstip', 'Verwijderd', 'Testmodus'],
    velden: [
      { k: 'Soort', label: 'Soort', type: 'keuze', opties: POST_SOORT, standaard: 'Post' },
      { k: 'Activiteit-ID', label: 'Voor activiteit', type: 'activiteit', labelKol: 'Activiteit' },
      { k: 'Posten op', label: 'Posten op', type: 'datum' },
      { k: 'Status', label: 'Status', type: 'keuze', opties: POST_STATUS, standaard: 'maken' },
      { k: 'Tekst', label: 'Tekst', type: 'lang' },
    ],
    rij: (r, d) => ({ titel: `${r['Soort'] || 'Post'}${d.actNaam(r['Activiteit-ID']) ? ', ' + d.actNaam(r['Activiteit-ID']) : ''}`, sub: [label(POST_STATUS, r['Status'] || 'maken'), r['Posten op'] && 'posten ' + r['Posten op']] }),
    sorteer: (a, b) => (a['Posten op'] || '9').localeCompare(b['Posten op'] || '9'),
  },
  wo: {
    titel: 'Werkopdrachten', enkel: 'werkopdracht', tab: 'Werkopdrachten', id: 'Opdracht-ID',
    kop: ['Opdracht-ID', 'Wat', 'Opdrachtgever', 'Contact', 'Datum', 'Uur', 'Plaats', 'Aantal mensen', 'Wie', 'Vergoeding', 'Status', 'Notitie', 'Door', 'Tijdstip', 'Verwijderd', 'Testmodus'],
    velden: [
      { k: 'Wat', label: 'Wat', type: 'tekst', verplicht: true, max: 120 },
      { k: 'Opdrachtgever', label: 'Opdrachtgever', type: 'tekst', max: 80 },
      { k: 'Contact', label: 'Contact', type: 'tekst', max: 120 },
      { k: 'Datum', label: 'Datum', type: 'datum' },
      { k: 'Uur', label: 'Uur', type: 'tekst', max: 40 },
      { k: 'Plaats', label: 'Plaats', type: 'tekst', max: 80 },
      { k: 'Aantal mensen', label: 'Aantal mensen nodig', type: 'getal' },
      { k: 'Wie', label: 'Wie gaat', type: 'personen' },
      { k: 'Vergoeding', label: 'Vergoeding', type: 'tekst', max: 40 },
      { k: 'Status', label: 'Status', type: 'keuze', opties: WERK_STATUS, standaard: 'aangevraagd' },
      { k: 'Notitie', label: 'Notitie', type: 'lang' },
    ],
    rij: (r) => ({ titel: r['Wat'], sub: [label(WERK_STATUS, r['Status'] || 'aangevraagd'), r['Datum'], r['Vergoeding']] }),
    sorteer: (a, b) => (a['Datum'] || '9').localeCompare(b['Datum'] || '9'),
  },
  spa: {
    titel: 'Sportactiviteiten', enkel: 'sportactiviteit', tab: 'Sport', id: 'Sport-ID',
    kop: ['Sport-ID', 'Activiteit-ID', 'Activiteit', 'Sport', 'Datum', 'Waar', 'Ploegen', 'Door', 'Tijdstip', 'Verwijderd', 'Testmodus'],
    velden: [
      { k: 'Sport', label: 'Sport', type: 'tekst', verplicht: true, max: 80 },
      { k: 'Activiteit-ID', label: 'Bij activiteit', type: 'activiteit', labelKol: 'Activiteit' },
      { k: 'Datum', label: 'Datum', type: 'datum' },
      { k: 'Waar', label: 'Waar', type: 'tekst', max: 80 },
    ],
    rij: (r) => ({ titel: r['Sport'], sub: [r['Datum'], r['Waar']] }),
    sorteer: (a, b) => (a['Datum'] || '9').localeCompare(b['Datum'] || '9'),
  },
  si: {
    titel: 'Inschrijvingen sport', enkel: 'inschrijving', tab: 'Sportinschrijvingen', id: 'Inschrijving-ID',
    kop: ['Inschrijving-ID', 'Sport-ID', 'Sport', 'Naam', 'Door', 'Tijdstip', 'Verwijderd', 'Testmodus'],
    velden: [
      { k: 'Sport-ID', label: 'Sport', type: 'ref', naar: 'spa', labelKol: 'Sport', verplicht: true },
      { k: 'Naam', label: 'Naam', type: 'tekst', verplicht: true, max: 80 },
    ],
    rij: (r) => ({ titel: r['Naam'], sub: [r['Sport']] }),
    groep: (r) => r['Sport'] || 'Zonder sport',
  },
  su: {
    titel: 'Uitslagen', enkel: 'uitslag', tab: 'Uitslagen', id: 'Uitslag-ID',
    kop: ['Uitslag-ID', 'Sport-ID', 'Sport', 'Datum', 'Wedstrijd', 'Score', 'Resultaat', 'Door', 'Tijdstip', 'Verwijderd', 'Testmodus'],
    velden: [
      { k: 'Wedstrijd', label: 'Wedstrijd', type: 'tekst', verplicht: true, max: 120 },
      { k: 'Sport-ID', label: 'Sport', type: 'ref', naar: 'spa', labelKol: 'Sport' },
      { k: 'Datum', label: 'Datum', type: 'datum' },
      { k: 'Score', label: 'Score', type: 'tekst', max: 40 },
      { k: 'Resultaat', label: 'Resultaat', type: 'keuze', opties: RESULTAAT },
    ],
    rij: (r) => ({ titel: r['Wedstrijd'], sub: [r['Sport'], r['Score'], r['Resultaat']] }),
    sorteer: (a, b) => (b['Datum'] || '').localeCompare(a['Datum'] || ''),
  },
  rg: {
    titel: 'Regels en tradities', enkel: 'regel', tab: 'Regels', id: 'Regel-ID',
    kop: ['Regel-ID', 'Categorie', 'Regel', 'Uitleg', 'Volgorde', 'Door', 'Tijdstip', 'Verwijderd', 'Testmodus'],
    velden: [
      { k: 'Regel', label: 'Regel', type: 'tekst', verplicht: true, max: 200 },
      { k: 'Categorie', label: 'Categorie', type: 'keuze', opties: REGEL_CAT, standaard: 'Cantus' },
      { k: 'Uitleg', label: 'Uitleg', type: 'lang' },
      { k: 'Volgorde', label: 'Volgorde', type: 'getal' },
    ],
    rij: (r) => ({ titel: r['Regel'], sub: [r['Uitleg']] }),
    groep: (r) => r['Categorie'] || 'Andere',
    sorteer: (a, b) => (+a['Volgorde'] || 0) - (+b['Volgorde'] || 0),
  },
  sf: {
    titel: 'Cantus en straffen', enkel: 'straf', tab: 'Straffen', id: 'Straf-ID',
    kop: ['Straf-ID', 'Activiteit-ID', 'Datum', 'Wie', 'Waarom', 'Straf', 'Afgehandeld', 'Door', 'Tijdstip', 'Verwijderd', 'Testmodus'],
    velden: [
      { k: 'Wie', label: 'Wie', type: 'tekst', verplicht: true, max: 80 },
      { k: 'Waarom', label: 'Waarom', type: 'tekst', verplicht: true, max: 200 },
      { k: 'Straf', label: 'Straf', type: 'tekst', max: 200 },
      { k: 'Activiteit-ID', label: 'Op activiteit', type: 'activiteit' },
      { k: 'Datum', label: 'Datum', type: 'datum' },
      { k: 'Afgehandeld', label: 'Afgehandeld', type: 'ja' },
    ],
    rij: (r) => ({ titel: `${r['Wie']}: ${r['Waarom']}`, sub: [r['Straf'], ja(r['Afgehandeld']) ? 'afgehandeld' : 'open'] }),
    sorteer: (a, b) => (b['Datum'] || '').localeCompare(a['Datum'] || ''),
  },
  sn: {
    titel: 'Schachten opvolgen', enkel: 'notitie', tab: 'Schachtnotities', id: 'Notitie-ID',
    kop: ['Notitie-ID', 'Schacht-ID', 'Schacht', 'Datum', 'Soort', 'Notitie', 'Door', 'Tijdstip', 'Verwijderd', 'Testmodus'],
    velden: [
      { k: 'Schacht-ID', label: 'Schacht', type: 'ref', naar: 'sch', labelKol: 'Schacht', verplicht: true },
      { k: 'Soort', label: 'Soort', type: 'keuze', opties: NOTITIE_SOORT, standaard: 'goed' },
      { k: 'Notitie', label: 'Notitie', type: 'lang', verplicht: true },
      { k: 'Datum', label: 'Datum', type: 'datum', vandaag: true },
    ],
    rij: (r) => ({ titel: r['Notitie'], sub: [r['Soort'] === 'werkpunt' ? 'werkpunt' : 'goed', r['Datum']] }),
    groep: (r) => r['Schacht'] || 'Zonder schacht',
    sorteer: (a, b) => (b['Datum'] || '').localeCompare(a['Datum'] || ''),
  },
  cp: {
    titel: 'Cantus voorzitten', enkel: 'cantusprogramma', tab: 'Cantusprogramma', id: 'Programma-ID',
    kop: ['Programma-ID', 'Activiteit-ID', 'Datum', 'Titel', 'Liederen', 'Notitie', 'Door', 'Tijdstip', 'Verwijderd', 'Testmodus', 'Google Doc'],
    velden: [
      { k: 'Titel', label: 'Titel', type: 'tekst', verplicht: true, max: 120 },
      { k: 'Activiteit-ID', label: 'Cantus', type: 'activiteit' },
      { k: 'Datum', label: 'Datum', type: 'datum' },
      { k: 'Liederen', label: 'Liederen (in volgorde)', type: 'liederen', json: true },
      { k: 'Notitie', label: 'Notitie', type: 'lang' },
    ],
    rij: (r, d) => ({ titel: r['Titel'], sub: [r['Datum'], `${d.lijstJson(r['Liederen']).length} liederen`] }),
    sorteer: (a, b) => (b['Datum'] || '').localeCompare(a['Datum'] || ''),
  },
  li: {
    titel: 'Liederen', enkel: 'lied', tab: 'Liederen', id: 'Lied-ID',
    kop: ['Lied-ID', 'Titel', 'Nummer', 'Categorie', 'Link', 'Notitie', 'Verplicht', 'Door', 'Tijdstip', 'Verwijderd', 'Testmodus', 'Nummer nieuwe codex'],
    velden: [
      { k: 'Titel', label: 'Titel', type: 'tekst', verplicht: true, max: 120 },
      { k: 'Nummer', label: 'Pagina (codex)', type: 'tekst', max: 20 },
      { k: 'Nummer nieuwe codex', label: 'Pagina (nieuwe codex)', type: 'tekst', max: 20 },
      { k: 'Categorie', label: 'Categorie', type: 'tekst', max: 60 },
      { k: 'Verplicht', label: 'Verplicht voor schachten', type: 'ja' },
      { k: 'Link', label: 'Link', type: 'tekst', max: 300 },
      { k: 'Notitie', label: 'Notitie', type: 'lang' },
    ],
    rij: (r) => ({ titel: r['Titel'], sub: [r['Nummer'] && 'p. ' + r['Nummer'], r['Nummer nieuwe codex'] && 'nieuwe codex ' + r['Nummer nieuwe codex'], ja(r['Verplicht']) && 'verplicht'] }),
    groep: (r) => r['Categorie'] || 'Zonder categorie',
    sorteer: (a, b) => (parseInt(a['Nummer']) || 9999) - (parseInt(b['Nummer']) || 9999) || String(a['Titel']).localeCompare(String(b['Titel']), 'nl'),
  },
  lm: {
    titel: 'Vorige keren aangeleerd', enkel: 'moment', tab: 'Aanleren', id: 'Moment-ID',
    kop: ['Moment-ID', 'Activiteit-ID', 'Datum', 'Wat', 'Liederen', 'Aanwezig', 'Notitie', 'Door', 'Tijdstip', 'Verwijderd', 'Testmodus'],
    velden: [
      { k: 'Wat', label: 'Wat', type: 'tekst', max: 120, standaard: 'Oefenen' },
      { k: 'Datum', label: 'Datum', type: 'datum', vandaag: true },
      { k: 'Activiteit-ID', label: 'Op activiteit', type: 'activiteit' },
      { k: 'Liederen', label: 'Liederen', type: 'liederen', scheiding: ',' },
      { k: 'Aanwezig', label: 'Aanwezige schachten', type: 'schachten' },
      { k: 'Notitie', label: 'Notitie', type: 'lang' },
    ],
    rij: (r, d) => ({ titel: r['Wat'] || 'Oefenen', sub: [r['Datum'], `${d.lijst(r['Liederen']).length} liederen`] }),
    sorteer: (a, b) => (b['Datum'] || '').localeCompare(a['Datum'] || ''),
  },
  ll: {
    titel: 'Ledenlijst', enkel: 'lid', tab: 'Ledenlijst', id: 'Lid-ID',
    kop: ['Lid-ID', 'Clubnaam', 'Naam', 'Straat', 'Postcode en plaats', 'Geboortedatum', 'Telefoon', 'E-mail', 'Toetredingsjaar', 'Erelid', 'Overleden', 'Opmerking', 'Door', 'Tijdstip', 'Verwijderd', 'Testmodus', 'Status', 'Boekhouding-ID'],
    velden: [
      { k: 'Clubnaam', label: 'Clubnaam', type: 'tekst', verplicht: true, max: 80 },
      { k: 'Naam', label: 'Naam', type: 'tekst', max: 120 },
      { k: 'Status', label: 'Status', type: 'tekst', max: 60 },
      { k: 'Toetredingsjaar', label: 'Toetredingsjaar', type: 'tekst', max: 20 },
      { k: 'Telefoon', label: 'Telefoon', type: 'tekst', max: 40 },
      { k: 'E-mail', label: 'E-mail', type: 'tekst', max: 120 },
      { k: 'Straat', label: 'Straat en nummer', type: 'tekst', max: 120 },
      { k: 'Postcode en plaats', label: 'Postcode en plaats', type: 'tekst', max: 80 },
      { k: 'Geboortedatum', label: 'Geboortedatum', type: 'datum' },
      { k: 'Erelid', label: 'Erelid', type: 'ja' },
      { k: 'Overleden', label: 'Overleden', type: 'ja' },
      { k: 'Opmerking', label: 'Opmerking', type: 'lang' },
    ],
    rij: (r) => ({ titel: r['Clubnaam'], sub: [r['Naam'], r['Status'], ja(r['Erelid']) && 'erelid', ja(r['Overleden']) && 'overleden'] }),
    sorteer: (a, b) => String(a['Clubnaam']).localeCompare(String(b['Clubnaam']), 'nl'),
  },
}

// Welke lijsten en overzichten horen bij welke functie (zelfde indeling als de huidige app).
export const FUNCTIE_DELEN = {
  praeses: [['lt', 'Te laat en opvolgen'], ['act', 'Komende activiteiten'], ['pr', 'Het praesidium'], ['wj', 'Het werkjaar'], ['cp', 'Cantus voorzitten']],
  vice: [['sch', 'Schachten'], ['op', 'Opdrachten'], ['aw', 'Aanwezigheid'], ['stp', 'Doop en schachtenweek'], ['sh', 'Shiften']],
  abactis: [['vg', 'Vergaderingen'], ['cm', 'Communicatie'], ['ins', 'Inschrijvingen']],
  procantor: [['li', 'Liederen'], ['lm', 'Vorige keren aangeleerd'], ['ov', 'Overhoren'], ['dl', 'Stand delen']],
  rp: [['sp', 'Sponsors'], ['po', 'Posts en affiches'], ['wo', 'Werkopdrachten'], ['sh', 'Shiften']],
  sport: [['spa', 'Sportactiviteiten'], ['si', 'Inschrijvingen'], ['su', 'Uitslagen']],
  quaestor: [['bk', 'Boeken'], ['att', 'Aanwezigheid'], ['pot', 'Pot'], ['kas', 'Kassa tellen'], ['sd', 'Schulden'], ['bd', 'Per dag'], ['bon', 'Bonnetjes en facturen'], ['kb', 'Kas- en bankboek'], ['rap', 'Verslag'], ['wijz', 'Wijzigingen']],
  dommor: [['rg', 'Regels en tradities'], ['sf', 'Cantus en straffen'], ['sn', 'Schachten opvolgen']],
}

// Alle tabbladen die de app uit de praesidium-spreadsheet leest.
export const TABBLADEN = [...new Set(Object.values(LIJSTEN).map((l) => l.tab)), 'Schachten aanwezig', 'Vergaderingen']
