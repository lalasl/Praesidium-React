import { Wallet, Music, Megaphone, Trophy, Scale, BookOpen } from 'lucide-react'
import { Kaart, Titel, LinkRij } from '../components/ui.jsx'

const FUNCTIES = [
  { k: 'quaestor', titel: 'Quaestor', sub: 'Boekhouding, bonnetjes, schulden', icoon: Wallet },
  { k: 'cantor', titel: 'Cantor', sub: 'Liederen, cantusprogramma', icoon: Music },
  { k: 'ab-actis', titel: 'Ab actis', sub: 'Verslagen, communicatie', icoon: BookOpen },
  { k: 'rp', titel: 'Relatio publicatis', sub: 'Sponsors, posts, shiften', icoon: Megaphone },
  { k: 'sport', titel: 'Sportpraeses', sub: 'Activiteiten, inschrijvingen, uitslagen', icoon: Trophy },
  { k: 'dm', titel: 'Dominus morum', sub: 'Regels, straffen, schachten', icoon: Scale },
]

export default function Functie() {
  return (
    <div className="flex flex-col gap-4">
      <Titel sub="Elke functie krijgt hier haar eigen pagina. Die bouwen we stap voor stap om.">Functies</Titel>
      <Kaart className="overflow-hidden">
        {FUNCTIES.map((f) => <LinkRij key={f.k} naar="/functie" {...f} />)}
      </Kaart>
    </div>
  )
}
