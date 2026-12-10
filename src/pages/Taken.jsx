import { useState } from 'react'
import { useStore, isKlaar, isVanMij } from '../data/store.jsx'
import { Kaart, Titel } from '../components/ui.jsx'
import TaakRij from '../components/TaakRij.jsx'
import { vandaag } from '../data/datum.js'

const FILTERS = [
  { k: 'mijn', label: 'Van mij' },
  { k: 'laat', label: 'Te laat' },
  { k: 'anderen', label: 'Van anderen' },
  { k: 'klaar', label: 'Klaar' },
]

export default function Taken() {
  const { ik, taken, net } = useStore()
  const [f, setF] = useState('mijn')
  const sel = {
    mijn: (t) => isVanMij(t, ik) && !isKlaar(t),
    laat: (t) => !isKlaar(t) && !!t.deadline && t.deadline < vandaag(),
    anderen: (t) => !isVanMij(t, ik) && !isKlaar(t),
    klaar: (t) => isKlaar(t),
  }
  // Net afgevinkt? Dan blijft de taak even staan zodat je het kan ongedaan maken.
  const blijft = { mijn: (t) => isVanMij(t, ik), laat: (t) => !!t.deadline && t.deadline < vandaag() }
  const L = taken.filter((t) => sel[f](t) || (net.includes(t.id) && blijft[f]?.(t))).sort((a, b) => (a.deadline || '9').localeCompare(b.deadline || '9'))

  return (
    <div className="flex flex-col gap-4">
      <Titel>Taken</Titel>
      <div role="tablist" aria-label="Welke taken" className="flex flex-wrap gap-1.5">
        {FILTERS.map(({ k, label }) => {
          const n = taken.filter(sel[k]).length
          const aan = f === k
          return (
            <button key={k} role="tab" aria-selected={aan} onClick={() => setF(k)}
              className={`min-h-9 rounded-full px-3 text-[13px] font-semibold ${aan ? 'bg-ink text-white' : 'border border-line bg-white text-zinc-700'}`}>
              {label} {n}
            </button>
          )
        })}
      </div>
      <Kaart className="overflow-hidden">
        {L.length ? L.map((t) => <TaakRij key={t.id} t={t} />)
          : <p className="m-0 p-4 text-[15px] text-muted">Niets in deze lijst.</p>}
      </Kaart>
    </div>
  )
}
