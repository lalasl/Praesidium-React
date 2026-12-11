import { useEffect, useRef, useState } from 'react'
import { TextInput } from '@astryxdesign/core/TextInput'
import { Selector } from '@astryxdesign/core/Selector'
import { DateInput } from '@astryxdesign/core/DateInput'
import { TabList, Tab } from '@astryxdesign/core/TabList'
import { ProgressBar } from '@astryxdesign/core/ProgressBar'
import { useStore } from '../data/store.jsx'
import * as BK from '../google/boekhouding.js'
import { parseBon } from '../lib/bonLezen.js'
import { Kaart, Knop, Label, KopTussen } from '../components/ui.jsx'
import { euro, leesBedrag, mooi, datumNL, useNet, Melding, Keuzeknoppen, Vlak, NaamZoeker } from '../components/kas.jsx'

// Bonnetjes en facturen, zoals in de huidige app: iedereen dient een bonnetje in met een foto;
// de app leest winkel, datum en totaal. De quaestor kijkt ze na, boekt ze in als uitgave of wijst ze af.

const isQ = (store) => store.modus !== 'echt' || store.boekhouding?.rol === 'Quaestor'
const WIE = { ik: 'Ik', ander: 'Iemand anders', club: 'De club', open: 'Nog niet betaald' }

// Foto verkleinen zoals de huidige app (max. 1400 px, JPEG, kleiner dan ±320.000 tekens).
function laadBeeld(f) {
  return new Promise((ok, nok) => { const u = URL.createObjectURL(f), i = new Image(); i.onload = () => ok(i); i.onerror = () => nok(new Error('Dit bestand is geen foto die de browser kan openen.')); i.src = u })
}
function canvas(img, max, grijs) {
  const k = Math.min(1, max / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height))
  const w = Math.round((img.naturalWidth || img.width) * k), h = Math.round((img.naturalHeight || img.height) * k)
  const c = document.createElement('canvas'); c.width = w; c.height = h
  const x = c.getContext('2d'); x.fillStyle = 'white'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h)
  if (grijs) { const d = x.getImageData(0, 0, w, h), a = d.data; for (let i = 0; i < a.length; i += 4) { let g = 0.299 * a[i] + 0.587 * a[i + 1] + 0.114 * a[i + 2]; g = Math.max(0, Math.min(255, (g - 128) * 1.5 + 140)); a[i] = a[i + 1] = a[i + 2] = g } x.putImageData(d, 0, 0) }
  return c
}
function verklein(img) {
  let q = 0.6, u = canvas(img, 1400).toDataURL('image/jpeg', q)
  while (u.length > 320000 && q > 0.3) { q -= 0.1; u = canvas(img, 1100).toDataURL('image/jpeg', q) }
  return u
}
// Tekstherkenning (gratis, Tesseract, zelfde versie als de huidige app). Laadt pas als je een foto kiest.
function laadTesseract() {
  return new Promise((ok, nok) => {
    if (window.Tesseract) return ok(window.Tesseract)
    const s = document.createElement('script')
    s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js'
    s.onload = () => (window.Tesseract ? ok(window.Tesseract) : nok(new Error('tekstherkenning niet geladen')))
    s.onerror = () => nok(new Error('geen internet of tekstherkenning niet bereikbaar'))
    document.head.appendChild(s)
  })
}

