import { useStore } from '../data/store.jsx'
import { Kaart, Titel, Knop, Avatar } from '../components/ui.jsx'

export default function Meer() {
  const { leden, herbegin, echt, ik, email, club, clubs, kiesClub, aanmelden, afmelden, herlaad, status } = useStore()
  return (
    <div className="flex flex-col gap-4">
      <Titel>Meer</Titel>

      <Kaart className="flex flex-col items-start gap-3 p-4">
        <h2 className="m-0 text-base font-semibold">Je account</h2>
        {echt ? (<>
          <p className="m-0 text-[15px]">Aangemeld als <b>{ik}</b> <span className="text-muted">({email})</span> bij <b>{club.naam}</b>.</p>
          {clubs && clubs.length > 1 && (
            <label className="flex w-full flex-col gap-1 text-[13px] text-muted">
              Club
              <select value={club.id} onChange={(e) => kiesClub(e.target.value)} className="h-11 rounded-[10px] border border-zinc-300 bg-white px-3 text-[15px] text-ink">
                {clubs.map((c) => <option key={c.gid} value={c.gid}>{c.name || 'Club'}</option>)}
              </select>
            </label>
          )}
          <div className="flex flex-wrap gap-2">
            <Knop soort="rand" onClick={herlaad} disabled={status.bezig}>Gegevens vernieuwen</Knop>
            <Knop soort="rand" onClick={afmelden}>Afmelden</Knop>
          </div>
        </>) : (<>
          <p className="m-0 text-[15px]">Je ziet nu voorbeeldgegevens met verzonnen namen. Meld je aan met hetzelfde Google-account als in de huidige app om je eigen club te zien.</p>
          <Knop onClick={aanmelden} disabled={status.bezig}>Aanmelden met Google</Knop>
        </>)}
      </Kaart>

      <h2 className="m-0 text-base font-semibold">Praesidium</h2>
      <Kaart className="overflow-hidden">
        {leden.map((l) => (
          <div key={l.naam} className="flex min-h-14 items-center gap-3 border-b border-zinc-100 px-4 last:border-b-0">
            <Avatar naam={l.naam} />
            <span className="flex-1 text-[15px]">{l.naam}</span>
            <span className="text-right text-[13px] text-muted">{l.functie}</span>
          </div>
        ))}
      </Kaart>

      {!echt && (
        <Kaart className="flex flex-col items-start gap-2 p-4">
          <p className="m-0 text-[15px]">Wat je in de voorbeeldversie afvinkt of schrijft, blijft enkel op dit toestel.</p>
          <Knop soort="rand" onClick={herbegin}>Voorbeeldgegevens herstellen</Knop>
        </Kaart>
      )}
    </div>
  )
}
