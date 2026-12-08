import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'

// Bouwstenen die overal hetzelfde ogen. Pas je hier iets aan, dan verandert het in de hele app.

export function Kaart({ className = '', children, ...p }) {
  return (
    <section className={`rounded-2xl border border-line bg-white ${className}`} {...p}>
      {children}
    </section>
  )
}

const TOON = {
  neutraal: 'bg-zinc-100 text-zinc-700',
  waarschuwing: 'bg-amber-100 text-amber-900',
  fout: 'bg-red-100 text-red-800',
  goed: 'bg-green-100 text-green-800',
  donker: 'bg-ink text-white',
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
    hoofd: 'bg-club text-white hover:opacity-90',
    rand: 'border border-line bg-white text-ink hover:bg-zinc-50',
    link: 'text-club underline underline-offset-2 px-0',
  }[soort]
  return <button className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-[15px] font-semibold ${s} ${className}`} {...p} />
}

export function Titel({ children, sub }) {
  return (
    <div>
      <h1 className="m-0 text-2xl font-semibold tracking-tight">{children}</h1>
      {sub && <p className="m-0 mt-1 text-[13px] text-muted">{sub}</p>}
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
    <Link to={naar} className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-[15px] font-medium text-ink no-underline">
      <ChevronLeft size={18} aria-hidden="true" />
      {children}
    </Link>
  )
}

// Rij in een lijst die naar een andere pagina gaat
export function LinkRij({ naar, icoon: Icoon, titel, sub, rechts }) {
  return (
    <Link to={naar} className="flex min-h-14 items-center gap-3 border-b border-zinc-100 px-4 py-2.5 text-ink no-underline last:border-b-0 hover:bg-zinc-50">
      {Icoon && (
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-zinc-100">
          <Icoon size={16} aria-hidden="true" />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-medium">{titel}</span>
        {sub && <span className="block text-xs text-muted">{sub}</span>}
      </span>
      {rechts}
      <ChevronRight size={16} className="text-zinc-400" aria-hidden="true" />
    </Link>
  )
}

export function Avatar({ naam, actief }) {
  return (
    <span className={`flex size-8 shrink-0 items-center justify-center rounded-full text-[13px] font-bold ${actief ? 'bg-club text-white' : 'bg-zinc-200 text-zinc-700'}`} aria-hidden="true">
      {naam[0]}
    </span>
  )
}
