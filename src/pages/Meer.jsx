import { useStore } from '../data/store.jsx'
import { Kaart, Titel, Knop, Avatar } from '../components/ui.jsx'

export default function Meer() {
  const { leden, herbegin } = useStore()
  return (
    <div className="flex flex-col gap-4">
      <Titel>Meer</Titel>
      <Kaart className="overflow-hidden">
        {leden.map((l) => (
          <div key={l.naam} className="flex min-h-14 items-center gap-3 border-b border-zinc-100 px-4 last:border-b-0">
            <Avatar naam={l.naam} />
            <span className="flex-1 text-[15px]">{l.naam}</span>
            <span className="text-[13px] text-muted">{l.functie}</span>
          </div>
        ))}
      </Kaart>
      <Kaart className="flex flex-col items-start gap-2 p-4">
        <p className="m-0 text-[15px]">Dit is een proefversie met verzonnen gegevens. Wat je afvinkt of schrijft, blijft enkel op dit toestel.</p>
        <Knop soort="rand" onClick={herbegin}>Voorbeeldgegevens herstellen</Knop>
      </Kaart>
    </div>
  )
}
