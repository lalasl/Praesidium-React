import { Icoon } from '../components/Icoon.jsx'
import { useStore } from '../data/store.jsx'
import { Lijst, Titel, LinkRij } from '../components/ui.jsx'

const ICOON = { quaestor: 'wallet', procantor: 'music', cantor: 'music', abactis: 'book-open', rp: 'megaphone', sport: 'trophy', dommor: 'scale', praeses: 'crown', vice: 'users' }

const VOORBEELD = [
  { k: 'praeses', titel: 'Praeses', uitleg: 'Leidt de club en het praesidium', wie: 'Jan Peeters' },
  { k: 'vice', titel: 'Vice-praeses', uitleg: 'Schachten, opdrachten, doop', wie: '' },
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
      <Titel sub="Elke functie heeft haar eigen pagina met lijsten, overzichten en taken.">Functies</Titel>
      <Lijst>
        {sorteer.map((f) => (
          <LinkRij key={f.k} naar={`/functie/${f.k}`} icoon={ICOON[f.k] || 'star'} titel={f.titel}
            sub={mijn(f) ? 'Jij bent verantwoordelijke' : f.wie ? `Verantwoordelijke: ${f.wie}` : 'Nog niemand aangeduid'} />
        ))}
      </Lijst>
    </div>
  )
}
