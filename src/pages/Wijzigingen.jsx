import { useState } from 'react'
import { useStore } from '../data/store.jsx'
import { Kaart, Knop } from '../components/ui.jsx'

// Wijzigingen, zoals in de huidige app: elke aanpassing met het oude en het nieuwe, en door wie.
export default function Wijzigingen() {
  const store = useStore()
  const b = store.boekhouding
  const [f, setF] = useState('')
  if (store.modus === 'echt' && b.rol !== 'Quaestor') return <p className="m-0 text-basis text-muted">Wijzigingen ziet enkel de quaestor.</p>
  const A = b.wijzigingen || []
  const K = [...new Set(A.map((x) => x.soort))]
  const L = A.filter((x) => !f || x.soort === f).slice(0, 200)
  return (
    <div className="flex flex-col gap-4">
      {K.length > 1 && (
        <div className="flex flex-wrap gap-2">
          <Knop soort={f ? 'rand' : 'hoofd'} onClick={() => setF('')}>Alles</Knop>
          {K.map((k) => <Knop key={k} soort={f === k ? 'hoofd' : 'rand'} onClick={() => setF(k)}>{k}</Knop>)}
        </div>
      )}
      <Kaart className="px-4">
        {L.length ? L.map((x, i) => (
          <div key={i} className="flex flex-col gap-0.5 border-b border-line py-3 last:border-b-0">
            <div className="flex justify-between gap-2"><b className="text-basis font-semibold">{x.wat}</b><span className="whitespace-nowrap text-klein text-muted">{x.tijd}</span></div>
            <p className="m-0 text-klein">{x.veld}: <span className="text-muted line-through">{x.oud || '(leeg)'}</span> → <b>{x.nieuw || '(leeg)'}</b></p>
            <p className="m-0 text-klein text-muted">door {x.door || '?'}</p>
          </div>
        )) : <p className="m-0 py-3 text-basis text-muted">Nog niets aangepast.</p>}
      </Kaart>
      <p className="m-0 text-klein text-muted">Alleen de quaestor ziet dit. Elke wijziging komt ook in het tabblad Wijzigingen van je testkopie.</p>
    </div>
  )
}
