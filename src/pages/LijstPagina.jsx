import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { ListItem } from '@astryxdesign/core/List'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useStore, magBewerken, isBaas } from '../data/store.jsx'
import { LIJSTEN, FUNCTIE_DELEN } from '../data/modules.js'
import { rijenVan, useBron } from '../data/bron.js'
import { Terug, Titel, Lijst, KopTussen, Knop } from '../components/ui.jsx'
import { Icoon } from '../components/Icoon.jsx'
import Overzicht, { OVERZICHTEN } from './Overzichten.jsx'
import Quaestor, { QUAESTOR } from './Quaestor.jsx'
import { functieLijst, functieNaam } from '../data/menu.js'

// Een lijst van een functie (bv. sponsors), of een overzicht met eigen logica (bv. overhoren).
export const magLijst = (k, deel, store) => (deel === 'll' ? isBaas(store) || magBewerken('abactis', store) : magBewerken(k, store))

export default function LijstPagina({ vast }) {
  const store = useStore()
  const bron = useBron()
  const p = useParams()
  const k = vast ? vast.k : p.k
  const deel = vast ? vast.deel : p.deel
  const [zoek, setZoek] = useState('')
  const terug = vast ? '/' : `/functie/${k}`
  const naam = vast ? vast.naam : (FUNCTIE_DELEN[k] || []).find((x) => x[0] === deel)?.[1] || LIJSTEN[deel]?.titel || ''
  const basis = vast ? `#/ledenlijst` : `#/functie/${k}/${deel}`

  if (k === 'quaestor' && QUAESTOR[deel]) return <Quaestor deel={deel} naam={naam} terug={terug} />
  if (OVERZICHTEN[deel]) return <Overzicht k={k} deel={deel} naam={naam} terug={terug} />
  const L = LIJSTEN[deel]
  if (!L) return <div><Terug naar={terug}>Terug</Terug><p>Deze lijst bestaat niet.</p></div>

  let R = rijenVan(store, deel)
  if (L.perFunctie) R = R.filter((r) => !r[L.perFunctie] || r[L.perFunctie] === k)
  if (L.sorteer) R = [...R].sort(L.sorteer)
  const q = zoek.trim().toLowerCase()
  if (q) R = R.filter((r) => Object.values(r).some((v) => String(v).toLowerCase().includes(q)))
  const groepen = new Map()
  R.forEach((r) => { const g = L.groep ? L.groep(r, bron.hulp) : ''; if (!groepen.has(g)) groepen.set(g, []); groepen.get(g).push(r) })
  const mag = magLijst(k, deel, store)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <Terug naar={terug}>{vast ? 'Start' : functieNaam(functieLijst(store).find((f) => f.k === k) || { k, titel: 'Functie' })}</Terug>
          <Titel>{naam}</Titel>
        </div>
        {mag && <span className="shrink-0 self-end"><Knop soort="hoofd" icoon="plus" href={`${basis}/nieuw`}>Toevoegen</Knop></span>}
      </div>
      {rijenVan(store, deel).length > 8 && (
        <TextInput label={`Zoeken in ${naam.toLowerCase()}`} isLabelHidden value={zoek} onChange={setZoek} placeholder="Zoeken" startIcon="search" hasClear width="100%" />
      )}
      {!R.length && <p className="m-0 text-basis text-muted">{q ? `Niets gevonden voor „${zoek}”.` : `Nog niets in deze lijst.${mag ? ' Tik op Toevoegen om te beginnen.' : ''}`}</p>}
      {[...groepen].map(([g, rijen]) => (
        <section key={g || 'alles'} className="flex flex-col gap-2">
          {g && <KopTussen>{g}</KopTussen>}
          <Lijst>
            {rijen.map((r) => {
              const x = L.rij(r, bron.hulp)
              const sub = (x.sub || []).filter(Boolean).join(', ')
              return <ListItem key={r[L.id]} href={`${basis}/${encodeURIComponent(r[L.id])}`} label={x.titel || '(zonder titel)'} description={sub || undefined}
                endContent={<Icoon naam="chevron-right" size={16} className="text-zwak" />} />
            })}
          </Lijst>
        </section>
      ))}
    </div>
  )
}
