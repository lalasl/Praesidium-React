import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ListItem } from '@astryxdesign/core/List'
import { TextInput } from '@astryxdesign/core/TextInput'
import { TextArea } from '@astryxdesign/core/TextArea'
import { Selector } from '@astryxdesign/core/Selector'
import { DateInput } from '@astryxdesign/core/DateInput'
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput'
import { useStore } from '../data/store.jsx'
import * as BK from '../google/boekhouding.js'
import { Terug, Titel, Lijst, KopTussen, Knop, Kaart, Label } from '../components/ui.jsx'
import { Icoon } from '../components/Icoon.jsx'
import { euro, leesBedrag, mooi, datumNL, useNet, Melding, Keuzeknoppen, Cijfers, Cijfer, Vlak } from '../components/kas.jsx'

// Pot voor een kroegentocht of avond, zoals in de huidige app: leden leggen in, aspiranten of gasten drinken
// gratis mee of dragen bij, de club kan sponsoren. Tijdens de avond noteer je wie inlegt en wat er betaald wordt.
const URL = '/functie/quaestor/pot'
const MP = { cash: 'Cash uit de pot', overschrijving: 'Overschrijving van de clubrekening', payconiq: 'Payconiq van de club', voorschot: 'Iemand schoot het voor' }
const IN = ['cash', 'payconiq', 'overschrijving', 'schuld']
const inLabel = (m) => (m === 'schuld' ? 'Later betalen' : BK.METHODE_LABEL[m])
const uur = (ts) => { try { return new Date(ts).toLocaleTimeString('nl-BE', { hour: '2-digit', minute: '2-digit' }) } catch { return '' } }
const magPot = (store) => store.modus !== 'echt' || (!!store.boekhouding?.rol && !store.boekhouding?.afgesloten)
const isQ = (store) => store.modus !== 'echt' || store.boekhouding?.rol === 'Quaestor'
const bedragVeld = (x) => x.replace(/[^\d.,]/g, '').slice(0, 9)

// Bedrag dat bewaard wordt als je het veld verlaat.
function BedragVeld({ label, waarde, bewaar, isReadOnly }) {
  const [v, setV] = useState(mooi(waarde || 0))
  return <TextInput label={label} inputMode="decimal" value={v} width="100%" isReadOnly={isReadOnly} onChange={(x) => setV(bedragVeld(x))} onBlur={() => bewaar(leesBedrag(v) || 0)} />
}

export const potTeKeuren = (b) => (b?.potten || []).filter((p) => !p.weg && p.st === 'wacht').length

function NieuwePot({ klaar }) {
  const store = useStore()
  const b = store.boekhouding
  const nav = useNavigate()
  const h0 = b.cats.h.includes('Evenement') ? 'Evenement' : b.cats.h[0] || ''
  const [naam, setNaam] = useState('Kroegentocht')
  const [datum, setDatum] = useState(BK.vandaag())
  const [h, setH] = useState(h0)
  const [s, setS] = useState(BK.subsVoor(b.cats, h0).find((x) => /kroegentocht/i.test(x)) || '')
  const [inleg, setInleg] = useState('15')
  const [sp, setSp] = useState(true)
  const [spv, setSpv] = useState('100')
  const [gr, setGr] = useState(false)
  const start = () => {
    if (!h) return
    const id = store.nieuwePot({ naam: naam.trim() || 'Pot', datum: datum || BK.vandaag(), h, s, inleg: leesBedrag(inleg) || 0, spon: sp ? leesBedrag(spv) || 0 : null, gratis: gr })
    nav(`${URL}/${id}`)
  }
  return (
    <Kaart className="flex flex-col gap-4 p-4">
      <KopTussen>Nieuwe pot</KopTussen>
      <TextInput label="Naam" value={naam} width="100%" onChange={(x) => setNaam(x.slice(0, 60))} />
      <DateInput label="Datum" width="100%" value={datum} onChange={(x) => setDatum(x || BK.vandaag())} />
      <Selector label="Hoofdcategorie" value={h || undefined} onChange={(x) => { setH(x || ''); setS('') }} options={b.cats.h.map((x) => ({ value: x, label: x }))} />
      <Selector label="Subcategorie" isOptional value={s} onChange={(x) => setS(x || '')} options={[{ value: '', label: 'Geen' }, ...BK.subsVoor(b.cats, h).map((x) => ({ value: x, label: x }))]} />
      <TextInput label="Inleg per lid" inputMode="decimal" value={inleg} width="100%" onChange={(x) => setInleg(bedragVeld(x))} />
      <CheckboxInput label="De club sponsort" value={sp} onChange={(v) => setSp(!!v)} />
      {sp && <TextInput label="Maximaal bedrag van de sponsoring" inputMode="decimal" value={spv} width="100%" onChange={(x) => setSpv(bedragVeld(x))} />}
      <CheckboxInput label="Er drinken aspiranten of gasten gratis mee" value={gr} onChange={(v) => setGr(!!v)} />
      <div className="flex flex-wrap gap-2"><Knop onClick={start}>Pot starten</Knop><Knop soort="link" onClick={klaar}>Annuleren</Knop></div>
    </Kaart>
  )
}

