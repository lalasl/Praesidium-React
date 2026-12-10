import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useStore, magAanpassen, isBaas } from '../data/store.jsx'
import { Kaart, Terug, Knop, Titel } from '../components/ui.jsx'
import { kort } from '../data/datum.js'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'
import { Selector } from '@astryxdesign/core/Selector'
import { ToggleButton } from '@astryxdesign/core/ToggleButton'
import { Button } from '@astryxdesign/core/Button'
import { DateInput } from '@astryxdesign/core/DateInput'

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
  const vanFunctie = !t && zoek.get('functie') ? zoek.get('functie') : ''
  const terug = t ? `/taken/${t.id}` : act ? `/kalender/${encodeURIComponent(act.id)}` : vanFunctie ? `/functie/${vanFunctie}` : '/kalender'
  const baas = isBaas(store)
  const N = namen || leden.map((l) => l.naam)

  // Standaard deadline bij een nieuwe taak: de dag vóór de activiteit (of de dag zelf als die dag al voorbij is).
  const startDeadline = act?.datum ? (dagErvoor(act.datum) < vandaagLokaal() ? act.datum : dagErvoor(act.datum)) : ''
  const [titel, setTitel] = useState(t?.titel || '')
  const [iedereen, setIedereen] = useState(!!t?.iedereen)
  const [wie, setWie] = useState(t && !t.iedereen ? t.wie : [])
  const [deadline, setDeadline] = useState(t ? t.deadline : startDeadline)
  const [functie, setFunctie] = useState(t?.functie || vanFunctie)
  const [notitie, setNotitie] = useState(t?.notitie || '')
  const [fout, setFout] = useState('')

  if (id && !t) return <div><Terug naar="/taken">Taken</Terug><p>Deze taak bestaat niet (meer).</p></div>
  if (t && !magAanpassen(t, store)) return <div><Terug naar={terug}>Terug</Terug><p>Deze taak aanpassen doet wie ze gaf, wie de functie ervan beheert, of de praeses of vice-praeses.</p></div>
  if (!t && !act && !vanFunctie) return <div><Terug naar="/kalender">Kalender</Terug><p>Een taak voeg je toe bij een activiteit in de kalender, of op de pagina van een functie.</p></div>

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


  return (
    <form onSubmit={bewaar} className="flex flex-col gap-4">
      <div>
        <Terug naar={terug}>{t ? 'Terug' : act ? act.titel : vanFunctie ? 'Functie' : 'Kalender'}</Terug>
        <Titel sub={act ? `Voor ${act.titel}${act.datum ? ', ' + kort(act.datum) : ''}` : vanFunctie ? `Voor de functie ${(functies || []).find((f) => f.k === vanFunctie)?.titel || vanFunctie}` : undefined}>{t ? 'Taak aanpassen' : 'Nieuwe taak'}</Titel>
      </div>

      <Kaart className="flex flex-col gap-4 p-4">
        <div className="flex flex-col gap-2">
          {!t && (
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Snelle suggesties">
              {SUGGESTIES.map((x) => <Button key={x} size="sm" label={x} onClick={() => { setTitel(x); setFout('') }} />)}
            </div>
          )}
          <TextArea label="Wat moet er gebeuren?" value={titel} onChange={(v) => { setTitel(v); setFout('') }}
            placeholder="Bv. Zaal reserveren" rows={Math.min(8, Math.max(2, Math.ceil(titel.length / 38)))} htmlMaxLength={300}
            status={fout ? { type: 'error', message: fout } : undefined} statusVariant="detached" width="100%" />
        </div>

        <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
          <legend className="mb-2 p-0 text-klein font-semibold">Wie doet het? (één, meerdere of iedereen)</legend>
          <div className="flex flex-wrap gap-1.5">
            <ToggleButton label="Iedereen" isPressed={iedereen} onPressedChange={(aan) => { setIedereen(aan); setWie([]) }} />
            {keuzes.map((n) => {
              const aan = !iedereen && wie.some((x) => zelfde(x, n))
              return <ToggleButton key={n} label={n} isPressed={aan} onPressedChange={() => kies(n)} />
            })}
          </div>
        </fieldset>

        {baas && functies && (
          <Selector label="Voor welke functie?" isOptional value={functie || 'geen'} onChange={(v) => kiesFunctie(v === 'geen' ? '' : v)}
            options={[{ value: 'geen', label: 'Geen' }, ...functies.map((f) => ({ value: f.k, label: `${f.k === 'vice' ? 'Vice-praeses' : f.titel}${f.wie ? ` (${f.wie})` : ''}` }))]} />
        )}

        <DateInput label="Klaar vóór" isOptional width="100%" value={deadline || undefined} onChange={(v) => setDeadline(v || '')} />

        <TextInput label="Notitie" isOptional value={notitie} onChange={(v) => setNotitie(v.slice(0, 200))} placeholder="Bv. back-up: iemand anders" width="100%" />
      </Kaart>

      <div className="flex flex-wrap gap-2">
        <Knop type="submit">Bewaren</Knop>
        <Knop type="button" soort="rand" onClick={() => naar(terug)}>Annuleren</Knop>
      </div>
    </form>
  )
}
