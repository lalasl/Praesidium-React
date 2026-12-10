import { Link } from 'react-router-dom'
import { Icoon } from './Icoon.jsx'

// Bouwstenen die overal hetzelfde ogen. Pas je hier iets aan, dan verandert het in de hele app.

export function Kaart({ className = '', children, ...p }) {
  return (
    <section className={`rounded-2xl border border-line bg-vlak ${className}`} {...p}>
      {children}
    </section>
  )
}

const TOON = {
  neutraal: 'bg-vlak2 text-tekst2',
  waarschuwing: 'bg-let-label text-let',
  fout: 'bg-fout-label text-fout',
  goed: 'bg-goed-label text-goed-sterk',
  donker: 'bg-ink text-op-club',
}
export function Label({ toon = 'neutraal', children }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${TOON[toon]}`}>
      {children}
    </span>
  )
}

export function Knop({ soort = 'hoofd', className = '', ...p }) {
  const s = {
    hoofd: 'bg-club text-op-club hover:opacity-90',
    rand: 'border border-line bg-vlak text-ink hover:bg-zacht',
    link: 'text-club underline underline-offset-2 px-0',
  }[soort]
  return <button className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-basis font-semibold ${s} ${className}`} {...p} />
}

export function Titel({ children, sub }) {
  return (
    <div>
      <h1 className="m-0 text-2xl font-semibold tracking-tight">{children}</h1>
      {sub && <p className="m-0 mt-1 text-klein text-muted">{sub}</p>}
    </div>
  )
}

export function KopTussen({ children, rechts }) {
  return (
    <div className="flex items-baseline justify-between">
      <h2 className="m-0 text-base font-semibold">{children}</h2>
      {rechts}
    </div>
  )
}

// Terug-knop bovenaan een pagina (in plaats van een pop-up sluiten)
export function Terug({ naar, children }) {
  return (
    <Link to={naar} className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-basis font-medium text-ink no-underline">
      <Icoon naam="chevron-left" size={18} aria-hidden="true" />
      {children}
    </Link>
  )
}

// Rij in een lijst die naar een andere pagina gaat
export function LinkRij({ naar, icoon, titel, sub, rechts }) {
  return (
    <Link to={naar} className="flex min-h-14 items-center gap-3 border-b border-scheiding px-4 py-2.5 text-ink no-underline last:border-b-0 hover:bg-zacht">
      {icoon && (
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-vlak2">
          <Icoon naam={icoon} size={16} />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-basis font-medium">{titel}</span>
        {sub && <span className="block text-xs text-muted">{sub}</span>}
      </span>
      {rechts}
      <Icoon naam="chevron-right" size={16} className="text-zwak" aria-hidden="true" />
    </Link>
  )
}

export function Avatar({ naam, actief }) {
  return (
    <span className={`flex size-8 shrink-0 items-center justify-center rounded-full text-klein font-bold ${actief ? 'bg-club text-op-club' : 'bg-line text-tekst2'}`} aria-hidden="true">
      {naam[0]}
    </span>
  )
}