function BonForm({ start, klaar }) {
  const store = useStore()
  const b = store.boekhouding
  const mijnLid = b.leden.find((m) => BK.sleutel(m.naam) === BK.sleutel(store.ik))
  const [v, setV] = useState({ winkel: '', datum: BK.vandaag(), totaal: '', oms: '', h: '', s: '', wie: '', advn: '' })
  const [aan, setAan] = useState({})
  const [lezen, setLezen] = useState({ bezig: true, voortgang: 0, fout: '', voorstel: null })
  const [fout, setFout] = useState({})
  const zet = (k, x) => { setV((o) => ({ ...o, [k]: x })); setAan((o) => ({ ...o, [k]: 1 })); setFout((o) => ({ ...o, [k]: '' })) }
  const aanRef = useRef(aan); aanRef.current = aan

  useEffect(() => {
    let weg = false
    ;(async () => {
      try {
        let stap = 0
        const T = await laadTesseract()
        const w = await T.createWorker('nld', 1, { logger: (m) => { if (!weg && m?.status === 'recognizing text') setLezen((o) => ({ ...o, voortgang: Math.min(1, (stap + (m.progress || 0)) / 2) })) } })
        const cv = canvas(start.img, 2200, true), tekst = (r) => r?.data?.text || ''
        try { await w.setParameters({ tessedit_pageseg_mode: '4', preserve_interword_spaces: '1' }) } catch { /* oude versie */ }
        const t4 = tekst(await w.recognize(cv)); stap = 1
        let t3 = ''
        if (!weg) { try { await w.setParameters({ tessedit_pageseg_mode: '3' }) } catch { /* oude versie */ } t3 = tekst(await w.recognize(cv)) }
        try { await w.terminate() } catch { /* al gestopt */ }
        if (weg) return
        const p = parseBon(t4 + '\n' + t3, t4)
        setV((o) => ({ ...o,
          winkel: aanRef.current.winkel || !p.shop ? o.winkel : p.shop,
          datum: aanRef.current.datum || !p.date ? o.datum : p.date,
          totaal: aanRef.current.totaal || p.total == null ? o.totaal : mooi(p.total),
        }))
        setLezen({ bezig: false, voortgang: 1, fout: '', voorstel: p })
      } catch (e) { if (!weg) setLezen({ bezig: false, voortgang: 0, fout: `Tekst lezen lukte niet (${e.message || e}). Vul de gegevens zelf in.`, voorstel: null }) }
    })()
    return () => { weg = true }
  }, [start])

  const subs = BK.subsVoor(b.cats, v.h)
  const voorstel = lezen.voorstel
  const chips = (k, L) => L.length > 0 && (
    <div className="flex flex-wrap gap-1.5">{L.map(([lbl, w]) => <Knop key={lbl} soort="rand" onClick={() => zet(k, w)}>{lbl}</Knop>)}</div>
  )

  const indienen = () => {
    const f = {}
    const tot = leesBedrag(v.totaal)
    if (!v.winkel.trim()) f.winkel = 'Vul de winkel in'
    if (!(tot > 0)) f.totaal = 'Vul het bedrag in'
    if (!v.wie) f.wie = 'Kies wie betaalde'
    const adv = v.wie === 'ik' ? mijnLid?.naam || store.ik : v.wie === 'ander' ? b.leden.find((m) => BK.sleutel(m.naam) === BK.sleutel(v.advn))?.naam : ''
    if (v.wie === 'ander' && !adv) f.advn = v.advn.trim() ? 'Die naam staat niet in de ledenlijst. Kies een naam uit de lijst.' : 'Vul in wie het voorschoot'
    setFout(f)
    if (Object.keys(f).length) return
    const nb = store.bonIndienen({ winkel: v.winkel.trim().slice(0, 80), datum: v.datum || BK.vandaag(), totaal: tot, oms: v.oms.trim().slice(0, 200), h: v.h, s: v.s, adv: adv || '', pay: v.wie === 'club' ? 'club' : v.wie === 'open' ? 'open' : 'adv' }, start.foto)
    klaar(nb, v.wie === 'open' ? 'Ingediend: de Quaestor betaalt ze.' : 'Bonnetje ingediend.')
  }

  return (
    <div className="flex flex-col gap-4">
      <Kaart className="flex flex-col gap-4 p-4">
        <div className="flex items-start gap-3">
          <img src={start.foto} alt="Je bonnetje" className="h-21 w-16 shrink-0 rounded-lg border border-line object-cover" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            {lezen.bezig ? (<>
              <p className="m-0 text-klein text-muted">De app leest het bonnetje… Je kan intussen al invullen.</p>
              <ProgressBar label="Bonnetje lezen" isLabelHidden value={Math.round(lezen.voortgang * 100)} />
            </>) : lezen.fout ? <p className="m-0 text-klein text-fout">{lezen.fout}</p>
              : <p className="m-0 text-klein text-muted">Gelezen. Kijk alles na. Klopt iets niet, tik dan op een voorstel onder het veld of typ zelf.</p>}
          </div>
        </div>
        <TextInput label="Winkel" value={v.winkel} onChange={(x) => zet('winkel', x.slice(0, 80))} width="100%" status={fout.winkel ? { type: 'error', message: fout.winkel } : undefined} statusVariant="detached" />
        {voorstel && chips('winkel', (voorstel.shops || []).filter((x) => x !== v.winkel).slice(0, 4).map((x) => [x, x]))}
        <div className="flex flex-col gap-3 sm:flex-row">
          <DateInput label="Datum" width="100%" value={v.datum} onChange={(x) => zet('datum', x || BK.vandaag())} />
          <TextInput label="Bedrag voor de club" inputMode="decimal" value={v.totaal} width="100%" onChange={(x) => zet('totaal', x.replace(/[^\d.,]/g, '').slice(0, 9))}
            description="Wat de club moet betalen. Zat er iets anders bij, laat dat gewoon weg." status={fout.totaal ? { type: 'error', message: fout.totaal } : undefined} statusVariant="detached" />
        </div>
        {voorstel && chips('totaal', (voorstel.amounts || []).filter((x) => x > 0 && mooi(x) !== v.totaal).slice(0, 4).map((x) => [euro(x), mooi(x)]))}
        {voorstel && chips('datum', (voorstel.dates || []).filter((x) => x !== v.datum).slice(0, 3).map((x) => [datumNL(x), x]))}
      </Kaart>

      <Kaart className="flex flex-col gap-4 p-4">
        <Keuzeknoppen titel="Wie betaalde?" value={v.wie} zet={(k) => zet('wie', k)} keuzes={mijnLid || store.modus !== 'echt' ? ['ik', 'ander', 'club', 'open'] : ['ander', 'club', 'open']} label={(k) => WIE[k]} />
        {fout.wie && <p className="m-0 text-klein text-fout">{fout.wie}</p>}
        {v.wie === 'open' && <p className="m-0 text-klein text-muted">Een factuur of overschrijving. De Quaestor betaalt ze.</p>}
        {v.wie === 'ander' && <NaamZoeker label="Wie schoot het voor?" value={v.advn} zet={(x) => zet('advn', x)} leden={b.leden} fout={fout.advn} />}
        <div className="flex flex-col gap-3 sm:flex-row">
          <Selector label="Hoofdcategorie" isOptional value={v.h} onChange={(x) => { zet('h', x || ''); zet('s', '') }} options={[{ value: '', label: 'Nog niet gekozen' }, ...b.cats.h.map((x) => ({ value: x, label: x }))]} />
          <Selector label="Subcategorie (activiteit)" isOptional value={v.s} onChange={(x) => zet('s', x || '')} options={[{ value: '', label: 'Geen' }, ...subs.map((x) => ({ value: x, label: x }))]} />
        </div>
        <TextInput label="Omschrijving" isOptional value={v.oms} placeholder="bv. drank cantus 10/12" onChange={(x) => zet('oms', x.slice(0, 200))} width="100%" />
      </Kaart>

      <div className="flex flex-wrap gap-2">
        <Knop onClick={indienen}>Indienen</Knop>
        <Knop soort="rand" onClick={() => klaar(null)}>Annuleren</Knop>
      </div>
    </div>
  )
}

