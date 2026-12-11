import { useEffect, useState } from 'react'
import { useStore } from '../data/store.jsx'
import * as BK from '../google/boekhouding.js'
import { Kaart, Knop, KopTussen } from '../components/ui.jsx'
import { euro, datumNL, useNet, Melding } from '../components/kas.jsx'
import { Icoon } from '../components/Icoon.jsx'

// Kassa tellen, zoals in de huidige app: per briefje en munt het aantal, vertrekkend van de vorige telling.
// De app vergelijkt met wat er volgens het kasboek (plus de cash in de app sinds de laatste regel) hoort te zijn.
const SLEUTEL = 'pr2:kassa'
const eurc = (c) => euro(c / 100)
const uur = (ts) => new Date(ts).toLocaleTimeString('nl-BE', { hour: '2-digit', minute: '2-digit' })
const leesKlad = () => { try { return JSON.parse(localStorage.getItem(SLEUTEL)) || null } catch { return null } }
const zetKlad = (v) => { try { localStorage.setItem(SLEUTEL, JSON.stringify(v)) } catch { /* privémodus */ } }

// Het kasboek wordt één keer per sessie gelezen (enkel lezen).
let boekenCache = null
export function useKasboek(store) {
  const [boeken, setBoeken] = useState(store.modus === 'echt' ? boekenCache : [{ t: 'Kasboek', rows: [{ datum: '2026-12-01', inn: 250, out: 0 }], open: 100 }])
  const [fout, setFout] = useState('')
  useEffect(() => {
    if (store.modus !== 'echt' || boekenCache) return
    let weg = false
    BK.leesKasEnBank(store.kopie.gid, store.boekhouding?.catTab).then((b) => { boekenCache = b; if (!weg) setBoeken(b) }).catch((e) => { if (!weg) setFout(e.message || 'Lezen lukte niet') })
    return () => { weg = true }
  }, [store.modus, store.kopie, store.boekhouding?.catTab])
  return [boeken, fout]
}

