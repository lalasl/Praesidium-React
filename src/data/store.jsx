import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import * as demo from './demo.js'
import { haalToken, afmelden as gAfmelden, heeftToken } from '../google/auth.js'
import { laadClub } from '../google/laden.js'

// Alles wat deze app in de browser bewaart, krijgt het voorvoegsel "pr2:".
// Zo botst het nooit met de huidige app, die op hetzelfde adres draait.
const KEY_DEMO = 'pr2:taken'
const KEY_CLUB = 'pr2:club'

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
  const [status, setStatus] = useState({ bezig: false, fout: '' })

  useEffect(() => {
    if (data.modus !== 'demo') return
    try { localStorage.setItem(KEY_DEMO, JSON.stringify(data.taken)) } catch { /* privémodus */ }
  }, [data])

  const laad = useCallback(async (interactief) => {
    setStatus({ bezig: true, fout: '' })
    try {
      if (interactief) await haalToken({ hint: localStorage.getItem('pr2:hint') || '' })
      const d = await laadClub(localStorage.getItem(KEY_CLUB) || '')
      try { localStorage.setItem(KEY_CLUB, d.club.id); localStorage.setItem('pr2:hint', d.email) } catch { /* niets */ }
      setData(d)
      setStatus({ bezig: false, fout: '' })
    } catch (e) {
      setStatus({ bezig: false, fout: e.message || String(e) })
    }
  }, [])

  // Nog aangemeld in dit tabblad? Dan meteen de echte gegevens laden.
  useEffect(() => { if (heeftToken()) laad(false) }, [laad])

  const wijzigTaak = (id, fn) => setData((d) => (d.modus !== 'demo' ? d : { ...d, taken: d.taken.map((t) => (t.id === id ? fn(t) : t)) }))

  const value = {
    ...data,
    status,
    echt: data.modus === 'echt',
    aanmelden: () => laad(true),
    herlaad: () => laad(false),
    kiesClub: (id) => { try { localStorage.setItem(KEY_CLUB, id) } catch { /* niets */ } laad(false) },
    afmelden: () => { gAfmelden(); try { localStorage.removeItem(KEY_CLUB) } catch { /* niets */ } setData(laadDemo()) },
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
