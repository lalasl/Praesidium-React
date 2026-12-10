import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check } from 'lucide-react'
import { useStore, isKlaar, mijnDeelKlaar, isVanMij } from '../data/store.jsx'
import { kort, dagenTot } from '../data/datum.js'

export function wieTekst(t, ik) {
  if (t.iedereen) return 'Iedereen'
  const namen = t.wie.map((n) => (n.toLowerCase() === String(ik).toLowerCase() ? 'jij' : n))
  const tekst = namen.length > 1 ? namen.slice(0, -1).join(', ') + ' en ' + namen.at(-1) : namen[0] || 'Nog niemand'
  return tekst[0].toUpperCase() + tekst.slice(1)
}

// Eén taak in een lijst. Afvinken gebeurt in de rij zelf; daarna verschijnt
// "Ongedaan maken" op dezelfde plek, zonder pop-up.
export default function TaakRij({ t }) {
  const { ik, zetKlaar, echt } = useStore()
  const [net, setNet] = useState(false)
  useEffect(() => {
    if (!net) return
    const id = setTimeout(() => setNet(false), 6000)
    return () => clearTimeout(id)
  }, [net])

  const mijn = isVanMij(t, ik)
  const aan = mijnDeelKlaar(t, ik)
  const klaar = isKlaar(t)
  const n = dagenTot(t.deadline)
  const laat = !klaar && n < 0

  const vink = () => { zetKlaar(t.id, ik, !aan); setNet(!aan) }

  if (net) {
    return (
      <div className="flex min-h-15 items-center gap-3 border-b border-zinc-100 bg-green-50 px-4 py-2.5 last:border-b-0" role="status">
        <Check size={18} className="text-green-700" aria-hidden="true" />
        <span className="flex-1 text-[15px]">{t.wie.length > 1 ? 'Jouw deel is afgevinkt' : 'Afgevinkt'}</span>
        <button onClick={() => { zetKlaar(t.id, ik, false); setNet(false) }}
          className="min-h-11 text-sm font-semibold text-green-900 underline underline-offset-2">Ongedaan maken</button>
      </div>
    )
  }

  return (
    <div className="flex min-h-15 items-center gap-3 border-b border-zinc-100 px-4 py-2.5 last:border-b-0">
      {mijn && !echt ? (
        <button onClick={vink} aria-label={aan ? `${t.titel}: niet klaar` : `${t.titel}: afvinken`} aria-pressed={aan}
          className={`flex size-6 shrink-0 items-center justify-center rounded-md border-[1.5px] ${aan ? 'border-club bg-club text-white' : 'border-zinc-400 bg-white'}`}>
          {aan && <Check size={14} strokeWidth={3} aria-hidden="true" />}
        </button>
      ) : <span className="size-6 shrink-0" aria-hidden="true" />}
      <Link to={`/taken/${t.id}`} className="min-w-0 flex-1 text-ink no-underline">
        <span className={`block text-[15px] font-medium ${klaar ? 'text-muted line-through' : ''}`}>{t.titel}</span>
        <span className="block text-xs text-muted">
          {wieTekst(t, ik)}{t.wie.length > 1 ? `: ${t.klaar.length} van ${t.wie.length} klaar` : ''}
        </span>
      </Link>
      <span className={`whitespace-nowrap text-xs font-semibold ${laat ? 'text-red-700' : 'text-zinc-600'}`}>
        {n === -1 ? 'gisteren' : n === 0 ? 'vandaag' : n === 1 ? 'morgen' : kort(t.deadline)}
      </span>
    </div>
  )
}
