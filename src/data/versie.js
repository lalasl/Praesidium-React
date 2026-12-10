import { useEffect, useState } from 'react'

/* global __VERSIE__ */
export const VERSIE = __VERSIE__

// "versie 15" (of "testversie" als ze niet door GitHub gebouwd is)
export const versieNaam = (v = VERSIE) => (v.nr ? `versie ${v.nr}` : 'testversie')

// "do 10 dec om 19:45" in Belgische tijd
export function versieTekst(v = VERSIE) {
  const d = new Date(v.tijd)
  const dag = d.toLocaleDateString('nl-BE', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Europe/Brussels' })
  const uur = d.toLocaleTimeString('nl-BE', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Brussels' })
  return `${dag.replace(/\./g, '')} om ${uur}`
}

// Kijkt of er online een nieuwere versie staat dan deze. Bij openen en telkens je terugkomt naar de app.
export function useNieuweVersie() {
  const [nieuw, setNieuw] = useState(null)
  useEffect(() => {
    if (VERSIE.code === 'lokaal') return
    const kijk = async () => {
      try {
        const r = await fetch(import.meta.env.BASE_URL + 'versie.json?t=' + Date.now(), { cache: 'no-store' })
        const v = await r.json()
        if (v.code && v.code !== VERSIE.code && v.tijd > VERSIE.tijd) setNieuw(v)
      } catch { /* offline: niets doen */ }
    }
    kijk()
    const zicht = () => document.visibilityState === 'visible' && kijk()
    document.addEventListener('visibilitychange', zicht)
    return () => document.removeEventListener('visibilitychange', zicht)
  }, [])
  return nieuw
}
