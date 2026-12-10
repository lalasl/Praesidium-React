import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import * as demo from './demo.js'
import { haalToken, afmelden as gAfmelden, heeftToken } from '../google/auth.js'
import { voorbereiden, maakKopie, laadKopie } from '../google/laden.js'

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
      const kopie = await maakKopie(club)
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
      const kopie = await maakKopie(club, data.kopie)
      setData(await laadKopie(kopie, v.email))
      setStatus({ bezig: false, fout: '', tekst: '' })
    } catch (e) {
      setStatus({ bezig: false, fout: e.message || String(e), tekst: '' })
    }
  }, [data])

  // Nog aangemeld in dit tabblad? Dan meteen de echte gegevens laden.
  useEffect(() => { if (heeftToken()) laad(false) }, [laad])

  const wijzigTaak = (id, fn) => setData((d) => (d.modus !== 'demo' ? d : { ...d, taken: d.taken.map((t) => (t.id === id ? fn(t) : t)) }))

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
    // In de voorbeeldversie werkt afvinken en reageren al; met echte gegevens nog niet (enkel lezen).
    zetKlaar: (id, naam, aan) =>
      wijzigTaak(id, (t) => ({ ...t, klaar: aan ? [...new Set([...t.klaar, naam])] : t.klaar.filter((n) => n !== naam) })),
    voegOpmerkingToe: (id, tekst) =>
      wijzigTaak(id, (t) => ({ ...t, opmerkingen: [...t.opmerkingen, { door: data.ik, tijd: new Date().toISOString().slice(0, 16), tekst }] })),
    herbegin: () => setData({ modus: 'demo', ...demo, functies: null }),
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useStore = () => useContext(Ctx)

// Hulpjes voor taken
export const isKlaar = (t) => !!t.afgerond || (t.wie.length > 0 && t.wie.every((n) => t.klaar.includes(n)))
export const mijnDeelKlaar = (t, ik) => t.klaar.includes(ik)
export const isVanMij = (t, ik) => !!t.iedereen || t.wie.some((n) => n.toLowerCase() === String(ik).toLowerCase())