export default function Kassa() {
  const store = useStore()
  const b = store.boekhouding
  const L = b.tellingen || []
  const vorige = L.find((k) => BK.kTotaal(k.c) > 0)
  const [klad, setKlad] = useState(() => leesKlad() || { c: vorige ? { ...vorige.c } : {}, nul: false })
  const [net, setNet] = useNet()
  const [boeken, fout] = useKasboek(store)
  useEffect(() => { zetKlad(klad) }, [klad])
  const c = klad.c, tot = BK.kTotaal(c)
  const basis = !klad.nul && vorige ? vorige.c : {}
  const E = boeken ? BK.verwachtInKas(boeken, b.boekingen) : null

  const zet = (d, n) => setKlad((k) => { const x = { ...k.c }; const v = Math.max(0, Math.floor(+n || 0)); if (v) x[d] = v; else delete x[d]; return { ...k, c: x } })
  const opslaan = () => {
    if (!tot) return setNet({ tekst: 'Tel eerst iets.' })
    const k = store.bewaarTelling(c, E ? E.tot : null)
    setKlad({ c: { ...c }, nul: false })
    setNet({ tekst: `Telling opgeslagen: ${eurc(k.tot)}.` })
  }
  const opnieuw = () => {
    const oud = klad
    setKlad({ c: {}, nul: true })
    if (BK.kTotaal(oud.c) > 0) setNet({ tekst: 'Alles staat op nul.', terug: () => setKlad(oud) })
  }

  const vergelijk = () => {
    if (!E) return <p className="m-0 text-klein text-muted">{fout ? `Het kasboek kon niet gelezen worden (${fout}), dus de app kan niet vergelijken.` : boeken ? 'Geen kasboek gevonden in de boekhouding, dus de app kan niet vergelijken.' : 'Kasboek wordt gelezen…'}</p>
    const v = tot - E.tot
    return (<>
      <p className="m-0 text-klein text-muted">Kasboek: {eurc(E.kas)}{E.n ? ` + ${E.n} cashbetaling${E.n === 1 ? '' : 'en'} in de app die nog niet in het kasboek staa${E.n === 1 ? 't' : 'n'}: ${E.app < 0 ? '−' : ''}${eurc(Math.abs(E.app))}` : ''}</p>
      <p className="m-0 text-basis">Hoort er te zijn: <b>{eurc(E.tot)}</b>, {tot === 0 ? <span className="text-muted">nog niets geteld</span> : v === 0 ? <span className="font-semibold text-goed">klopt</span> : <span className="font-semibold text-fout">{v > 0 ? 'te veel' : 'te weinig'}: {eurc(Math.abs(v))}</span>}</p>
    </>)
  }

  return (
    <div className="flex flex-col gap-4">
      <Melding net={net} terug={setNet} />
      <Kaart className="flex flex-col gap-2 p-4">
        <p className="m-0 text-klein text-tekst2">{vorige && !klad.nul
          ? `Je vertrekt van je vorige telling van ${datumNL(vorige.datum)} ${uur(vorige.ts)} (${eurc(vorige.tot)}). Pas alleen aan wat veranderde, bv. + bij €10 als je er een briefje van 10 bij stak.`
          : 'Tel de munten en briefjes en vul per soort het aantal in. Een volgende keer vertrek je van deze telling en pas je alleen aan wat veranderde.'}</p>
        <div className="flex items-baseline justify-between border-t border-line pt-2"><span className="text-basis text-tekst2">Geteld</span><b className="tabular-nums text-2xl font-semibold">{eurc(tot)}</b></div>
        {vergelijk()}
      </Kaart>

      <Kaart className="flex flex-col p-2">
        {BK.KDEN.map((d) => {
          const n = +c[d] || 0, dif = n - (+basis[d] || 0)
          return (
            <div key={d} className="flex items-center gap-2 border-b border-line px-2 py-1.5 last:border-b-0">
              <span className={`w-14 shrink-0 rounded-md px-1.5 py-1 text-center text-klein font-semibold ${d >= 500 ? 'bg-club-soft text-club' : 'bg-vlak2 text-ink'}`}>{BK.kLabel(d)}</span>
              <button type="button" onClick={() => zet(d, n - 1)} aria-label={`Eén minder ${BK.kLabel(d)}`} className="flex size-10 items-center justify-center rounded-lg border border-line text-ink hover:bg-zacht"><Icoon naam="minus" size={16} /></button>
              <input type="number" inputMode="numeric" min="0" step="1" value={n || ''} placeholder="0" aria-label={`Aantal ${BK.kLabel(d)}`} onChange={(e) => zet(d, e.target.value)}
                className="h-10 w-16 rounded-lg border border-veld bg-vlak text-center text-basis tabular-nums text-ink" />
              <button type="button" onClick={() => zet(d, n + 1)} aria-label={`Eén meer ${BK.kLabel(d)}`} className="flex size-10 items-center justify-center rounded-lg border border-line text-ink hover:bg-zacht"><Icoon naam="plus" size={16} /></button>
              <span className="min-w-0 flex-1 text-right tabular-nums text-klein text-tekst2">{n ? eurc(d * n) : ''}</span>
              <span className={`w-9 text-right tabular-nums text-klein font-semibold ${dif > 0 ? 'text-goed' : 'text-fout'}`}>{vorige && !klad.nul && dif ? (dif > 0 ? '+' : '−') + Math.abs(dif) : ''}</span>
            </div>
          )
        })}
        <div className="flex flex-wrap gap-2 p-2 pt-3">
          <Knop onClick={opslaan}>Telling opslaan</Knop>
          <Knop soort="rand" onClick={opnieuw}>Helemaal opnieuw tellen (vanaf nul)</Knop>
        </div>
      </Kaart>

      <KopTussen>Vorige tellingen</KopTussen>
      <Kaart className="px-4">
        {L.length ? L.slice(0, 15).map((k) => {
          const v = k.exp == null ? null : k.tot - k.exp
          return (
            <div key={k.id} className="flex items-center gap-3 border-b border-line py-3 last:border-b-0">
              <div className="min-w-0 flex-1"><b className="tabular-nums text-basis font-semibold">{eurc(k.tot)}</b><p className="m-0 text-klein text-muted">{datumNL(k.datum)}, {uur(k.ts)}, {k.door}{k.exp != null ? `, verwacht ${eurc(k.exp)}` : ''}</p></div>
              <span className={`tabular-nums text-klein font-semibold ${v ? (v < 0 ? 'text-fout' : 'text-goed') : 'text-muted'}`}>{v == null ? '' : v === 0 ? 'klopt' : (v > 0 ? '+' : '−') + eurc(Math.abs(v))}</span>
            </div>
          )
        }) : <p className="m-0 py-3 text-basis text-muted">Nog geen tellingen opgeslagen.</p>}
      </Kaart>
    </div>
  )
}
