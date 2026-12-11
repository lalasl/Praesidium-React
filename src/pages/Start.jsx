import { Link } from 'react-router-dom'
import { useStore, isKlaar, isVanMij } from '../data/store.jsx'
import { Kaart, Knop } from '../components/ui.jsx'
import TaakRij from '../components/TaakRij.jsx'
import { List } from '@astryxdesign/core/List'
import { ProgressBar } from '@astryxdesign/core/ProgressBar'
import { vandaag, relatief, dagNaam, dagNr, maandKort } from '../data/datum.js'
import { Tegels, WachtOpJou } from '../components/Menu.jsx'
import Maand from '../components/Maand.jsx'
import { mijnFuncties, functieNaam, groepen, wachtOpJou } from '../data/menu.js'

// Het startscherm, in dezelfde volgorde als de huidige app: volgende activiteit, jouw taken,
// kalender en daarna per functie die van jou is: wat op je wacht en de tegels.
const Kop = ({ children, rechts }) => (
  <div className="mt-2 flex items-baseline justify-between gap-3">
    <h2 className="m-0 text-basis font-semibold text-tekst2">{children}</h2>
    {rechts}
  </div>
)

function Volgende({ a, taken }) {
  const T = taken.filter((t) => t.activiteit === a.id)
  const klaar = T.filter(isKlaar).length
  const open = T.filter((t) => !isKlaar(t))
  const kort = (s) => (s.length > 40 ? s.slice(0, 38) + '…' : s)
  return (
    <Link to={`/kalender/${a.id}`} className="text-ink no-underline">
      <Kaart className="flex items-start gap-4 p-4 hover:bg-zacht">
        <span className="flex w-14 shrink-0 flex-col items-center border-r border-line pr-3">
          <span className="text-3xl font-semibold leading-none">{dagNr(a.datum)}</span>
          <span className="mt-1 text-klein text-muted">{dagNaam(a.datum)} {maandKort(a.datum)}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-groot font-semibold leading-snug">{a.titel}</span>
          <span className="block text-klein text-muted">{[a.uur, a.plaats, relatief(a.datum)].filter(Boolean).join(', ')}</span>
          {T.length ? (<>
            <span className="mt-2.5 block"><ProgressBar label="Taken klaar" isLabelHidden value={klaar} max={T.length} /></span>
            <span className="mt-1.5 block text-klein text-muted">
              {klaar} van {T.length} {T.length === 1 ? 'taak' : 'taken'} klaar{open.length ? `. Nog open: ${open.slice(0, 3).map((t) => kort(t.titel)).join(', ')}${open.length > 3 ? ', …' : ''}` : ''}
            </span>
          </>) : <span className="mt-2 block text-klein text-muted">Nog geen taken verdeeld. Tik om te verdelen wie wat doet.</span>}
        </span>
      </Kaart>
    </Link>
  )
}

export default function Start() {
  const store = useStore()
  const { ik, taken, activiteiten, net } = store
  const volgende = activiteiten.filter((a) => (a.tot || a.datum) >= vandaag())[0]
  const mijn = taken.filter((t) => isVanMij(t, ik) && (!isKlaar(t) || net.includes(t.id)))
    .sort((a, b) => (a.deadline || '9').localeCompare(b.deadline || '9'))

  return (
    <div className="flex flex-col gap-3">
      {volgende && (<><Kop>Volgende activiteit</Kop><Volgende a={volgende} taken={taken} /></>)}

      {mijn.length > 0 && (<>
        <Kop>Jouw taken</Kop>
        <Kaart className="overflow-hidden px-2">
          <List hasDividers>{mijn.slice(0, 4).map((t) => <TaakRij key={t.id} t={t} />)}</List>
          {mijn.length > 4 && <div className="px-2 pb-3"><Knop soort="link" href="#/taken">Alle {mijn.length} taken</Knop></div>}
        </Kaart>
      </>)}

      <Kop rechts={<Link to="/kalender" className="text-klein text-club">Volledige kalender</Link>}>Kalender</Kop>
      <Kaart className="p-3"><Maand activiteiten={activiteiten} /></Kaart>

      {!mijnFuncties(store).some((f) => f.k === 'quaestor') && store.boekhouding?.rol !== 'Quaestor' && (<>
        <Kop>Voor iedereen</Kop>
        <Tegels k="quaestor" groepen={[['', [{ d: 'bon', naam: 'Bonnetje indienen' }]]]} />
      </>)}

      {mijnFuncties(store).map((f) => (
        <section key={f.k} className="flex flex-col gap-3">
          <div className="mt-4 flex items-baseline justify-between gap-3 border-t border-line pt-4">
            <h2 className="m-0 text-groot font-semibold text-ink">{functieNaam(f)}</h2>
            <Link to={`/functie/${f.k}`} className="text-klein text-club">Naar {functieNaam(f)}</Link>
          </div>
          <WachtOpJou rijen={wachtOpJou(store, f.k)} />
          {groepen(f.k).length > 0 && <Tegels k={f.k} groepen={groepen(f.k)} />}
        </section>
      ))}
    </div>
  )
}
