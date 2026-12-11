import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ListItem } from '@astryxdesign/core/List'
import { TextInput } from '@astryxdesign/core/TextInput'
import { Selector } from '@astryxdesign/core/Selector'
import { DateInput } from '@astryxdesign/core/DateInput'
import { useStore } from '../data/store.jsx'
import * as BK from '../google/boekhouding.js'
import { Terug, Titel, Lijst, KopTussen, Knop, Kaart, Label } from '../components/ui.jsx'
import { Icoon } from '../components/Icoon.jsx'
import { kort, relatief } from '../data/datum.js'
import { euro, leesBedrag, mooi, useNet, Melding, Keuzeknoppen, Cijfers, Cijfer } from '../components/kas.jsx'
import { Lijsten, LijstenVandaag } from './Aanwezigheid.jsx'

// De boekhouding van de quaestor: boeken, boekingen per dag en schulden. Zelfde werking als de huidige app.
export const QUAESTOR = { bk: 1, att: 1, bd: 1, sd: 1 }

export { euro }
const BETAAL = ['cash', 'payconiq', 'overschrijving']

export const magBoeken = (store) => store.modus !== 'echt' || (!!store.boekhouding?.rol && !store.boekhouding?.afgesloten)
const Betaalwijze = Keuzeknoppen

function catTekst(t) { return [t.h, t.s].filter(Boolean).join(', ') }

function BoekingRij({ t, eind }) {
  const sub = [catTekst(t), BK.METHODE_LABEL[t.methode], t.oms].filter(Boolean).join(', ')
  return (
    <ListItem label={<span className={t.weg ? 'line-through text-muted' : ''}>{t.storno ? `Annulering: ${t.naam || t.oms}` : t.naam || t.oms || 'Zonder naam'}</span>}
      description={sub || undefined}
      endContent={<span className="flex items-center gap-2">
        {t.weg && <Label>geannuleerd</Label>}
        <span className={`tabular-nums text-basis ${t.v < 0 ? 'text-fout' : ''}`}>{euro(t.v)}</span>
        {eind}
      </span>} />
  )
}

