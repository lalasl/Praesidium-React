import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { useStore, isKlaar } from '../data/store.jsx'
import { Kaart, Titel, Label } from '../components/ui.jsx'
import { dagNaam, dagNr, maandKort, relatief, vandaag } from '../data/datum.js'

export default function Kalender() {
  const { activiteiten, taken } = useStore()
  const L = activiteiten.filter((a) => a.datum >= vandaag())
  return (
    <div className="flex flex-col gap-4">
      <Titel sub="Dag-, week- en maandweergave volgen in een volgende stap.">Kalender</Titel>
      {L.map((a) => {
        const T = taken.filter((t) => t.activiteit === a.id)
        const open = T.filter((t) => !isKlaar(t))
        return (
          <Kaart key={a.id} className="p-4">
            <div className="flex items-center gap-3.5">
              <div className="w-13 shrink-0 rounded-[10px] bg-zinc-100 py-1.5 text-center">
                <div className="text-[11px] font-semibold text-muted">{dagNaam(a.datum)}</div>
                <div className="text-[22px] font-bold leading-tight">{dagNr(a.datum)}</div>
                <div className="text-[11px] text-muted">{maandKort(a.datum)}</div>
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-base font-semibold">{a.titel}</div>
                <div className="text-[13px] text-zinc-600">{a.uur}, {a.plaats}, {relatief(a.datum)}</div>
              </div>
              {open.length > 0 && <Label toon="waarschuwing">{open.length} to do</Label>}
            </div>
            {T.length > 0 && (
              <ul className="m-0 mt-3 flex list-none flex-col gap-1 border-t border-zinc-100 p-0 pt-3">
                {T.map((t) => (
                  <li key={t.id}>
                    <Link to={`/taken/${t.id}`} className={`text-sm ${isKlaar(t) ? 'text-muted line-through' : 'text-ink'}`}>{t.titel}</Link>
                  </li>
                ))}
              </ul>
            )}
            <Link to={`/taken/nieuw?activiteit=${encodeURIComponent(a.id)}`}
              className="mt-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-club no-underline">
              <Plus size={16} aria-hidden="true" />Taak toevoegen
            </Link>
          </Kaart>
        )
      })}
    </div>
  )
}
