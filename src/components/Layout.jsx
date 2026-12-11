import { NavLink, Link } from 'react-router-dom'
import { Icoon } from './Icoon.jsx'
import { useStore } from '../data/store.jsx'
import { useNieuweVersie, versieNaam } from '../data/versie.js'
import { HoofdMenu } from './Menu.jsx'
import { mijnFuncties, mijnTaken, functieNaam, openTakenVan, FUNCTIE_ICOON, kopLabel } from '../data/menu.js'


function Melding() {
  const { echt, status, aanmelden, kopieNodig, bewaren, mappenNodig } = useStore()
  const nieuw = useNieuweVersie()
  const basis = 'print:hidden flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-5 py-2 text-center text-klein'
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
      <Link to="/instellingen" className="inline-flex min-h-9 items-center font-semibold text-let underline underline-offset-2">Naar de stap</Link>
    </div>
  )
  if (kopieNodig) return (
    <div className={`${basis} bg-let-zacht text-let`}>
      <span>Aangemeld. Maak nog een testkopie van je club om verder te gaan.</span>
      <Link to="/instellingen" className="inline-flex min-h-9 items-center font-semibold text-let underline underline-offset-2">Testkopie maken</Link>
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
  const store = useStore()
  const { club } = store
  return (
    <header className="sticky top-0 z-10 flex print:hidden items-center gap-3 border-b border-line bg-vlak px-5 py-3">
      <Link to="/" aria-label="Naar het startscherm" className="flex size-9 shrink-0 items-center justify-center rounded-veld bg-club text-sm font-bold text-op-club no-underline">{club.kort}</Link>
      <div className="min-w-0 flex-1">
        <Link to="/" className="block truncate text-base font-semibold text-ink no-underline">{club.naam}</Link>
        <div className="truncate text-xs text-muted">{kopLabel(store)}</div>
      </div>
      <Link to="/zoeken" aria-label="Zoeken" className="flex size-11 items-center justify-center rounded-veld border border-line text-ink">
        <Icoon naam="search" size={18} aria-hidden="true" />
      </Link>
    </header>
  )
}

// Menubalk op de gsm, zoals in de huidige app: Start, Kalender, jouw functie, Taken, Meer.
// Heb je meer dan één functie (of geen), dan heet de knop "Functies".
function OnderMenu() {
  const store = useStore()
  const M = mijnFuncties(store)
  const [n] = mijnTaken(store)
  const fn = M.length === 1
    ? { naar: `/functie/${M[0].k}`, label: functieNaam(M[0]), icoon: FUNCTIE_ICOON[M[0].k] || 'star', aantal: openTakenVan(store, M[0].k) }
    : { naar: '/functie', label: 'Functies', icoon: 'star' }
  const L = [
    { naar: '/', label: 'Start', icoon: 'home' },
    { naar: '/kalender', label: 'Kalender', icoon: 'calendar-days' },
    fn,
    { naar: '/taken', label: 'Taken', icoon: 'check-square', aantal: n },
    { naar: '/meer', label: 'Meer', icoon: 'menu' },
  ]
  return (
    <nav aria-label="Menubalk" className="fixed inset-x-0 bottom-0 z-10 flex justify-around print:hidden border-t border-line bg-vlak px-2 pt-2 pb-[max(env(safe-area-inset-bottom),12px)] lg:hidden">
      {L.map(({ naar, label, icoon: I, aantal }) => (
        <NavLink key={naar} to={naar} end={naar === '/'}
          className={({ isActive }) => `relative flex min-w-15 flex-col items-center gap-0.5 py-1 text-mini font-semibold no-underline ${isActive ? 'text-club' : 'text-muted'}`}>
          {({ isActive }) => (<>
            <span className={`flex h-7 w-10 items-center justify-center rounded-full ${isActive ? 'bg-club-soft' : ''}`}><Icoon naam={I} size={18} /></span>
            <span className="max-w-18 truncate">{label}</span>
            {aantal > 0 && <span className="absolute top-0 right-1 min-w-4.5 rounded-full bg-club px-1 text-center text-mini leading-4.5 text-op-club" aria-label={`${aantal} open`}>{aantal > 99 ? '99+' : aantal}</span>}
          </>)}
        </NavLink>
      ))}
    </nav>
  )
}

function ZijMenu() {
  return (
    <aside className="sticky top-16 hidden max-h-[calc(100dvh-4rem)] min-h-[calc(100dvh-4rem)] w-68 shrink-0 overflow-y-auto border-r border-line bg-vlak px-3 py-3 lg:block print:hidden">
      <HoofdMenu />
    </aside>
  )
}

export default function Layout({ children }) {
  const { club } = useStore()
  const kleur = /^#[0-9a-f]{6}$/i.test(club?.kleur || '') ? { '--color-accent': club.kleur } : undefined
  return (
    <div className="min-h-full" style={kleur}>
      <Melding />
      <Kop />
      <div className="flex items-start overflow-x-clip">
        <ZijMenu />
        <main className="min-w-0 flex-1 px-5 pt-4 pb-28 lg:pb-10"><div className="mx-auto max-w-3xl">{children}</div></main>
      </div>
      <OnderMenu />
    </div>
  )
}
