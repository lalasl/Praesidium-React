import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList'
import { useStore } from '../data/store.jsx'
import { LIJSTEN } from '../data/modules.js'
import { useBron } from '../data/bron.js'
import { Kaart, Terug, Titel, Knop } from '../components/ui.jsx'
import Veld from '../components/Veld.jsx'
import { kort } from '../data/datum.js'
import { magLijst } from './LijstPagina.jsx'

// Eén item uit een lijst: toevoegen, bekijken, aanpassen en verwijderen (met "Ongedaan maken").
const vandaag = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) }

export default function RijPagina({ vast }) {
  const store = useStore()
  const bron = useBron()
  const p = useParams()
  const naar = useNavigate()
  const k = vast ? vast.k : p.k
  const deel = vast ? vast.deel : p.deel
  const id = p.id && p.id !== 'nieuw' ? decodeURIComponent(p.id) : null
  const L = LIJSTEN[deel]
  const lijstUrl = vast ? '/ledenlijst' : `/functie/${k}/${deel}`
  const rij = id ? ((store.tabellen || {})[L?.tab] || []).find((r) => r[L.id] === id) : null
  const mag = magLijst(k, deel, store)

  const start = () => Object.fromEntries((L?.velden || []).map((v) => [v.k, rij ? rij[v.k] || '' : v.standaard || (v.vandaag ? vandaag() : '')]))
  const [w, setW] = useState(start)
  const [fout, setFout] = useState({})

  if (!L) return <div><Terug naar="/functie">Functies</Terug><p>Deze lijst bestaat niet.</p></div>
  if (id && !rij) return <div><Terug naar={lijstUrl}>{L.titel}</Terug><p>Dit item bestaat niet (meer).</p></div>

  if (rij?._weg) return (
    <div className="flex flex-col gap-4">
      <Terug naar={lijstUrl}>{L.titel}</Terug>
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-zacht px-4 py-3" role="status">
        <span className="flex-1 text-basis">„{L.rij(rij, bron.hulp).titel}” verwijderd.</span>
        <Knop soort="link" onClick={() => store.verwijderRij(deel, id, false)}>Ongedaan maken</Knop>
      </div>
    </div>
  )

  // Enkel bekijken (wie niet mag aanpassen)
  if (!mag) {
    if (!rij) return <div><Terug naar={lijstUrl}>{L.titel}</Terug><p>Toevoegen doen de verantwoordelijke, de helpers, de praeses en de vice-praeses.</p></div>
    const toon = (v) => {
      const x = rij[v.k]
      if (!x) return ''
      if (v.type === 'ja') return /^ja$/i.test(x) ? 'ja' : 'nee'
      if (v.type === 'datum') return kort(x)
      if (v.type === 'keuze') return (v.opties.find((o) => o[0] === x) || [, x])[1]
      if (v.type === 'activiteit') return bron.actNaam(x)
      if (v.type === 'ref') return bron.ref(v.naar).find((r) => r.id === x)?.titel || ''
      if (v.type === 'liederen') { const ids = v.json ? bron.hulp.lijstJson(x) : bron.hulp.lijst(x); return ids.map((i) => bron.liederen.find((l) => l.id === i)?.titel).filter(Boolean).join(', ') }
      return x
    }
    return (
      <div className="flex flex-col gap-4">
        <Terug naar={lijstUrl}>{L.titel}</Terug>
        <Titel>{L.rij(rij, bron.hulp).titel}</Titel>
        <Kaart className="p-4">
          <MetadataList>{L.velden.map((v) => <MetadataListItem key={v.k} label={v.label}>{toon(v) || 'niet ingevuld'}</MetadataListItem>)}</MetadataList>
        </Kaart>
      </div>
    )
  }

  const bewaar = (e) => {
    e.preventDefault()
    const f = {}
    L.velden.forEach((v) => { if (v.verplicht && !String(w[v.k] || '').trim()) f[v.k] = `Vul ${v.label.toLowerCase()} in.` })
    setFout(f)
    if (Object.keys(f).length) return
    const waarden = {}
    L.velden.forEach((v) => {
      waarden[v.k] = typeof w[v.k] === 'string' ? w[v.k].trim() : w[v.k] || ''
      if (v.labelKol) waarden[v.labelKol] = bron.labelVoor(v, w[v.k])
    })
    if (L.perFunctie && !id) waarden[L.perFunctie] = k
    store.bewaarRij(deel, id, waarden)
    naar(lijstUrl, { replace: true })
  }

  return (
    <form onSubmit={bewaar} className="flex flex-col gap-4" noValidate>
      <div>
        <Terug naar={lijstUrl}>{L.titel}</Terug>
        <Titel>{id ? `${L.enkel[0].toUpperCase()}${L.enkel.slice(1)} aanpassen` : `Nieuw: ${L.enkel}`}</Titel>
      </div>
      <Kaart className="flex flex-col gap-4 p-4">
        {L.velden.map((v) => (
          <Veld key={v.k} v={v} waarde={w[v.k]} fout={fout[v.k]} bron={bron}
            zet={(x) => { setW((o) => ({ ...o, [v.k]: x })); if (fout[v.k]) setFout((o) => ({ ...o, [v.k]: '' })) }} />
        ))}
      </Kaart>
      <div className="flex flex-wrap gap-2">
        <Knop type="submit">{id ? 'Bewaren' : 'Toevoegen'}</Knop>
        <Knop type="button" soort="rand" onClick={() => naar(lijstUrl)}>Annuleren</Knop>
        {id && <span className="ml-auto"><Knop type="button" soort="gevaar" icoon="trash-2" onClick={() => store.verwijderRij(deel, id, true)}>Verwijderen</Knop></span>}
      </div>
    </form>
  )
}
