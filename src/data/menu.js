// De opbouw van de app, zoals in de huidige app: welke functies er zijn, welke onderdelen elke functie
// heeft (in groepjes) en wat er op elke tegel staat. Menu, startscherm en functiepagina lezen allemaal hieruit.
import { FUNCTIE_DELEN, LIJSTEN } from './modules.js'
import { rijenVan } from './bron.js'
import { isKlaar, isVanMij } from './store.jsx'
import * as BK from '../google/boekhouding.js'

const EUR = new Intl.NumberFormat('nl-BE', { style: 'currency', currency: 'EUR' })
const zelfde = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase()
const vandaag = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) }

export const FUNCTIE_ICOON = { quaestor: 'coins', procantor: 'music', cantor: 'music', abactis: 'pencil', rp: 'megaphone', sport: 'trophy', dommor: 'scale', praeses: 'crown', vice: 'users' }

export const DEEL_ICOON = {
  lt: 'alarm-clock', act: 'calendar-check', pr: 'users', wj: 'calendar-range', cp: 'mic',
  sch: 'user-check', op: 'clipboard-list', aw: 'list-checks', stp: 'flag', sh: 'clock',
  vg: 'file-text', cm: 'message-square', ins: 'clipboard-check',
  li: 'music', lm: 'book-marked', ov: 'mic', dl: 'share-2',
  sp: 'heart', po: 'image', wo: 'briefcase',
  spa: 'trophy', si: 'clipboard-check', su: 'medal',
  rg: 'book-open', sf: 'gavel', sn: 'user-check',
  bk: 'banknote', att: 'list-checks', pot: 'hand-coins', bd: 'calendar-days', sd: 'receipt', bon: 'file-text', kas: 'calculator', kb: 'book-open', rap: 'file-text', wijz: 'clock',
}

// Voorbeeldfuncties met verzonnen namen, voor wie nog niet aangemeld is.
export const VOORBEELD = [
  { k: 'praeses', titel: 'Praeses', uitleg: 'Leidt de club en het praesidium: zit de vergaderingen voor, bewaakt de planning en verdeelt de functies.', wie: 'Jan Peeters', helpers: [] },
  { k: 'vice', titel: 'Vice-praeses', uitleg: 'Vervangt de praeses en begeleidt als schachtenmeester de schachten.', wie: 'Lynx', helpers: [] },
  { k: 'quaestor', titel: 'Quaestor', uitleg: 'Beheert de financiën: kassa en rekening, schulden van de leden, bonnetjes en facturen, en het financieel verslag voor de AV.', wie: 'Pim', helpers: ['Lynx'] },
  { k: 'abactis', titel: 'Ab-actis', uitleg: 'Neemt notities op vergaderingen en maakt de verslagen. Zorgt voor de communicatie en de inschrijvingen.', wie: 'Lies Janssens', helpers: [] },
  { k: 'procantor', titel: 'Procantor', uitleg: 'Leert de liederen aan en volgt op welke liederen de schachten kennen.', wie: '', helpers: [] },
  { k: 'rp', titel: 'Relatio publicatis', uitleg: 'Zoekt sponsors en regelt de werkopdrachten waarmee de club geld verdient.', wie: '', helpers: [] },
  { k: 'sport', titel: 'Sportpraeses', uitleg: 'Organiseert de sportactiviteiten van de club.', wie: '', helpers: [] },
  { k: 'dommor', titel: 'Dominus morum', uitleg: 'Bewaakt de orde en de tradities van de club, onder meer tijdens de cantus.', wie: '', helpers: [] },
]

export const functieNaam = (f) => (f.k === 'vice' ? 'Vice-praeses' : f.titel || f.k)
export const isMijnFunctie = (f, store) => !!f.wie && zelfde(f.wie, store.ik)

// Alle functies, die van jezelf eerst (zoals in het menu van de huidige app).
export function functieLijst(store) {
  const L = store.functies || VOORBEELD
  return [...L].sort((a, b) => (isMijnFunctie(b, store) ? 1 : 0) - (isMijnFunctie(a, store) ? 1 : 0))
}
export const mijnFuncties = (store) => functieLijst(store).filter((f) => isMijnFunctie(f, store))

// Open taken van een functie.
export const openTakenVan = (store, k) => store.taken.filter((t) => t.functie === k && !isKlaar(t)).length

// De onderdelen van een functie, in groepjes: [[groepnaam of '', [deel, ...]], ...]
const QUAESTOR_GROEPEN = [
  ['Tijdens een activiteit', ['bk', 'att', 'pot', 'kas']],
  ['Leden en geld', ['sd', 'bd', 'bon']],
  ['Boekhouding', ['kb', 'rap', 'wijz']],
]
export function groepen(k) {
  const naam = Object.fromEntries((FUNCTIE_DELEN[k] || []).map(([d, n]) => [d, n]))
  if (k === 'quaestor') return QUAESTOR_GROEPEN.map(([g, L]) => [g, L.filter((d) => naam[d]).map((d) => ({ d, naam: naam[d] }))]).filter(([, L]) => L.length)
  const L = (FUNCTIE_DELEN[k] || []).map(([d, n]) => ({ d, naam: n }))
  return L.length ? [['', L]] : []
}
export const delenVan = (k) => groepen(k).flatMap(([, L]) => L)

