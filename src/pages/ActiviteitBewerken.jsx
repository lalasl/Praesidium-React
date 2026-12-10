import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useStore, magActiviteit } from '../data/store.jsx'
import { Kaart, Terug, Knop, Titel } from '../components/ui.jsx'
import { TextInput } from '@astryxdesign/core/TextInput'
import { DateInput } from '@astryxdesign/core/DateInput'
import { TimeInput } from '@astryxdesign/core/TimeInput'

// Activiteit toevoegen of aanpassen, op een eigen pagina. Zelfde velden en controles als de huidige app.
const vandaagLokaal = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) }

export default function ActiviteitBewerken() {
  const store = useStore()
  const { alleActiviteiten, bewaarActiviteit } = store
  const { id } = useParams()
  const naar = useNavigate()
  const a = id ? alleActiviteiten.find((x) => x.id === id) : null
  const terug = a ? `/kalender/${encodeURIComponent(a.id)}` : '/kalender'
  const [titel, setTitel] = useState(a?.titel || '')
  const [datum, setDatum] = useState(a?.datum || vandaagLokaal())
  const [uur, setUur] = useState(a?.uur || '')
  const [tot, setTot] = useState(a?.tot || '')
  const [plaats, setPlaats] = useState(a?.plaats || '')
  const [fout, setFout] = useState({})

  if (id && !a) return <div><Terug naar="/kalender">Kalender</Terug><p>Deze activiteit bestaat niet (meer).</p></div>
  if (a && !magActiviteit(a, store)) return <div><Terug naar={terug}>Terug</Terug><p>Een activiteit aanpassen doet wie ze toevoegde, of de praeses of vice-praeses.</p></div>

  const bewaar = (e) => {
    e.preventDefault()
    const f = {}
    if (!titel.trim()) f.titel = 'Geef de activiteit een naam.'
    if (!datum) f.datum = 'Kies een datum.'
    if (tot && datum && tot < datum) f.tot = '„Tot en met” ligt vóór de datum.'
    setFout(f)
    if (Object.keys(f).length) return
    const nieuw = bewaarActiviteit(a?.id || null, { titel: titel.trim(), datum, uur, tot: tot > datum ? tot : '', plaats: plaats.trim() })
    naar(`/kalender/${encodeURIComponent(nieuw)}`, { replace: true })
  }


  return (
    <form onSubmit={bewaar} className="flex flex-col gap-4" noValidate>
      <div>
        <Terug naar={terug}>{a ? 'Terug' : 'Kalender'}</Terug>
        <Titel sub={a ? undefined : 'Iedereen van het praesidium ziet ze meteen in de kalender.'}>{a ? 'Activiteit aanpassen' : 'Activiteit toevoegen'}</Titel>
      </div>
      <Kaart className="flex flex-col gap-4 p-4">
        <TextInput label="Naam" value={titel} onChange={(v) => { setTitel(v.slice(0, 80)); setFout({ ...fout, titel: "" }) }} placeholder="Bv. Cantus"
          status={fout.titel ? { type: 'error', message: fout.titel } : undefined} statusVariant="detached" width="100%" />
        <div className="flex flex-col gap-4 sm:flex-row sm:gap-3 [&>*]:min-w-0 [&>*]:flex-1">
          <DateInput label="Datum" width="100%" value={datum || undefined} onChange={(v) => { setDatum(v || ''); setFout({ ...fout, datum: '', tot: '' }) }}
            status={fout.datum ? { type: 'error', message: fout.datum } : undefined} />
          <TimeInput label="Uur" isOptional width="100%" value={uur || undefined} onChange={(v) => setUur(v || '')} />
        </div>
        <DateInput label="Meerdere dagen? Tot en met" isOptional width="100%" value={tot || undefined} min={datum || undefined}
          onChange={(v) => { setTot(v || ''); setFout({ ...fout, tot: '' }) }}
          status={fout.tot ? { type: 'error', message: fout.tot } : undefined} />
        <TextInput label="Plaats" isOptional value={plaats} onChange={(v) => setPlaats(v.slice(0, 80))} width="100%" />
      </Kaart>
      <div className="flex flex-wrap gap-2">
        <Knop type="submit">{a ? 'Bewaren' : 'Toevoegen'}</Knop>
        <Knop type="button" soort="rand" onClick={() => naar(terug)}>Annuleren</Knop>
      </div>
    </form>
  )
}
