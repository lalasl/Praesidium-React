import { useEffect, useState } from 'react'
import { ToggleButton } from '@astryxdesign/core/ToggleButton'
import { TextInput } from '@astryxdesign/core/TextInput'
import { Knop } from './ui.jsx'
import * as BK from '../google/boekhouding.js'

// Gedeelde bouwstenen van de boekhouding.
const EUR = new Intl.NumberFormat('nl-BE', { style: 'currency', currency: 'EUR' })
export const euro = (v) => EUR.format(v || 0)
export const leesBedrag = (x) => { const n = BK.bedrag(String(x || '').trim()); return n == null ? null : BK.rond(n) }
export const mooi = (v) => (v == null ? '' : String(v.toFixed(2)).replace('.', ','))
export const datumNL = (d) => (d ? String(d).split('-').reverse().join('/') : '')

// "Ongedaan maken"-melding die na 6 seconden verdwijnt.
export function useNet() {
  const [net, setNet] = useState(null)
  useEffect(() => { if (!net) return; const t = setTimeout(() => setNet(null), 6000); return () => clearTimeout(t) }, [net])
  return [net, setNet]
}

export function Melding({ net, terug }) {
  if (!net) return null
  return (
    <p role="status" className="m-0 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-goed-zacht p-3 text-basis text-goed">
      <span>{net.tekst}</span>
      {net.terug && <Knop soort="link" onClick={() => { net.terug(); terug(null) }}>Ongedaan maken</Knop>}
    </p>
  )
}

// Eén keuze uit enkele knoppen die naast elkaar passen (ook op een gsm).
export function Keuzeknoppen({ titel = 'Betaalwijze', value, zet, keuzes, label = (k) => BK.METHODE_LABEL[k] }) {
  return (
    <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
      <legend className="mb-2 p-0 text-basis font-semibold text-ink">{titel}</legend>
      <div className="flex flex-wrap gap-2">
        {keuzes.map((k) => <ToggleButton key={k} label={label(k)} isPressed={value === k} onPressedChange={() => zet(k)} />)}
      </div>
    </fieldset>
  )
}

// Cijfers naast elkaar, zoals de vakjes in de huidige app.
export function Cijfers({ children }) {
  return <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{children}</div>
}
export function Cijfer({ label, waarde, sub, rood, groot }) {
  return (
    <div className={`flex flex-col gap-0.5 rounded-xl border bg-vlak p-3 ${rood ? 'border-fout' : 'border-line'} ${groot ? 'col-span-2' : ''}`}>
      <span className="text-klein text-tekst2">{label}</span>
      <b className={`tabular-nums text-lg font-semibold ${rood ? 'text-fout' : 'text-ink'}`}>{waarde}</b>
      {sub && <span className="text-mini text-muted">{sub}</span>}
    </div>
  )
}

// Waarschuwing of uitleg in een gekleurd vlak.
export function Vlak({ toon = 'let', children }) {
  const k = toon === 'fout' ? 'bg-fout-zacht text-fout' : toon === 'goed' ? 'bg-goed-zacht text-goed' : 'bg-let-zacht text-let'
  return <div className={`m-0 flex flex-col gap-2 rounded-xl border border-line p-3 text-basis ${k}`}>{children}</div>
}

// Een naam uit de ledenlijst zoeken: typen, dan een voorstel aantikken (geen keuzelijst, zoals de huidige app).
export function NaamZoeker({ label, value, zet, leden, fout }) {
  const t = String(value || '').trim()
  const V = t ? leden.filter((m) => BK.sleutel(m.naam).includes(BK.sleutel(t)) && BK.sleutel(m.naam) !== BK.sleutel(t)).slice(0, 5) : []
  return (
    <div className="flex flex-col gap-1">
      <TextInput label={label} placeholder="Typ een naam…" value={value} width="100%" autoComplete="off" onChange={(x) => zet(x.slice(0, 60))}
        status={fout ? { type: 'error', message: fout } : undefined} statusVariant="detached" />
      {V.length > 0 && (
        <div className="flex flex-col">{V.map((m) => (
          <button key={m.id || m.naam} type="button" onClick={() => zet(m.naam)} className="flex min-h-11 items-center rounded-lg border-0 bg-transparent px-2 text-left text-basis text-ink hover:bg-zacht">{m.naam}</button>
        ))}</div>
      )}
    </div>
  )
}