export function Potten() {
  const store = useStore()
  const b = store.boekhouding
  const [nieuw, setNieuw] = useState(false)
  const L = (b.potten || []).filter((p) => !p.weg).sort((x, y) => y.datum.localeCompare(x.datum) || y.ts - x.ts)
  return (<>
    <p className="m-0 text-basis text-tekst2">Een pot is gezamenlijk geld voor een kroegentocht of activiteit. Leden leggen in, aspiranten drinken gratis mee en de club kan een bedrag sponsoren. Tijdens de avond schrijf je hier op wie inlegt en wat er betaald wordt.</p>
    {magPot(store) && (nieuw ? <NieuwePot klaar={() => setNieuw(false)} /> : <div className="self-start"><Knop icoon="plus" onClick={() => setNieuw(true)}>Nieuwe pot</Knop></div>)}
    {L.length > 0 && (
      <Lijst>{L.slice(0, 40).map((p) => {
        const k = BK.potReken(p, b.boekingen)
        return (
          <ListItem key={p.id} href={`#${URL}/${p.id}`} label={<span className="flex flex-wrap items-center gap-1">{p.naam || 'Pot'}{p.st === 'wacht' && <Label toon="waarschuwing">Ingediend</Label>}</span>}
            description={`${datumNL(p.datum)}, ${p.st === 'dicht' ? 'afgesloten' : p.st === 'open' ? 'open' : 'ingediend, wacht op goedkeuring'}, ingelegd ${euro(k.inl)}, uitgegeven ${euro(k.uit)}`}
            endContent={<Icoon naam="chevron-right" size={16} className="text-zwak" />} />
        )
      })}</Lijst>
    )}
  </>)
}

// Naam zoeken: voorstellen uit de ledenlijst, of een nieuwe naam.
function NaamVeld({ value, zet, info }) {
  const store = useStore()
  const b = store.boekhouding
  const t = value.trim()
  const V = t ? b.leden.filter((m) => BK.sleutel(m.naam).includes(BK.sleutel(t)) && BK.sleutel(m.naam) !== BK.sleutel(t)).slice(0, 5) : []
  return (<>
    <TextInput label="Naam" placeholder="Typ een naam…" value={value} width="100%" autoComplete="off" onChange={(x) => zet(x.slice(0, 60))} />
    {V.length > 0 && (
      <div className="flex flex-col">{V.map((m) => (
        <button key={m.id} type="button" onClick={() => zet(m.naam)} className="flex min-h-11 items-center justify-between gap-2 rounded-lg border-0 bg-transparent px-2 text-left text-basis text-ink hover:bg-zacht">
          <span>{m.naam}</span><span className="text-klein text-muted">{info(m)}</span>
        </button>
      ))}</div>
    )}
  </>)
}

