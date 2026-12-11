import { useState } from 'react'
import { DateInput } from '@astryxdesign/core/DateInput'
import { useStore } from '../data/store.jsx'
import * as BK from '../google/boekhouding.js'
import { Kaart, Knop, KopTussen } from '../components/ui.jsx'
import { euro, datumNL, Cijfers, Cijfer } from '../components/kas.jsx'
import { useKasboek } from './Kassa.jsx'

// Financieel verslag (voor de AV), zoals in de huidige app: kerncijfers uit het kas- en bankboek
// (of, zonder boeken, uit de boekingen in de app), resultaat, per activiteit en categorie, schulden en aanwezigheid.
// Enkel lezen: het verslag schrijft niets.
const r2 = (v) => Math.round((v || 0) * 100) / 100
const GELD = ['cash', 'payconiq', 'overschrijving']
const ATT_SKIP = /^(werking|fondsenwerving|textiel)$/i
const isOv = (h) => /^overboek/i.test(h || '')

export function verslagData(b, boeken, van, tot) {
  const K = {}
  const kk = (h, s) => { const k = h + '\u0001' + s; return (K[k] = K[k] || { h, s, i: 0, u: 0, o: 0 }) }
  let inT = 0, outT = 0, oldIn = 0, per = null, books = null
  const B = b.boekingen
  if (boeken && boeken.length) {
    books = boeken.map((bk) => {
      const pre = bk.rows.filter((r) => r.datum < van), P = bk.rows.filter((r) => r.datum >= van && r.datum <= tot)
      const sm = (l, f) => r2(l.reduce((a, r) => a + f(r), 0)), N = P.filter((r) => !isOv(r.h))
      const o = { t: bk.t, saldo: bk.hasSaldo, begin: r2(bk.open + sm(pre, (r) => r.inn - r.out)), inn: sm(N, (r) => r.inn), out: sm(N, (r) => r.out), ovb: sm(P.filter((r) => isOv(r.h)), (r) => r.inn - r.out) }
      o.end = r2(o.begin + o.inn - o.out + o.ovb)
      N.forEach((r) => { const x = kk(r.h || '(zonder categorie)', r.s || ''); x.i += r.inn; x.u += r.out; if (r.h === BK.OUDE_H) oldIn += r.inn - r.out })
      return o
    })
    inT = r2(books.reduce((a, x) => a + x.inn, 0)); outT = r2(books.reduce((a, x) => a + x.out, 0))
  } else {
    const T = B.filter((t) => !t.weg && !t.storno && t.datum >= van && t.datum <= tot && GELD.includes(t.methode))
    const inc = T.filter((t) => !t.uitgave), out = T.filter((t) => t.uitgave)
    per = {}; GELD.forEach((m) => { per[m] = r2(inc.filter((t) => t.methode === m).reduce((a, t) => a + t.v, 0)) })
    inc.forEach((t) => { const x = kk(t.h || '(zonder categorie)', t.s || ''); x.i += t.v; if (t.h === BK.OUDE_H) oldIn += t.v })
    out.forEach((t) => { kk(t.h || '(zonder categorie)', t.s || '').u -= t.v })
    inT = r2(inc.reduce((a, t) => a + t.v, 0)); outT = r2(-out.reduce((a, t) => a + t.v, 0)) || 0
  }
  const OD = BK.openSchulden(B)
  const oud = (d) => (b.werkjaar && d.datum && d.datum < b.werkjaar) || d.h === BK.OUDE_H
  OD.forEach((d) => { kk(oud(d) ? BK.OUDE_H : d.h || '(zonder categorie)', oud(d) ? '' : d.s || '').o += BK.rest(d) })
  const hi = (h) => { const i = b.cats.h.indexOf(h); return i < 0 ? 900 : i }, si = (s) => { const i = b.cats.s.indexOf(s); return s ? (i < 0 ? 900 : i + 1) : 0 }
  const rows = Object.values(K).map((r) => ({ h: r.h, s: r.s, i: r2(r.i), u: r2(r.u), o: r2(r.o) })).filter((r) => Math.abs(r.i) + Math.abs(r.u) + Math.abs(r.o) > 0.004)
    .sort((x, y) => hi(x.h) - hi(y.h) || x.h.localeCompare(y.h) || si(x.s) - si(y.s) || x.s.localeCompare(y.s))
  const H = []
  rows.forEach((r) => { let g = H.find((x) => x.h === r.h); if (!g) { g = { h: r.h, i: 0, u: 0, o: 0, sub: [] }; H.push(g) } g.i = r2(g.i + r.i); g.u = r2(g.u + r.u); g.o = r2(g.o + r.o); g.sub.push(r) })
  // Aanwezigen: verschillende namen die voor die activiteit geboekt zijn of op de aanwezigheidslijst staan.
  const inP = (d) => d >= van && d <= tot
  const tel = (h, s) => {
    if (!h || h === BK.OUDE_H || isOv(h) || ATT_SKIP.test(h)) return 0
    const N = new Set()
    B.forEach((t) => { if (!t.weg && !t.storno && !t.uitgave && !t.ref && t.v > 0 && t.naam && t.h === h && (t.s || '') === s && inP(t.datum)) N.add(BK.sleutel(t.naam)) })
    ;(b.aanw || []).forEach((a) => { if (!a.weg && a.h === h && (a.s || '') === s && inP(a.datum)) a.p.forEach((p) => { if (!p.weg) N.add(BK.sleutel(p.n)) }) })
    return N.size
  }
  H.forEach((g) => {
    g.sub.forEach((x) => { x.n = tel(g.h, x.s); x.pp = x.n && x.u ? r2(x.u / x.n) : null })
    const ws = g.sub.filter((x) => x.s)
    g.n = ws.length ? g.sub.reduce((a, x) => a + x.n, 0) : tel(g.h, ''); g.pp = g.n && g.u ? r2(g.u / g.n) : null
  })
  const lid = (n) => b.leden.find((m) => BK.sleutel(m.naam) === BK.sleutel(n))
  const D = BK.schuldenPerLid(B).map((o) => ({ ...o, st: lid(o.naam)?.status || '' }))
  const dTot = r2(OD.reduce((a, d) => a + BK.rest(d), 0)), dOld = r2(OD.filter(oud).reduce((a, d) => a + BK.rest(d), 0))
  const A = (b.aanw || []).filter((a) => !a.weg && inP(a.datum)).sort((x, y) => x.datum.localeCompare(y.datum)).map((a) => { const P = BK.aanwezigen(a, B); return { a, n: P.length, open: P.filter((p) => p.st === 'open').length } })
  return { van, tot, bron: books ? 'boeken' : 'app', books, per, inT, outT, oldIn: r2(oldIn), H, D, dTot, dOld, A }
}

