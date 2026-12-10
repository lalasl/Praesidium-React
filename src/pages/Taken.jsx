import { useState } from 'react'
import { useStore, isKlaar, isVanMij } from '../data/store.jsx'
import { Kaart, Titel } from '../components/ui.jsx'
import TaakRij from '../components/TaakRij.jsx'
import { TabList, Tab } from '@astryxdesign/core/TabList'
import { List } from '@astryxdesign/core/List'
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
      <TabList value={f} onChange={setF}>
        {FILTERS.map(({ k, label }) => <Tab key={k} value={k} label={`${label} ${taken.filter(sel[k]).length}`} />)}
      </TabList>
      {L.length ? <Kaart className="overflow-hidden px-2"><List hasDividers>{L.map((t) => <TaakRij key={t.id} t={t} />)}</List></Kaart>
        : <p className="m-0 p-4 text-basis text-muted">Niets in deze lijst.</p>}
    </div>
  )
}
