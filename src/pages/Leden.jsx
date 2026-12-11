import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ListItem } from '@astryxdesign/core/List'
import { TextInput } from '@astryxdesign/core/TextInput'
import { Selector } from '@astryxdesign/core/Selector'
import { DateInput } from '@astryxdesign/core/DateInput'
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput'
import { useStore } from '../data/store.jsx'
import * as BK from '../google/boekhouding.js'
import { Terug, Titel, Lijst, KopTussen, Knop, Kaart, Label } from '../components/ui.jsx'
import { Icoon } from '../components/Icoon.jsx'
import { euro, leesBedrag, mooi, datumNL, useNet, Melding, Keuzeknoppen, Cijfers, Cijfer, Vlak } from '../components/kas.jsx'

// Leden en schulden van de quaestor, zoals in de huidige app: één lijst met wie een schuld heeft,
// en per lid één pagina met alles (schulden, betalingen, herinneringen, gegevens, aanwezigheid).
const URL = '/functie/quaestor/sd'
const RQ = 'pr2:herinneren'
const lidUrl = (n, rq) => `${URL}/${encodeURIComponent(n)}${rq ? '?rq=1' : ''}`
export const magBoeken = (store) => store.modus !== 'echt' || (!!store.boekhouding?.rol && !store.boekhouding?.afgesloten)
const isQ = (store) => store.modus !== 'echt' || store.boekhouding?.rol === 'Quaestor'
const dagenGeleden = (d) => (d ? Math.floor((Date.parse(BK.vandaag()) - Date.parse(d)) / 864e5) : 1e9)
const dagErbij = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10)
const lidVan = (b, n) => b.leden.find((m) => BK.sleutel(m.naam) === BK.sleutel(n))

// Schulden per persoon, met status en waarschuwing (limiet).
function schulden(b) {
  return BK.schuldenPerLid(b.boekingen).map((o) => {
    const st = lidVan(b, o.naam)?.status || ''
    return { ...o, st, warn: BK.waarschuwing(b.lim, st, o.totaal) }
  })
}

// Wie krijgt een herinnering: wie een schuld heeft, een gsm-nummer en de voorbije week niets kreeg.
function teHerinneren(b, D) {
  return D.filter((o) => { const m = lidVan(b, o.naam); return m && BK.gsm(m.tel).n && dagenGeleden(m.rem?.d) >= 7 }).sort((a, c) => c.totaal - a.totaal).map((o) => o.naam)
}
const leesRij = () => { try { return JSON.parse(sessionStorage.getItem(RQ)) || null } catch { return null } }
const zetRij = (v) => { try { if (v) sessionStorage.setItem(RQ, JSON.stringify(v)); else sessionStorage.removeItem(RQ) } catch { /* privémodus */ } }

