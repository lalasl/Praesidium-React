import { Link } from 'react-router-dom'
import { Icoon } from './Icoon.jsx'
import { Button } from '@astryxdesign/core/Button'
import { Badge } from '@astryxdesign/core/Badge'
import { Avatar as AxAvatar } from '@astryxdesign/core/Avatar'

// Bouwstenen die overal hetzelfde ogen. Pas je hier iets aan, dan verandert het in de hele app.

export function Kaart({ className = '', children, ...p }) {
  return (
    <section className={`rounded-2xl border border-line bg-vlak ${className}`} {...p}>
      {children}
    </section>
  )
}

// Labels en knoppen komen van Astryx (zelfde onderdelen overal, met toetsenbord- en schermlezer-ondersteuning).
const TOON = { neutraal: 'neutral', waarschuwing: 'warning', fout: 'error', goed: 'success' }
export function Label({ toon = 'neutraal', children }) {
  if (toon === 'donker') {
    return <span className="inline-flex items-center whitespace-nowrap rounded-full bg-ink px-2.5 py-1 text-xs font-semibold text-op-club">{children}</span>
  }
  return <Badge variant={TOON[toon] || 'neutral'} label={children} />
}

// soort: hoofd (hoofdactie), rand (gewone knop), link (rustige knop zonder rand), gevaar (verwijderen)
const SOORT = { hoofd: 'primary', rand: 'secondary', link: 'ghost', gevaar: 'destructive' }
export function Knop({ soort = 'hoofd', children, label, icoon, disabled, ...p }) {
  const tekst = label || (typeof children === 'string' ? children : '')
  return (
    <Button variant={SOORT[soort] || 'secondary'} label={tekst} isDisabled={!!disabled}
      icon={icoon ? <Icoon naam={icoon} /> : undefined} {...p}>{typeof children === 'string' ? undefined : children}</Button>
  )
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

export function Avatar({ naam }) {
  return <AxAvatar name={naam} size={32} tooltip={false} />
}
