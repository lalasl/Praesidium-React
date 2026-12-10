import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useStore, magActiviteit } from '../data/store.jsx'
import { Kaart, Terug, Knop, Titel } from '../components/ui.jsx'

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

  const veld = 'h-11 w-full rounded-[10px] border border-zinc-300 bg-white px-3 text-[15px]'
  const Fout = ({ k }) => (fout[k] ? <p id={`ak-${k}-fout`} className="m-0 text-[13px] text-red-700">{fout[k]}</p> : null)
  const lbl = 'text-[13px] font-semibold'

  return (
    <form onSubmit={bewaar} className="flex flex-col gap-4" noValidate>
      <div>
        <Terug naar={terug}>{a ? 'Terug' : 'Kalender'}</Terug>
        <Titel sub={a ? undefined : 'Iedereen van het praesidium ziet ze meteen in de kalender.'}>{a ? 'Activiteit aanpassen' : 'Activiteit toevoegen'}</Titel>
      </div>
      <Kaart className="flex flex-col gap-4 p-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="ak-titel" className={lbl}>Naam</label>
          <input id="ak-titel" value={titel} maxLength={80} placeholder="Bv. Cantus" onChange={(e) => { setTitel(e.target.value); setFout({ ...fout, titel: '' }) }}
            aria-invalid={!!fout.titel} aria-describedby={fout.titel ? 'ak-titel-fout' : undefined} className={veld} />
          <Fout k="titel" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="ak-datum" className={lbl}>Datum</label>
            <input id="ak-datum" type="date" value={datum} onChange={(e) => { setDatum(e.target.value); setFout({ ...fout, datum: '', tot: '' }) }}
              aria-invalid={!!fout.datum} aria-describedby={fout.datum ? 'ak-datum-fout' : undefined} className={veld} />
            <Fout k="datum" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="ak-uur" className={lbl}>Uur (mag leeg)</label>
            <input id="ak-uur" type="time" value={uur} onChange={(e) => setUur(e.target.value)} className={veld} />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="ak-tot" className={lbl}>Meerdere dagen? Tot en met (mag leeg)</label>
          <input id="ak-tot" type="date" value={tot} min={datum} onChange={(e) => { setTot(e.target.value); setFout({ ...fout, tot: '' }) }}
            aria-invalid={!!fout.tot} aria-describedby={fout.tot ? 'ak-tot-fout' : undefined} className={veld} />
          <Fout k="tot" />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="ak-plaats" className={lbl}>Plaats (mag leeg)</label>
          <input id="ak-plaats" value={plaats} maxLength={80} onChange={(e) => setPlaats(e.target.value)} className={veld} />
        </div>
      </Kaart>
      <div className="flex flex-wrap gap-2">
        <Knop type="submit">{a ? 'Bewaren' : 'Toevoegen'}</Knop>
        <Knop type="button" soort="rand" onClick={() => naar(terug)}>Annuleren</Knop>
      </div>
    </form>
  )
}