export function Schulden() {
  const store = useStore()
  const b = store.boekhouding
  const nav = useNavigate()
  const D = useMemo(() => schulden(b), [b])
  const [q, setQ] = useState('')
  const [f, setF] = useState('')
  const [melding, setMelding] = useState('')
  const tot = BK.rond(D.reduce((a, o) => a + o.totaal, 0))
  const oud = D.filter((o) => /oud/i.test(o.st)), stu = D.filter((o) => !/oud/i.test(o.st))
  const som = (L) => euro(L.reduce((a, o) => a + o.totaal, 0))
  const Q = isQ(store) && magBoeken(store)
  const todo = Q ? teHerinneren(b, D) : []
  const sts = [...new Set(D.map((o) => o.st).filter(Boolean))]
  const zoek = BK.sleutel(q)
  // Zonder zoekterm: enkel wie een schuld heeft. Met zoekterm: ook leden zonder schuld.
  let L = zoek
    ? [...D.filter((o) => BK.sleutel(o.naam).includes(zoek) || BK.sleutel(lidVan(b, o.naam)?.rn).includes(zoek)),
       ...b.leden.filter((m) => !D.some((o) => BK.sleutel(o.naam) === BK.sleutel(m.naam)) && (BK.sleutel(m.naam).includes(zoek) || BK.sleutel(m.rn).includes(zoek))).map((m) => ({ naam: m.naam, st: m.status, totaal: 0, schulden: [], warn: '' }))]
    : D
  if (f) L = L.filter((o) => o.st === f)

  const start = () => {
    if (!todo.length) return setMelding('Iedereen met een gsm-nummer kreeg de voorbije week al een herinnering.')
    zetRij({ L: todo, i: 0 })
    nav(lidUrl(todo[0], true))
  }

  return (<>
    <Cijfers>
      <Cijfer groot label="Totaal openstaand" waarde={euro(tot)} sub={`${D.length} ${D.length === 1 ? 'lid' : 'leden'} met een schuld`} />
      {oud.length > 0 && <>
        <Cijfer label="Oud-studenten" waarde={som(oud)} sub={`${oud.length} ${oud.length === 1 ? 'lid' : 'leden'}${oud.some((o) => o.warn) ? ', moeten afbetalen' : ''}`} />
        <Cijfer label="Studenten" waarde={som(stu)} sub={`${stu.length} ${stu.length === 1 ? 'lid' : 'leden'}${stu.filter((o) => o.warn).length ? `, ${stu.filter((o) => o.warn).length} boven limiet` : ''}`} />
      </>}
    </Cijfers>
    {Q && D.length > 0 && <div className="self-start"><Knop soort={todo.length ? 'hoofd' : 'rand'} onClick={start}>{`Herinneringen sturen${todo.length ? ` (${todo.length})` : ''}`}</Knop></div>}
    {melding && <p role="status" className="m-0 text-klein text-tekst2">{melding}</p>}
    <TextInput label="Zoek een lid" isLabelHidden placeholder="Zoek op clubnaam of echte naam…" value={q} width="100%" onChange={(x) => setQ(x.slice(0, 60))} />
    <div className="flex flex-wrap gap-2">
      <Knop soort={!f ? 'hoofd' : 'rand'} onClick={() => setF('')}>{`Met schuld (${D.length})`}</Knop>
      {sts.length > 1 && sts.map((x) => <Knop key={x} soort={f === x ? 'hoofd' : 'rand'} onClick={() => setF(x)}>{`${x} (${D.filter((o) => o.st === x).length})`}</Knop>)}
    </div>
    <p className="m-0 text-klein text-muted">Alleen leden met een schuld. Zoek je iemand anders, typ dan zijn naam.</p>
    {L.length ? (
      <Lijst>{L.map((o) => {
        const m = lidVan(b, o.naam)
        return (
          <ListItem key={o.naam} href={'#' + lidUrl(o.naam)} label={o.naam}
            description={<span className="flex flex-wrap items-center gap-1">
              {m?.rn && BK.sleutel(m.rn) !== BK.sleutel(m.naam) && <span>{m.rn}</span>}
              {o.st && <Label>{o.st}</Label>}
              {o.warn && <Label toon="waarschuwing">{o.warn}</Label>}
              {Q && m?.rem?.d && <Label>{`Herinnerd ${m.rem.d.slice(8)}/${m.rem.d.slice(5, 7)}`}</Label>}
              {!m && <Label>niet in de ledenlijst</Label>}
            </span>}
            endContent={<span className="flex items-center gap-2"><span className="flex flex-col items-end">
              {o.totaal > 0 ? <b className="tabular-nums text-basis text-fout">{euro(o.totaal)}</b> : <span className="text-muted">geen schuld</span>}
              {o.schulden.length > 0 && <span className="text-mini text-muted">{o.schulden.length === 1 ? '1 schuld' : `${o.schulden.length} schulden`}</span>}
            </span><Icoon naam="chevron-right" size={16} className="text-zwak" /></span>} />
        )
      })}</Lijst>
    ) : <p className="m-0 text-basis text-muted">{q ? 'Geen lid gevonden.' : 'Niemand heeft een openstaande schuld.'}</p>}
  </>)
}