// ---------- boeken ----------
function Boeken() {
  const store = useStore()
  const b = store.boekhouding
  const mag = magBoeken(store)
  const nav = useNavigate()
  // Vanuit een aanwezigheidslijst of "nog niet geboekt": lid en categorie staan al klaar.
  const [qs] = useSearchParams()
  const terug = qs.get('terug') || ''
  const [lid, setLid] = useState(b.leden.some((x) => x.id === qs.get('lid')) ? qs.get('lid') : '')
  const [nieuw, setNieuw] = useState(!!qs.get('naam'))
  const [naam, setNaam] = useState(qs.get('naam') || '')
  const [status, setStatus] = useState(b.statussen[0] || '')
  const [h, setH] = useState(b.cats.h.includes(qs.get('h')) ? qs.get('h') : b.cats.h[0] || '')
  const [s, setS] = useState(qs.get('s') || '')
  const [methode, setMethode] = useState('cash')
  const [bedrag, setBedrag] = useState('')
  const [hand, setHand] = useState(false)
  const [oms, setOms] = useState('')
  const [fout, setFout] = useState({})
  const [dubbel, setDubbel] = useState(false)
  const [net, setNet] = useNet()

  const L = b.leden.find((x) => x.id === lid)
  const st = nieuw ? status : L?.status
  const prijs = (nieuw ? naam.trim() : L) ? BK.prijsVoor(b.prijzen, h, s, st) : null
  // Het bedrag volgt de prijslijst, tot je het zelf aanpast.
  useEffect(() => { if (!hand) setBedrag(prijs == null ? '' : mooi(prijs)) }, [prijs, hand])
  const subs = BK.subsVoor(b.cats, h)
  const nu = BK.vandaag()
  const vandaagL = b.boekingen.filter((t) => t.datum === nu && !t.storno).sort((x, y) => y.ts - x.ts)

  const reset = () => { setLid(''); setNieuw(false); setNaam(''); setBedrag(''); setHand(false); setOms(''); setFout({}); setDubbel(false) }

  const verstuur = () => {
    const f = {}
    const v = leesBedrag(bedrag)
    const n = nieuw ? naam.trim() : L?.naam
    if (!n) f.lid = nieuw ? 'Vul een naam in' : 'Kies een lid of voeg een nieuw lid toe'
    if (nieuw && n && b.leden.some((x) => BK.sleutel(x.naam) === BK.sleutel(n))) f.lid = 'Dit lid bestaat al: kies het in de lijst'
    if (!(v > 0)) f.bedrag = 'Vul een bedrag in'
    if (!h) f.h = 'Kies een hoofdcategorie'
    setFout(f)
    if (Object.keys(f).length) return
    const al = b.boekingen.some((t) => BK.sleutel(t.naam) === BK.sleutel(n) && t.datum === nu && t.h === h && t.s === s && t.v > 0 && !t.weg && !t.storno && !t.ref)
    if (al && !dubbel) { setDubbel(true); return }
    const t = store.boek({ naam: n, nieuwLid: nieuw ? { status } : null, h, s, methode, v, oms: oms.trim() })
    reset()
    if (terug) return nav(`/functie/quaestor/att/${terug}`)
    setNet({ tekst: `Geboekt: ${n}, ${euro(v)}, ${BK.METHODE_LABEL[methode]}`, terug: () => store.annuleer([t.id]) })
  }

  if (!mag) return <p className="m-0 text-basis text-muted">{b.afgesloten ? 'Dit werkjaar is afgesloten. Je kan enkel bekijken.' : 'Boeken doen de quaestor en zijn helpers.'}</p>

  return (<>
    <Melding net={net} terug={setNet} />
    {terug ? <div className="self-start"><Knop soort="link" icoon="chevron-left" href={`#/functie/quaestor/att/${terug}`}>Terug naar de aanwezigheidslijst</Knop></div> : <LijstenVandaag />}
    <Kaart className="flex flex-col gap-4 p-4">
      {!nieuw ? (
        <div className="flex flex-col gap-1.5">
          <Selector label="Lid" value={lid || undefined} hasSearch placeholder="Kies een lid…" onChange={(x) => { setLid(x || ''); setDubbel(false) }}
            status={fout.lid ? { type: 'error', message: fout.lid } : undefined}
            options={b.leden.map((x) => ({ value: x.id, label: `${x.naam} (${x.status})` }))} />
          <div className="self-start"><Knop soort="link" icoon="plus" onClick={() => { setNieuw(true); setLid('') }}>Nieuw lid</Knop></div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <TextInput label="Naam van het nieuwe lid" value={naam} onChange={(x) => { setNaam(x.slice(0, 60)); setDubbel(false) }} width="100%" hasAutoFocus
            status={fout.lid ? { type: 'error', message: fout.lid } : undefined} statusVariant="detached" />
          <Selector label="Status" value={status} onChange={(x) => setStatus(x || status)} options={b.statussen.map((x) => ({ value: x, label: x }))} />
          <div className="self-start"><Knop soort="link" onClick={() => { setNieuw(false); setNaam('') }}>Toch een bestaand lid kiezen</Knop></div>
        </div>
      )}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Selector label="Hoofdcategorie" value={h || undefined} onChange={(x) => { setH(x || ''); setS(''); setDubbel(false) }}
          status={fout.h ? { type: 'error', message: fout.h } : undefined} options={b.cats.h.map((x) => ({ value: x, label: x }))} />
        <Selector label="Subcategorie" isOptional value={s} onChange={(x) => { setS(x || ''); setDubbel(false) }}
          options={[{ value: '', label: 'Geen' }, ...subs.map((x) => ({ value: x, label: x }))]} />
      </div>
      <Betaalwijze value={methode} zet={setMethode} keuzes={['cash', 'payconiq', 'overschrijving', 'schuld']} />
      <TextInput label="Bedrag in euro" inputMode="decimal" value={bedrag} width="100%" onChange={(x) => { setBedrag(x.replace(/[^\d.,]/g, '').slice(0, 9)); setHand(true) }}
        description={prijs != null ? `Prijs voor ${st}: ${euro(prijs)}` : (L || naam.trim()) ? `Geen vaste prijs voor ${st || 'deze status'}.` : undefined}
        status={fout.bedrag ? { type: 'error', message: fout.bedrag } : undefined} statusVariant="detached" />
      <TextInput label="Omschrijving" isOptional value={oms} onChange={(x) => setOms(x.slice(0, 120))} width="100%" />
      {dubbel && <p className="m-0 rounded-xl border border-line bg-let-zacht p-3 text-basis text-let">Dit lid is vandaag al geboekt voor deze categorie. Tik nog eens om het toch te boeken.</p>}
      <div className="self-start"><Knop onClick={verstuur}>{dubbel ? 'Toch boeken' : 'Boeken'}</Knop></div>
    </Kaart>

    <KopTussen rechts={<span className="tabular-nums text-klein text-muted">{euro(vandaagL.filter((t) => !t.weg).reduce((a, t) => a + t.v, 0))}</span>}>Vandaag geboekt</KopTussen>
    {vandaagL.length ? <Lijst>{vandaagL.map((t) => <BoekingRij key={t.id} t={t} />)}</Lijst>
      : <p className="m-0 text-basis text-muted">Vandaag nog niets geboekt.</p>}
  </>)
}

