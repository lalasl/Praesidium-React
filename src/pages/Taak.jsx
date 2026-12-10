import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Check, SendHorizontal } from 'lucide-react'
import { useStore, isKlaar } from '../data/store.jsx'
import { Kaart, Label, Terug, Avatar, KopTussen } from '../components/ui.jsx'
import { kort, tijdstip } from '../data/datum.js'

// Een taak opent als eigen pagina: geen pop-up, terug met de knop bovenaan
// of met de terugknop van je gsm.
export default function Taak() {
  const { id } = useParams()
  const { ik, taken, activiteiten, leden, zetKlaar, voegOpmerkingToe, echt } = useStore()
  const [tekst, setTekst] = useState('')
  const t = taken.find((x) => x.id === id)
  if (!t) return <div><Terug naar="/taken">Taken</Terug><p>Deze taak bestaat niet (meer).</p></div>

  const act = activiteiten.find((a) => a.id === t.activiteit)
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
            <p className="m-0 mt-1 text-[13px] text-muted">{act ? `Voor ${act.titel}, ` : ''}vóór {kort(t.deadline)}</p>
          </div>
          {t.wie.length > 1 && <Label toon={isKlaar(t) ? 'goed' : 'waarschuwing'}>{t.klaar.length} van {t.wie.length} klaar</Label>}
        </div>
      </div>

      <Kaart className="overflow-hidden">
        {t.wie.map((n) => {
          const klaar = t.klaar.includes(n)
          const ikZelf = n.toLowerCase() === String(ik).toLowerCase()
          return (
            <div key={n} className={`flex min-h-15 items-center gap-3 border-b border-zinc-100 px-4 py-2 last:border-b-0 ${ikZelf && klaar ? 'bg-green-50' : ''}`}>
              <Avatar naam={n} actief={ikZelf} />
              <span className="flex-1 text-[15px]">
                {ikZelf ? 'Jij' : n} {functie(n) && <span className="text-[13px] text-muted">{functie(n)}</span>}
              </span>
              {ikZelf && !echt ? (
                <button onClick={() => zetKlaar(t.id, ik, !klaar)}
                  className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold ${klaar ? 'text-green-900 underline underline-offset-2' : 'bg-club text-white'}`}>
                  {klaar ? 'Ongedaan maken' : (<><Check size={16} aria-hidden="true" />Klaar</>)}
                </button>
              ) : (
                <span className={`text-[13px] ${klaar ? 'font-semibold text-green-700' : 'text-muted'}`}>{klaar ? 'Klaar' : 'Nog bezig'}</span>
              )}
            </div>
          )
        })}
      </Kaart>

      <section className="flex flex-col gap-2.5">
        <KopTussen>Opmerkingen</KopTussen>
        {t.opmerkingen.length === 0 && <p className="m-0 text-[15px] text-muted">Nog geen opmerkingen.</p>}
        {t.opmerkingen.map((o, i) => (
          <div key={i} className="rounded-xl border border-line bg-white px-3 py-2.5">
            <div className="mb-0.5 text-xs text-muted">{o.door === ik ? 'Jij' : o.door}, {tijdstip(o.tijd)}</div>
            <div className="text-sm leading-relaxed">{o.tekst}</div>
          </div>
        ))}
        {echt ? <p className="m-0 text-[13px] text-muted">Reageren en afvinken doe je voorlopig nog in de huidige app.</p> : <form onSubmit={verstuur} className="flex gap-2">
          <label className="flex-1">
            <span className="sr-only">Opmerking schrijven</span>
            <input value={tekst} onChange={(e) => setTekst(e.target.value)} placeholder="Schrijf een opmerking"
              className="h-11 w-full rounded-[10px] border border-zinc-300 bg-white px-3 text-[15px]" />
          </label>
          <button type="submit" aria-label="Versturen" className="flex size-11 items-center justify-center rounded-[10px] bg-club text-white">
            <SendHorizontal size={18} aria-hidden="true" />
          </button>
        </form>}
      </section>
    </div>
  )
}