function csv(r, club) {
  const n = (v) => String(r2(v)).replace('.', ',')
  const L = [['Verslag ' + club, 'van ' + datumNL(r.van), 'tot ' + datumNL(r.tot), r.bron === 'boeken' ? 'bron: ' + r.books.map((x) => x.t).join(' en ') : 'bron: boekingen via de app'], []]
  if (r.books) { L.push(['Kerncijfers', ...r.books.map((x) => x.t)]); [['Saldo begin', 'begin'], ['Inkomsten', 'inn'], ['Uitgaven', 'out'], ['Overboekingen', 'ovb'], ['Saldo einde', 'end']].forEach(([l, k]) => L.push([l, ...r.books.map((x) => n(x[k]))])); L.push([]) }
  L.push(['Resultaat (inkomsten min uitgaven)', '', n(r.inT - r.outT)], ['waarvan oude schulden', '', n(r.oldIn)], ['Resultaat zonder oude schulden', '', n(r.inT - r.outT - r.oldIn)], [], ['Hoofdcategorie', 'Subcategorie', 'Inkomsten', 'Uitgaven', 'Resultaat', 'Nog te ontvangen', 'Aanwezig', 'Kostprijs per persoon (zonder winst)'])
  r.H.forEach((g) => { L.push([g.h, '', n(g.i), n(g.u), n(g.i - g.u), n(g.o), g.n || '', g.pp != null ? n(g.pp) : '']); g.sub.forEach((x) => { if (g.sub.length > 1 || x.s) L.push([g.h, x.s || 'overige', n(x.i), n(x.u), n(x.i - x.u), n(x.o), x.n || '', x.pp != null ? n(x.pp) : '']) }) })
  L.push(['Totaal', '', n(r.inT), n(r.outT), n(r.inT - r.outT), n(r.dTot)], [], ['Openstaande schulden'], ...r.D.map((o) => [o.naam, o.st, n(o.totaal)]))
  return L.map((x) => x.map((v) => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(';')).join('\r\n')
}

const Bedrag = ({ v, vet }) => <span className={`tabular-nums ${vet ? 'font-semibold' : ''} ${v < 0 ? 'text-fout' : ''}`}>{v ? euro(v) : '–'}</span>

export default function Verslag() {
  const store = useStore()
  const b = store.boekhouding
  const [boeken, fout] = useKasboek(store)
  const eerste = b.boekingen.reduce((a, t) => (t.datum && t.datum < a ? t.datum : a), BK.vandaag())
  const [van, setVan] = useState(b.werkjaar || eerste)
  const [tot, setTot] = useState(BK.vandaag())
  const r = verslagData(b, boeken, van, tot)
  const net = r2(r.inT - r.outT)
  const club = store.club?.naam || 'Club'
  const download = () => {
    const u = URL.createObjectURL(new Blob(['﻿' + csv(r, club)], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a'); a.href = u; a.download = `${club} verslag ${BK.vandaag()}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000)
  }
  const deel = () => navigator.share?.({ title: club + ' verslag', text: [`${club}: verslag ${datumNL(r.van)} tot ${datumNL(r.tot)}`, `Inkomsten ${euro(r.inT)}, uitgaven ${euro(r.outT)}, resultaat ${euro(net)}` + (r.oldIn ? ` (zonder oude schulden ${euro(net - r.oldIn)})` : ''), `Openstaande schulden ${euro(r.dTot)} (waarvan vorige werkjaren ${euro(r.dOld)})`, ...r.H.map((g) => `${g.h}: ${euro(g.i)} in, ${euro(g.u)} uit`)].join('\n') }).catch(() => {})
  const bron = r.bron === 'boeken' ? `Bron: ${r.books.map((x) => x.t).join(' en ')} uit de boekhouding, schulden en aanwezigheid uit de app.` : !boeken && !fout ? 'De boekhouding wordt gelezen…' : `Alleen wat via de app geboekt is: de app vond geen kas- of bankboek${fout ? ` (${fout})` : ''}.`

  return (
    <div className="flex flex-col gap-4">
      <Kaart className="flex flex-col gap-3 p-4 print:hidden">
        <div className="flex flex-col gap-3 sm:flex-row">
          <DateInput label="Van" width="100%" value={van} onChange={(x) => setVan(x || eerste)} />
          <DateInput label="Tot en met" width="100%" value={tot} onChange={(x) => setTot(x || BK.vandaag())} />
        </div>
        <div className="flex flex-wrap gap-2">
          <Knop onClick={() => window.print()}>PDF of afdrukken</Knop>
          <Knop soort="rand" onClick={download}>CSV downloaden</Knop>
          {typeof navigator !== 'undefined' && navigator.share && <Knop soort="rand" onClick={deel}>Samenvatting delen</Knop>}
        </div>
        <p className="m-0 text-klein text-muted">{bron}{b.werkjaar ? '' : ' Tip: stel het begin van het werkjaar in, dan start het verslag daar.'}</p>
      </Kaart>

      <div className="flex flex-col gap-1">
        <h2 className="m-0 text-xl font-semibold">{club}: financieel verslag</h2>
        <p className="m-0 text-klein text-muted">Periode {datumNL(r.van)} tot en met {datumNL(r.tot)}, gemaakt op {datumNL(BK.vandaag())}</p>
      </div>

      {r.books ? (
        <Kaart className="overflow-x-auto p-4">
          <KopTussen>Kerncijfers</KopTussen>
          <table className="mt-2 w-full border-collapse text-klein">
            <thead><tr className="text-left text-muted"><th className="py-1.5 font-semibold" />{r.books.map((x) => <th key={x.t} className="py-1.5 text-right font-semibold">{x.t}</th>)}{r.books.length > 1 && <th className="py-1.5 text-right font-semibold">Totaal</th>}</tr></thead>
            <tbody>{[['Saldo begin', 'begin', r.books.some((x) => x.saldo)], ['Inkomsten', 'inn', true], ['Uitgaven', 'out', true], ['Overboekingen', 'ovb', r.books.some((x) => Math.abs(x.ovb) > 0.004)], ['Saldo einde', 'end', r.books.some((x) => x.saldo)]].filter((x) => x[2]).map(([l, k]) => (
              <tr key={k} className={`border-t border-line ${k === 'end' ? 'font-semibold' : ''}`}><td className="py-1.5">{l}</td>{r.books.map((x) => <td key={x.t} className="py-1.5 text-right tabular-nums">{euro(x[k])}</td>)}{r.books.length > 1 && <td className="py-1.5 text-right tabular-nums">{euro(r.books.reduce((a, x) => a + x[k], 0))}</td>}</tr>
            ))}</tbody>
          </table>
        </Kaart>
      ) : (
        <Cijfers>
          <Cijfer label="Ontvangen" waarde={euro(r.inT)} />
          <Cijfer label="Uitgegeven" waarde={euro(r.outT)} />
          <Cijfer groot label="Netto" waarde={euro(net)} rood={net < 0} sub={`Cash ${euro(r.per.cash)}, Payconiq ${euro(r.per.payconiq)}, Overschrijving ${euro(r.per.overschrijving)}`} />
        </Cijfers>
      )}

      <Kaart className="px-4">
        <div className="flex justify-between gap-3 border-b border-line py-3 last:border-b-0"><span>Inkomsten min uitgaven</span><Bedrag v={net} vet /></div>
        {r.oldIn !== 0 && (<>
          <div className="flex justify-between gap-3 border-b border-line py-3"><span>waarvan betalingen van oude schulden</span><Bedrag v={r.oldIn} /></div>
          <div className="flex justify-between gap-3 py-3"><span><b>Resultaat van dit werkjaar</b> <span className="text-muted">zonder oude schulden</span></span><Bedrag v={r2(net - r.oldIn)} vet /></div>
        </>)}
      </Kaart>

      <KopTussen>Per activiteit en categorie</KopTussen>
      {r.H.length ? (
        <Kaart className="px-4">
          {r.H.map((g) => (
            <div key={g.h} className="border-b border-line py-3 last:border-b-0">
              <div className="flex justify-between gap-3"><b>{g.h}</b><Bedrag v={r2(g.i - g.u)} vet /></div>
              <p className="m-0 text-klein text-muted">in {g.i ? euro(g.i) : '–'}, uit {g.u ? euro(g.u) : '–'}{g.o ? `, nog te ontvangen ${euro(g.o)}` : ''}{g.n ? `, ${g.n} aanwezig` : ''}{g.pp != null ? `, kostprijs ${euro(g.pp)} per persoon` : ''}</p>
              {(g.sub.length > 1 || g.sub[0].s) && (
                <div className="mt-2 flex flex-col gap-1.5 border-l-2 border-line pl-3">{g.sub.map((x) => (
                  <div key={x.s || 'overige'}>
                    <div className="flex justify-between gap-3 text-klein"><span>{x.s || 'overige'}</span><Bedrag v={r2(x.i - x.u)} /></div>
                    <p className="m-0 text-mini text-muted">in {x.i ? euro(x.i) : '–'}, uit {x.u ? euro(x.u) : '–'}{x.o ? `, nog te ontvangen ${euro(x.o)}` : ''}{x.n ? `, ${x.n} aanwezig` : ''}{x.pp != null ? `, kostprijs ${euro(x.pp)} per persoon` : x.n ? ', nog geen kosten geboekt' : ''}</p>
                  </div>
                ))}</div>
              )}
            </div>
          ))}
          <div className="flex justify-between gap-3 py-3 font-semibold"><span>Totaal</span><Bedrag v={net} vet /></div>
        </Kaart>
      ) : <p className="m-0 text-basis text-muted">Nog niets geboekt in deze periode.</p>}

      <KopTussen>Openstaande schulden (vandaag)</KopTussen>
      <Cijfers><Cijfer label="Totaal open" waarde={euro(r.dTot)} /><Cijfer label="Uit vorige werkjaren" waarde={euro(r.dOld)} /></Cijfers>
      <Kaart className="px-4">
        <p className="m-0 pt-3 text-klein text-muted">{r.D.length} {r.D.length === 1 ? 'lid heeft' : 'leden hebben'} nog een schuld.</p>
        {r.D.map((o) => <div key={o.naam} className="flex justify-between gap-3 border-b border-line py-2 last:border-b-0"><span>{o.naam} <span className="text-klein text-muted">{o.st}</span></span><span className="tabular-nums">{euro(o.totaal)}</span></div>)}
      </Kaart>

      {r.A.length > 0 && (<>
        <KopTussen>Aanwezigheid</KopTussen>
        <Kaart className="px-4">{r.A.map((x) => (
          <div key={x.a.id} className="flex justify-between gap-3 border-b border-line py-2 last:border-b-0">
            <span><b>{BK.lijstNaam(x.a)}</b> <span className="text-klein text-muted">{datumNL(x.a.datum)}</span></span>
            <span className="text-klein">{x.n} aanwezig{x.open ? <span className="text-fout">, {x.open} niet geboekt</span> : ''}</span>
          </div>
        ))}</Kaart>
      </>)}
      <p className="m-0 text-klein text-muted">{bron}</p>
    </div>
  )
}
