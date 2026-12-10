import { Wallet, Music, Megaphone, Trophy, Scale, BookOpen, Crown, Users, Star } from 'lucide-react'
import { useStore } from '../data/store.jsx'
import { Kaart, Titel, LinkRij } from '../components/ui.jsx'

const ICOON = { quaestor: Wallet, procantor: Music, cantor: Music, abactis: BookOpen, rp: Megaphone, sport: Trophy, dommor: Scale, praeses: Crown, vice: Users }

const VOORBEELD = [
  { k: 'quaestor', titel: 'Quaestor', uitleg: 'Boekhouding, bonnetjes, schulden', wie: 'Pim' },
  { k: 'procantor', titel: 'Procantor', uitleg: 'Liederen, cantusprogramma', wie: 'Lynx' },
  { k: 'abactis', titel: 'Ab-actis', uitleg: 'Verslagen, communicatie', wie: 'Lies Janssens' },
  { k: 'rp', titel: 'Relatio publicatis', uitleg: 'Sponsors, posts, shiften', wie: '' },
  { k: 'sport', titel: 'Sportpraeses', uitleg: 'Activiteiten, inschrijvingen, uitslagen', wie: '' },
  { k: 'dommor', titel: 'Dominus morum', uitleg: 'Regels, straffen, schachten', wie: '' },
]

export default function Functie() {
  const { functies, ik } = useStore()
  const L = functies || VOORBEELD
  const mijn = (f) => f.wie && f.wie.toLowerCase() === String(ik).toLowerCase()
  const sorteer = [...L].sort((a, b) => (mijn(b) ? 1 : 0) - (mijn(a) ? 1 : 0))
  return (
    <div className="flex flex-col gap-4">
      <Titel sub="Elke functie krijgt hier haar eigen pagina. Die bouwen we stap voor stap om.">Functies</Titel>
      <Kaart className="overflow-hidden">
        {sorteer.map((f) => (
          <LinkRij key={f.k} naar="/functie" icoon={ICOON[f.k] || Star} titel={f.titel}
            sub={mijn(f) ? 'Jij bent verantwoordelijke' : f.wie ? `Verantwoordelijke: ${f.wie}` : 'Nog niemand aangeduid'} />
        ))}
      </Kaart>
    </div>
  )
}
