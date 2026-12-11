import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Icoon } from './Icoon.jsx'
import { vandaag } from '../data/datum.js'

// Kleine maandkalender (zoals op het startscherm van de huidige app): een bolletje op dagen met een activiteit.
const MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december']
const DAGEN = ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo']
const iso = (j, m, d) => `${j}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`

export default function Maand({ activiteiten }) {
  const nu = vandaag()
  const [ym, setYm] = useState([+nu.slice(0, 4), +nu.slice(5, 7) - 1])
  const [j, m] = ym
  const eerste = (new Date(Date.UTC(j, m, 1)).getUTCDay() + 6) % 7
  const aantal = new Date(Date.UTC(j, m + 1, 0)).getUTCDate()
  const opDag = (d) => activiteiten.filter((a) => a.datum <= d && (a.tot || a.datum) >= d)
  const verschuif = (n) => setYm(([a, b]) => { const x = b + n; return [a + Math.floor(x / 12), ((x % 12) + 12) % 12] })
  const vakjes = [...Array(eerste).fill(null), ...Array.from({ length: aantal }, (_, i) => i + 1)]

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <button onClick={() => verschuif(-1)} aria-label="Vorige maand" className="flex size-9 items-center justify-center rounded-lg text-ink hover:bg-zacht"><Icoon naam="chevron-left" size={18} /></button>
        <span className="text-basis font-semibold">{MAANDEN[m]} {j}</span>
        <button onClick={() => verschuif(1)} aria-label="Volgende maand" className="flex size-9 items-center justify-center rounded-lg text-ink hover:bg-zacht"><Icoon naam="chevron-right" size={18} /></button>
      </div>
      <div className="grid grid-cols-7 gap-y-1 text-center">
        {DAGEN.map((d) => <span key={d} className="text-mini font-semibold text-muted">{d}</span>)}
        {vakjes.map((d, i) => {
          if (!d) return <span key={'x' + i} />
          const dag = iso(j, m, d), A = opDag(dag)
          const vak = `mx-auto flex size-9 flex-col items-center justify-center rounded-full text-klein ${dag === nu ? 'bg-club font-semibold text-op-club' : dag < nu ? 'text-muted' : 'text-ink'}`
          const stip = A.length > 0 && <span className={`size-1.5 rounded-full ${dag === nu ? 'bg-op-club' : 'bg-club'}`} aria-hidden="true" />
          return A.length
            ? <Link key={dag} to={`/kalender/${A[0].id}`} aria-label={`${d} ${MAANDEN[m]}: ${A.map((a) => a.titel).join(', ')}`} className={`${vak} no-underline hover:bg-club-soft`}>{d}{stip}</Link>
            : <span key={dag} className={vak}>{d}</span>
        })}
      </div>
    </div>
  )
}
