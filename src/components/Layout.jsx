import { NavLink, Link } from 'react-router-dom'
import { Icoon } from './Icoon.jsx'
import { useStore } from '../data/store.jsx'
import { useNieuweVersie, versieNaam } from '../data/versie.js'

export const MENU = [
  { naar: '/', label: 'Start', icoon: 'home' },
  { naar: '/kalender', label: 'Kalender', icoon: 'calendar-days' },
  { naar: '/taken', label: 'Taken', icoon: 'check-square' },
  { naar: '/functie', label: 'Functie', icoon: 'star' },
  { naar: '/meer', label: 'Meer', icoon: 'menu' },
]

function Melding() {
  const { echt, status, aanmelden, kopieNodig, bewaren, mappenNodig } = useStore()
  const nieuw = useNieuweVersie()
  const basis = 'flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-5 py-2 text-center text-klein'
  if (nieuw && !bewaren) return (
    <div className={`${basis} bg-melding-zacht text-melding`} role="status">
      <span>Er staat een nieuwere versie van de app online ({versieNaam(nieuw)}).</span>
      <button onClick={() => window.location.reload()} className="inline-flex min-h-9 items-center font-semibold underline underline-offset-2">Nieuwste versie laden</button>
    </div>
  )
  if (status.bezig) return <div className={`${basis} bg-vlak2 text-tekst2`} role="status">{status.tekst || 'Even geduld…'}</div>
  if (status.fout) return (
    <div className={`${basis} bg-fout-zacht text-fout-sterk`} role="alert">
      <span>{status.fout}</span>
      <button onClick={aanmelden} className="inline-flex min-h-9 items-center font-semibold underline underline-offset-2">Opnieuw aanmelden</button>
    </div>
  )
  if (bewaren) return <div className={`${basis} bg-vlak2 text-tekst2`} role="status">Bewaren in je testkopie…</div>
  if (mappenNodig) return (
    <div className={`${basis} bg-let-zacht text-let`}>
      <span>Nog één stap voor je testkopie: duid de mappen aan.</span>
      <Link to="/meer" className="inline-flex min-h-9 items-center font-semibold text-let underline underline-offset-2">Naar de stap</Link>
    </div>
  )
  if (kopieNodig) return (
    <div className={`${basis} bg-let-zacht text-let`}>
      <span>Aangemeld. Maak nog een testkopie van je club om verder te gaan.</span>
      <Link to="/meer" className="inline-flex min-h-9 items-center font-semibold text-let underline underline-offset-2">Testkopie maken</Link>
    </div>
  )
  if (echt) return <div className={`${basis} bg-let-zacht text-let`}>Nieuwe versie in opbouw. Je werkt met een testkopie in je eigen Drive; de echte gegevens blijven onaangeroerd.</div>
  return (
    <div className={`${basis} bg-let-zacht text-let`}>
      <span>Je ziet voorbeeldgegevens.</span>
      <button onClick={aanmelden} className="inline-flex min-h-9 items-center font-semibold underline underline-offset-2">Aanmelden met Google</button>
    </div>
  )
}

function Kop() {
  const { club } = useStore()
  return (
    <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-vlak px-5 py-3">
      <span className="flex size-9 items-center justify-center rounded-veld bg-club text-sm font-bold text-op-club" aria-hidden="true">{club.kort}</span>
      <div className="min-w-0 flex-1">
        <div className="text-base font-semibold">{club.naam}</div>
        <div className="text-xs text-muted">Werkjaar {club.werkjaar}</div>
      </div>
      <Link to="/zoeken" aria-label="Zoeken" className="flex size-11 items-center justify-center rounded-veld border border-line text-ink">
        <Icoon naam="search" size={18} aria-hidden="true" />
      </Link>
      <Link to="/taken" aria-label="Meldingen" className="flex size-11 items-center justify-center rounded-veld border border-line text-ink">
        <Icoon naam="bell" size={18} aria-hidden="true" />
      </Link>
    </header>
  )
}

function OnderMenu() {
  return (
    <nav aria-label="Hoofdmenu" className="fixed inset-x-0 bottom-0 z-10 flex justify-around border-t border-line bg-vlak px-2 pt-2 pb-[max(env(safe-area-inset-bottom),12px)] lg:hidden">
      {MENU.map(({ naar, label, icoon: I }) => (
        <NavLink key={naar} to={naar} end={naar === '/'}
          className={({ isActive }) => `flex min-w-15 flex-col items-center gap-0.5 py-1 text-mini font-semibold no-underline ${isActive ? 'text-club' : 'text-muted'}`}>
          {({ isActive }) => (<>
            <span className={`flex h-7 w-10 items-center justify-center rounded-full ${isActive ? 'bg-club-soft' : ''}`}><Icoon naam={I} size={18} /></span>
            {label}
          </>)}
        </NavLink>
      ))}
    </nav>
  )
}

function ZijMenu() {
  return (
    <nav aria-label="Hoofdmenu" className="hidden w-56 shrink-0 flex-col gap-1 p-4 lg:flex">
      {MENU.map(({ naar, label, icoon: I }) => (
        <NavLink key={naar} to={naar} end={naar === '/'}
          className={({ isActive }) => `flex min-h-11 items-center gap-3 rounded-xl px-3 text-basis font-medium no-underline ${isActive ? 'bg-club-soft text-club' : 'text-ink hover:bg-vlak2'}`}>
          <Icoon naam={I} size={18} />{label}
        </NavLink>
      ))}
    </nav>
  )
}

export default function Layout({ children }) {
  const { club } = useStore()
  const kleur = /^#[0-9a-f]{6}$/i.test(club?.kleur || '') ? { '--color-accent': club.kleur } : undefined
  return (
    <div className="min-h-full" style={kleur}>
      <Melding />
      <Kop />
      <div className="mx-auto flex max-w-5xl">
        <ZijMenu />
        <main className="min-w-0 flex-1 px-5 pt-4 pb-28 lg:pb-10">{children}</main>
      </div>
      <OnderMenu />
    </div>
  )
}
