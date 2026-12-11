import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ListItem } from '@astryxdesign/core/List'
import { TextInput } from '@astryxdesign/core/TextInput'
import { TextArea } from '@astryxdesign/core/TextArea'
import { Selector } from '@astryxdesign/core/Selector'
import { DateInput } from '@astryxdesign/core/DateInput'
import { useStore } from '../data/store.jsx'
import * as BK from '../google/boekhouding.js'
import { Terug, Titel, Lijst, KopTussen, Knop, Kaart } from '../components/ui.jsx'
import { Icoon } from '../components/Icoon.jsx'
import { euro, datumNL, useNet, Melding, Cijfers, Cijfer } from '../components/kas.jsx'

// Aanwezigheidslijsten (deurlijst), zoals in de huidige app: per activiteit bijhouden wie er binnenkomt
// en meteen zien wie nog niet geboekt is. Wie al geboekt is voor de activiteit, staat er vanzelf op.
const URL = '/functie/quaestor/att'
export const magDeur = (store) => store.modus !== 'echt' || (!!store.boekhouding?.rol && !store.boekhouding?.afgesloten)

function telOpen(a, B) {
  const P = BK.aanwezigen(a, B)
  return [P.length, P.filter((p) => p.st === 'open').length]
}

// Bovenaan "Boeken": de lijsten van vandaag.
export function LijstenVandaag() {
  const store = useStore()
  const b = store.boekhouding
  const nu = BK.vandaag()
  const L = (b.aanw || []).filter((a) => !a.weg && a.datum === nu)
  if (!L.length) return null
  return L.map((a) => {
    const [n, o] = telOpen(a, b.boekingen)
    return (
      <Kaart key={a.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
        <div className="flex flex-col">
          <b className="text-basis">Aanwezigheidslijst: {BK.lijstNaam(a)}</b>
          <span className="text-klein text-tekst2">{n} aanwezig, {o ? <span className="text-fout">{o} nog niet geboekt</span> : 'iedereen is geboekt'}</span>
        </div>
        <Knop soort="rand" href={`#${URL}/${a.id}`}>Openen</Knop>
      </Kaart>
    )
  })
}

function NieuweLijst({ klaar }) {
  const store = useStore()
  const b = store.boekhouding
  const nav = useNavigate()
  const [datum, setDatum] = useState(BK.vandaag())
  const [h, setH] = useState(b.cats.h[0] || '')
  const [s, setS] = useState('')
  const start = () => {
    if (!h) return
    const r = store.nieuweLijst({ datum: datum || BK.vandaag(), h, s })
    nav(`${URL}/${r.id}${r.bestond ? '?al=1' : ''}`)
  }
  return (
    <Kaart className="flex flex-col gap-4 p-4">
      <KopTussen>Nieuwe aanwezigheidslijst</KopTussen>
      <DateInput label="Datum" width="100%" value={datum} onChange={(x) => setDatum(x || BK.vandaag())} />
      <Selector label="Hoofdcategorie" value={h || undefined} onChange={(x) => { setH(x || ''); setS('') }} options={b.cats.h.map((x) => ({ value: x, label: x }))} />
      <Selector label="Subcategorie" isOptional value={s} onChange={(x) => setS(x || '')}
        options={[{ value: '', label: 'Geen' }, ...BK.subsVoor(b.cats, h).map((x) => ({ value: x, label: x }))]} />
      <div className="flex flex-wrap gap-2">
        <Knop onClick={start}>Lijst starten</Knop>
        <Knop soort="link" onClick={klaar}>Annuleren</Knop>
      </div>
    </Kaart>
  )
}

export function Lijsten() {
  const store = useStore()
  const b = store.boekhouding
  const mag = magDeur(store)
  const [nieuw, setNieuw] = useState(false)
  const L = (b.aanw || []).filter((a) => !a.weg).sort((x, y) => y.datum.localeCompare(x.datum) || y.ts - x.ts)
  return (<>
    <p className="m-0 text-basis text-tekst2">Houd tijdens een activiteit bij wie er binnenkomt. Je ziet meteen wie nog niet geboekt is, zodat niemand vergeten wordt. Wie al geboekt is voor de activiteit, staat er vanzelf op.</p>
    {mag && (nieuw ? <NieuweLijst klaar={() => setNieuw(false)} /> : <div className="self-start"><Knop icoon="plus" onClick={() => setNieuw(true)}>Nieuwe aanwezigheidslijst</Knop></div>)}
    {L.length > 0 && (
      <Lijst>{L.slice(0, 40).map((a) => {
        const [n, o] = telOpen(a, b.boekingen)
        return (
          <ListItem key={a.id} href={`#${URL}/${a.id}`} label={BK.lijstNaam(a)}
            description={<span>{datumNL(a.datum)}, {n} aanwezig{o ? <span className="text-fout">, {o} nog niet geboekt</span> : ''}{a.notitie ? ', notitie' : ''}</span>}
            endContent={<Icoon naam="chevron-right" size={16} className="text-zwak" />} />
        )
      })}</Lijst>
    )}
  </>)
}

export function AanwezigheidsLijst({ id, al }) {
  const store = useStore()
  const b = store.boekhouding
  const nav = useNavigate()
  const mag = magDeur(store)
  const a = (b?.aanw || []).find((x) => x.id === id)
  const [q, setQ] = useState('')
  // Tijdens het typen geldt wat je typt; anders wat in de lijst staat (ook na het inlezen).
  const [typ, setTyp] = useState(null)
  const [toon, setToon] = useState(false)
  const [net, setNet] = useNet()
  const [melding, setMelding] = useState(al ? 'Deze lijst bestond al.' : '')

  if (!b || !a || a.weg) return (
    <div className="flex flex-col gap-5">
      <div><Terug naar={URL}>Alle lijsten</Terug><Titel>Aanwezigheidslijst</Titel></div>
      <Melding net={net} terug={setNet} />
      <p className="m-0 text-basis text-muted">Deze lijst bestaat niet (meer).</p>
    </div>
  )

  const P = BK.aanwezigen(a, b.boekingen)
  const tel = (k) => P.filter((p) => p.st === k).length
  const open = tel('open')
  const t = q.trim()
  const op = new Set(P.map((p) => BK.sleutel(p.n)))
  const voorstel = t ? b.leden.filter((m) => BK.sleutel(m.naam).includes(BK.sleutel(t))).slice(0, 6) : []
  const nieuwNaam = t && !b.leden.some((m) => BK.sleutel(m.naam) === BK.sleutel(t))

  const voegToe = (n) => {
    n = String(n || '').trim()
    if (!n) return
    setQ('')
    const pp = P.find((x) => BK.sleutel(x.n) === BK.sleutel(n))
    if (pp) return setMelding(`${n} staat al op de lijst${pp.st !== 'open' ? ' en is geboekt' : ''}.`)
    store.zetOpLijst(a.id, n, false)
    setMelding(`${n} staat op de lijst: nog niet geboekt.`)
  }
  const enter = () => {
    if (!t) return
    const m = b.leden.find((x) => BK.sleutel(x.naam) === BK.sleutel(t)) || voorstel[0]
    voegToe(m ? m.naam : t)
  }
  const boek = (n) => {
    const m = b.leden.find((x) => BK.sleutel(x.naam) === BK.sleutel(n))
    const qs = new URLSearchParams({ h: a.h, s: a.s, terug: a.id, ...(m ? { lid: m.id } : { naam: n }) })
    nav(`/functie/quaestor/bk?${qs}`)
  }
  const notitie = typ ?? a.notitie ?? ''
  const toonNotitie = toon || !!a.notitie
  const bewaarNotitie = () => {
    if (typ == null) return
    const v = typ.replace(/\s+$/, '')
    setTyp(null)
    if (!v) setToon(false)
    if (v !== (a.notitie || '')) store.pasLijstAan(a.id, { notitie: v }, 'De notitie')
  }
  const verwijder = () => {
    store.pasLijstAan(a.id, { weg: true }, 'Verwijderen')
    setNet({ tekst: 'De lijst is verwijderd. De boekingen zelf blijven staan.', terug: () => store.pasLijstAan(a.id, { weg: false }, 'Terugzetten') })
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <Terug naar={URL}>Alle lijsten</Terug>
        <Titel sub={`${datumNL(a.datum)}${a.s ? `, ${a.h}` : ''}`}>{BK.lijstNaam(a)}</Titel>
      </div>
      <Melding net={net} terug={setNet} />
      <Cijfers>
        <Cijfer label="Aanwezig" waarde={P.length} />
        <Cijfer label="Betaald" waarde={tel('ok')} />
        <Cijfer label="Op de schuldenlijst" waarde={tel('schuld')} />
        <Cijfer label="Nog niet geboekt" waarde={open} rood={open > 0} />
      </Cijfers>

      {mag && (
        <Kaart className="flex flex-col gap-2 p-4">
          <TextInput label="Wie komt er binnen?" placeholder="Typ een naam…" value={q} width="100%" autoComplete="off"
            onChange={(x) => { setQ(x.slice(0, 60)); setMelding('') }} onKeyDown={(e) => { if (e.key === 'Enter') enter() }} />
          {(voorstel.length > 0 || nieuwNaam) && (
            <div className="flex flex-col">
              {voorstel.map((m) => (
                <button key={m.id} type="button" onClick={() => voegToe(m.naam)}
                  className="flex min-h-11 items-center justify-between gap-2 rounded-lg border-0 bg-transparent px-2 text-left text-basis text-ink hover:bg-zacht">
                  <span>{m.naam}</span><span className="text-klein text-muted">{op.has(BK.sleutel(m.naam)) ? 'staat al op de lijst' : m.status}</span>
                </button>
              ))}
              {nieuwNaam && (
                <button type="button" onClick={() => voegToe(t)}
                  className="flex min-h-11 items-center justify-between gap-2 rounded-lg border-0 bg-transparent px-2 text-left text-basis text-ink hover:bg-zacht">
                  <span>„{t}” toevoegen</span><span className="text-klein text-muted">niet in de ledenlijst</span>
                </button>
              )}
            </div>
          )}
          {melding && <p role="status" className="m-0 text-klein text-tekst2">{melding}</p>}
        </Kaart>
      )}

      <KopTussen>{`Op de lijst (${P.length})`}</KopTussen>
      {P.length ? (
        <Lijst>{P.map((p) => (
          <ListItem key={p.n} label={p.n}
            description={p.st === 'ok' ? `Betaald, ${euro(p.v)}${p.m ? `, ${p.m}` : ''}` : p.st === 'schuld' ? `Op de schuldenlijst, ${euro(p.v)}` : <span className="text-fout">Nog niet geboekt</span>}
            endContent={mag ? <span className="flex items-center gap-1">
              {p.st === 'open' && <Knop soort="rand" onClick={() => boek(p.n)}>Boeken</Knop>}
              {p.lijst && !p.tx.length && <Knop soort="link" onClick={() => store.zetOpLijst(a.id, p.n, true)} aria-label={`${p.n} van de lijst halen`}>Van de lijst</Knop>}
            </span> : undefined} />
        ))}</Lijst>
      ) : <p className="m-0 text-basis text-muted">Nog niemand op de lijst.</p>}

      {toonNotitie ? (
        <Kaart className="flex flex-col gap-2 p-4">
          <TextArea label="Notitie" value={notitie} rows={3} isReadOnly={!mag} width="100%"
            placeholder="Bijvoorbeeld: 2 vaten gebruikt, 3 mensen betalen later via overschrijving"
            onChange={(x) => setTyp(x.slice(0, 500))} onBlur={bewaarNotitie}
            description="Alleen zichtbaar als er iets in staat. Maak het leeg om de notitie weg te halen." />
        </Kaart>
      ) : mag && <div className="self-start"><Knop soort="link" icoon="plus" onClick={() => setToon(true)}>Notitie toevoegen</Knop></div>}

      {mag && <div className="self-start"><Knop soort="gevaar" onClick={verwijder}>Lijst verwijderen</Knop></div>}
    </div>
  )
}
