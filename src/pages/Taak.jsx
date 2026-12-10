import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Icoon } from '../components/Icoon.jsx'
import { useStore, isKlaar, magAanpassen } from '../data/store.jsx'
import { Kaart, Label, Terug, Avatar, KopTussen, Knop } from '../components/ui.jsx'
import { TextInput } from '@astryxdesign/core/TextInput'
import { IconButton } from '@astryxdesign/core/IconButton'
import { kort, tijdstip } from '../data/datum.js'

// Een taak opent als eigen pagina: geen pop-up, terug met de knop bovenaan
// of met de terugknop van je gsm.
export default function Taak() {
  const { id } = useParams()
  const store = useStore()
  const { ik, alleTaken, activiteiten, leden, zetKlaar, voegOpmerkingToe, zetOpmerkingWeg, verwijderTaak } = store
  const [tekst, setTekst] = useState('')
  const t = alleTaken.find((x) => x.id === id)
  if (!t) return <div><Terug naar="/taken">Taken</Terug><p>Deze taak bestaat niet (meer).</p></div>

  const act = activiteiten.find((a) => a.id === t.activiteit)
  const mag = magAanpassen(t, store)

  // Net verwijderd: op dezelfde plek "Ongedaan maken", zonder pop-up.
  if (t.weg) return (
    <div className="flex flex-col gap-4">
      <Terug naar="/taken">Taken</Terug>
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-zacht px-4 py-3" role="status">
        <span className="flex-1 text-basis">Taak „{t.titel}” verwijderd.</span>
        <button onClick={() => verwijderTaak(t.id, false)} className="min-h-11 text-basis font-semibold text-ink underline underline-offset-2">Ongedaan maken</button>
      </div>
    </div>
  )
  const functie = (n) => leden.find((l) => l.naam.toLowerCase() === n.toLowerCase())?.functie
  const verstuur = (e) => {
    e.preventDefault()
    if (!tekst.trim()) return
    voegOpmerkingToe(t.id, tekst.trim())
    setTekst('')
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <Terug naar="/taken">Taken</Terug>
        <div className="mt-2 flex items-start gap-3">
          <div className="flex-1">
            <h1 className="m-0 text-2xl font-semibold tracking-tight">{t.titel}</h1>
            <p className="m-0 mt-1 text-klein text-muted">{act ? <>Voor <Link to={`/kalender/${encodeURIComponent(act.id)}`} className="text-muted underline underline-offset-2">{act.titel}</Link></> : ''}{act && t.deadline ? ', ' : ''}{t.deadline ? `vóór ${kort(t.deadline)}` : ''}</p>
            {t.notitie && <p className="m-0 mt-1 text-klein text-tekst2">{t.notitie}</p>}
            {mag && (
              <Link to={`/taken/${t.id}/aanpassen`} className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-club no-underline">
                <Icoon naam="pencil" size={15} aria-hidden="true" />Aanpassen
              </Link>
            )}
          </div>
          {t.wie.length > 1 && <Label toon={isKlaar(t) ? 'goed' : 'waarschuwing'}>{t.klaar.length} van {t.wie.length} klaar</Label>}
        </div>
      </div>

      <Kaart className="overflow-hidden">
        {t.wie.map((n) => {
          const klaar = t.klaar.includes(n)
          const ikZelf = n.toLowerCase() === String(ik).toLowerCase()
          return (
            <div key={n} className={`flex min-h-15 items-center gap-3 border-b border-scheiding px-4 py-2 last:border-b-0 ${ikZelf && klaar ? 'bg-goed-zacht' : ''}`}>
              <Avatar naam={n} />
              <span className="flex-1 text-basis">
                {ikZelf ? 'Jij' : n} {functie(n) && <span className="text-klein text-muted">{functie(n)}</span>}
              </span>
              {ikZelf ? (
                klaar
                  ? <Knop soort="link" onClick={() => zetKlaar(t.id, ik, false)}>Ongedaan maken</Knop>
                  : <Knop soort="hoofd" icoon="check" onClick={() => zetKlaar(t.id, ik, true)}>Klaar</Knop>
              ) : (
                <span className={`text-klein ${klaar ? 'font-semibold text-goed' : 'text-muted'}`}>{klaar ? 'Klaar' : 'Nog bezig'}</span>
              )}
            </div>
          )
        })}
      </Kaart>

      <section className="flex flex-col gap-2.5">
        <KopTussen>Opmerkingen</KopTussen>
        {t.opmerkingen.length === 0 && <p className="m-0 text-basis text-muted">Nog geen opmerkingen.</p>}
        {t.opmerkingen.map((o, i) => o.weg ? (
          <div key={o.id || i} className="flex items-center gap-3 rounded-xl border border-line bg-zacht px-3 py-2" role="status">
            <span className="flex-1 text-sm text-muted">Opmerking weggehaald.</span>
            <button onClick={() => zetOpmerkingWeg(t.id, o.id, false)}
              className="min-h-11 text-sm font-semibold text-ink underline underline-offset-2">Ongedaan maken</button>
          </div>
        ) : (
          <div key={o.id || i} className="rounded-xl border border-line bg-vlak px-3 py-2.5">
            <div className="mb-0.5 flex items-center gap-2 text-xs text-muted">
              <span className="flex-1">{o.door === ik ? 'Jij' : o.door}, {tijdstip(o.tijd)}</span>
              {o.door === ik && o.id && !String(o.id).startsWith('nieuw-') && (
                <button onClick={() => zetOpmerkingWeg(t.id, o.id, true)}
                  className="-my-2 min-h-11 px-1 text-xs font-semibold text-muted underline underline-offset-2">Weghalen</button>
              )}
            </div>
            <div className="whitespace-pre-wrap text-sm leading-relaxed">{o.tekst}</div>
          </div>
        ))}
        <form onSubmit={verstuur} className="flex items-end gap-2">
          <div className="flex-1">
            <TextInput label="Opmerking schrijven" isLabelHidden value={tekst} onChange={(v) => setTekst(v)}
              placeholder="Schrijf een opmerking" size="lg" width="100%" />
          </div>
          <IconButton type="submit" label="Versturen" variant="primary" size="lg" icon={<Icoon naam="send-horizontal" />} />
        </form>
      </section>

      {mag && (
        <div className="self-start">
          <Knop soort="gevaar" icoon="trash-2" onClick={() => verwijderTaak(t.id, true)}>Taak verwijderen</Knop>
        </div>
      )}
    </div>
  )
}
