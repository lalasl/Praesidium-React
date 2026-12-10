import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useStore, isKlaar, magActiviteit, vorigeMetTaken } from '../data/store.jsx'
import { Kaart, Terug, KopTussen } from '../components/ui.jsx'
import TaakRij from '../components/TaakRij.jsx'
import { kort } from '../data/datum.js'

// Pagina van één activiteit: gegevens, taken, taken toevoegen of overnemen. Geen pop-ups.
export default function Activiteit() {
  const store = useStore()
  const { alleActiviteiten, taken, verwijderActiviteit, neemTakenOver, takenWeg } = store
  const { id } = useParams()
  const [overgenomen, setOvergenomen] = useState(null) // ID's van net overgenomen taken
  const a = alleActiviteiten.find((x) => x.id === id)
  if (!a) return <div><Terug naar="/kalender">Kalender</Terug><p>Deze activiteit bestaat niet (meer).</p></div>

  if (a.weg) return (
    <div className="flex flex-col gap-4">
      <Terug naar="/kalender">Kalender</Terug>
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-zinc-50 px-4 py-3" role="status">
        <span className="flex-1 text-[15px]">Activiteit „{a.titel}” en haar taken verwijderd.</span>
        <button onClick={() => verwijderActiviteit(a.id, false)} className="min-h-11 text-[15px] font-semibold text-ink underline underline-offset-2">Ongedaan maken</button>
      </div>
    </div>
  )

  const mag = magActiviteit(a, store)
  const T = taken.filter((t) => t.activiteit === a.id).sort((x, y) => (x.deadline || '9').localeCompare(y.deadline || '9'))
  const klaar = T.filter(isKlaar).length
  const vorige = !T.length && !overgenomen ? vorigeMetTaken(a, store) : null
  const nVorige = vorige ? taken.filter((t) => t.activiteit === vorige.id).length : 0
  const wanneer = [kort(a.datum) + (a.tot ? ` tot ${kort(a.tot)}` : ''), a.uur, a.plaats].filter(Boolean).join(', ')

  return (
    <div className="flex flex-col gap-5">
      <div>
        <Terug naar="/kalender">Kalender</Terug>
        <h1 className="m-0 mt-2 text-2xl font-semibold tracking-tight">{a.titel}</h1>
        <p className="m-0 mt-1 text-[13px] text-muted">{wanneer}</p>
        {a.notitie && <p className="m-0 mt-1 text-[13px] text-zinc-700">{a.notitie}</p>}
        {mag && (
          <Link to={`/kalender/${encodeURIComponent(a.id)}/aanpassen`} className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-club no-underline">
            <Pencil size={15} aria-hidden="true" />Aanpassen
          </Link>
        )}
      </div>

      <section className="flex flex-col gap-2.5">
        <KopTussen>{T.length ? `Taken (${klaar} van ${T.length} klaar)` : 'Taken'}</KopTussen>
        {overgenomen && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-green-50 px-4 py-2.5" role="status">
            <span className="flex-1 text-sm">{overgenomen.length} taken overgenomen. Pas aan wie wat doet.</span>
            <button onClick={() => { takenWeg(overgenomen); setOvergenomen(null) }} className="min-h-11 text-sm font-semibold text-green-900 underline underline-offset-2">Ongedaan maken</button>
          </div>
        )}
        {T.length > 0
          ? <Kaart className="overflow-hidden">{T.map((t) => <TaakRij key={t.id} t={t} />)}</Kaart>
          : <p className="m-0 text-[15px] text-muted">Nog geen taken. Verdeel hier wie wat regelt, zodat niets vergeten wordt.</p>}
        <Link to={`/taken/nieuw?activiteit=${encodeURIComponent(a.id)}`} className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-club no-underline">
          <Plus size={16} aria-hidden="true" />Taak toevoegen
        </Link>
        {vorige && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-zinc-50 px-4 py-2.5">
            <span className="flex-1 text-sm">{vorige.titel} van {kort(vorige.datum)} had {nVorige} {nVorige === 1 ? 'taak' : 'taken'}.</span>
            <button onClick={() => setOvergenomen(neemTakenOver(a.id, vorige.id))} className="min-h-11 text-sm font-semibold text-club underline underline-offset-2">Overnemen</button>
          </div>
        )}
      </section>

      {mag && (
        <button onClick={() => verwijderActiviteit(a.id, true)}
          className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-red-700 underline underline-offset-2">
          <Trash2 size={15} aria-hidden="true" />Activiteit verwijderen{T.length ? ` (met ${T.length} ${T.length === 1 ? 'taak' : 'taken'})` : ''}
        </button>
      )}
    </div>
  )
}