// Wat er op een tegel staat: [tekst, aantal]. Een aantal boven 0 maakt de tegel opvallender.
export function stand(store, k, d) {
  try {
    if (k === 'quaestor' && store.boekhouding) {
      const B = store.boekhouding.boekingen
      if (d === 'bk') return ['Betaling of schuld', 0]
      if (d === 'kas') return ['Na de activiteit', 0]
      if (d === 'kb') return ['Betalingen overnemen', 0]
      if (d === 'rap') return ['Voor de AV', 0]
      if (d === 'wijz') { const n = (store.boekhouding.wijzigingen || []).length; return [n === 1 ? '1 aanpassing' : `${n} aanpassingen`, 0] }
      if (d === 'bon') {
        if (store.modus === 'echt' && store.boekhouding.rol !== 'Quaestor') return ['Met een foto', 0]
        const T = BK.bonTeDoen(store.boekhouding.bonnetjes || [], B), n = T.filter((x) => !BK.bonTeBetalen(x)).length
        return [n ? `${n} te verwerken` : 'Met een foto', n]
      }
      if (d === 'att') return ['Lijst bijhouden', 0]
      if (d === 'pot') {
        const n = store.boekhouding.rol === 'Quaestor' || store.modus !== 'echt' ? (store.boekhouding.potten || []).filter((p) => !p.weg && p.st === 'wacht').length : 0
        return [n ? `${n} ter goedkeuring` : 'Kroegentocht of avond', n]
      }
      if (d === 'bd') {
        const n = B.filter((t) => t.datum === vandaag() && !t.weg && !t.storno && t.methode !== 'schuld').reduce((a, t) => a + t.v, 0)
        return [`Vandaag ${EUR.format(n)}`, 0]
      }
      if (d === 'sd') {
        const S = BK.schuldenPerLid(B), tot = S.reduce((a, o) => a + o.totaal, 0)
        return [S.length ? `${S.length} met schuld, ${EUR.format(tot)}` : 'Niemand met schuld', 0]
      }
    }
    if (d === 'lt') {
      const n = store.taken.filter((t) => !isKlaar(t) && t.deadline && t.deadline < vandaag()).length
      return [n ? `${n} te laat` : 'Niets te laat', n]
    }
    if (d === 'act') return ['Klaar voor de volgende weken?', 0]
    if (d === 'pr') return ['Wie doet wat', 0]
    if (d === 'wj') return ['Het hele jaar', 0]
    if (d === 'aw') return ['Per activiteit', 0]
    if (d === 'ov') return ['Een willekeurig lied per schacht', 0]
    if (d === 'dl') return ['Via WhatsApp', 0]
    if (d === 'vg') {
      const n = ((store.tabellen || {})['Vergaderingen'] || []).length
      return [n === 1 ? '1 vergadering' : `${n} vergaderingen`, 0]
    }
    if (LIJSTEN[d]) {
      let R = rijenVan(store, d)
      if (LIJSTEN[d].perFunctie) R = R.filter((r) => !r[LIJSTEN[d].perFunctie] || r[LIJSTEN[d].perFunctie] === k)
      return [!R.length ? 'Nog leeg' : R.length === 1 ? '1 item' : `${R.length} items`, 0]
    }
  } catch { /* geen gegevens */ }
  return ['', 0]
}

// Jouw open taken (voor het menu): [aantal, aantal te laat]
export function mijnTaken(store) {
  const L = store.taken.filter((t) => isVanMij(t, store.ik) && !isKlaar(t))
  return [L.length, L.filter((t) => t.deadline && t.deadline < vandaag()).length]
}

// Wat er bij een functie op jou wacht (zoals "Wacht op jou" in de huidige app): [{ naar, label, n }]
export function wachtOpJou(store, k) {
  const W = []
  const b = store.boekhouding
  if (k === 'quaestor' && b && (b.rol === 'Quaestor' || store.modus !== 'echt')) {
    const p = (b.potten || []).filter((x) => !x.weg && x.st === 'wacht').length
    if (p) W.push({ naar: '/functie/quaestor/pot', label: 'Pot ter goedkeuring', n: p })
    const lid = (n) => b.leden.find((m) => BK.sleutel(m.naam) === BK.sleutel(n))
    const boven = BK.schuldenPerLid(b.boekingen).filter((o) => BK.waarschuwing(b.lim, lid(o.naam)?.status || '', o.totaal)).length
    if (boven) W.push({ naar: '/functie/quaestor/sd', label: 'Leden boven hun schuldlimiet', n: boven })
    const T = BK.bonTeDoen(b.bonnetjes || [], b.boekingen), f = T.filter(BK.bonTeBetalen).length
    if (T.length - f) W.unshift({ naar: '/functie/quaestor/bon', label: 'Bonnetjes te verwerken', n: T.length - f })
    if (f) W.unshift({ naar: '/functie/quaestor/bon', label: 'Facturen te betalen', n: f })
    const a = BK.voorschottenOpen(b.boekingen).length
    if (a) W.push({ naar: '/functie/quaestor/bon', label: 'Voorschotten terug te betalen', n: a })
  }
  const t = openTakenVan(store, k)
  if (t) W.push({ naar: `/functie/${k}`, taken: true, label: `Open taken van ${k === 'vice' ? 'de vice-praeses' : 'de ' + String((store.functies || VOORBEELD).find((f) => f.k === k)?.titel || k).toLowerCase()}`, n: t })
  return W
}

// Klein label onder de clubnaam bovenaan: jouw functie(s), anders je rol.
export function kopLabel(store) {
  const M = mijnFuncties(store).map(functieNaam)
  if (M.length) return M.join(', ')
  const H = functieLijst(store).filter((f) => (f.helpers || []).some((h) => zelfde(h, store.ik)))
  if (H.length) return 'Helper ' + H.map((f) => functieNaam(f).toLowerCase()).join(', ')
  return store.echt ? 'Praesidium' : 'Voorbeeld'
}
