import { useState } from 'react'
import { Icoon } from '../components/Icoon.jsx'
import { useStore, isKlaar } from '../data/store.jsx'
import { Titel, Label, Lijst, Knop } from '../components/ui.jsx'
import { ListItem } from '@astryxdesign/core/List'
import { dagNaam, dagNr, maandKort, relatief, vandaag } from '../data/datum.js'

// Lijst van activiteiten. Tik op een activiteit voor haar pagina met de taken.
function Rij({ a, taken }) {
  const T = taken.filter((t) => t.activiteit === a.id)
  const open = T.filter((t) => !isKlaar(t))
  const info = [a.uur, a.plaats, relatief(a.datum)].filter(Boolean).join(', ')
  return (
    <ListItem href={`#/kalender/${encodeURIComponent(a.id)}`} label={<span className="text-base font-semibold">{a.titel}</span>} description={info}
      startContent={
        <span className="block w-13 rounded-veld bg-vlak2 py-1.5 text-center" aria-hidden="true">
          <span className="block text-mini font-semibold text-muted">{dagNaam(a.datum)}</span>
          <span className="block text-groot font-bold">{dagNr(a.datum)}</span>
          <span className="block text-mini text-muted">{maandKort(a.datum)}</span>
        </span>}
      endContent={<span className="flex items-center gap-2">{open.length > 0 && <Label toon="waarschuwing">{open.length} to do</Label>}<Icoon naam="chevron-right" size={16} className="text-zwak" /></span>} />
  )
}

export default function Kalender() {
  const { activiteiten, taken } = useStore()
  const [voorbij, setVoorbij] = useState(false)
  const nu = vandaag()
  const komend = activiteiten.filter((a) => (a.tot || a.datum) >= nu)
  const oud = activiteiten.filter((a) => (a.tot || a.datum) < nu).reverse()
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <Titel sub="Dag-, week- en maandweergave volgen in een volgende stap.">Kalender</Titel>
        <span className="shrink-0"><Knop soort="hoofd" icoon="plus" href="#/kalender/nieuw">Activiteit</Knop></span>
      </div>
      {komend.length ? <Lijst>{komend.map((a) => <Rij key={a.id} a={a} taken={taken} />)}</Lijst>
        : <p className="m-0 p-4 text-basis text-muted">Er staan geen activiteiten meer gepland.</p>}
      {oud.length > 0 && (
        <>
          <button onClick={() => setVoorbij(!voorbij)} aria-expanded={voorbij}
            className="min-h-11 self-start text-sm font-semibold text-club underline underline-offset-2">
            {voorbij ? 'Voorbije activiteiten verbergen' : `Voorbije activiteiten tonen (${oud.length})`}
          </button>
          {voorbij && <Lijst>{oud.map((a) => <Rij key={a.id} a={a} taken={taken} />)}</Lijst>}
        </>
      )}
    </div>
  )
}
