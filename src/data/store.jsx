import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import * as demo from './demo.js'
import { haalToken, afmelden as gAfmelden, heeftToken } from '../google/auth.js'
import { voorbereiden, verkenKopie, duidMappenAan, bouwKopie, laadKopie } from '../google/laden.js'
import * as S from '../google/schrijven.js'
import { LIJSTEN } from './modules.js'
import * as BK from '../google/boekhouding.js'
import { boekActies } from './boekacties.js'

// Alles wat deze app in de browser bewaart, krijgt het voorvoegsel "pr2:".
// Zo botst het nooit met de huidige app, die op hetzelfde adres draait.
const KEY_DEMO = 'pr2:taken'

function laadDemo() {
  let taken = demo.taken
  try {
    const t = JSON.parse(localStorage.getItem(KEY_DEMO))
    if (Array.isArray(t)) taken = t
  } catch { /* niets bewaard */ }
  return { modus: 'demo', ...demo, boekhouding: { ...demo.boekhouding, boekingen: BK.koppel(demo.boekhouding.boekingen) }, functies: null, taken }
}

const Ctx = createContext(null)

export function StoreProvider({ children }) {
  const [data, setData] = useState(laadDemo)
  const [status, setStatus] = useState({ bezig: false, fout: '', tekst: '' })
  const [kopieNodig, setKopieNodig] = useState(null)
  const [bewaren, setBewaren] = useState(0)
  // Net afgevinkte taken blijven 6 seconden in hun lijst staan, met "Ongedaan maken" erbij.
  const [net, setNet] = useState([])
  const netUit = (id) => setNet((L) => L.filter((x) => x !== id))
  const netAan = (id) => { setNet((L) => [...L.filter((x) => x !== id), id]); setTimeout(() => netUit(id), 6000) }
  const rij = useRef(Promise.resolve())
  const wacht = useRef({})
  // Altijd de nieuwste gegevens, ook voor een "Ongedaan maken" die vlak na een wijziging komt.
  const laatste = useRef(data)
  laatste.current = data
  // Gaat de app naar de achtergrond, dan wordt wat nog wacht meteen geschreven.
  useEffect(() => {
    const h = () => { if (document.visibilityState === 'hidden') Object.values(wacht.current).forEach((w) => { clearTimeout(w.t); w.nu() }) }
    document.addEventListener('visibilitychange', h)
    return () => document.removeEventListener('visibilitychange', h)
  }, [])

  useEffect(() => {
    if (data.modus !== 'demo') return
    try { localStorage.setItem(KEY_DEMO, JSON.stringify(data.taken)) } catch { /* privémodus */ }
  }, [data])

  const laad = useCallback(async (interactief) => {
    setStatus({ bezig: true, fout: '', tekst: 'Gegevens van je testkopie laden…' })
    try {
      if (interactief) await haalToken({ hint: localStorage.getItem('pr2:hint') || '' })
      const v = await voorbereiden()
      try { localStorage.setItem('pr2:hint', v.email) } catch { /* niets */ }
      if (!v.kopie) {
        setKopieNodig({ clubs: v.clubs, email: v.email })
        setStatus({ bezig: false, fout: '', tekst: '' })
        return
      }
      setKopieNodig(null)
      setData(await laadKopie(v.kopie, v.email))
      setStatus({ bezig: false, fout: '', tekst: '' })
    } catch (e) {
      setStatus({ bezig: false, fout: e.message || String(e), tekst: '' })
    }
  }, [])

  // Een testkopie maken gaat in stappen: eerst de mappen bekijken. Zijn er mappen die de app niet
  // mag zien, dan vraagt het scherm Meer om ze aan te duiden (mappenNodig). Daarna bouwen.
  const [mappenNodig, setMappenNodig] = useState(null) // { plan, oud, email }
  const toon = (tekst) => setStatus({ bezig: true, fout: '', tekst })
  const klaar = () => setStatus({ bezig: false, fout: '', tekst: '' })
  const fout = (e) => setStatus({ bezig: false, fout: e.message || String(e), tekst: '' })

  const bouwEnLaad = useCallback(async (plan, oud, email) => {
    const kopie = await bouwKopie(plan, oud, toon)
    setMappenNodig(null)
    setKopieNodig(null)
    setData(await laadKopie(kopie, email))
    klaar()
  }, [])

  const start = useCallback(async (club, oud, email) => {
    toon('De mappen van je club bekijken…')
    const plan = await verkenKopie(club, toon)
    if (plan.onbekend.length) { setMappenNodig({ plan, oud, email }); klaar(); return }
    await bouwEnLaad(plan, oud, email)
  }, [bouwEnLaad])

  const maakTestkopie = useCallback(async (gid) => {
    const clubs = kopieNodig?.clubs || []
    const club = clubs.find((c) => c.gid === gid) || clubs[0]
    if (!club) return setStatus({ bezig: false, fout: 'Er is geen club gevonden bij dit Google-account. Open eerst één keer de huidige app met dit account.', tekst: '' })
    try { await start(club, null, kopieNodig.email) } catch (e) { fout(e) }
  }, [kopieNodig, start])

  const vernieuwKopie = useCallback(async () => {
    if (data.modus !== 'echt') return
    try {
      toon('De mappen van je club bekijken…')
      const v = await voorbereiden()
      const club = v.clubs.find((c) => c.gid === data.kopie.bron)
      if (!club) throw new Error('De oorspronkelijke club is niet meer gevonden.')
      await start(club, data.kopie, v.email)
    } catch (e) { fout(e) }
  }, [data, start])

  const mappenAanduiden = useCallback(async () => {
    if (!mappenNodig) return
    try {
      const plan = await duidMappenAan(mappenNodig.plan, toon)
      setMappenNodig({ ...mappenNodig, plan })
      if (!plan.onbekend.length) await bouwEnLaad(plan, mappenNodig.oud, mappenNodig.email)
      else klaar()
    } catch (e) { fout(e) }
  }, [mappenNodig, bouwEnLaad])

  const tochMaken = useCallback(async () => {
    if (!mappenNodig) return
    try { await bouwEnLaad(mappenNodig.plan, mappenNodig.oud, mappenNodig.email) } catch (e) { fout(e) }
  }, [mappenNodig, bouwEnLaad])

  // Nog aangemeld in dit tabblad? Dan meteen de echte gegevens laden.
  useEffect(() => { if (heeftToken()) laad(false) }, [laad])

  const wijzigTaak = (id, fn) => setData((d) => ({ ...d, taken: d.taken.map((t) => (t.id === id ? fn(t) : t)) }))

  // Schrijft naar de testkopie, één ding tegelijk en in volgorde. Het scherm past zich meteen aan;
  // lukt het bewaren niet, dan zet de app de vorige toestand terug en toont ze waarom.
  const bewaar = (werk, terug, wat) => {
    setBewaren((n) => n + 1)
    rij.current = rij.current.then(werk).catch((e) => {
      terug()
      setStatus({ bezig: false, fout: `${wat} is niet bewaard: ${e.message || e}`, tekst: '' })
    }).finally(() => setBewaren((n) => n - 1))
  }

  const zetKlaar = (id, naam, aan) => {
    const oud = data.taken.find((t) => t.id === id)
    if (!oud) return
    if (aan) netAan(id); else netUit(id)
    wijzigTaak(id, (t) => ({ ...t, afgerond: aan ? t.afgerond : false, klaar: aan ? [...new Set([...t.klaar, naam])] : t.klaar.filter((n) => n !== naam) }))
    if (data.modus !== 'echt') return
    const kopie = data.kopie, alle = data.namen || data.leden.map((l) => l.naam)
    bewaar(async () => {
      const r = await S.zetTaakKlaar(kopie, id, naam, aan, alle)
      wijzigTaak(id, (t) => ({ ...t, ...r }))
    }, () => wijzigTaak(id, () => oud), aan ? 'Afvinken' : 'Ongedaan maken')
  }

  // ---------- taken toevoegen, aanpassen, verwijderen ----------
  const sorteer = (L) => [...L].sort((a, b) => a.localeCompare(b, 'nl', { sensitivity: 'base' }))
  const alleNamen = () => data.namen || data.leden.map((l) => l.naam)

  // v = { titel, iedereen, wie, deadline, notitie, functie, activiteit (ID of null) }. Geeft het ID terug.
  const bewaarTaak = (id, v) => {
    const wie = v.iedereen ? alleNamen() : sorteer(v.wie)
    const act = data.activiteiten.find((a) => a.id === v.activiteit) || null
    const baas = isBaas(data)
    if (!id) {
      const nieuw = crypto.randomUUID ? crypto.randomUUID() : 'd' + Date.now()
      const t = { id: nieuw, titel: v.titel, wie, iedereen: v.iedereen, deadline: v.deadline, activiteit: act?.id || null,
        functie: v.functie || '', door: data.ik, notitie: v.notitie, klaar: [], afgerond: false, opmerkingen: [] }
      setData((d) => ({ ...d, taken: [...d.taken, t] }))
      if (data.modus === 'echt') {
        const kopie = data.kopie, ik = data.ik
        bewaar(() => S.nieuweTaak(kopie, { ...v, id: nieuw, activiteit: act }, ik),
          () => setData((d) => ({ ...d, taken: d.taken.filter((x) => x.id !== nieuw) })), 'De nieuwe taak')
      }
      return nieuw
    }
    const oud = data.taken.find((t) => t.id === id)
    if (!oud) return id
    wijzigTaak(id, (t) => ({ ...t, titel: v.titel, wie, iedereen: v.iedereen, deadline: v.deadline, notitie: v.notitie,
      functie: baas ? v.functie || '' : t.functie, klaar: t.klaar.filter((n) => wie.some((x) => x.toLowerCase() === n.toLowerCase())) }))
    if (data.modus === 'echt') {
      const kopie = data.kopie
      bewaar(() => S.pasTaakAan(kopie, id, v, baas), () => wijzigTaak(id, () => oud), 'De aanpassing')
    }
    return id
  }

  // Verwijderen (weg = true) of terugzetten (weg = false).
  const verwijderTaak = (id, weg) => {
    wijzigTaak(id, (t) => ({ ...t, weg }))
    if (data.modus !== 'echt') return
    const kopie = data.kopie
    bewaar(() => S.zetTaakWeg(kopie, id, weg), () => wijzigTaak(id, (t) => ({ ...t, weg: !weg })), weg ? 'Verwijderen' : 'Terugzetten')
  }

  // ---------- activiteiten ----------
  const wijzigAct = (id, fn) => setData((d) => ({ ...d, activiteiten: d.activiteiten.map((a) => (a.id === id ? fn(a) : a)) }))
  const nieuwId = () => (crypto.randomUUID ? crypto.randomUUID() : 'd' + Date.now() + Math.random().toString(36).slice(2, 7))

  // v = { titel, datum, uur, tot, plaats }. Geeft het ID terug.
  const bewaarActiviteit = (id, v) => {
    if (!id) {
      const a = { id: nieuwId(), titel: v.titel, datum: v.datum, uur: v.uur, tot: v.tot, plaats: v.plaats, notitie: '', door: data.ik, enkelPraesidium: false }
      setData((d) => ({ ...d, activiteiten: [...d.activiteiten, a].sort((x, y) => x.datum.localeCompare(y.datum)) }))
      if (data.modus === 'echt') {
        const kopie = data.kopie, ik = data.ik
        bewaar(() => S.nieuweActiviteit(kopie, { ...v, id: a.id }, ik),
          () => setData((d) => ({ ...d, activiteiten: d.activiteiten.filter((x) => x.id !== a.id) })), 'De nieuwe activiteit')
      }
      return a.id
    }
    const oud = data.activiteiten.find((a) => a.id === id)
    if (!oud) return id
    wijzigAct(id, (a) => ({ ...a, ...v }))
    if (data.modus === 'echt') {
      const kopie = data.kopie
      bewaar(() => S.pasActiviteitAan(kopie, id, v), () => wijzigAct(id, () => oud), 'De aanpassing')
    }
    return id
  }

  // Verwijderen samen met de taken ervan (zoals de huidige app); terugzetten zet dezelfde taken terug.
  const verwijderActiviteit = (id, weg) => {
    const T = weg ? data.taken.filter((t) => t.activiteit === id && !t.weg).map((t) => t.id)
      : data.taken.filter((t) => t.wegMet === id).map((t) => t.id)
    wijzigAct(id, (a) => ({ ...a, weg }))
    setData((d) => ({ ...d, taken: d.taken.map((t) => (T.includes(t.id) ? { ...t, weg, wegMet: weg ? id : undefined } : t)) }))
    if (data.modus !== 'echt') return
    const kopie = data.kopie
    bewaar(() => S.zetActiviteitWeg(kopie, id, T, weg), () => {
      wijzigAct(id, (a) => ({ ...a, weg: !weg }))
      setData((d) => ({ ...d, taken: d.taken.map((t) => (T.includes(t.id) ? { ...t, weg: !weg, wegMet: !weg ? id : undefined } : t)) }))
    }, weg ? 'Verwijderen' : 'Terugzetten')
  }

  // Taken van de vorige gelijkaardige activiteit overnemen. Geeft de nieuwe ID's terug (voor "Ongedaan maken").
  const neemTakenOver = (actId, vorigeId) => {
    const a = data.activiteiten.find((x) => x.id === actId), v = data.activiteiten.find((x) => x.id === vorigeId)
    if (!a || !v) return []
    const sh = a.datum && v.datum ? Math.round((Date.parse(a.datum + 'T12:00:00Z') - Date.parse(v.datum + 'T12:00:00Z')) / 864e5) : 0
    const schuif = (d) => { if (!d || !sh) return ''; const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + sh); return x.toISOString().slice(0, 10) }
    const nieuw = data.taken.filter((t) => t.activiteit === vorigeId && !t.weg).map((t) => ({
      id: nieuwId(), titel: t.titel, wie: t.wie.slice(), iedereen: t.iedereen, deadline: schuif(t.deadline), activiteit: actId,
      functie: '', door: data.ik, notitie: t.notitie || '', klaar: [], afgerond: false, opmerkingen: [],
    }))
    setData((d) => ({ ...d, taken: [...d.taken, ...nieuw] }))
    if (data.modus === 'echt') {
      const kopie = data.kopie, ik = data.ik, ids = nieuw.map((t) => t.id)
      bewaar(() => S.nieuweTaken(kopie, a, nieuw, ik),
        () => setData((d) => ({ ...d, taken: d.taken.filter((t) => !ids.includes(t.id)) })), 'Taken overnemen')
    }
    return nieuw.map((t) => t.id)
  }

  const takenWeg = (ids) => {
    setData((d) => ({ ...d, taken: d.taken.map((t) => (ids.includes(t.id) ? { ...t, weg: true } : t)) }))
    if (data.modus !== 'echt') return
    const kopie = data.kopie
    bewaar(() => S.zetTakenWeg(kopie, ids, true),
      () => setData((d) => ({ ...d, taken: d.taken.map((t) => (ids.includes(t.id) ? { ...t, weg: false } : t)) })), 'Ongedaan maken')
  }

  // ---------- boekhouding van de quaestor ----------
  // Er wordt nooit iets gewist: annuleren zet een tegenboeking (storno), zoals in de huidige app.
  const wijzigBoek = (fn) => setData((d) => ({ ...d, boekhouding: fn(d.boekhouding) }))
  const metBoekingen = (b, L) => ({ ...b, boekingen: BK.koppel(L) })

  // v = { naam, nieuwLid: {status}|null, h, s, methode, v, oms }. Geeft de nieuwe boeking terug.
  const boek = (v) => {
    const b = data.boekhouding
    if (!b) return null
    const rol = b.rol || 'Helper'
    const t = BK.nieuweBoeking(v, data.ik, rol)
    const lid = v.nieuwLid ? { id: BK.nieuwLidId(), naam: v.naam, status: v.nieuwLid.status, tel: '' } : null
    wijzigBoek((x) => metBoekingen({ ...x, leden: lid ? [...x.leden, lid].sort((a, c) => a.naam.localeCompare(c.naam, 'nl')) : x.leden }, [...x.boekingen, t]))
    if (data.modus === 'echt') {
      const kopie = data.kopie
      bewaar(async () => { if (lid) await BK.nieuwLid(kopie, lid); await BK.schrijfBoekingen(kopie, [t]) },
        () => wijzigBoek((x) => metBoekingen({ ...x, leden: lid ? x.leden.filter((l) => l.id !== lid.id) : x.leden }, x.boekingen.filter((y) => y.id !== t.id))), 'De boeking')
    }
    return t
  }

  // Annuleert boekingen met een tegenboeking per boeking.
  const annuleer = (ids) => {
    const b = laatste.current.boekhouding
    if (!b) return
    const T = b.boekingen.filter((t) => ids.includes(t.id) && !t.weg && !t.storno).map((t) => BK.tegenboeking(t, data.ik, b.rol || 'Helper'))
    if (!T.length) return
    const nieuw = T.map((t) => t.id)
    const sleutelW = nieuw.join(',')
    wijzigBoek((x) => metBoekingen(x, [...x.boekingen, ...T]))
    // Pas na 6 seconden naar de spreadsheet: tot dan kan je het met "Ongedaan maken" terugdraaien
    // zonder dat er een extra rij in de boekhouding komt.
    if (data.modus === 'echt') {
      const kopie = data.kopie
      const nu = () => {
        delete wacht.current[sleutelW]
        bewaar(() => BK.schrijfBoekingen(kopie, T), () => wijzigBoek((x) => metBoekingen(x, x.boekingen.filter((y) => !nieuw.includes(y.id)))), 'Annuleren')
      }
      wacht.current[sleutelW] = { nu, t: setTimeout(nu, 6000) }
    }
    return nieuw
  }
  const annuleerTerug = (nieuw) => {
    const k = nieuw.join(',')
    if (wacht.current[k]) clearTimeout(wacht.current[k].t)
    delete wacht.current[k]
    wijzigBoek((x) => metBoekingen(x, x.boekingen.filter((y) => !nieuw.includes(y.id))))
  }

  // Een betaling van iemand met schulden: verdeeld over de oudste schulden eerst (zoals de huidige app).
  // alleen: het ID van één schuld (de knop "Betaald" bij die schuld).
  const betaalSchuld = (naam, bedrag, methode, datum, alleen) => {
    const b = data.boekhouding
    if (!b) return []
    const o = BK.schuldenPerLid(b.boekingen).find((x) => BK.sleutel(x.naam) === BK.sleutel(naam))
    if (!o) return []
    let a = BK.rond(Math.min(bedrag, alleen ? BK.rest(o.schulden.find((d) => d.id === alleen) || { v: 0 }) : o.totaal))
    const T = []
    o.schulden.filter((d) => !alleen || d.id === alleen).forEach((d) => {
      if (a <= 0.005) return
      const p = BK.rond(Math.min(a, BK.rest(d)))
      const oud = (b.werkjaar && d.datum && d.datum < b.werkjaar) || d.h === BK.OUDE_H
      const sub = oud ? Object.keys(b.cats.m).find((x) => b.cats.m[x] === BK.OUDE_H) || '' : d.s
      T.push(BK.nieuweBoeking({ naam: d.naam, oms: 'Afbetaling: ' + (d.oms || d.h || 'schuld'), h: oud ? BK.OUDE_H : d.h, s: sub, methode, v: p, ref: d.id, datum }, data.ik, b.rol || 'Helper'))
      a = BK.rond(a - p)
    })
    const nieuw = T.map((t) => t.id)
    wijzigBoek((x) => metBoekingen(x, [...x.boekingen, ...T]))
    if (data.modus === 'echt') {
      const kopie = data.kopie
      bewaar(() => BK.schrijfBoekingen(kopie, T), () => wijzigBoek((x) => metBoekingen(x, x.boekingen.filter((y) => !nieuw.includes(y.id)))), 'De betaling')
    }
    return nieuw
  }

  // ---------- algemene lijsten per functie (data/modules.js) ----------
  const wijzigTab = (tab, fn) => setData((d) => ({ ...d, tabellen: { ...(d.tabellen || {}), [tab]: fn((d.tabellen || {})[tab] || []) } }))

  // sleutel: bv. 'sch'; id: null voor een nieuwe rij; waarden: kolomnaam → tekst. Geeft het ID terug.
  const bewaarRij = (sleutel, id, waarden) => {
    const L = LIJSTEN[sleutel]
    if (!id) {
      const nieuw = nieuwId(), nu = new Date().toISOString()
      const extra = L.bijNieuw ? L.bijNieuw(nu) : {}
      const rij = { ...waarden, ...extra, [L.id]: nieuw, Door: data.ik, Tijdstip: nu }
      wijzigTab(L.tab, (R) => [...R, rij])
      if (data.modus === 'echt') {
        const kopie = data.kopie, ik = data.ik
        bewaar(() => S.nieuweRij(kopie, L, nieuw, { ...waarden, ...extra }, ik),
          () => wijzigTab(L.tab, (R) => R.filter((r) => r[L.id] !== nieuw)), `Nieuwe ${L.enkel}`)
      }
      return nieuw
    }
    const oud = ((data.tabellen || {})[L.tab] || []).find((r) => r[L.id] === id)
    wijzigTab(L.tab, (R) => R.map((r) => (r[L.id] === id ? { ...r, ...waarden } : r)))
    if (data.modus === 'echt') {
      const kopie = data.kopie
      bewaar(() => S.pasRijAan(kopie, L, id, waarden), () => wijzigTab(L.tab, (R) => R.map((r) => (r[L.id] === id ? oud : r))), 'De aanpassing')
    }
    return id
  }

  const verwijderRij = (sleutel, id, weg) => {
    const L = LIJSTEN[sleutel]
    wijzigTab(L.tab, (R) => R.map((r) => (r[L.id] === id ? { ...r, _weg: weg } : r)))
    if (data.modus !== 'echt') return
    const kopie = data.kopie
    bewaar(() => S.zetRijWeg(kopie, L, id, weg), () => wijzigTab(L.tab, (R) => R.map((r) => (r[L.id] === id ? { ...r, _weg: !weg } : r))), weg ? 'Verwijderen' : 'Terugzetten')
  }

  // Aanwezigheid van schachten op een activiteit: kaart = {schacht-ID: 'a'|'v'|'x'}
  const zetAanwezigheid = (actId, kaart) => {
    const act = data.activiteiten.find((a) => a.id === actId)
    if (!act) return
    const tab = 'Schachten aanwezig'
    const oud = ((data.tabellen || {})[tab] || []).find((r) => r['Activiteit-ID'] === actId)
    wijzigTab(tab, (R) => oud ? R.map((r) => (r['Activiteit-ID'] === actId ? { ...r, Aanwezigheid: JSON.stringify(kaart) } : r)) : [...R, { 'Activiteit-ID': actId, Aanwezigheid: JSON.stringify(kaart) }])
    if (data.modus !== 'echt') return
    const kopie = data.kopie
    bewaar(() => S.zetAanwezigheid(kopie, act, kaart), () => wijzigTab(tab, (R) => oud ? R.map((r) => (r['Activiteit-ID'] === actId ? oud : r)) : R.filter((r) => r['Activiteit-ID'] !== actId)), 'Aanwezigheid')
  }

  const voegOpmerkingToe = (id, tekst) => {
    const taak = data.taken.find((t) => t.id === id)
    if (!taak) return
    const tijdelijk = (data.modus === 'echt' ? 'nieuw-' : 'd-') + Date.now()
    const nu = new Date(), lokaal = new Date(nu - nu.getTimezoneOffset() * 6e4).toISOString().slice(0, 16)
    wijzigTaak(id, (t) => ({ ...t, opmerkingen: [...t.opmerkingen, { id: tijdelijk, door: data.ik, tijd: lokaal, tekst }] }))
    if (data.modus !== 'echt') return
    const kopie = data.kopie, ik = data.ik
    bewaar(async () => {
      const o = await S.voegOpmerkingToe(kopie, taak, ik, tekst)
      wijzigTaak(id, (t) => ({ ...t, opmerkingen: t.opmerkingen.map((x) => (x.id === tijdelijk ? { ...x, id: o.id } : x)) }))
    }, () => wijzigTaak(id, (t) => ({ ...t, opmerkingen: t.opmerkingen.filter((x) => x.id !== tijdelijk) })), 'Je opmerking')
  }

  // Weghalen of terugzetten (weg = false) van een eigen opmerking.
  const zetOpmerkingWeg = (id, oid, weg) => {
    const zet = (w) => wijzigTaak(id, (t) => ({ ...t, opmerkingen: t.opmerkingen.map((x) => (x.id === oid ? { ...x, weg: w } : x)) }))
    zet(weg)
    if (data.modus !== 'echt') return
    const kopie = data.kopie
    bewaar(() => S.zetOpmerkingWeg(kopie, oid, weg), () => zet(!weg), weg ? 'Weghalen' : 'Terugzetten')
  }

  const extra = boekActies({ data, setData, bewaar, laatste, boek, wacht })

  const value = {
    ...data,
    ...extra,
    // Verwijderde taken verdwijnen uit alle lijsten; de taakpagina ziet ze nog (voor "Ongedaan maken").
    taken: data.taken.filter((t) => !t.weg),
    alleTaken: data.taken,
    tabellen: data.tabellen || {},
    bewaarRij,
    boek,
    annuleer,
    annuleerTerug,
    betaalSchuld,
    verwijderRij,
    zetAanwezigheid,
    activiteiten: data.activiteiten.filter((a) => !a.weg),
    alleActiviteiten: data.activiteiten,
    bewaarActiviteit,
    verwijderActiviteit,
    neemTakenOver,
    takenWeg,
    bewaarTaak,
    verwijderTaak,
    status,
    kopieNodig,
    maakTestkopie,
    vernieuwKopie,
    mappenNodig,
    mappenAanduiden,
    tochMaken,
    stopMappen: () => setMappenNodig(null),
    echt: data.modus === 'echt',
    aanmelden: () => laad(true),
    herlaad: () => laad(false),
    afmelden: () => { gAfmelden(); setKopieNodig(null); setMappenNodig(null); setData(laadDemo()) },
    bewaren: bewaren > 0,
    net,
    zetKlaar,
    voegOpmerkingToe,
    zetOpmerkingWeg,
    herbegin: () => setData({ ...laadDemo(), taken: demo.taken }),
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useStore = () => useContext(Ctx)

// Hulpjes voor taken
export const isKlaar = (t) => !!t.afgerond || (t.wie.length > 0 && t.wie.every((n) => t.klaar.includes(n)))
export const mijnDeelKlaar = (t, ik) => t.klaar.includes(ik)
const zelfde = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase()

// Praeses of vice-praeses (verantwoordelijke van die functie). In de voorbeeldversie: altijd.
export function isBaas(d) {
  if (d.modus !== 'echt') return true
  return (d.functies || []).some((f) => ['praeses', 'vice'].includes(f.k) && f.wie && zelfde(f.wie, d.ik))
}

// Wie een taak mag aanpassen of verwijderen, zoals in de huidige app: de praeses en vice-praeses,
// wie de taak gaf, en wie de functie van de taak beheert of erin meewerkt.
export function magAanpassen(t, d) {
  if (!t) return false
  if (isBaas(d)) return true
  if (t.door && zelfde(t.door, d.ik)) return true
  const f = (d.functies || []).find((x) => x.k === t.functie)
  if (!f) return false
  if (zelfde(f.wie, d.ik) || f.helpers.some((h) => zelfde(h, d.ik))) return true
  return f.rest === 'M'
}

// Een activiteit aanpassen of verwijderen: wie ze toevoegde, de praeses en de vice-praeses.
export const magActiviteit = (a, d) => !!a && (isBaas(d) || (!!a.door && zelfde(a.door, d.ik)))

// Vorige activiteit met (bijna) dezelfde naam die taken had (zelfde eerste woord), zoals de huidige app.
export function vorigeMetTaken(a, d) {
  const sleutel = (t) => String(t || '').toLowerCase().replace(/[^a-z]+/g, ' ').trim().split(' ')[0]
  const k = sleutel(a.titel)
  if (!k) return null
  return d.activiteiten.filter((x) => x.id !== a.id && x.datum && x.datum < (a.datum || '9') && sleutel(x.titel) === k
    && d.taken.some((t) => t.activiteit === x.id)).pop() || null
}

// Rechten in een functie, zoals de huidige app: B (beheert: verantwoordelijke, praeses, vice),
// M (werkt mee: helpers, of iedereen als de functie zo staat), anders enkel kijken.
export function niveau(k, d) {
  if (d.modus !== 'echt') return 'B'
  if (isBaas(d)) return 'B'
  const f = (d.functies || []).find((x) => x.k === k)
  if (!f) return 'K'
  if (f.wie && zelfde(f.wie, d.ik)) return 'B'
  if (f.helpers.some((h) => zelfde(h, d.ik))) return 'M'
  return ['S', 'K', 'M'].includes(f.rest) ? f.rest : 'K'
}
export const magBewerken = (k, d) => ['B', 'M'].includes(niveau(k, d))

export const isVanMij = (t, ik) => !!t.iedereen || t.wie.some((n) => n.toLowerCase() === String(ik).toLowerCase())