// ---------- herinnering sturen ----------
const naamMooi = (n) => { n = String(n || '').trim(); return /[A-Z]/.test(n) && !/[a-zà-ÿ]/.test(n) ? n.charAt(0) + n.slice(1).toLowerCase() : n }
function lijstTekst(o) {
  const g = {}
  o.schulden.forEach((d) => { const k = String(d.oms || d.s || d.h || 'schuld').trim(); g[k] = (g[k] || 0) + BK.rest(d) })
  let l = Object.entries(g)
  if (l.length > 4) l.sort((a, c) => c[1] - a[1])
  l = l.map(([k, v]) => `${k} (${euro(v)})`)
  const x = l.length > 4 ? l.slice(0, 3).concat([`nog ${l.length - 3} andere schulden`]) : l
  return x.length > 1 ? x.slice(0, -1).join(', ') + ' en ' + x[x.length - 1] : x[0] || ''
}
function herhaling(m) {
  const r = m?.rem
  if (!r || !r.n) return false
  const H = r.h && r.h.length ? r.h : r.d ? [{ d: r.d }] : [], last = H.reduce((a, e) => (e.d > a ? e.d : a), '')
  return !last || last >= dagErbij(BK.vandaag(), -60)
}

function Herinnering({ o, m, rij, volgende, stop }) {
  const store = useStore()
  const b = store.boekhouding
  const [soort, setSoort] = useState(herhaling(m) ? 2 : 1)
  const [nr, setNr] = useState(() => Math.floor(Math.random() * 4))
  const [net, setNet] = useNet()
  const t = BK.gsm(m?.tel)
  const R = b.rmd || {}
  const T = soort === 2 ? (R.t2?.length ? R.t2 : BK.RMD_T2) : (R.t1?.length ? R.t1 : BK.RMD_T1)
  const nm = naamMooi(o.naam)
  const vul = (v) => v.replace(/\{bedrag\}/g, euro(o.totaal)).replace(/\{lijst\}/g, lijstTekst(o)).replace(/\{naam\}/g, nm).replace(/\{club\}/g, store.club?.naam || '')
  const iban = String(R.iban || '').replace(/\s+/g, '').toUpperCase().replace(/(.{4})/g, '$1 ').trim()
  const bericht = `Waarde ${nm},\n\n${vul(T[nr % T.length])}${iban ? `\n\nRekeningnummer: ${iban}\nMededeling: Schuld ${nm}` : ''}\n\nMet plukkende groeten\n${store.ik || ''}`
  const e = encodeURIComponent(bericht)
  const be = t.n?.startsWith('32')
  const nu = { d: BK.vandaag(), a: BK.rond(o.totaal) }
  const verstuurd = () => store.herinner(m.id, nu, true)
  const gebeld = (ok) => { store.herinner(m.id, { ...nu, t: 'c', r: ok ? 1 : 0 }, false); setNet({ tekst: ok ? 'Gebeld en opgenomen: genoteerd.' : 'Gebeld, niet opgenomen: genoteerd.' }) }
  const r = m?.rem
  const HX = r?.d ? (r.h?.length ? r.h : [{ d: r.d, a: null }]).map((x, i) => ({ x, i })).reverse().sort((a, c) => c.x.d.localeCompare(a.x.d)) : []
  const reageer = (i, v) => { const H = r.h.map((x) => ({ ...x })); H[i].r = H[i].r === v ? null : v; store.pasLidAan(m.id, { rem: { ...r, h: H } }, 'Gereageerd') }
  const weg = (i) => {
    const H = (r.h?.length ? r.h : [{ d: r.d, a: null }]).map((x) => ({ ...x })), x = H[i], oud = r
    H.splice(i, 1)
    const n = Math.max(0, (r.n || H.length + 1) - 1)
    store.pasLidAan(m.id, { rem: H.length ? { d: H.reduce((a, y) => (y.d > a ? y.d : a), ''), n: Math.max(n, H.length), h: H } : null }, 'Weghalen')
    setNet({ tekst: `${x.t === 'c' ? 'Telefoontje' : 'Herinnering'} van ${datumNL(x.d)} weggehaald.`, terug: () => store.pasLidAan(m.id, { rem: oud }, 'Terugzetten') })
  }

  return (<>
    <Kaart className="flex flex-col gap-3 p-4">
      {rij && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <b className="text-basis">{`Herinnering ${rij.i + 1} van ${rij.L.length}`}</b>
          <span className="flex gap-1"><Knop soort="rand" onClick={volgende}>{rij.i + 1 < rij.L.length ? 'Volgende' : 'Klaar'}</Knop><Knop soort="link" onClick={stop}>Stoppen</Knop></span>
        </div>
      )}
      <Melding net={net} terug={setNet} />
      <KopTussen rechts={t.n ? <Knop soort="link" onClick={() => setNr((x) => x + 1)}>Ander bericht</Knop> : null}>Herinnering sturen</KopTussen>
      {!m ? <p className="m-0 text-basis text-tekst2">Dit lid staat niet in de ledenlijst.</p> : !t.n ? (
        <p className="m-0 text-basis text-tekst2">{t.waarom}{t.geen ? '' : ' Vul het in bij Gegevens, hieronder.'}</p>
      ) : (<>
        <Keuzeknoppen titel="Soort bericht" value={soort} zet={setSoort} keuzes={[1, 2]} label={(k) => (k === 1 ? 'Eerste herinnering' : 'Herhaling')} />
        {!iban && <p className="m-0 text-klein text-fout">Er staat nog geen rekeningnummer van de club bij de herinneringen (in te stellen in de huidige app, bij Meer, Herinneringen).</p>}
        <p className="m-0 whitespace-pre-wrap rounded-xl border border-line bg-vlak2 p-3 text-basis">{bericht}</p>
        {!be && <p className="m-0 text-klein text-muted">Buitenlands nummer: alleen via WhatsApp.</p>}
        <div className="flex flex-wrap gap-2">
          <Knop href={`https://wa.me/${t.n}?text=${e}`} target="_blank" rel="noopener" onClick={verstuurd}>WhatsApp</Knop>
          {be && <Knop href={`sms:+${t.n}?&body=${e}`} onClick={verstuurd}>SMS</Knop>}
          <Knop soort="rand" href={`tel:+${t.n}`}>Bellen</Knop>
        </div>
      </>)}
      {m && !t.geen && (<>
        <p className="m-0 text-klein text-tekst2">Gebeld? Noteer hoe het ging:</p>
        <div className="flex flex-wrap gap-2">
          <Knop soort="rand" onClick={() => gebeld(true)}>Opgenomen</Knop>
          <Knop soort="rand" onClick={() => gebeld(false)}>Niet opgenomen</Knop>
        </div>
      </>)}
    </Kaart>
    {HX.length > 0 && (<>
      <KopTussen>{`Contact met ${o.naam} (${r.n || HX.length}×)`}</KopTussen>
      {(r.n || 0) > HX.length && <p className="m-0 text-klein text-muted">{`Van ${r.n - HX.length} oudere herinnering${r.n - HX.length === 1 ? '' : 'en'} is de datum niet bewaard.`}</p>}
      <Lijst>{HX.map(({ x, i }, k) => (
        <ListItem key={i + x.d} label={<span>{x.t === 'c' ? 'Gebeld' : 'Bericht gestuurd'}{k === 0 ? ' (laatste)' : ''}</span>}
          description={<span className="flex flex-col gap-1">
            <span>{datumNL(x.d)}{x.a != null ? `, ${euro(x.a)} open` : ''}</span>
            {x.t === 'c' ? <span>{x.r ? 'Opgenomen' : 'Niet opgenomen'}</span> : r.h?.length ? (
              <span className="flex flex-wrap items-center gap-1">Gereageerd?
                <Knop soort={x.r === 1 ? 'hoofd' : 'link'} onClick={() => reageer(i, 1)}>Ja</Knop>
                <Knop soort={x.r === 0 ? 'hoofd' : 'link'} onClick={() => reageer(i, 0)}>Nee</Knop>
              </span>
            ) : null}
          </span>}
          endContent={<Knop soort="link" onClick={() => weg(i)} aria-label={`Weghalen: ${x.t === 'c' ? 'telefoontje' : 'herinnering'} van ${datumNL(x.d)}`}>Weghalen</Knop>} />
      ))}</Lijst>
    </>)}
  </>)
}

