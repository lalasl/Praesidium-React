import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useStore, magAanpassen, isBaas } from '../data/store.jsx'
import { Kaart, Terug, Knop, Titel } from '../components/ui.jsx'
import { kort } from '../data/datum.js'

// Een taak maken of aanpassen, op een eigen pagina (geen pop-up). Zelfde velden als de huidige app.
const SUGGESTIES = ['Zaal reserveren', 'Tap regelen', 'Tap ophalen', 'Drank kopen', 'Liederen kiezen', 'Mail versturen', 'Bericht in de groep', 'Foto’s nemen', 'Opruimen']

const vandaagLokaal = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) }
const dagErvoor = (s) => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10) }
const zelfde = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase()

export default function TaakBewerken() {
  const store = useStore()
  const { alleTaken, alleActiviteiten: activiteiten, functies, leden, namen, bewaarTaak } = store
  const { id } = useParams()
  const [zoek] = useSearchParams()
  const naar = useNavigate()
  const t = id ? alleTaken.find((x) => x.id === id) : null
  const act = activiteiten.find((a) => a.id === (t ? t.activiteit : zoek.get('activiteit'))) || null
  const terug = t ? `/taken/${t.id}` : act ? `/kalender/${encodeURIComponent(act.id)}` : '/kalender'
  const baas = isBaas(store)
  const N = namen || leden.map((l) => l.naam)

  // Standaard deadline bij een nieuwe taak: de dag vóór de activiteit (of de dag zelf als die dag al voorbij is).
  const startDeadline = act?.datum ? (dagErvoor(act.datum) < vandaagLokaal() ? act.datum : dagErvoor(act.datum)) : ''
  const [titel, setTitel] = useState(t?.titel || '')
  const [iedereen, setIedereen] = useState(!!t?.iedereen)
  const [wie, setWie] = useState(t && !t.iedereen ? t.wie : [])
  const [deadline, setDeadline] = useState(t ? t.deadline : startDeadline)
  const [functie, setFunctie] = useState(t?.functie || '')
  const [notitie, setNotitie] = useState(t?.notitie || '')
  const [fout, setFout] = useState('')

  if (id && !t) return <div><Terug naar="/taken">Taken</Terug><p>Deze taak bestaat niet (meer).</p></div>
  if (t && !magAanpassen(t, store)) return <div><Terug naar={terug}>Terug</Terug><p>Deze taak aanpassen doet wie ze gaf, wie de functie ervan beheert, of de praeses of vice-praeses.</p></div>
  if (!t && !act) return <div><Terug naar="/kalender">Kalender</Terug><p>Een taak voeg je toe bij een activiteit in de kalender.</p></div>

  // Namen die op de taak staan maar niet (meer) in de lijst, blijven zichtbaar.
  const keuzes = [...N, ...wie.filter((n) => !N.some((x) => zelfde(x, n)))]
  const kies = (n) => { setIedereen(false); setWie((L) => (L.some((x) => zelfde(x, n)) ? L.filter((x) => !zelfde(x, n)) : [...L, n])) }
  const kiesFunctie = (k) => {
    setFunctie(k)
    const f = (functies || []).find((x) => x.k === k)
    if (f?.wie && !iedereen && !wie.length) setWie([f.wie])
  }
  const bewaar = (e) => {
    e.preventDefault()
    if (!titel.trim()) return setFout('Vul in wat er moet gebeuren.')
    const nieuw = bewaarTaak(t?.id || null, { titel: titel.trim(), iedereen, wie, deadline, notitie: notitie.trim(), functie, activiteit: act?.id || null })
    naar(`/taken/${nieuw}`, { replace: true })
  }

  const chip = (aan) => `inline-flex min-h-9 items-center rounded-full px-3 text-[14px] font-medium ${aan ? 'bg-club text-white' : 'border border-line bg-white text-ink'}`
  const veld = 'w-full rounded-[10px] border border-zinc-300 bg-white px-3 text-[15px]'

  return (
    <form onSubmit={bewaar} className="flex flex-col gap-4">
      <div>
        <Terug naar={terug}>{t ? 'Terug' : act ? act.titel : 'Kalender'}</Terug>
        <Titel sub={act ? `Voor ${act.titel}${act.datum ? ', ' + kort(act.datum) : ''}` : undefined}>{t ? 'Taak aanpassen' : 'Nieuwe taak'}</Titel>
      </div>

      <Kaart className="flex flex-col gap-4 p-4">
        <div className="flex flex-col gap-2">
          <label htmlFor="tk-wat" className="text-[13px] font-semibold">Wat moet er gebeuren?</label>
          {!t && (
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTIES.map((s) => <button key={s} type="button" onClick={() => { setTitel(s); setFout('') }} className={chip(false)}>{s}</button>)}
            </div>
          )}
          <textarea id="tk-wat" value={titel} maxLength={300} rows={Math.min(8, Math.max(2, Math.ceil(titel.length / 38)))}
            onChange={(e) => { setTitel(e.target.value); setFout('') }} placeholder="Bv. Zaal reserveren"
            aria-invalid={!!fout} aria-describedby={fout ? 'tk-fout' : undefined} className={`${veld} py-2`} />
          {fout && <p id="tk-fout" className="m-0 text-[13px] text-red-700">{fout}</p>}
        </div>

        <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
          <legend className="mb-2 p-0 text-[13px] font-semibold">Wie doet het? (één, meerdere of iedereen)</legend>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" aria-pressed={iedereen} onClick={() => { setIedereen(!iedereen); setWie([]) }} className={chip(iedereen)}>Iedereen</button>
            {keuzes.map((n) => {
              const aan = !iedereen && wie.some((x) => zelfde(x, n))
              return <button key={n} type="button" aria-pressed={aan} onClick={() => kies(n)} className={chip(aan)}>{n}</button>
            })}
          </div>
        </fieldset>

        {baas && functies && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="tk-functie" className="text-[13px] font-semibold">Voor welke functie? (mag leeg)</label>
            <select id="tk-functie" value={functie} onChange={(e) => kiesFunctie(e.target.value)} className={`${veld} h-11`}>
              <option value="">Geen</option>
              {functies.map((f) => <option key={f.k} value={f.k}>{f.k === 'vice' ? 'Vice-praeses' : f.titel}{f.wie ? ` (${f.wie})` : ''}</option>)}
            </select>
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <label htmlFor="tk-deadline" className="text-[13px] font-semibold">Klaar vóór</label>
          <input id="tk-deadline" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className={`${veld} h-11`} />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="tk-notitie" className="text-[13px] font-semibold">Notitie (mag leeg)</label>
          <input id="tk-notitie" value={notitie} maxLength={200} onChange={(e) => setNotitie(e.target.value)} placeholder="Bv. back-up: iemand anders" className={`${veld} h-11`} />
        </div>
      </Kaart>

      <div className="flex flex-wrap gap-2">
        <Knop type="submit">Bewaren</Knop>
        <Knop type="button" soort="rand" onClick={() => naar(terug)}>Annuleren</Knop>
      </div>
    </form>
  )
}
