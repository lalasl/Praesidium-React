import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Icoon } from '../components/Icoon.jsx'
import { useStore, isKlaar } from '../data/store.jsx'
import { Kaart, Titel, Label } from '../components/ui.jsx'
import { dagNaam, dagNr, maandKort, relatief, vandaag } from '../data/datum.js'

// Lijst van activiteiten. Tik op een activiteit voor haar pagina met de taken.
function Rij({ a, taken }) {
  const T = taken.filter((t) => t.activiteit === a.id)
  const open = T.filter((t) => !isKlaar(t))
  const info = [a.uur, a.plaats, relatief(a.datum)].filter(Boolean).join(', ')
  return (
    <Link to={`/kalender/${encodeURIComponent(a.id)}`} className="flex min-h-18 items-center gap-3.5 border-b border-scheiding px-4 py-3 text-ink no-underline last:border-b-0 hover:bg-zacht">
      <div className="w-13 shrink-0 rounded-veld bg-vlak2 py-1.5 text-center">
        <div className="text-mini font-semibold text-muted">{dagNaam(a.datum)}</div>
        <div className="text-groot font-bold leading-tight">{dagNr(a.datum)}</div>
        <div className="text-mini text-muted">{maandKort(a.datum)}</div>
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-base font-semibold">{a.titel}</div>
        <div className="text-klein text-tekst2">{info}</div>
      </div>
      {open.length > 0 && <Label toon="waarschuwing">{open.length} to do</Label>}
      <Icoon naam="chevron-right" size={16} className="text-zwak" aria-hidden="true" />
    </Link>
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
        <Link to="/kalender/nieuw" className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-club px-4 text-basis font-semibold text-op-club no-underline">
          <Icoon naam="plus" size={16} aria-hidden="true" />Activiteit
        </Link>
      </div>
      <Kaart className="overflow-hidden">
        {komend.length ? komend.map((a) => <Rij key={a.id} a={a} taken={taken} />)
          : <p className="m-0 p-4 text-basis text-muted">Er staan geen activiteiten meer gepland.</p>}
      </Kaart>
      {oud.length > 0 && (
        <>
          <button onClick={() => setVoorbij(!voorbij)} aria-expanded={voorbij}
            className="min-h-11 self-start text-sm font-semibold text-club underline underline-offset-2">
            {voorbij ? 'Voorbije activiteiten verbergen' : `Voorbije activiteiten tonen (${oud.length})`}
          </button>
          {voorbij && <Kaart className="overflow-hidden">{oud.map((a) => <Rij key={a.id} a={a} taken={taken} />)}</Kaart>}
        </>
      )}
    </div>
  )
}