// ---------- gegevens ----------
function Gegevens({ m }) {
  const store = useStore()
  const b = store.boekhouding
  const geen = /geen\s*contact/i.test(m.tel || '')
  const [st, setSt] = useState(m.status)
  const [tel, setTel] = useState(geen ? '' : m.tel)
  const [nc, setNc] = useState(geen)
  const [rn, setRn] = useState(m.rn || '')
  const [net, setNet] = useNet()
  const bewaar = () => {
    const w = {}
    const t2 = nc ? 'Geen contact' : tel.trim()
    if (st !== m.status) w.status = st
    if (t2 !== (m.tel || '')) w.tel = t2
    if (rn.trim() !== (m.rn || '')) w.rn = rn.trim()
    if (!Object.keys(w).length) return setNet({ tekst: 'Er is niets veranderd.' })
    const oud = { status: m.status, tel: m.tel, rn: m.rn }
    store.pasLidAan(m.id, w, 'De gegevens')
    setNet({ tekst: 'Gegevens opgeslagen.', terug: () => store.pasLidAan(m.id, Object.fromEntries(Object.keys(w).map((k) => [k, oud[k] || ''])), 'Terugzetten') })
  }
  return (
    <Kaart className="flex flex-col gap-4 p-4">
      <KopTussen>Gegevens</KopTussen>
      <Melding net={net} terug={setNet} />
      <TextInput label="Echte naam (zoals in de bank-app)" isOptional placeholder="bv. Jan Peeters" value={rn} width="100%" onChange={(x) => setRn(x.slice(0, 80))} />
      <Selector label="Status" value={st} onChange={(x) => setSt(x || st)} options={[...new Set([...b.statussen, m.status].filter(Boolean))].map((x) => ({ value: x, label: x }))} />
      <TextInput label="Gsm-nummer" inputMode="tel" placeholder="bv. 0485 12 34 56" value={tel} width="100%" isDisabled={nc} onChange={(x) => setTel(x.slice(0, 30))} />
      <CheckboxInput label="Wenst geen contact" value={nc} onChange={(v) => setNc(!!v)} />
      <p className="m-0 text-klein text-muted">De clubnaam en het rekeningnummer pas je voorlopig aan in de huidige app.</p>
      <div className="self-start"><Knop onClick={bewaar}>Gegevens opslaan</Knop></div>
    </Kaart>
  )
}