function PotRij({ t, eind }) {
  const sub = t.methode === 'schuld' ? 'Later betalen (schuldenlijst)' : t.uitgave ? (MP[t.methode] || BK.METHODE_LABEL[t.methode]) + (t.adv ? ': ' + t.adv : '') : BK.METHODE_LABEL[t.methode]
  return <ListItem label={t.naam} description={`${sub}, ${uur(t.ts)}`} endContent={<span className="flex items-center gap-2"><span className="tabular-nums text-basis">{euro(Math.abs(t.v))}</span>{eind}</span>} />
}

export function PotPagina({ id }) {
  const store = useStore()
  const b = store.boekhouding
  const p = (b?.potten || []).find((x) => x.id === id)
  const [paneel, setPaneel] = useState('') // '', 'in', 'gast', 'uit', 'af'
  const [naam, setNaam] = useState('')
  const [bedrag, setBedrag] = useState('')
  const [waar, setWaar] = useState('')
  const [um, setUm] = useState('cash')
  const [adv, setAdv] = useState('')
  const [tel, setTel] = useState('')
  const [fout, setFout] = useState('')
  const [ok, setOk] = useState('')
  const [dubbel, setDubbel] = useState('')
  const [typ, setTyp] = useState(null)
  const [net, setNet] = useNet()

  if (!b || !p || p.weg) return (
    <div className="flex flex-col gap-5">
      <div><Terug naar={URL}>Alle potten</Terug><Titel>Pot</Titel></div>
      <Melding net={net} terug={setNet} />
      <p className="m-0 text-basis text-muted">Deze pot bestaat niet (meer).</p>
    </div>
  )

  const Q = isQ(store)
  const k = BK.potReken(p, b.boekingen)
  const st = p.st
  const alleenLezen = !magPot(store) || st === 'dicht' || (st === 'wacht' && !Q)
  const mag = !alleenLezen
  const qx = Q && magPot(store) && st !== 'dicht'
  const gratisAan = BK.potGratisAan(p)
  const cn = k.telling
  const lidNaam = (n) => { const m = b.leden.find((x) => BK.sleutel(x.naam) === BK.sleutel(n)); return m ? m.naam : n.trim() }
  const statusVan = (bijdrage) => {
    const zoek = (re) => b.statussen.find((x) => re.test(x))
    return bijdrage ? zoek(/aspirant/i) || zoek(/gast/i) || zoek(/niet/i) || 'Aspirant' : zoek(/^lid$/i) || zoek(/lid/i) || b.statussen[0]
  }
  const open = (x) => { setPaneel(x); setFout(''); setOk(''); setDubbel(''); setNaam(''); setBedrag(x === 'in' ? (p.inleg ? mooi(p.inleg) : '') : ''); setWaar(''); setUm('cash'); setAdv(''); setTel('') }

  const legIn = (m, soort = 'Inleg') => {
    const n = lidNaam(naam), a = leesBedrag(bedrag)
    if (!n) return setFout('Vul een naam in')
    if (!(a > 0)) return setFout(soort === 'Bijdrage' ? 'Vul het bedrag van de bijdrage in' : 'Vul een bedrag in')
    if (soort === 'Bijdrage' && k.IL.some((t) => BK.sleutel(t.naam) === BK.sleutel(n))) return setFout(`${n} legde al in als lid`)
    if (soort === 'Inleg' && k.I.some((t) => BK.sleutel(t.naam) === BK.sleutel(n)) && dubbel !== n + m) { setDubbel(n + m); return setFout(`${n} legde al in voor deze pot. Tik nog eens om toch ${euro(a)} in te leggen.`) }
    const nieuwLid = b.leden.some((x) => BK.sleutel(x.naam) === BK.sleutel(n)) ? null : { status: statusVan(soort === 'Bijdrage') }
    store.potBoek(p.id, { naam: n, v: a, methode: m, soort, nieuwLid })
    setFout(''); setDubbel(''); setNaam(''); setBedrag(soort === 'Inleg' && p.inleg ? mooi(p.inleg) : '')
    setOk(soort === 'Bijdrage' ? `${n} draagt ${euro(a)} bij (${inLabel(m).toLowerCase()})` : `${n}: ${euro(a)} ${m === 'schuld' ? 'op de schuldenlijst' : `(${inLabel(m)})`}`)
  }
  const gratis = () => {
    const n = lidNaam(naam)
    if (!n) return setFout('Vul een naam in')
    if (k.IL.some((t) => BK.sleutel(t.naam) === BK.sleutel(n))) return setFout(`${n} legde al in als lid`)
    store.zetPotDeel(p.id, { t: 'g', n, weg: false }, 'Gratis meedrinker')
    setFout(''); setNaam(''); setOk(`${n} drinkt gratis mee`)
  }
  const uitgave = () => {
    const w = waar.trim(), a = leesBedrag(bedrag), v = um === 'voorschot' ? adv.trim() : ''
    if (!w) return setFout('Vul in waar er betaald werd')
    if (!(a > 0)) return setFout('Vul het bedrag in')
    if (um === 'voorschot' && !v) return setFout('Vul in wie het voorschoot')
    store.potBoek(p.id, { naam: w, v: a, methode: um, soort: 'Uitgave', adv: v })
    setPaneel(''); setNet({ tekst: `Uitgave opgeslagen: ${w}, ${euro(a)}.` })
  }
  const afsluiten = () => {
    const raw = tel.trim(), v = raw === '' ? '' : leesBedrag(raw)
    store.zetPotDeel(p.id, { t: 'cnt', n: store.ik || '', v: v == null ? '' : v, weg: false }, 'De telling')
    store.pasPotAan(p.id, { st: Q ? 'dicht' : 'wacht' }, Q ? 'Afsluiten' : 'Indienen')
    setPaneel('')
    setNet({ tekst: Q ? 'Pot afgesloten.' : 'Ingediend. De quaestor keurt de pot nog goed.', terug: () => store.pasPotAan(p.id, { st: 'open' }, 'Terugzetten') })
  }
  const annuleer = (t) => {
    const ids = store.annuleer([t.id])
    setNet({ tekst: `Geannuleerd: ${t.naam}, ${euro(Math.abs(t.v))}. Er komt een tegenboeking, er wordt niets gewist.`, terug: () => store.annuleerTerug(ids) })
  }
  const annKnop = (t) => (qx ? <Knop soort="link" onClick={() => annuleer(t)} aria-label={`Annuleer ${t.naam} ${euro(Math.abs(t.v))}`}>Annuleren</Knop> : null)
  const verwijder = () => {
    store.pasPotAan(p.id, { weg: true }, 'Verwijderen')
    setNet({ tekst: 'De pot is verwijderd. De boekingen zelf (inleg en uitgaven) blijven staan.', terug: () => store.pasPotAan(p.id, { weg: false }, 'Terugzetten') })
  }
  const notitie = typ ?? p.notitie ?? ''
  const bewaarNotitie = () => { if (typ == null) return; const v = typ.replace(/\s+$/, ''); setTyp(null); if (v !== (p.notitie || '')) store.pasPotAan(p.id, { notitie: v }, 'De notitie') }
  const zetInleg = (v) => { if (v !== p.inleg) store.pasPotAan(p.id, { inleg: v }, 'De inleg') }

  // Resultaat in gewone woorden.
  let res
  if (k.kost <= 0.005) res = <span><span className="text-goed">De inleg dekt alles.</span> {k.uit > 0.005 ? 'Alle uitgaven zijn betaald met de inleg van de leden.' : 'Er is nog niets uitgegeven.'}{k.kost < -0.005 ? ` Er is nog ${euro(-k.kost)} inleg over.` : ''}{k.sp ? ` De club heeft nog niets bijgelegd (sponsoring ${euro(k.spon)} nog volledig beschikbaar).` : ''}</span>
  else if (k.sp && k.teveel <= 0.005) res = <span>De uitgaven zijn {euro(k.kost)} hoger dan de inleg. <span className="text-goed">De club legt {euro(k.gebruikt)} bij</span> uit de sponsoring van {euro(k.spon)}. Er is nog {euro(BK.rond(k.spon - k.gebruikt))} sponsoring over.</span>
  else res = <span>De uitgaven zijn {euro(k.kost)} hoger dan de inleg. {k.sp ? <>De sponsoring van {euro(k.spon)} is op: <span className="text-fout">{euro(k.teveel)} te veel uitgegeven.</span></> : <><span className="text-fout">De club legt {euro(k.kost)} bij</span>, terwijl er geen sponsoring is.</>}</span>

  const telV = cn && cn.v !== '' && cn.v != null ? +cn.v || 0 : null
  const verschil = telV != null ? BK.rond(telV - Math.max(0, k.cash)) : 0

  return (
    <div className="flex flex-col gap-5">
      <div>
        <Terug naar={URL}>Alle potten</Terug>
        <Titel sub={`${datumNL(p.datum)}, ${p.s || p.h}, inleg ${euro(p.inleg || 0)} per lid`}>{p.naam || 'Pot'}</Titel>
        <div className="mt-2"><Label toon={st === 'wacht' ? 'waarschuwing' : 'neutraal'}>{BK.POT_ST[st]}</Label></div>
      </div>
      <Melding net={net} terug={setNet} />
      <Cijfers>
        <Cijfer label="Nog te besteden" waarde={euro(k.over)} sub={k.sp ? 'inleg + sponsoring − uitgaven' : 'inleg − uitgaven'} rood={k.over < 0} />
        <Cijfer label="Cash in de envelop" waarde={euro(Math.max(0, k.cash))} sub={k.cash < -0.005 ? `${euro(-k.cash)} meer cash betaald dan er in de envelop zat` : 'cash ingelegd − cash uitgegeven'} rood={k.cash < -0.005} />
        <Cijfer label="Ingelegd" waarde={euro(k.inl)} sub={`${k.betalers} ${k.betalers === 1 ? 'lid' : 'leden'}${k.bij ? ` + ${euro(k.bij)} van aspiranten of gasten` : ''}${k.schuld ? `, ${euro(k.schuld)} nog te betalen` : ''}`} />
        <Cijfer label="Uitgegeven" waarde={euro(k.uit)} sub={`${k.O.length} ${k.O.length === 1 ? 'uitgave' : 'uitgaven'}`} />
      </Cijfers>

      {st === 'wacht' && (
        <Vlak>
          <b>{`Ingediend door ${cn?.n || 'een helper'}${cn ? ' om ' + uur(cn.ts) : ''}`}</b>
          <span>{telV != null ? <>Geteld in de envelop: <b>{euro(telV)}</b>. Volgens de app hoort er {euro(Math.max(0, k.cash))} in te zitten{Math.abs(verschil) > 0.005 ? <>: <span className="text-fout">verschil {euro(verschil)}</span></> : ': klopt'}.</> : 'De cash werd niet geteld.'}</span>
          {Q && magPot(store) ? (<>
            <span>Helpers kunnen niets meer aanpassen. Kijk de inleg en uitgaven na; jij kan hieronder nog aanpassen. Klopt alles, keur dan goed: de pot wordt afgesloten.</span>
            <div className="flex flex-wrap gap-2">
              <Knop onClick={() => { store.pasPotAan(p.id, { st: 'dicht' }, 'Goedkeuren'); setNet({ tekst: 'Pot goedgekeurd en afgesloten.', terug: () => store.pasPotAan(p.id, { st: 'wacht' }, 'Terugzetten') }) }}>Goedkeuren en afsluiten</Knop>
              <Knop soort="rand" onClick={() => store.pasPotAan(p.id, { st: 'open' }, 'Heropenen')}>Terug openen voor de helpers</Knop>
            </div>
          </>) : <span>De pot is ingediend: je kan niets meer aanpassen. De quaestor kijkt alles na en keurt de pot goed.</span>}
        </Vlak>
      )}

      {mag && (
        <Kaart className="flex flex-col gap-3 p-4">
          <KopTussen>{st === 'wacht' ? 'Nog aanpassen (alleen de quaestor)' : 'Tijdens de avond'}</KopTussen>
          <div className="flex flex-wrap gap-2">
            <Knop icoon="plus" soort={paneel === 'in' ? 'hoofd' : 'rand'} onClick={() => open(paneel === 'in' ? '' : 'in')}>Lid legt in</Knop>
            {gratisAan && <Knop icoon="plus" soort={paneel === 'gast' ? 'hoofd' : 'rand'} onClick={() => open(paneel === 'gast' ? '' : 'gast')}>Aspirant of gast</Knop>}
            <Knop icoon="plus" soort={paneel === 'uit' ? 'hoofd' : 'rand'} onClick={() => open(paneel === 'uit' ? '' : 'uit')}>Uitgave (rekening betaald)</Knop>
          </div>
          {!gratisAan && <p className="m-0 text-klein text-muted">Drinken er toch aspiranten of gasten gratis mee? <Knop soort="link" onClick={() => store.zetPotDeel(p.id, { t: 'opt', n: '', v: 1, weg: false })}>Zet het hier aan</Knop></p>}

          {paneel === 'in' && (<>
            {ok && <p role="status" className="m-0 text-klein text-goed">{ok}</p>}
            <NaamVeld value={naam} zet={(x) => { setNaam(x); setDubbel(''); setFout('') }} info={(m) => (k.I.some((t) => BK.sleutel(t.naam) === BK.sleutel(m.naam)) ? 'legde al in' : m.status)} />
            <TextInput label="Bedrag" inputMode="decimal" value={bedrag} width="100%" onChange={(x) => setBedrag(bedragVeld(x))} />
            <p className="m-0 text-klein text-tekst2">Hoe betaalt het lid? Tik op de juiste knop om op te slaan.</p>
            <div className="flex flex-wrap gap-2">{IN.map((m) => <Knop key={m} onClick={() => legIn(m)}>{inLabel(m)}</Knop>)}</div>
            {fout && <p role="alert" className="m-0 text-klein text-fout">{fout}</p>}
            <div className="self-start"><Knop soort="link" onClick={() => setPaneel('')}>Klaar</Knop></div>
          </>)}

          {paneel === 'gast' && (<>
            {ok && <p role="status" className="m-0 text-klein text-goed">{ok}</p>}
            <NaamVeld value={naam} zet={(x) => { setNaam(x); setFout('') }} info={(m) => (k.gratis.some((x) => BK.sleutel(x.n) === BK.sleutel(m.naam)) ? 'drinkt gratis' : m.status)} />
            <div className="self-start"><Knop onClick={gratis}>Toevoegen: drinkt gratis mee</Knop></div>
            <p className="m-0 text-klein text-tekst2">Draagt de aspirant of gast toch iets bij? Vul het bedrag in en tik op hoe er betaald wordt.</p>
            <TextInput label="Bijdrage" inputMode="decimal" placeholder="bv. 5" value={bedrag} width="100%" onChange={(x) => setBedrag(bedragVeld(x))} />
            <div className="flex flex-wrap gap-2">{IN.map((m) => <Knop key={m} soort="rand" onClick={() => legIn(m, 'Bijdrage')}>{inLabel(m)}</Knop>)}</div>
            {fout && <p role="alert" className="m-0 text-klein text-fout">{fout}</p>}
            <div className="self-start"><Knop soort="link" onClick={() => setPaneel('')}>Klaar</Knop></div>
          </>)}

          {paneel === 'uit' && (<>
            <TextInput label="Waar? (naam van het café of de winkel)" placeholder="bv. Café De Kroeg" value={waar} width="100%" onChange={(x) => setWaar(x.slice(0, 60))} />
            <TextInput label="Bedrag van de rekening" inputMode="decimal" value={bedrag} width="100%" onChange={(x) => setBedrag(bedragVeld(x))} />
            <Keuzeknoppen titel="Hoe werd er betaald?" value={um} zet={setUm} keuzes={Object.keys(MP)} label={(x) => MP[x]} />
            {um === 'voorschot' && <TextInput label="Wie schoot het voor?" value={adv} width="100%" onChange={(x) => setAdv(x.slice(0, 60))} />}
            {fout && <p role="alert" className="m-0 text-klein text-fout">{fout}</p>}
            <div className="flex flex-wrap gap-2"><Knop onClick={uitgave}>Uitgave opslaan</Knop><Knop soort="link" onClick={() => setPaneel('')}>Annuleren</Knop></div>
          </>)}
        </Kaart>
      )}

      <KopTussen>{`Ingelegd door leden (${k.IL.length})`}</KopTussen>
      {k.IL.length ? <Lijst>{k.IL.slice().sort((x, y) => y.ts - x.ts).map((t) => <PotRij key={t.id} t={t} eind={annKnop(t)} />)}</Lijst>
        : <p className="m-0 text-basis text-muted">Nog niemand heeft ingelegd. Tik op „Lid legt in”.</p>}

      {gratisAan && (<>
        <KopTussen>{`Aspiranten en gasten (${k.gratis.length})`}</KopTussen>
        {k.gratis.length ? <Lijst>{k.gratis.map((x) => {
          const Bj = k.IB.filter((t) => BK.sleutel(t.naam) === BK.sleutel(x.n))
          return <ListItem key={x.n} label={x.n}
            description={`${Bj.length ? 'Droeg bij: ' + Bj.map((t) => `${euro(t.v)} (${inLabel(t.methode).toLowerCase()})`).join(', ') : 'Drinkt gratis'}, ${uur(x.ts)}`}
            endContent={<span className="flex items-center gap-1">
              {Bj.length > 0 && <span className="tabular-nums text-basis">{euro(Bj.reduce((a, t) => a + t.v, 0))}</span>}
              {mag && !Bj.length && <Knop soort="link" onClick={() => store.zetPotDeel(p.id, { t: 'g', n: x.n, weg: true }, 'Weghalen')}>Weghalen</Knop>}
              {qx && Bj.map((t) => <Knop key={t.id} soort="link" onClick={() => annuleer(t)}>{`Annuleer ${euro(t.v)}`}</Knop>)}
            </span>} />
        })}</Lijst> : <p className="m-0 text-basis text-muted">Nog geen aspiranten of gasten. Tik op „Aspirant of gast”.</p>}
        {mag && !k.gratis.length && <p className="m-0 text-klein text-muted">Gaat er toch niemand gratis mee? <Knop soort="link" onClick={() => store.zetPotDeel(p.id, { t: 'opt', n: '', v: 0, weg: false })}>Zet het uit</Knop></p>}
      </>)}

      <KopTussen>{`Uitgaven (${k.O.length})`}</KopTussen>
      {k.O.length ? <Lijst>{k.O.slice().sort((x, y) => y.ts - x.ts).map((t) => <PotRij key={t.id} t={t} eind={annKnop(t)} />)}</Lijst>
        : <p className="m-0 text-basis text-muted">Nog niets betaald. Tik op „Uitgave” na elke rekening.</p>}

      <Kaart className="flex flex-col gap-2 p-4">
        <KopTussen>Wat kost het de club?</KopTussen>
        <p className="m-0 text-basis">{res}</p>
        <p className="m-0 text-klein text-muted">{`Uitgegeven ${euro(k.uit)}, ingelegd ${euro(k.inl)}${k.sp ? `, sponsoring maximaal ${euro(k.spon)}` : ', geen sponsoring'}`}</p>
      </Kaart>

      {st === 'open' && mag && (paneel === 'af' ? (
        <Kaart className="flex flex-col gap-3 p-4">
          <KopTussen>{Q ? 'Pot afsluiten' : 'Pot indienen'}</KopTussen>
          <p className="m-0 text-klein text-tekst2">{`Ingelegd ${euro(k.inl)}, uitgegeven ${euro(k.uit)}${k.gratis.length ? `, ${k.gratis.length} aspiranten` : ''}.`}</p>
          <TextInput label="Hoeveel cash zit er nu in de envelop? (tel na)" inputMode="decimal" placeholder={`Volgens de app: ${mooi(Math.max(0, k.cash))}`} value={tel} width="100%" onChange={(x) => setTel(bedragVeld(x))}
            description={`Volgens de app hoort er ${euro(Math.max(0, k.cash))} in te zitten.${Q ? '' : ' Geef de envelop daarna aan de quaestor.'}`} />
          {!Q && <p className="m-0 text-klein text-muted">Na het indienen kan je niets meer aanpassen. De quaestor kijkt alles na, kan nog verbeteren en keurt goed.</p>}
          <div className="flex flex-wrap gap-2"><Knop onClick={afsluiten}>{Q ? 'Afsluiten' : 'Indienen bij de quaestor'}</Knop><Knop soort="link" onClick={() => setPaneel('')}>Annuleren</Knop></div>
        </Kaart>
      ) : <div className="self-start"><Knop soort={Q ? 'rand' : 'hoofd'} onClick={() => open('af')}>{Q ? 'Pot afsluiten' : 'Pot indienen'}</Knop></div>)}

      {Q && magPot(store) && (
        <Kaart className="flex flex-col gap-3 p-4">
          <KopTussen>Sponsoring door de club</KopTussen>
          <p className="m-0 text-klein text-tekst2">Het bedrag dat de club maximaal wil bijleggen als de inleg niet volstaat.</p>
          <CheckboxInput label="De club sponsort deze pot" value={k.sp} isDisabled={st === 'dicht'} onChange={(v) => store.zetPotDeel(p.id, { t: 'sp', n: 'Club', v: k.spon || 100, weg: !v }, 'De sponsoring')} />
          {k.sp && <BedragVeld key={k.spon} label="Maximaal bedrag" waarde={k.spon} isReadOnly={st === 'dicht'}
            bewaar={(v) => { if (v !== k.spon) store.zetPotDeel(p.id, { t: 'sp', n: 'Club', v, weg: false }, 'De sponsoring') }} />}
        </Kaart>
      )}

      <Kaart className="flex flex-col gap-3 p-4">
        <KopTussen>Instellingen</KopTussen>
        {st !== 'dicht' && mag && <BedragVeld key={p.inleg} label="Inleg per lid" waarde={p.inleg} bewaar={zetInleg} />}
        <TextArea label="Notitie" value={notitie} rows={3} width="100%" isReadOnly={!mag} placeholder="Bijvoorbeeld: 5 cafés, afspraak met café De Kroeg"
          onChange={(x) => setTyp(x.slice(0, 500))} onBlur={bewaarNotitie} />
        <div className="flex flex-wrap gap-2">
          {st === 'dicht' && Q && magPot(store) && <Knop soort="rand" onClick={() => store.pasPotAan(p.id, { st: 'open' }, 'Heropenen')}>Pot heropenen</Knop>}
          {magPot(store) && <Knop soort="gevaar" onClick={verwijder}>Pot verwijderen</Knop>}
        </div>
      </Kaart>
    </div>
  )
}
