import { NavLink, Link } from 'react-router-dom'
import { Home, CalendarDays, CheckSquare, Star, Menu, Search, Bell } from 'lucide-react'
import { useStore } from '../data/store.jsx'
import { useNieuweVersie, versieNaam } from '../data/versie.js'

export const MENU = [
  { naar: '/', label: 'Start', icoon: Home },
  { naar: '/kalender', label: 'Kalender', icoon: CalendarDays },
  { naar: '/taken', label: 'Taken', icoon: CheckSquare },
  { naar: '/functie', label: 'Functie', icoon: Star },
  { naar: '/meer', label: 'Meer', icoon: Menu },
]

function Melding() {
  const { echt, status, aanmelden, kopieNodig, bewaren, mappenNodig } = useStore()
  const nieuw = useNieuweVersie()
  const basis = 'flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-5 py-2 text-center text-[13px]'
  if (nieuw && !bewaren) return (
    <div className={`${basis} bg-blue-50 text-blue-900`} role="status">
      <span>Er staat een nieuwere versie van de app online ({versieNaam(nieuw)}).</span>
      <button onClick={() => window.location.reload()} className="inline-flex min-h-9 items-center font-semibold underline underline-offset-2">Nieuwste versie laden</button>
    </div>
  )
  if (status.bezig) return <div className={`${basis} bg-zinc-100 text-zinc-700`} role="status">{status.tekst || 'Even geduld…'}</div>
  if (status.fout) return (
    <div className={`${basis} bg-red-50 text-red-900`} role="alert">
      <span>{status.fout}</span>
      <button onClick={aanmelden} className="inline-flex min-h-9 items-center font-semibold underline underline-offset-2">Opnieuw aanmelden</button>
    </div>
  )
  if (bewaren) return <div className={`${basis} bg-zinc-100 text-zinc-700`} role="status">Bewaren in je testkopie…</div>
  if (mappenNodig) return (
    <div className={`${basis} bg-amber-50 text-amber-900`}>
      <span>Nog één stap voor je testkopie: duid de mappen aan.</span>
      <Link to="/meer" className="inline-flex min-h-9 items-center font-semibold text-amber-900 underline underline-offset-2">Naar de stap</Link>
    </div>
  )
  if (kopieNodig) return (
    <div className={`${basis} bg-amber-50 text-amber-900`}>
      <span>Aangemeld. Maak nog een testkopie van je club om verder te gaan.</span>
      <Link to="/meer" className="inline-flex min-h-9 items-center font-semibold text-amber-900 underline underline-offset-2">Testkopie maken</Link>
    </div>
  )
  if (echt) return <div className={`${basis} bg-amber-50 text-amber-900`}>Nieuwe versie in opbouw. Je werkt met een testkopie in je eigen Drive; de echte gegevens blijven onaangeroerd.</div>
  return (
    <div className={`${basis} bg-amber-50 text-amber-900`}>
      <span>Je ziet voorbeeldgegevens.</span>
      <button onClick={aanmelden} className="inline-flex min-h-9 items-center font-semibold underline underline-offset-2">Aanmelden met Google</button>
    </div>
  )
}

function Kop() {
  const { club } = useStore()
  return (
    <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-white px-5 py-3">
      <span className="flex size-9 items-center justify-center rounded-[10px] bg-club text-sm font-bold text-white" aria-hidden="true">{club.kort}</span>
      <div className="min-w-0 flex-1">
        <div className="text-base font-semibold">{club.naam}</div>
        <div className="text-xs text-muted">Werkjaar {club.werkjaar}</div>
      </div>
      <Link to="/zoeken" aria-label="Zoeken" className="flex size-11 items-center justify-center rounded-[10px] border border-line text-ink">
        <Search size={18} aria-hidden="true" />
      </Link>
      <Link to="/taken" aria-label="Meldingen" className="flex size-11 items-center justify-center rounded-[10px] border border-line text-ink">
        <Bell size={18} aria-hidden="true" />
      </Link>
    </header>
  )
}

function OnderMenu() {
  return (
    <nav aria-label="Hoofdmenu" className="fixed inset-x-0 bottom-0 z-10 flex justify-around border-t border-line bg-white px-2 pt-2 pb-[max(env(safe-area-inset-bottom),12px)] lg:hidden">
      {MENU.map(({ naar, label, icoon: I }) => (
        <NavLink key={naar} to={naar} end={naar === '/'}
          className={({ isActive }) => `flex min-w-15 flex-col items-center gap-0.5 py-1 text-[11px] font-semibold no-underline ${isActive ? 'text-club' : 'text-muted'}`}>
          {({ isActive }) => (<>
            <span className={`flex h-7 w-10 items-center justify-center rounded-full ${isActive ? 'bg-club-soft' : ''}`}><I size={18} aria-hidden="true" /></span>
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
          className={({ isActive }) => `flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-medium no-underline ${isActive ? 'bg-club-soft text-club' : 'text-ink hover:bg-zinc-100'}`}>
          <I size={18} aria-hidden="true" />{label}
        </NavLink>
      ))}
    </nav>
  )
}

export default function Layout({ children }) {
  const { club } = useStore()
  const kleur = /^#[0-9a-f]{6}$/i.test(club?.kleur || '') ? { '--color-club': club.kleur } : undefined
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