// ---------- pagina van één lid ----------
function geschiedenis(b, naam) {
  const zelf = (t) => BK.sleutel(t.naam) === BK.sleutel(naam)
  const per = new Map(b.boekingen.map((t) => [t.id, t]))
  const L = []
  b.boekingen.forEach((t) => {
    if (t.weg || t.storno) return
    if (t.methode === 'schuld' && t.v > 0 && zelf(t)) return L.push({ t, w: t.oms || t.h || 'Schuld', sub: 'schuld', a: '− ' + euro(t.v), rood: true })
    if (t.methode === 'voorschot' && t.uitgave && BK.sleutel(t.adv) === BK.sleutel(naam)) return L.push({ t, w: 'Voorgeschoten: ' + (t.naam || 'bonnetje'), sub: t.oms && t.oms !== t.naam ? t.oms : '', a: euro(-t.v) })
    if (t.uitgave && t.ref && zelf(t)) return L.push({ t, w: 'Terugbetaald door de club', sub: BK.METHODE_LABEL[t.methode], a: '+ ' + euro(-t.v) })
    if (!t.uitgave && zelf(t) && t.v > 0) {
      const d = per.get(t.ref)
      return L.push({ t, w: t.ref ? (t.methode === 'verrekening' ? 'Schuld verrekend met voorschot' : 'Afbetaald: ' + (d?.oms || d?.h || 'schuld')) : [t.h, t.s].filter(Boolean).join(', ') || t.oms || 'Boeking', sub: BK.METHODE_LABEL[t.methode], a: euro(t.v) })
    }
  })
  return L.sort((x, y) => y.t.datum.localeCompare(x.t.datum) || y.t.ts - x.t.ts)
}

