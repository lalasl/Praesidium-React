import { useStore } from '../data/store.jsx'
import { Lijst, Titel, LinkRij } from '../components/ui.jsx'
import { functieLijst, functieNaam, isMijnFunctie, FUNCTIE_ICOON } from '../data/menu.js'

// Alle functies (op de gsm via de knop "Functies" als je er meer dan één of geen hebt).
export default function Functie() {
  const store = useStore()
  return (
    <div className="flex flex-col gap-4">
      <Titel sub="Je eigen functie staat bovenaan.">Functies</Titel>
      <Lijst>
        {functieLijst(store).map((f) => (
          <LinkRij key={f.k} naar={`/functie/${f.k}`} icoon={FUNCTIE_ICOON[f.k] || 'star'} titel={functieNaam(f)}
            sub={isMijnFunctie(f, store) ? 'Jij' : f.wie || 'Nog niemand aangeduid'} />
        ))}
      </Lijst>
    </div>
  )
}
