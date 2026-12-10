import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import * as demo from './demo.js'
import { haalToken, afmelden as gAfmelden, heeftToken } from '../google/auth.js'
import { voorbereiden, maakKopie, laadKopie } from '../google/laden.js'
import * as S from '../google/schrijven.js'

// Alles wat deze app in de browser bewaart, krijgt het voorvoegsel "pr2:".
// Zo botst het nooit met de huidige app, die op hetzelfde adres draait.
const KEY_DEMO = 'pr2:taken'

function laadDemo() {
  let taken = demo.taken
  try {
    const t = JSON.parse(localStorage.getItem(KEY_DEMO))
    if (Array.isArray(t)) taken = t
  } catch { /* niets bewaard */ }
  return { modus: 'demo', ...demo, functies: null, taken }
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

  const maakTestkopie = useCallback(async (gid) => {
    const clubs = kopieNodig?.clubs || []
    const club = clubs.find((c) => c.gid === gid) || clubs[0]
    if (!club) return setStatus({ bezig: false, fout: 'Er is geen club gevonden bij dit Google-account. Open eerst één keer de huidige app met dit account.', tekst: '' })
    setStatus({ bezig: true, fout: '', tekst: 'Testkopie maken in je Drive…' })
    try {
      const kopie = await maakKopie(club, null, (tekst) => setStatus({ bezig: true, fout: '', tekst }))
      setKopieNodig(null)
      setData(await laadKopie(kopie, kopieNodig.email))
      setStatus({ bezig: false, fout: '', tekst: '' })
    } catch (e) {
      setStatus({ bezig: false, fout: e.message || String(e), tekst: '' })
    }
  }, [kopieNodig])

  const vernieuwKopie = useCallback(async () => {
    if (data.modus !== 'echt') return
    setStatus({ bezig: true, fout: '', tekst: 'Nieuwe testkopie maken…' })
    try {
      const v = await voorbereiden()
      const club = v.clubs.find((c) => c.gid === data.kopie.bron)
      if (!club) throw new Error('De oorspronkelijke club is niet meer gevonden.')
      const kopie = await maakKopie(club, data.kopie, (tekst) => setStatus({ bezig: true, fout: '', tekst }))
      setData(await laadKopie(kopie, v.email))
      setStatus({ bezig: false, fout: '', tekst: '' })
    } catch (e) {
      setStatus({ bezig: false, fout: e.message || String(e), tekst: '' })
    }
  }, [data])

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
    const kopie = data.kopie, alle = data.leden.map((l) => l.naam)
    bewaar(async () => {
      const r = await S.zetTaakKlaar(kopie, id, naam, aan, alle)
      wijzigTaak(id, (t) => ({ ...t, ...r }))
    }, () => wijzigTaak(id, () => oud), aan ? 'Afvinken' : 'Ongedaan maken')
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

  const value = {
    ...data,
    status,
    kopieNodig,
    maakTestkopie,
    vernieuwKopie,
    echt: data.modus === 'echt',
    aanmelden: () => laad(true),
    herlaad: () => laad(false),
    afmelden: () => { gAfmelden(); setKopieNodig(null); setData(laadDemo()) },
    bewaren: bewaren > 0,
    net,
    zetKlaar,
    voegOpmerkingToe,
    zetOpmerkingWeg,
    herbegin: () => setData({ modus: 'demo', ...demo, functies: null }),
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useStore = () => useContext(Ctx)

// Hulpjes voor taken
export const isKlaar = (t) => !!t.afgerond || (t.wie.length > 0 && t.wie.every((n) => t.klaar.includes(n)))
export const mijnDeelKlaar = (t, ik) => t.klaar.includes(ik)
export const isVanMij = (t, ik) => !!t.iedereen || t.wie.some((n) => n.toLowerCase() === String(ik).toLowerCase())