export function LidPagina({ naam }) {
  const store = useStore()
  const b = store.boekhouding
  const nav = useNavigate()
  const [qs] = useSearchParams()
  const mag = magBoeken(store)
  const Q = isQ(store)
  const m = b ? lidVan(b, naam) : null
  const D = b ? schulden(b) : []
  const o = D.find((x) => BK.sleutel(x.naam) === BK.sleutel(naam))
  const [form, setForm] = useState(null) // null, 'alles' of het ID van één schuld
  const [bedrag, setBedrag] = useState('')
  const [methode, setMethode] = useState('cash')
  const [dag, setDag] = useState(BK.vandaag())
  const [fout, setFout] = useState('')
  const [meer, setMeer] = useState(15)
  const [net, setNet] = useNet()
  const rij = qs.get('rq') ? leesRij() : null

  if (!b) return <div className="flex flex-col gap-5"><div><Terug naar={URL}>Schulden</Terug><Titel>{naam}</Titel></div><p className="m-0 text-basis text-muted">De boekhouding is nog niet ingelezen.</p></div>

  const n = m ? m.naam : o ? o.naam : naam
  const dT = o ? o.totaal : 0
  // Voorschotten die de club nog moet terugbetalen.
  const vs = b.boekingen.filter((t) => t.methode === 'voorschot' && t.uitgave && !t.weg && !t.storno && BK.sleutel(t.adv) === BK.sleutel(n))
    .map((t) => ({ t, rest: BK.rond(-t.v - b.boekingen.filter((x) => x.ref === t.id && !x.storno && !x.weg).reduce((a, x) => a + Math.abs(x.v), 0)) })).filter((x) => x.rest > 0.005)
  const terugT = BK.rond(vs.reduce((a, x) => a + x.rest, 0))
  const wj = b.werkjaar || dagErbij(BK.vandaag(), -365)
  const betaald = BK.rond(b.boekingen.filter((t) => t.ref && !t.uitgave && !t.weg && !t.storno && t.v > 0 && t.datum >= wj && BK.sleutel(t.naam) === BK.sleutel(n)).reduce((a, t) => a + t.v, 0))
  const netto = BK.rond(dT - terugT)
  const ik = BK.sleutel(n) === BK.sleutel(store.ik)
  let zin, toon = 'let'
  if (dT > 0.005 && terugT > 0.005) zin = netto > 0.005 ? (ik ? `Na verrekening moet je nog ${euro(netto)} betalen.` : `Na verrekening moet ${n} nog ${euro(netto)} betalen.`) : netto < -0.005 ? (ik ? `Na verrekening moet de quaestor je nog ${euro(-netto)} overschrijven.` : `Na verrekening moet de club ${n} nog ${euro(-netto)} terugbetalen.`) : 'Na verrekening staan jullie quitte.'
  else if (dT > 0.005) zin = ik ? `Je moet de club nog ${euro(dT)} betalen.` : `${n} moet de club nog ${euro(dT)} betalen.`
  else if (terugT > 0.005) zin = ik ? `De quaestor moet je nog ${euro(terugT)} overschrijven.` : `De club moet ${n} nog ${euro(terugT)} terugbetalen.`
  else { zin = 'Alles is in orde: niemand moet iets aan de ander.'; toon = 'goed' }

  const open = o ? o.schulden.slice().sort((a, c) => a.datum.localeCompare(c.datum)) : []
  const een = form && form !== 'alles' ? open.find((d) => d.id === form) : null
  const max = een ? BK.rest(een) : dT
  const toonForm = (k) => { setForm(k); setFout(''); setBedrag(mooi(k === 'alles' ? dT : BK.rest(open.find((d) => d.id === k)))) }
  // Hoe het bedrag verdeeld wordt, de oudste eerst (zoals de huidige app toont).
  const v0 = leesBedrag(bedrag)
  const verdeling = []
  if (form === 'alles' && v0 > 0 && v0 <= dT + 0.005) { let a = v0; open.forEach((d) => { if (a <= 0.005) return; const p = BK.rond(Math.min(a, BK.rest(d))); a = BK.rond(a - p); verdeling.push([d, p, BK.rond(BK.rest(d) - p)]) }) }
  const betaal = () => {
    const v = leesBedrag(bedrag)
    if (!(v > 0)) return setFout('Vul een bedrag in')
    if (v > max + 0.005) return setFout(`Dat is meer dan wat openstaat (${euro(max)})`)
    setFout('')
    const ids = store.betaalSchuld(n, v, methode, dag || BK.vandaag(), een?.id)
    setForm(null)
    setNet({ tekst: `Betaling van ${euro(v)} opgeslagen.`, terug: () => store.annuleer(ids) })
  }
  const volgende = () => {
    const r = leesRij()
    if (!r) return
    const i = r.i + 1
    if (i >= r.L.length) { zetRij(null); return nav(URL) }
    zetRij({ ...r, i })
    nav(lidUrl(r.L[i], true))
  }
  const stop = () => { zetRij(null); nav(lidUrl(n)) }

  const H = geschiedenis(b, n)
  const af = b.boekingen.filter((t) => t.methode === 'schuld' && t.v > 0 && !t.weg && !t.storno && BK.sleutel(t.naam) === BK.sleutel(n) && BK.rest(t) <= 0.005).sort((a, c) => a.datum.localeCompare(c.datum))
  const aanw = (b.aanw || []).filter((a) => !a.weg && BK.aanwezigen(a, b.boekingen).some((x) => BK.sleutel(x.n) === BK.sleutel(n))).sort((x, y) => y.datum.localeCompare(x.datum))

  return (
    <div className="flex flex-col gap-5">
      <div>
        <Terug naar={URL}>Schulden</Terug>
        <Titel sub={m?.rn && BK.sleutel(m.rn) !== BK.sleutel(n) ? m.rn : undefined}>{n}</Titel>
        <div className="mt-2 flex flex-wrap gap-1">
          {m?.status && <Label>{m.status}</Label>}
          {o?.warn && <Label toon="waarschuwing">{o.warn}</Label>}
          {!m && <Label>niet in de ledenlijst</Label>}
        </div>
      </div>
      <Melding net={net} terug={setNet} />
      <Cijfers>
        <Cijfer label="Nog te betalen" waarde={euro(dT)} rood={dT > 0.005} />
        <Cijfer label="Terug te krijgen" waarde={euro(terugT)} />
        <Cijfer groot label="Betaald dit werkjaar" waarde={euro(betaald)} />
      </Cijfers>
      <Vlak toon={toon}><span>{zin}</span></Vlak>
      {mag && (
        <div className="flex flex-wrap gap-2">
          {dT > 0.005 && <Knop onClick={() => toonForm('alles')}>Betaling ontvangen</Knop>}
          {m && <Knop soort="rand" href={`#/functie/quaestor/bk?lid=${encodeURIComponent(m.id)}`}>{`Boeken voor ${n}`}</Knop>}
        </div>
      )}

      {form && mag && (
        <Kaart className="flex flex-col gap-4 p-4">
          <KopTussen>{een ? `Betaling: ${een.oms || een.h || 'schuld'}` : `Betaling van ${n}`}</KopTussen>
          <p className="m-0 text-klein text-tekst2">{een ? `Nog ${euro(max)} open.` : `Openstaand ${euro(dT)}. Het bedrag wordt verdeeld over de oudste schulden eerst.`}</p>
          <TextInput label="Bedrag in euro" inputMode="decimal" value={bedrag} width="100%" hasAutoFocus onChange={(x) => setBedrag(x.replace(/[^\d.,]/g, '').slice(0, 9))}
            status={fout ? { type: 'error', message: fout } : undefined} statusVariant="detached" />
          {verdeling.length > 0 && (
            <div className="flex flex-col gap-1">
              <span className="text-klein text-muted">Zo wordt het verdeeld, de oudste eerst:</span>
              {verdeling.map(([d, p, r]) => (
                <span key={d.id} className="flex justify-between gap-2 text-klein">
                  <span>{d.oms || d.h || 'Schuld'}, {datumNL(d.datum)}</span>
                  <span className="text-right"><b>{euro(p)}</b>, {r > 0.005 ? `nog ${euro(r)} open` : 'volledig betaald'}</span>
                </span>
              ))}
            </div>
          )}
          <Keuzeknoppen value={methode} zet={setMethode} keuzes={['cash', 'payconiq', 'overschrijving']} />
          <DateInput label="Datum" width="100%" value={dag} onChange={(x) => setDag(x || BK.vandaag())} />
          <div className="flex flex-wrap gap-2"><Knop onClick={betaal}>Betaling opslaan</Knop><Knop soort="link" onClick={() => setForm(null)}>Annuleren</Knop></div>
        </Kaart>
      )}

      {open.length > 0 && (<>
        <KopTussen>{`Openstaande schulden (${open.length})`}</KopTussen>
        {Q && mag && <p className="m-0 text-klein text-muted">Vink aan wat je gecontroleerd hebt.</p>}
        <Lijst>{open.map((d) => (
          <ListItem key={d.id} label={<span>{d.oms || d.h || 'Schuld'}{d.betaald > 0.005 ? ' (deels betaald)' : ''}</span>}
            description={<span className="flex flex-col"><span>{[datumNL(d.datum), d.h, d.s].filter(Boolean).join(', ')}</span>{d.betaald > 0.005 && <span>{`${euro(d.betaald)} van ${euro(d.v)} betaald`}</span>}</span>}
            endContent={<span className="flex items-center gap-2">
              <span className="tabular-nums text-basis">{euro(BK.rest(d))}</span>
              {Q && mag ? <CheckboxInput label={`Gecontroleerd: ${d.oms || d.h || 'schuld'}`} isLabelHidden value={!!d.chk} onChange={(v) => store.zetGecontroleerd(d.id, !!v)} /> : d.chk ? <Icoon naam="check" size={16} aria-label="Gecontroleerd" /> : null}
              {mag && <Knop soort="rand" onClick={() => toonForm(d.id)}>Betaald</Knop>}
            </span>} />
        ))}</Lijst>
      </>)}

      {Q && mag && o && <Herinnering key={n} o={o} m={m} rij={rij} volgende={volgende} stop={stop} />}

      {vs.length > 0 && (<>
        <KopTussen>Club moet terugbetalen</KopTussen>
        <Lijst>{vs.map(({ t, rest }) => <ListItem key={t.id} label={t.oms || t.naam || 'Voorschot'} description={[datumNL(t.datum), t.h, t.s].filter(Boolean).join(', ')} endContent={<span className="tabular-nums text-basis">{euro(rest)}</span>} />)}</Lijst>
        <p className="m-0 text-klein text-muted">Terugbetalen komt met de bonnetjes; tot dan doe je het in de huidige app.</p>
      </>)}

      <KopTussen>Geschiedenis</KopTussen>
      {H.length ? (<>
        <Lijst>{H.slice(0, meer).map((x) => (
          <ListItem key={x.t.id} label={`${datumNL(x.t.datum)}, ${x.w}`} description={x.sub || undefined}
            endContent={<b className={`tabular-nums text-basis ${x.rood ? 'text-fout' : ''}`}>{x.a}</b>} />
        ))}</Lijst>
        {H.length > meer && <div className="self-start"><Knop soort="link" onClick={() => setMeer((k) => k + 20)}>Toon meer</Knop></div>}
      </>) : <p className="m-0 text-basis text-muted">Nog niets gebeurd.</p>}

      {af.length > 0 && (
        <Kaart className="p-4">
          <details>
            <summary className="cursor-pointer text-basis font-semibold">{`Betaalde schulden (${af.length})`}</summary>
            <div className="mt-2 flex flex-col gap-2">{af.map((d) => (
              <span key={d.id} className="flex justify-between gap-2 text-basis"><span>{d.oms || d.h || 'Schuld'}<span className="block text-klein text-muted">{[datumNL(d.datum), d.h, d.s].filter(Boolean).join(', ')}</span></span><span className="tabular-nums">{euro(d.v)}</span></span>
            ))}</div>
          </details>
        </Kaart>
      )}

      {m && (Q && mag ? <Gegevens key={m.id} m={m} /> : (
        <Kaart className="flex flex-col gap-2 p-4">
          <KopTussen>Gegevens</KopTussen>
          {[['Echte naam', m.rn], ['Status', m.status], ['Gsm-nummer', Q ? m.tel : '']].filter((x) => x[1]).map(([l, v]) => (
            <span key={l} className="flex justify-between gap-2 text-basis"><span className="text-muted">{l}</span><span>{v}</span></span>
          ))}
        </Kaart>
      ))}

      <KopTussen>{`Aanwezigheid (${aanw.length})`}</KopTussen>
      {aanw.length ? (<>
        <Lijst>{aanw.slice(0, 8).map((a) => <ListItem key={a.id} href={`#/functie/quaestor/att/${a.id}`} label={[a.h, a.s].filter(Boolean).join(', ') || 'Activiteit'} endContent={<span className="text-klein text-muted">{datumNL(a.datum)}</span>} />)}</Lijst>
        {aanw.length > 8 && <p className="m-0 text-klein text-muted">{`en nog ${aanw.length - 8} keer eerder`}</p>}
      </>) : <p className="m-0 text-basis text-muted">Nog niet op een aanwezigheidslijst.</p>}
    </div>
  )
}
