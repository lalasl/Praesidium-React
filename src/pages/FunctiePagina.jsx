import { useParams } from 'react-router-dom'
import { ListItem } from '@astryxdesign/core/List'
import { useStore, isKlaar, magBewerken, niveau } from '../data/store.jsx'
import { FUNCTIE_DELEN, LIJSTEN } from '../data/modules.js'
import { rijenVan } from '../data/bron.js'
import * as BK from '../google/boekhouding.js'
import { Terug, Titel, Lijst, KopTussen, Knop } from '../components/ui.jsx'
import { Icoon } from '../components/Icoon.jsx'
import TaakRij from '../components/TaakRij.jsx'

// De pagina van één functie: wie ze doet, haar lijsten en overzichten, en haar taken.
const NAAM = { praeses: 'Praeses', vice: 'Vice-praeses en schachtenmeester', abactis: 'Ab-actis', procantor: 'Procantor', rp: 'Relatio publicatis', sport: 'Sportpraeses', dommor: 'Dominus morum', quaestor: 'Quaestor' }
const ICOON = { quaestor: 'wallet', procantor: 'music', cantor: 'music', abactis: 'book-open', rp: 'megaphone', sport: 'trophy', dommor: 'scale', praeses: 'crown', vice: 'users' }

export function aantalTekst(store, k, deel) {
  if (k === 'quaestor' && store.boekhouding) {
    const B = store.boekhouding.boekingen
    if (deel === 'bk') { const n = B.filter((t) => t.datum === BK.vandaag() && !t.storno && !t.weg).length; return n ? `vandaag ${n} geboekt` : 'vandaag nog niets' }
    if (deel === 'sd') { const n = BK.schuldenPerLid(B).length; return n === 1 ? '1 persoon' : `${n} personen` }
    return ''
  }
  if (!LIJSTEN[deel]) return ''
  let R = rijenVan(store, deel)
  if (LIJSTEN[deel].perFunctie) R = R.filter((r) => !r[LIJSTEN[deel].perFunctie] || r[LIJSTEN[deel].perFunctie] === k)
  return R.length === 1 ? '1 item' : `${R.length} items`
}

export default function FunctiePagina() {
  const store = useStore()
  const { k } = useParams()
  const f = (store.functies || []).find((x) => x.k === k)
  const delen = FUNCTIE_DELEN[k] || []
  const T = store.taken.filter((t) => t.functie === k).sort((a, b) => (isKlaar(a) - isKlaar(b)) || (a.deadline || '9').localeCompare(b.deadline || '9'))
  const titel = k === 'vice' ? NAAM.vice : f?.titel || NAAM[k] || k
  const lvl = niveau(k, store)

  return (
    <div className="flex flex-col gap-5">
      <div>
        <Terug naar="/functie">Functies</Terug>
        <Titel sub={[f?.wie ? `Verantwoordelijke: ${f.wie}` : 'Nog niemand aangeduid', f?.helpers?.length ? `helpers: ${f.helpers.join(', ')}` : ''].filter(Boolean).join(', ')}>{titel}</Titel>
        {f?.uitleg && <p className="m-0 mt-2 text-basis text-tekst2">{f.uitleg}</p>}
        {lvl === 'K' && <p className="m-0 mt-2 text-klein text-muted">Je kan hier alles bekijken. Aanpassen doen de verantwoordelijke, de helpers, de praeses en de vice-praeses.</p>}
      </div>

      {k === 'quaestor' && (
        <p className="m-0 rounded-xl border border-line bg-let-zacht p-3 text-basis text-let">Boeken, boekingen per dag en schulden werken al in je testkopie. Bonnetjes, kassa, kas- en bankboek en de rest volgen nog: die doe je tot dan in de huidige app.</p>
      )}

      {delen.length > 0 && (
        <Lijst>
          {delen.map(([d, naam]) => (
            <ListItem key={d} href={`#/functie/${k}/${d}`} label={naam} description={aantalTekst(store, k, d) || undefined}
              startContent={<span className="flex size-8 items-center justify-center rounded-lg bg-vlak2"><Icoon naam={ICOON[k] || 'star'} size={16} /></span>}
              endContent={<Icoon naam="chevron-right" size={16} className="text-zwak" />} />
          ))}
        </Lijst>
      )}

      <section className="flex flex-col gap-2.5">
        <KopTussen>{`Taken van ${k === 'vice' ? 'de vice-praeses' : 'deze functie'}`}</KopTussen>
        {T.length ? <Lijst>{T.map((t) => <TaakRij key={t.id} t={t} />)}</Lijst>
          : <p className="m-0 text-basis text-muted">Nog geen taken voor deze functie.</p>}
        {magBewerken(k, store) && <div className="self-start"><Knop soort="rand" icoon="plus" href={`#/taken/nieuw?functie=${k}`}>Taak toevoegen</Knop></div>}
      </section>
    </div>
  )
}