// Inboeken als uitgave, in de pagina zelf (geen pop-up).
function Inboeken({ b: bon, klaar }) {
  const store = useStore()
  const b = store.boekhouding
  const [v, setV] = useState(() => ({ v: mooi(bon.totaal), datum: bon.datum || BK.vandaag(), oms: bon.oms || '', h: bon.h || b.cats.h[0] || '', s: bon.s || '', wie: bon.pay === 'adv' ? 'adv' : 'club', advn: bon.adv || '', m: 'cash' }))
  const [fout, setFout] = useState('')
  const zet = (k, x) => setV((o) => ({ ...o, [k]: x }))
  const ok = () => {
    const a = leesBedrag(v.v)
    if (!(a > 0)) return setFout('Vul een bedrag in')
    const lid = b.leden.find((m) => BK.sleutel(m.naam) === BK.sleutel(v.advn))
    if (v.wie === 'adv' && !lid) return setFout(v.advn ? 'Die naam staat niet in de ledenlijst. Kies een naam uit de lijst.' : 'Vul in wie het voorschoot')
    const t = store.bonInboeken(bon.id, { v: a, datum: v.datum, oms: v.oms.trim(), h: v.h, s: v.s, methode: v.wie === 'adv' ? 'voorschot' : v.m, adv: v.wie === 'adv' ? lid.naam : '' })
    klaar(t)
  }
  return (
    <div className="flex flex-col gap-3 border-t border-line pt-3">
      {bon.pay === 'open' && <p className="m-0 text-klein text-muted">Ingediend als nog te betalen: de club betaalt.</p>}
      {!bon.pay && <p className="m-0 text-klein text-fout">Nog niet gekozen bij het indienen. Kies hier wie betaalde.</p>}
      <div className="flex flex-col gap-3 sm:flex-row">
        <TextInput label="Bedrag" inputMode="decimal" value={v.v} width="100%" onChange={(x) => zet('v', x.replace(/[^\d.,]/g, '').slice(0, 9))} />
        <DateInput label="Datum" width="100%" value={v.datum} onChange={(x) => zet('datum', x || BK.vandaag())} />
      </div>
      <TextInput label="Omschrijving" value={v.oms} width="100%" onChange={(x) => zet('oms', x.slice(0, 120))} />
      <div className="flex flex-col gap-3 sm:flex-row">
        <Selector label="Hoofdcategorie" value={v.h || undefined} onChange={(x) => { zet('h', x || ''); zet('s', '') }} options={b.cats.h.map((x) => ({ value: x, label: x }))} />
        <Selector label="Subcategorie" isOptional value={v.s} onChange={(x) => zet('s', x || '')} options={[{ value: '', label: 'Geen' }, ...BK.subsVoor(b.cats, v.h).map((x) => ({ value: x, label: x }))]} />
      </div>
      <Keuzeknoppen titel="Wie betaalde?" value={v.wie} zet={(k) => zet('wie', k)} keuzes={['club', 'adv']} label={(k) => (k === 'club' ? 'De club' : 'Iemand schoot voor')} />
      {v.wie === 'club'
        ? <Keuzeknoppen titel="Betaald via" value={v.m} zet={(k) => zet('m', k)} keuzes={['cash', 'overschrijving', 'payconiq']} label={(k) => ({ cash: 'Cash uit de kas', overschrijving: 'Overschrijving van de clubrekening', payconiq: 'Payconiq' })[k]} />
        : <NaamZoeker label="Wie schoot het voor?" value={v.advn} zet={(x) => zet('advn', x)} leden={b.leden} />}
      {fout && <p className="m-0 text-klein text-fout">{fout}</p>}
      <div className="flex flex-wrap gap-2"><Knop onClick={ok}>Inboeken</Knop><Knop soort="rand" onClick={() => klaar(null)}>Annuleren</Knop></div>
    </div>
  )
}

