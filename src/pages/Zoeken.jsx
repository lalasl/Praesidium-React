import { useState } from 'react'
import { Icoon } from '../components/Icoon.jsx'
import { useStore } from '../data/store.jsx'
import { Lijst, LinkRij } from '../components/ui.jsx'
import { kort } from '../data/datum.js'

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

// Zoeken is een gewone pagina met het veld bovenaan; het menu onderaan blijft staan.
export default function Zoeken() {
  const { activiteiten, taken, liederen, leden, boekhouding } = useStore()
  const bonnetjes = boekhouding?.bonnetjes || []
  const [q, setQ] = useState('')
  const z = norm(q.trim())
  const past = (...v) => z && v.some((x) => norm(String(x || '')).includes(z))
  const eur = (n) => new Intl.NumberFormat('nl-BE', { style: 'currency', currency: 'EUR' }).format(n)
  const actNaam = (id) => activiteiten.find((a) => a.id === id)?.titel

  const groepen = [
    { kop: 'Activiteiten', items: activiteiten.filter((a) => past(a.titel, a.plaats)).map((a) => ({ k: a.id, naar: `/kalender/${encodeURIComponent(a.id)}`, icoon: 'calendar-days', titel: a.titel, sub: [kort(a.datum), a.plaats].filter(Boolean).join(', ') })) },
    { kop: 'Taken', items: taken.filter((t) => past(t.titel, actNaam(t.activiteit), ...t.wie)).map((t) => ({ k: t.id, naar: `/taken/${t.id}`, icoon: 'check-square', titel: t.titel, sub: t.deadline ? `vóór ${kort(t.deadline)}` : "" })) },
    { kop: 'Leden', items: leden.filter((l) => past(l.naam, l.functie)).map((l) => ({ k: l.naam, naar: '/functie/praeses/pr', icoon: 'user', titel: l.naam, sub: l.functie })) },
    { kop: 'Liederen', items: liederen.filter((l) => past(l.titel)).map((l) => ({ k: l.id, naar: '/functie', icoon: 'music', titel: l.titel, sub: [l.pagina && `p. ${l.pagina}`, l.nieuw && `nieuwe codex ${l.nieuw}`].filter(Boolean).join(', ') })) },
    { kop: 'Boekhouding', items: bonnetjes.filter((b) => past(b.winkel, b.oms, b.s)).map((b) => ({ k: b.id, naar: '/functie/quaestor/bon', icoon: 'receipt', titel: `Bonnetje ${b.winkel}`, sub: [eur(b.totaal), b.s || b.h, b.status].filter(Boolean).join(', ') })) },
  ].filter((g) => g.items.length)

  return (
    <div className="flex flex-col gap-4">
      <label className="block">
        <span className="sr-only">Zoeken in de hele app</span>
        <input type="search" autoFocus value={q} onChange={(e) => setQ(e.target.value)}
          placeholder="Zoek activiteiten, taken, leden, liederen…"
          className="h-12 w-full rounded-xl border border-veld bg-vlak px-4 text-base" />
      </label>
      {!z && <p className="m-0 text-basis text-muted">Typ bijvoorbeeld „kerst” of een naam.</p>}
      {z && !groepen.length && <p className="m-0 text-basis text-muted">Niets gevonden voor „{q}”.</p>}
      {groepen.map((g) => (
        <section key={g.kop} className="flex flex-col gap-1.5">
          <h2 className="m-0 px-1 text-xs font-semibold text-muted">{g.kop}</h2>
          <Lijst>
            {g.items.map((it) => <LinkRij key={it.k} {...it} />)}
          </Lijst>
        </section>
      ))}
    </div>
  )
}
