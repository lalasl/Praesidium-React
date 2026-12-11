import { Link, useLocation } from 'react-router-dom'
import { Icoon } from './Icoon.jsx'
import { useStore } from '../data/store.jsx'
import { functieLijst, functieNaam, isMijnFunctie, delenVan, openTakenVan, mijnTaken, FUNCTIE_ICOON, DEEL_ICOON, stand } from '../data/menu.js'
import { kort } from '../data/datum.js'

// Het menu zoals in de huidige app: Start, Kalender, Taken, Ledenlijst; daaronder het praesidium met
// elke functie (de jouwe eerst, met haar onderdelen er ingesprongen onder); onderaan Instellingen en afmelden.
// Op de computer staat het links, op de gsm onder "Meer".

function Item({ naar, icoon, label, sub, aantal, laat, actief, in: ingesprongen }) {
  return (
    <Link to={naar} aria-current={actief ? 'page' : undefined}
      className={`flex items-center gap-3 rounded-xl px-3 no-underline ${ingesprongen ? 'min-h-8 py-1 pl-10 text-klein' : 'min-h-10 py-1.5 text-basis'} ${actief ? 'bg-club-soft text-club' : 'text-ink hover:bg-vlak2'}`}>
      {!ingesprongen && <Icoon naam={icoon} size={18} />}
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{label}</span>
        {sub && <span className={`block text-mini font-normal ${laat ? 'text-fout' : 'text-muted'}`}>{sub}</span>}
      </span>
      {aantal > 0 && <span className="min-w-5 rounded-full bg-club px-1.5 text-center text-mini font-semibold text-op-club" aria-label={`${aantal} open`}>{aantal > 99 ? '99+' : aantal}</span>}
    </Link>
  )
}

const Groep = ({ children }) => <div className="mt-3 mb-1 px-3 text-mini font-semibold text-muted">{children}</div>

export function HoofdMenu() {
  const store = useStore()
  const { pathname } = useLocation()
  const [n, laat] = mijnTaken(store)
  const nu = new Date().toISOString().slice(0, 10)
  const volgende = store.activiteiten.find((a) => (a.tot || a.datum) >= nu)
  const is = (p) => pathname === p || pathname.startsWith(p + '/')
  const mijnFunctie = functieLijst(store).some((f) => f.k === 'quaestor' && isMijnFunctie(f, store)) || store.boekhouding?.rol === 'Quaestor'

  return (
    <nav aria-label="Hoofdmenu" className="flex flex-col gap-0.5">
      <Item naar="/" icoon="home" label="Start" actief={pathname === '/'} />
      <Item naar="/kalender" icoon="calendar-days" label="Kalender" sub={volgende ? `${volgende.titel}, ${kort(volgende.datum)}` : ''} actief={is('/kalender')} />
      <Item naar="/taken" icoon="check-square" label="Taken" sub={laat ? `${laat} te laat` : ''} laat={laat > 0} aantal={n} actief={is('/taken')} />
      <Item naar="/ledenlijst" icoon="users" label="Ledenlijst" actief={is('/ledenlijst')} />

      <Groep>Praesidium</Groep>
      {functieLijst(store).map((f) => {
        const mijn = isMijnFunctie(f, store)
        const delen = mijn ? delenVan(f.k) : []
        return (
          <div key={f.k} className="flex flex-col gap-0.5">
            <Item naar={`/functie/${f.k}`} icoon={FUNCTIE_ICOON[f.k] || 'star'} label={functieNaam(f)}
              sub={mijn ? 'Jij' : f.wie || 'Nog niemand'} aantal={mijn ? openTakenVan(store, f.k) : 0}
              actief={pathname === `/functie/${f.k}`} />
            {delen.map(({ d, naam }) => (
              <Item key={d} in naar={`/functie/${f.k}/${d}`} label={naam} aantal={stand(store, f.k, d)[1]} actief={is(`/functie/${f.k}/${d}`)} />
            ))}
          </div>
        )
      })}

      {!mijnFunctie && (<>
        <Groep>Voor iedereen</Groep>
        <Item naar="/functie/quaestor/bon" icoon="file-text" label="Bonnetje indienen" sub="Met een foto" actief={is('/functie/quaestor/bon')} />
      </>)}

      <div className="mt-3 flex flex-col gap-0.5 border-t border-line pt-3">
        <Item naar="/instellingen" icoon="settings" label="Instellingen" sub={store.echt ? 'Account, testkopie, versie' : 'Aanmelden, versie'} actief={is('/instellingen')} />
        {store.echt
          ? <button onClick={store.afmelden} className="flex min-h-10 items-center gap-3 rounded-xl px-3 text-left text-basis font-medium text-ink hover:bg-vlak2"><Icoon naam="log-out" size={18} />Afmelden</button>
          : <button onClick={store.aanmelden} className="flex min-h-10 items-center gap-3 rounded-xl px-3 text-left text-basis font-medium text-ink hover:bg-vlak2"><Icoon naam="log-in" size={18} />Aanmelden met Google</button>}
      </div>
    </nav>
  )
}

// Tegels van een functie, in groepjes (zoals op de functiepagina en het startscherm van de huidige app).
export function Tegels({ k, groepen }) {
  const store = useStore()
  return groepen.map(([g, L]) => (
    <section key={g || 'delen'} className="flex flex-col gap-2">
      {g && <h2 className="m-0 text-basis font-semibold text-tekst2">{g}</h2>}
      <div className="grid grid-cols-2 gap-3">
        {L.map(({ d, naam }) => {
          const [tekst, aantal] = stand(store, k, d)
          return (
            <Link key={d} to={`/functie/${k}/${d}`}
              className="flex min-h-24 flex-col gap-1.5 rounded-2xl border border-line bg-vlak p-3.5 text-ink no-underline hover:bg-zacht">
              <span className={`flex size-8 items-center justify-center rounded-lg ${aantal ? 'bg-club text-op-club' : 'bg-club-soft text-club'}`}><Icoon naam={DEEL_ICOON[d] || 'star'} size={16} /></span>
              <span className="text-basis font-semibold leading-tight">{naam}</span>
              {tekst && <span className={`text-klein ${aantal ? 'font-semibold text-fout' : 'text-muted'}`}>{tekst}</span>}
            </Link>
          )
        })}
      </div>
    </section>
  ))
}

// "Wacht op jou": rijen met een teller, zoals in de huidige app.
export function WachtOpJou({ rijen, naarTaken }) {
  if (!rijen.length) return null
  return (
    <section className="flex flex-col gap-2">
      <h2 className="m-0 text-basis font-semibold text-tekst2">Wacht op jou</h2>
      <div className="overflow-hidden rounded-2xl border border-line bg-vlak">
        {rijen.map((r) => {
          const inhoud = (<>
            <span className="min-w-0 flex-1">{r.label}</span>
            <span className="rounded-full bg-fout px-2 text-mini font-semibold text-op-club">{r.n}</span>
            <Icoon naam="chevron-right" size={16} className="text-zwak" />
          </>)
          const stijl = 'flex min-h-12 w-full items-center gap-3 border-b border-line px-4 py-2.5 text-left text-basis text-ink no-underline last:border-b-0 hover:bg-zacht'
          return r.taken && naarTaken
            ? <button key={r.label} onClick={naarTaken} className={stijl}>{inhoud}</button>
            : <Link key={r.label} to={r.naar} className={stijl}>{inhoud}</Link>
        })}
      </div>
    </section>
  )
}