function statusTekst(b, B) {
  const x = b.txid && B.find((t) => t.id === b.txid)
  if (b.status === 'Afgewezen') return 'Afgewezen'
  if (b.status === 'Nieuw') return BK.bonTeBetalen(b) ? 'Te betalen' : 'Te verwerken'
  if (x && x.weg) return 'Boeking geannuleerd'
  return b.paid ? 'Betaald' : b.pay === 'adv' ? 'Ingeboekt, nog terug te betalen' : 'Ingeboekt'
}
const betaalTekst = (b) => (b.pay === 'club' ? 'betaald met clubgeld' : b.pay === 'adv' ? `voorgeschoten door ${b.adv || '?'}` : b.pay === 'open' ? 'nog te betalen' : 'nog niet gekozen wie betaalde')

function BonRij({ b, acties, setNet }) {
  const store = useStore()
  const B = store.boekhouding.boekingen
  const [foto, setFoto] = useState(null)
  const [inboek, setInboek] = useState(false)
  const bekijk = async () => {
    if (foto) return setFoto(null)
    if (store.modus !== 'echt') return setFoto('leeg')
    setFoto('laden')
    try { setFoto((await BK.leesBonFoto(store.kopie.gid, b.id)) || 'leeg') } catch { setFoto('fout') }
  }
  const afwijzen = () => {
    const oud = store.bonAfwijzen(b.id)
    setNet({ tekst: `Bonnetje van ${b.winkel} afgewezen. Het blijft bewaard met status Afgewezen.`, terug: () => store.bonStatus(b.id, oud || 'Nieuw') })
  }
  const sub = [datumNL(b.datum), b.soort !== 'f' && b.wie ? `ingediend door ${b.wie}` : '', b.soort !== 'f' ? betaalTekst(b) : '', b.s || b.h, b.oms].filter(Boolean).join(', ')
  return (
    <div className="flex flex-col gap-2 border-b border-line py-3 last:border-b-0">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5"><b className="text-basis font-semibold">{b.winkel || 'Zonder winkel'}</b>{b.soort === 'f' && <Label>Factuur{b.inv ? ' ' + b.inv : ''}</Label>}<Label>{statusTekst(b, B)}</Label></div>
          <p className="m-0 text-klein text-muted">{sub}</p>
        </div>
        <span className="tabular-nums text-basis font-semibold">{euro(b.totaal)}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        <Knop soort="rand" onClick={bekijk}>{foto ? 'Foto verbergen' : 'Bekijken'}</Knop>
        {acties && b.soort !== 'f' && !inboek && <Knop soort={b.pay === 'open' ? 'hoofd' : 'rand'} onClick={() => setInboek(true)}>{b.pay === 'open' ? 'Betaald: inboeken' : 'Inboeken'}</Knop>}
        {acties && <Knop soort="rand" onClick={afwijzen}>Afwijzen</Knop>}
      </div>
      {foto === 'laden' && <p className="m-0 text-klein text-muted">Foto laden…</p>}
      {foto === 'leeg' && <p className="m-0 text-klein text-muted">Er is geen foto bewaard bij dit bonnetje.</p>}
      {foto === 'fout' && <p className="m-0 text-klein text-fout">De foto kon niet geladen worden.</p>}
      {foto && foto.startsWith('data:image') && <img src={foto} alt={`Bonnetje van ${b.winkel}`} className="max-h-120 w-full rounded-xl border border-line object-contain" />}
      {inboek && <Inboeken b={b} klaar={(t) => {
        setInboek(false)
        if (t) setNet({ tekst: `Ingeboekt als uitgave: ${euro(-t.v)}.`, terug: () => { store.annuleer([t.id]); store.bonStatus(b.id, 'Nieuw') } })
      }} />}
    </div>
  )
}

