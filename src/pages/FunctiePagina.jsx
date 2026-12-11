import { useParams } from 'react-router-dom'
import { useStore, isKlaar, magBewerken, niveau } from '../data/store.jsx'
import { Terug, Titel, Lijst, KopTussen, Knop, Kaart, Label } from '../components/ui.jsx'
import { Icoon } from '../components/Icoon.jsx'
import TaakRij from '../components/TaakRij.jsx'
import { Tegels, WachtOpJou } from '../components/Menu.jsx'
import { functieLijst, functieNaam, groepen, wachtOpJou, FUNCTIE_ICOON } from '../data/menu.js'

// De pagina van één functie, opgebouwd zoals in de huidige app: bovenaan wie ze doet en wat jij mag,
// dan de tegels van haar onderdelen, dan haar taken en onderaan "Over deze functie".
const NIVEAU = { B: 'Beheren', M: 'Meewerken', K: 'Bekijken', S: 'Bekijken' }
const VOLGT = { quaestor: 'Kassa tellen, bonnetjes en facturen, kas- en bankboek en het verslag volgen nog. Tot dan doe je die in de huidige app.' }

export default function FunctiePagina() {
  const store = useStore()
  const { k } = useParams()
  const f = functieLijst(store).find((x) => x.k === k)
  const lvl = niveau(k, store)
  const T = store.taken.filter((t) => t.functie === k).sort((a, b) => (isKlaar(a) - isKlaar(b)) || (a.deadline || '9').localeCompare(b.deadline || '9'))
  if (!f) return <div className="flex flex-col gap-4"><Terug naar="/functie">Functies</Terug><p className="m-0 text-basis">Deze functie bestaat niet (meer).</p></div>
  const G = groepen(k)

  return (
    <div className="flex flex-col gap-5">
      <div>
        <Terug naar="/functie">Functies</Terug>
        <Titel>{functieNaam(f)}</Titel>
      </div>

      <Kaart className="flex items-center gap-3 p-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-club-soft text-club"><Icoon naam={FUNCTIE_ICOON[k] || 'star'} size={20} /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-basis font-semibold">{f.wie || 'Nog niemand aangeduid'}</span>
          <span className="block text-klein text-muted">{[f.wie && 'Verantwoordelijke', f.helpers?.length && `helpers: ${f.helpers.join(', ')}`].filter(Boolean).join(', ')}</span>
        </span>
        <Label>{NIVEAU[lvl] || 'Bekijken'}</Label>
      </Kaart>

      <WachtOpJou rijen={wachtOpJou(store, k)} naarTaken={() => document.getElementById('taken-functie')?.scrollIntoView({ behavior: 'smooth', block: 'start' })} />
      {G.length > 0 && <Tegels k={k} groepen={G} />}
      {VOLGT[k] && <p className="m-0 text-klein text-muted">{VOLGT[k]}</p>}

      <section id="taken-functie" className="flex flex-col gap-2.5 scroll-mt-20">
        <KopTussen>Taken van dit onderdeel</KopTussen>
        {T.length ? <Lijst>{T.map((t) => <TaakRij key={t.id} t={t} />)}</Lijst>
          : <p className="m-0 text-basis text-muted">Nog geen taken.</p>}
        {magBewerken(k, store) && <div className="self-start"><Knop soort="rand" icoon="plus" href={`#/taken/nieuw?functie=${k}`}>Taak</Knop></div>}
      </section>

      <section className="flex flex-col gap-2.5">
        <KopTussen>Over deze functie</KopTussen>
        <Kaart className="flex flex-col items-start gap-3 p-4">
          <p className="m-0 whitespace-pre-line text-basis">{f.uitleg || 'Nog geen omschrijving.'}</p>
          {/^https:\/\//.test(f.map || '') && <Knop soort="rand" icoon="external-link" href={f.map} target="_blank" rel="noopener">Map in Google Drive</Knop>}
        </Kaart>
      </section>
    </div>
  )
}