// ---------- boekingen per dag ----------
function PerDag() {
  const store = useStore()
  const b = store.boekhouding
  const mag = magBoeken(store)
  const [dag, setDag] = useState(BK.vandaag())
  const [net, setNet] = useNet()
  const L = b.boekingen.filter((t) => t.datum === dag).sort((x, y) => y.ts - x.ts)
  // Zoals de huidige app: alles van die dag per betaalwijze (een annulering trekt het weer af), uitgaven apart.
  const som = (m, uit) => BK.rond(L.filter((t) => t.methode === m && !!t.uitgave === uit).reduce((a, t) => a + t.v, 0))
  const tot = BK.rond(som('cash', false) + som('payconiq', false) + som('overschrijving', false))
  const xk = som('cash', true), xa = BK.rond(som('payconiq', true) + som('overschrijving', true))
  const dagen = [...new Set(b.boekingen.map((t) => t.datum))].sort().reverse().slice(0, 30)
  // Per medewerker: wat elke medewerker ontving (later te betalen en geannuleerde boekingen tellen niet mee).
  const pp = {}
  L.forEach((t) => {
    if (t.uitgave) return
    const k = t.wie || t.rol || 'Helper', o = (pp[k] = pp[k] || { n: 0, v: 0 })
    if (!t.storno && !t.weg) o.n++
    if (t.methode !== 'schuld' && t.methode !== 'verrekening') o.v = BK.rond(o.v + t.v)
  })
  const mw = Object.keys(pp).sort((x, y) => x.localeCompare(y, 'nl'))
  const gedaan = new Set(L.filter((t) => !t.weg && !t.storno && t.v > 0).map((t) => BK.sleutel(t.naam)))
  const todo = b.leden.filter((m) => !gedaan.has(BK.sleutel(m.naam)))

  const annuleer = (t) => {
    const ids = store.annuleer([t.id])
    setNet({ tekst: `Geannuleerd: ${t.naam || t.oms}, ${euro(t.v)}. Er komt een tegenboeking, er wordt niets gewist.`, terug: () => store.annuleerTerug(ids) })
  }
  const knop = (t) => {
    if (!mag || t.weg || t.storno || t.uitgave) return null
    if (t.methode === 'schuld' && t.betaald > 0) return <span className="text-mini text-muted">deels betaald</span>
    return <Knop soort="link" onClick={() => annuleer(t)} aria-label={`Annuleer ${t.naam || 'boeking'} ${euro(t.v)}`}>Annuleren</Knop>
  }

  return (<>
    <Melding net={net} terug={setNet} />
    <DateInput label="Datum" width="100%" value={dag} onChange={(x) => setDag(x || BK.vandaag())} />
    {dagen.length > 0 && (
      <div className="flex flex-wrap gap-2">{dagen.slice(0, 6).map((d) => <Knop key={d} soort={d === dag ? 'hoofd' : 'rand'} onClick={() => setDag(d)}>{kort(d)}</Knop>)}</div>
    )}
    <KopTussen>{`${kort(dag)}, ${relatief(dag)}`}</KopTussen>
    <Cijfers>
      <Cijfer label="Cash" waarde={euro(som('cash', false))} />
      <Cijfer label="Payconiq" waarde={euro(som('payconiq', false))} />
      <Cijfer label="Overschrijving" waarde={euro(som('overschrijving', false))} />
      <Cijfer label="Later te betalen" waarde={euro(som('schuld', false))} />
      <Cijfer groot label="Totaal ontvangen" waarde={euro(tot)} sub={mag ? `Tel de kassa na en vergelijk met het bedrag bij Cash${xk ? ' min de uitgaven uit de kas' : ''}.` : 'Alleen lezen.'} />
      {(xk || xa) ? <>
        <Cijfer label="Uitgaven uit de kas" waarde={euro(xk)} />
        <Cijfer label="Uitgaven via rekening of Payconiq" waarde={euro(xa)} />
        {xk ? <Cijfer groot label="In de kassa (cash min uitgaven)" waarde={euro(BK.rond(som('cash', false) + xk))} /> : null}
      </> : null}
    </Cijfers>

    {mw.length > 0 && (<>
      <KopTussen>Per medewerker</KopTussen>
      <Lijst>{mw.map((k) => <ListItem key={k} label={k} description={pp[k].n === 1 ? '1 boeking' : `${pp[k].n} boekingen`} endContent={<span className="tabular-nums text-basis">{euro(pp[k].v)}</span>} />)}</Lijst>
      <p className="m-0 text-klein text-muted">Wat elke medewerker ontving. Later te betalen en geannuleerde boekingen tellen niet mee.</p>
    </>)}

    <KopTussen>Alle boekingen van deze dag</KopTussen>
    {L.length ? <Lijst>{L.map((t) => <BoekingRij key={t.id} t={t} eind={knop(t)} />)}</Lijst>
      : <p className="m-0 text-basis text-muted">Geen boekingen op deze dag.</p>}

    <KopTussen>{`Nog niet geboekt op deze dag (${todo.length})`}</KopTussen>
    {todo.length ? (<>
      <Lijst>{todo.slice(0, 40).map((m) => (
        <ListItem key={m.id} label={m.naam} description={m.status}
          endContent={mag ? <Knop soort="rand" href={`#/functie/quaestor/bk?lid=${encodeURIComponent(m.id)}`}>Boeken</Knop> : undefined} />
      ))}</Lijst>
      {todo.length > 40 && <p className="m-0 text-klein text-muted">… en {todo.length - 40} anderen</p>}
    </>) : <p className="m-0 text-basis text-muted">Iedereen uit de ledenlijst is geboekt.</p>}
  </>)
}