export default function Bonnetjes() {
  const store = useStore()
  const b = store.boekhouding
  const Q = isQ(store)
  const [start, setStart] = useState(null)
  const [fout, setFout] = useState('')
  const [tab, setTab] = useState('todo')
  const [net, setNet] = useNet()

  const kies = async (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    if (/pdf/i.test(f.type) || /\.pdf$/i.test(f.name || '')) return setFout(Q ? 'Een factuur als PDF toevoegen komt nog. Neem voorlopig een foto van de factuur.' : 'Een PDF voegt de Quaestor toe. Neem een foto van het papier of geef het aan de Quaestor.')
    setFout('')
    try { const img = await laadBeeld(f); setStart({ img, foto: verklein(img) }) } catch (x) { setFout(x.message) }
  }

  if (!b) return <p className="m-0 text-basis text-muted">De boekhouding is nog niet ingelezen.</p>
  if (start) return <BonForm start={start} klaar={(nb, tekst) => { setStart(null); window.scrollTo(0, 0); if (nb) setNet({ tekst }) }} />

  const L = b.bonnetjes || [], B = b.boekingen
  const srt = (x) => x.slice().sort((p, q) => (q.ts || 0) - (p.ts || 0))
  const teDoen = BK.bonTeDoen(L, B)
  const betalen = teDoen.filter(BK.bonTeBetalen).sort((p, q) => (p.due || '9999').localeCompare(q.due || '9999') || p.ts - q.ts)
  const verwerken = srt(teDoen.filter((x) => !BK.bonTeBetalen(x)))
  const terug = BK.voorschottenPerPersoon(B)
  const klaarL = srt(L.filter((x) => !teDoen.includes(x))).slice(0, 60)
  const mijn = srt(L.filter((x) => BK.sleutel(x.wie) === BK.sleutel(store.ik)))
  const mijnTerug = BK.voorschottenOpen(B).filter((t) => BK.sleutel(t.adv) === BK.sleutel(store.ik)).reduce((a, t) => a + BK.rond(-t.v + (t.betaald || 0)), 0)
  const mijnWacht = mijn.filter((x) => x.pay === 'adv' && x.status === 'Nieuw').reduce((a, x) => a + (+x.totaal || 0), 0)

  return (
    <div className="flex flex-col gap-4">
      <Melding net={net} terug={setNet} />
      <Kaart className="flex flex-col gap-3 p-4">
        <KopTussen>Bonnetje of factuur indienen</KopTussen>
        <p className="m-0 text-basis text-tekst2">Een kasticket of een factuur. De app leest winkel, datum en totaal en vraagt daarna of het al betaald is.</p>
        <div className="flex flex-wrap gap-2">
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-veld bg-club px-4 text-basis font-semibold text-op-club">
            Foto nemen<input type="file" accept="image/*" capture="environment" className="sr-only" onChange={kies} />
          </label>
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-veld border border-veld px-4 text-basis font-semibold text-ink">
            Uit galerij<input type="file" accept="image/*" className="sr-only" onChange={kies} />
          </label>
        </div>
        {fout && <p className="m-0 text-klein text-fout">{fout}</p>}
      </Kaart>

      {Q ? (<>
        <TabList value={tab} onChange={setTab}>
          <Tab value="todo" label={`Te verwerken (${verwerken.length})`} />
          <Tab value="betalen" label={`Te betalen (${betalen.length})`} />
          <Tab value="terug" label={`Terug te betalen (${terug.length})`} />
          <Tab value="klaar" label="Verwerkt" />
        </TabList>
        {tab === 'todo' && (
          <Kaart className="px-4">
            <p className="m-0 pt-3 text-klein text-muted">Ingediende bonnetjes: kijk ze na en boek ze in.</p>
            {verwerken.filter((x) => !x.pay).length > 0 && <p className="m-0 text-klein text-fout">Bij {verwerken.filter((x) => !x.pay).length} bonnetje(s) is nog niet gekozen wie betaalde. Dat kies je bij Inboeken.</p>}
            {verwerken.length ? verwerken.map((x) => <BonRij key={x.id} b={x} acties setNet={setNet} />) : <p className="m-0 py-3 text-basis text-muted">Niets te verwerken.</p>}
          </Kaart>
        )}
        {tab === 'betalen' && (
          <Kaart className="px-4">
            <p className="m-0 pt-3 text-klein text-muted">Facturen en overschrijvingen die de club nog moet betalen{betalen.length ? `, samen ${euro(betalen.reduce((a, x) => a + (+x.totaal || 0), 0))}. De eerst vervallende staat bovenaan` : ''}.</p>
            {betalen.length ? betalen.map((x) => <BonRij key={x.id} b={x} acties setNet={setNet} />) : <p className="m-0 py-3 text-basis text-muted">Niets te betalen.</p>}
          </Kaart>
        )}
        {tab === 'terug' && (
          <Kaart className="px-4">
            <p className="m-0 pt-3 text-klein text-muted">Per persoon: alle voorschotten samen.</p>
            {terug.length ? terug.map((o) => (
              <div key={o.naam} className="flex items-center gap-3 border-b border-line py-3 last:border-b-0">
                <div className="min-w-0 flex-1"><b className="text-basis font-semibold">{o.naam}</b><p className="m-0 text-klein text-muted">{o.L.length === 1 ? '1 voorschot' : `${o.L.length} voorschotten`}</p></div>
                <span className="tabular-nums text-basis font-semibold">{euro(o.X)}</span>
              </div>
            )) : <p className="m-0 py-3 text-basis text-muted">Niemand moet nog iets terugkrijgen.</p>}
            <p className="m-0 pb-3 text-klein text-muted">Terugbetalen (met verrekenen van schulden) volgt nog. Tot dan doe je dat in de huidige app.</p>
          </Kaart>
        )}
        {tab === 'klaar' && (
          <Kaart className="px-4">{klaarL.length ? klaarL.map((x) => <BonRij key={x.id} b={x} setNet={setNet} />) : <p className="m-0 py-3 text-basis text-muted">Nog niets verwerkt.</p>}</Kaart>
        )}
      </>) : (<>
        {(mijnTerug > 0.005 || mijnWacht > 0.005) && (
          <Vlak toon="goed">
            <b>Terug te krijgen</b>
            {mijnTerug > 0.005 && <span>Ingeboekt, nog terug te betalen door de Quaestor: {euro(mijnTerug)}</span>}
            {mijnWacht > 0.005 && <span>Ingediend, nog niet verwerkt: {euro(mijnWacht)}</span>}
          </Vlak>
        )}
        <KopTussen>Wat ik indiende</KopTussen>
        <Kaart className="px-4">{mijn.length ? mijn.map((x) => <BonRij key={x.id} b={x} setNet={setNet} />) : <p className="m-0 py-3 text-basis text-muted">Je hebt nog niets ingediend.</p>}</Kaart>
      </>)}
    </div>
  )
}
