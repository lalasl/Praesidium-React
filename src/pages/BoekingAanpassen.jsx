import { useState } from 'react'
import { TextInput } from '@astryxdesign/core/TextInput'
import { Selector } from '@astryxdesign/core/Selector'
import { DateInput } from '@astryxdesign/core/DateInput'
import { useStore } from '../data/store.jsx'
import * as BK from '../google/boekhouding.js'
import { Kaart, Knop, Terug, Titel } from '../components/ui.jsx'
import { euro, leesBedrag, mooi, datumNL, useNet, Melding, Keuzeknoppen, NaamZoeker } from '../components/kas.jsx'

// Een boeking aanpassen (quaestor), zoals in de huidige app, op een eigen pagina. Elke gewijzigde waarde
// komt als regel in het tabblad Wijzigingen. Een annulering pas je niet aan.
export default function BoekingAanpassen({ id }) {
  const store = useStore()
  const b = store.boekhouding
  const t = b?.boekingen.find((x) => x.id === id)
  const winkel = t && t.uitgave && !t.ref
  const [v, setV] = useState(() => t && { datum: t.datum, naam: t.naam || '', oms: t.oms || '', h: t.h || '', s: t.s || '', bedrag: mooi(Math.abs(t.v)), methode: t.methode })
  const [fout, setFout] = useState('')
  const [net, setNet] = useNet()
  const zet = (k, x) => setV((o) => ({ ...o, [k]: x }))
  const Q = store.modus !== 'echt' || b?.rol === 'Quaestor'

  const kop = (<div><Terug naar="/functie/quaestor/bd">Per dag</Terug><Titel sub={t ? `Geboekt door ${t.wie || '?'}${t.ts ? ` op ${datumNL(new Date(t.ts).toISOString().slice(0, 10))}` : ''}.` : ''}>Boeking aanpassen</Titel></div>)
  if (!t) return <div className="flex flex-col gap-4">{kop}<p className="m-0 text-basis text-muted">Deze boeking bestaat niet (meer).</p></div>
  if (!Q) return <div className="flex flex-col gap-4">{kop}<p className="m-0 text-basis text-muted">Boekingen aanpassen doet de quaestor.</p></div>
  if (t.storno) return <div className="flex flex-col gap-4">{kop}<p className="m-0 text-basis text-muted">Een annulering pas je niet aan. Annuleer de boeking opnieuw als dat nodig is.</p></div>

  const opslaan = () => {
    const a = leesBedrag(v.bedrag)
    if (!(a > 0)) return setFout('Vul een bedrag in')
    const lid = winkel ? null : b.leden.find((m) => BK.sleutel(m.naam) === BK.sleutel(v.naam))
    if (!winkel && v.naam.trim() && !lid) return setFout('Dat lid staat niet in de ledenlijst')
    setFout('')
    const n = { datum: v.datum || t.datum, naam: winkel ? v.naam.trim() : lid ? lid.naam : '', oms: v.oms.trim().slice(0, 200), h: v.h, s: v.s, v: BK.rond(t.v < 0 ? -a : a), methode: v.methode }
    const r = store.pasBoekingAan(t.id, n)
    if (!r) return setNet({ tekst: 'Er is niets veranderd.' })
    setNet({ tekst: `Boeking aangepast (${r.velden.map((k) => BK.TXF[k].toLowerCase()).join(', ')}).`, terug: () => store.pasBoekingAan(t.id, r.oud) })
  }
  const geld = BK.KBM[t.methode] ? ['cash', 'payconiq', 'overschrijving'] : [t.methode]

  return (
    <div className="flex flex-col gap-4">
      {kop}
      <Melding net={net} terug={setNet} />
      <Kaart className="flex flex-col gap-4 p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <DateInput label="Datum" width="100%" value={v.datum} onChange={(x) => zet('datum', x || t.datum)} />
          <TextInput label={`Bedrag${t.v < 0 ? ' (uitgave)' : ''}`} inputMode="decimal" value={v.bedrag} width="100%" onChange={(x) => zet('bedrag', x.replace(/[^\d.,]/g, '').slice(0, 9))} />
        </div>
        {winkel ? <TextInput label="Winkel" value={v.naam} width="100%" onChange={(x) => zet('naam', x.slice(0, 80))} />
          : <NaamZoeker label="Lid" value={v.naam} zet={(x) => zet('naam', x)} leden={b.leden} />}
        <TextInput label="Omschrijving" isOptional value={v.oms} width="100%" onChange={(x) => zet('oms', x.slice(0, 200))} />
        <div className="flex flex-col gap-3 sm:flex-row">
          <Selector label="Hoofdcategorie" value={v.h || undefined} onChange={(x) => { zet('h', x || ''); zet('s', '') }} options={[...new Set([...b.cats.h, v.h].filter(Boolean))].map((x) => ({ value: x, label: x }))} />
          <Selector label="Subcategorie" isOptional value={v.s} onChange={(x) => zet('s', x || '')} options={[{ value: '', label: 'Geen' }, ...[...new Set([...BK.subsVoor(b.cats, v.h), v.s].filter(Boolean))].map((x) => ({ value: x, label: x }))]} />
        </div>
        {geld.length > 1 && <Keuzeknoppen value={v.methode} zet={(k) => zet('methode', k)} keuzes={geld} />}
        {fout && <p className="m-0 text-klein text-fout">{fout}</p>}
        <div className="flex flex-wrap gap-2"><Knop onClick={opslaan}>Opslaan</Knop><Knop soort="rand" href="#/functie/quaestor/bd">Terug naar per dag</Knop></div>
      </Kaart>
      <p className="m-0 text-klein text-muted">Nu: {euro(Math.abs(t.v))}, {BK.METHODE_LABEL[t.methode]}, {[t.h, t.s].filter(Boolean).join(', ')}. Elke aanpassing komt in Wijzigingen.</p>
    </div>
  )
}
