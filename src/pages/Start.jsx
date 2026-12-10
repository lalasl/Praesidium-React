import { Link } from 'react-router-dom'
import { useStore, isKlaar, isVanMij } from '../data/store.jsx'
import { Kaart, Label, KopTussen } from '../components/ui.jsx'
import TaakRij from '../components/TaakRij.jsx'
import { List } from '@astryxdesign/core/List'
import { vandaag, relatief, dagNaam, dagNr, maandKort } from '../data/datum.js'
import { Tegels } from '../components/Menu.jsx'
import { mijnFuncties, functieNaam, groepen } from '../data/menu.js'

function Kasgrafiek({ waarden }) {
  const min = Math.min(...waarden), max = Math.max(...waarden)
  const pt = waarden.map((v, i) => [(i / (waarden.length - 1)) * 320, 64 - ((v - min) / (max - min || 1)) * 54])
  const lijn = pt.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
  return (
    <svg role="img" aria-label={`Kassaldo per week, van € ${min} naar € ${waarden.at(-1)}`} viewBox="0 0 320 70" preserveAspectRatio="none" className="mt-2 block h-17.5 w-full">
      <path d={`${lijn} L320 70 L0 70 Z`} className="fill-club" opacity="0.08" />
      <path d={lijn} fill="none" className="stroke-club" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

export default function Start() {
  const store = useStore()
  const { ik, taken, activiteiten, kas, net } = store
  const mijn = mijnFuncties(store).filter((f) => groepen(f.k).length)
  const volgende = activiteiten.filter((a) => a.datum >= vandaag())[0]
  const mijnOpen = taken.filter((t) => isVanMij(t, ik) && !isKlaar(t))
  const mijnRijen = taken.filter((t) => (isVanMij(t, ik) && !isKlaar(t)) || (isVanMij(t, ik) && net.includes(t.id)))
  const teLaat = mijnOpen.filter((t) => !!t.deadline && t.deadline < vandaag())
  const vanAnderen = taken.filter((t) => !isVanMij(t, ik) && !isKlaar(t))
  const todoBijVolgende = volgende ? taken.filter((t) => t.activiteit === volgende.id && !isKlaar(t)).length : 0
  const eur = (n) => new Intl.NumberFormat('nl-BE', { style: 'currency', currency: 'EUR' }).format(n)

  return (
    <div className="flex flex-col gap-4">
      <h1 className="m-0 text-2xl font-semibold tracking-tight">Dag {ik}</h1>

      {volgende && (
        <Link to="/kalender" className="no-underline text-ink">
          <Kaart className="flex items-center gap-3.5 p-4 hover:bg-zacht">
            <div className="w-13 shrink-0 rounded-veld bg-vlak2 py-1.5 text-center">
              <div className="text-mini font-semibold text-muted">{dagNaam(volgende.datum)}</div>
              <div className="text-groot font-bold leading-tight">{dagNr(volgende.datum)}</div>
              <div className="text-mini text-muted">{maandKort(volgende.datum)}</div>
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs text-muted">Volgende activiteit, {relatief(volgende.datum)}</div>
              <div className="my-0.5 text-base font-semibold">{volgende.titel}</div>
              <div className="text-klein text-tekst2">{volgende.uur}, {volgende.plaats}</div>
            </div>
            {todoBijVolgende > 0 && <Label toon="waarschuwing">{todoBijVolgende} to do</Label>}
          </Kaart>
        </Link>
      )}

      <div className="flex flex-col gap-2">
        <KopTussen rechts={<Link to="/taken" className="text-klein text-ink">Alles bekijken</Link>}>Mijn taken</KopTussen>
        <div className="flex flex-wrap gap-1.5">
          <Label toon="donker">Open {mijnOpen.length}</Label>
          {teLaat.length > 0 && <Label toon="fout">Te laat {teLaat.length}</Label>}
          <Label>Van anderen {vanAnderen.length}</Label>
        </div>
        {mijnRijen.length
          ? <Kaart className="overflow-hidden px-2"><List hasDividers>{mijnRijen.slice(0, 5).map((t) => <TaakRij key={t.id} t={t} />)}</List></Kaart>
          : <p className="m-0 p-4 text-basis text-muted">Je hebt geen open taken.</p>}
      </div>

      {/* Jouw functie staat meteen op het startscherm, zoals in de huidige app. */}
      {mijn.map((f) => (
        <section key={f.k} className="flex flex-col gap-2.5">
          <KopTussen rechts={<Link to={`/functie/${f.k}`} className="text-klein text-ink">Naar {functieNaam(f)}</Link>}>{functieNaam(f)}</KopTussen>
          <Tegels k={f.k} groepen={groepen(f.k)} />
        </section>
      ))}

      {kas && kas.length > 1 && <Kaart className="p-4">
        <KopTussen rechts={<span className="text-klein font-semibold text-goed">+ {eur(kas.at(-1) - kas[0])}</span>}>Kas de voorbije weken</KopTussen>
        <Kasgrafiek waarden={kas} />
      </Kaart>}
    </div>
  )
}