// ---------- schulden ----------
function Schulden() {
  const store = useStore()
  const b = store.boekhouding
  const S = useMemo(() => BK.schuldenPerLid(b.boekingen), [b.boekingen])
  const tot = BK.rond(S.reduce((a, o) => a + o.totaal, 0))
  if (!S.length) return <p className="m-0 text-basis text-muted">Niemand heeft nog een openstaande schuld.</p>
  return (<>
    <KopTussen rechts={<span className="tabular-nums text-klein text-muted">{euro(tot)}</span>}>{S.length === 1 ? '1 persoon met schulden' : `${S.length} personen met schulden`}</KopTussen>
    <Lijst>{S.map((o) => (
      <ListItem key={o.naam} href={`#/functie/quaestor/sd/${encodeURIComponent(o.naam)}`} label={o.naam}
        description={o.schulden.length === 1 ? '1 schuld' : `${o.schulden.length} schulden`}
        endContent={<span className="flex items-center gap-2"><span className="tabular-nums text-basis">{euro(o.totaal)}</span><Icoon naam="chevron-right" size={16} className="text-zwak" /></span>} />
    ))}</Lijst>
  </>)
}

export function SchuldVanLid({ naam }) {
  const store = useStore()
  const b = store.boekhouding
  const mag = magBoeken(store)
  const o = BK.schuldenPerLid(b.boekingen).find((x) => BK.sleutel(x.naam) === BK.sleutel(naam))
  const [bedrag, setBedrag] = useState(o ? mooi(o.totaal) : '')
  const [methode, setMethode] = useState('cash')
  const [dag, setDag] = useState(BK.vandaag())
  const [fout, setFout] = useState('')
  const [net, setNet] = useNet()
  const betaald = b.boekingen.filter((t) => t.ref && !t.storno && BK.sleutel(t.naam) === BK.sleutel(naam) && b.boekingen.some((d) => d.id === t.ref && d.methode === 'schuld')).sort((x, y) => y.ts - x.ts)

  const betaal = () => {
    const v = leesBedrag(bedrag)
    if (!(v > 0)) return setFout('Vul een bedrag in')
    if (v > o.totaal + 0.005) return setFout(`Dat is meer dan wat openstaat (${euro(o.totaal)})`)
    setFout('')
    const ids = store.betaalSchuld(naam, v, methode, dag || BK.vandaag())
    const rest = BK.rond(o.totaal - v)
    setBedrag(rest > 0 ? mooi(rest) : '')
    setNet({ tekst: `Betaling van ${euro(v)} opgeslagen.`, terug: () => store.annuleer(ids) })
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <Terug naar="/functie/quaestor/sd">Schulden</Terug>
        <Titel sub={o ? `Nog te betalen: ${euro(o.totaal)}` : 'Geen openstaande schulden meer'}>{naam}</Titel>
      </div>
      <Melding net={net} terug={setNet} />
      {o && (<>
        <Lijst>{o.schulden.map((t) => (
          <ListItem key={t.id} label={[catTekst(t), t.oms].filter(Boolean).join(', ') || 'Schuld'} description={`${kort(t.datum)}${t.betaald ? `, al ${euro(t.betaald)} betaald` : ''}`}
            endContent={<span className="tabular-nums text-basis">{euro(BK.rest(t))}</span>} />
        ))}</Lijst>
        {mag && (
          <Kaart className="flex flex-col gap-4 p-4">
            <KopTussen>Betaling ontvangen</KopTussen>
            <p className="m-0 text-klein text-tekst2">Het bedrag gaat eerst naar de oudste schulden.</p>
            <TextInput label="Bedrag in euro" inputMode="decimal" value={bedrag} width="100%" onChange={(x) => setBedrag(x.replace(/[^\d.,]/g, '').slice(0, 9))}
              status={fout ? { type: 'error', message: fout } : undefined} statusVariant="detached" />
            <Betaalwijze value={methode} zet={setMethode} keuzes={BETAAL} />
            <DateInput label="Datum" width="100%" value={dag} onChange={(x) => setDag(x || BK.vandaag())} />
            <div className="self-start"><Knop onClick={betaal}>Betaling opslaan</Knop></div>
          </Kaart>
        )}
      </>)}
      {betaald.length > 0 && (<>
        <KopTussen>Betalingen</KopTussen>
        <Lijst>{betaald.map((t) => <BoekingRij key={t.id} t={t} />)}</Lijst>
      </>)}
    </div>
  )
}

export default function Quaestor({ deel, naam, terug }) {
  const store = useStore()
  if (!store.boekhouding) return (
    <div className="flex flex-col gap-5"><div><Terug naar={terug}>Quaestor</Terug><Titel>{naam}</Titel></div>
      <p className="m-0 text-basis text-muted">De boekhouding is nog niet ingelezen. Tik bij Meer op „Opnieuw inlezen”.</p></div>
  )
  return (
    <div className="flex flex-col gap-5">
      <div>
        <Terug naar={terug}>Quaestor</Terug>
        <Titel>{naam}</Titel>
      </div>
      {deel === 'bk' && <Boeken />}
      {deel === 'att' && <Lijsten />}
      {deel === 'bd' && <PerDag />}
      {deel === 'sd' && <Schulden />}
    </div>
  )
}
