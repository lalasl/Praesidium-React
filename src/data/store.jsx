import { createContext, useContext, useEffect, useState } from 'react'
import * as demo from './demo.js'

// Alles wat deze app in de browser bewaart, krijgt het voorvoegsel "pr2:".
// Zo botst het nooit met de huidige app, die op hetzelfde adres draait.
const KEY = 'pr2:taken'

function laad() {
  try {
    const t = JSON.parse(localStorage.getItem(KEY))
    if (Array.isArray(t)) return t
  } catch { /* niets bewaard */ }
  return demo.taken
}

const Ctx = createContext(null)

export function StoreProvider({ children }) {
  const [taken, setTaken] = useState(laad)

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(taken)) } catch { /* privémodus */ }
  }, [taken])

  const wijzig = (id, fn) => setTaken((L) => L.map((t) => (t.id === id ? fn(t) : t)))

  const value = {
    ...demo,
    taken,
    zetKlaar: (id, naam, aan) =>
      wijzig(id, (t) => ({
        ...t,
        klaar: aan ? [...new Set([...t.klaar, naam])] : t.klaar.filter((n) => n !== naam),
      })),
    voegOpmerkingToe: (id, tekst) =>
      wijzig(id, (t) => ({
        ...t,
        opmerkingen: [...t.opmerkingen, { door: demo.ik, tijd: new Date().toISOString().slice(0, 16), tekst }],
      })),
    herbegin: () => setTaken(demo.taken),
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useStore = () => useContext(Ctx)

// Hulpjes voor taken
export const isKlaar = (t) => t.wie.length > 0 && t.wie.every((n) => t.klaar.includes(n))
export const mijnDeelKlaar = (t, ik) => t.klaar.includes(ik)
export const isVanMij = (t, ik) => t.wie.includes(ik)
