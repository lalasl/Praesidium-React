import { Link } from 'react-router-dom'
import { Icoon } from './Icoon.jsx'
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
  const { ik, zetKlaar, net } = useStore()
  const mijn = isVanMij(t, ik)
  const aan = mijnDeelKlaar(t, ik)
  const klaar = isKlaar(t)
  const n = dagenTot(t.deadline)
  const laat = !klaar && !!t.deadline && n < 0

  const vink = () => zetKlaar(t.id, ik, !aan)

  if (net.includes(t.id) && aan) {
    return (
      <div className="flex min-h-15 items-center gap-3 border-b border-scheiding bg-goed-zacht px-4 py-2.5 last:border-b-0" role="status">
        <Icoon naam="check" size={18} className="text-goed" aria-hidden="true" />
        <span className="flex-1 text-basis">{t.wie.length > 1 ? 'Jouw deel is afgevinkt' : 'Afgevinkt'}</span>
        <button onClick={() => zetKlaar(t.id, ik, false)}
          className="min-h-11 text-sm font-semibold text-goed-sterk underline underline-offset-2">Ongedaan maken</button>
      </div>
    )
  }

  return (
    <div className="flex min-h-15 items-center gap-3 border-b border-scheiding px-4 py-2.5 last:border-b-0">
      {mijn ? (
        <button onClick={vink} aria-label={aan ? `${t.titel}: niet klaar` : `${t.titel}: afvinken`} aria-pressed={aan}
          className={`flex size-6 shrink-0 items-center justify-center rounded-md border-2 ${aan ? 'border-club bg-club text-op-club' : 'border-zwak bg-vlak'}`}>
          {aan && <Icoon naam="check" size={14} strokeWidth={3} aria-hidden="true" />}
        </button>
      ) : <span className="size-6 shrink-0" aria-hidden="true" />}
      <Link to={`/taken/${t.id}`} className="min-w-0 flex-1 text-ink no-underline">
        <span className={`block text-basis font-medium ${klaar ? 'text-muted line-through' : ''}`}>{t.titel}</span>
        <span className="block text-xs text-muted">
          {wieTekst(t, ik)}{t.wie.length > 1 ? `: ${t.klaar.length} van ${t.wie.length} klaar` : ''}
        </span>
      </Link>
      <span className={`whitespace-nowrap text-xs font-semibold ${laat ? 'text-fout' : 'text-tekst2'}`}>
        {!t.deadline ? '' : n === -1 ? 'gisteren' : n === 0 ? 'vandaag' : n === 1 ? 'morgen' : kort(t.deadline)}
      </span>
    </div>
  )
}
