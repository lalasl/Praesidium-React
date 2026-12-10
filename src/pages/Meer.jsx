import { versieNaam, versieTekst } from '../data/versie.js'
import { useState } from 'react'
import { Icoon } from '../components/Icoon.jsx'
import { useStore } from '../data/store.jsx'
import { Kaart, Titel, Knop, Avatar, Lijst } from '../components/ui.jsx'
import { ListItem } from '@astryxdesign/core/List'

export default function Meer() {
  const { leden, herbegin, echt, ik, email, kopie, kopieNodig, maakTestkopie, vernieuwKopie, aanmelden, afmelden, herlaad, status, mappenNodig, mappenAanduiden, tochMaken, stopMappen } = useStore()
  const [keuze, setKeuze] = useState('')
  return (
    <div className="flex flex-col gap-4">
      <Titel>Meer</Titel>

      {mappenNodig && (
        <section className="flex flex-col items-start gap-3 rounded-2xl border border-let bg-let-zacht p-4">
          <h2 className="m-0 text-base font-semibold">Nog één stap voor je testkopie</h2>
          <p className="m-0 text-basis">Om de mappen exact na te maken, moet de app weten hoe deze mappen heten en waar ze staan. Google laat dat pas toe als je ze zelf aanduidt:</p>
          <ul className="m-0 flex list-none flex-col gap-1 p-0 text-basis">
            {mappenNodig.plan.onbekend.map((o) => (
              <li key={o.id} className="flex items-center gap-2"><Icoon naam="folder" size={16} aria-hidden="true" />{o.uitleg}</li>
            ))}
          </ul>
          <p className="m-0 text-klein text-muted">Er opent een venster van Google Drive. Duid daar al deze mappen aan (je kan er meerdere tegelijk kiezen) en tik op „Selecteren”. Zoek je een map, gebruik dan het zoekveld bovenaan. De app krijgt enkel leesrecht; schrijven naar de echte mappen blijft geweigerd.</p>
          <div className="flex flex-wrap gap-2">
            <Knop onClick={mappenAanduiden} disabled={status.bezig}>Mappen aanduiden</Knop>
            <Knop soort="rand" onClick={tochMaken} disabled={status.bezig}>Toch maken zonder deze mappen</Knop>
            <Knop soort="rand" onClick={stopMappen} disabled={status.bezig}>Stoppen</Knop>
          </div>
        </section>
      )}

      <Kaart className="flex flex-col items-start gap-3 p-4">
        <h2 className="m-0 text-base font-semibold">Je account</h2>
        {echt ? (<>
          <p className="m-0 text-basis">Aangemeld als <b>{ik}</b> <span className="text-muted">({email})</span>.</p>
          <p className="m-0 text-basis">Je werkt met een <b>testkopie</b> van {kopie.naam}, gemaakt op {new Date(kopie.gemaakt).toLocaleString('nl-BE', { dateStyle: 'medium', timeStyle: 'short' })}. De echte spreadsheets van de huidige app worden niet gebruikt en niet aangepast.</p>
          <div className="flex flex-wrap gap-2">
            {kopie.link && <a href={kopie.link} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center rounded-xl border border-line bg-vlak px-4 text-basis font-semibold text-ink no-underline">Testkopie openen in Drive</a>}
            <Knop soort="rand" onClick={herlaad} disabled={status.bezig}>Opnieuw inlezen</Knop>
            <Knop soort="rand" onClick={vernieuwKopie} disabled={status.bezig}>Kopie vernieuwen</Knop>
            <Knop soort="rand" onClick={afmelden}>Afmelden</Knop>
          </div>
          <div className="w-full rounded-xl border border-line bg-zacht p-3">
            <p className="m-0 mb-1.5 text-klein font-semibold">Zo staat je testkopie in Drive</p>
            {kopie.boom ? (
              <ul className="m-0 list-none p-0 text-klein leading-6">
                <li className="flex items-center gap-1.5"><Icoon naam="folder" size={14} aria-hidden="true" />Praesidium-React testkopie, {kopie.naam}</li>
                {kopie.boom.map((b, i) => (
                  <li key={i} className="flex items-center gap-1.5" style={{ paddingLeft: (b.diepte + 1) * 18 }}>
                    {b.soort === 'map' ? <Icoon naam="folder" size={14} aria-hidden="true" /> : <Icoon naam="sheet" size={14} aria-hidden="true" />}
                    <span className={b.zeker ? '' : 'italic text-muted'}>{b.naam}</span>
                    {!b.zeker && <span className="text-muted">(echte naam niet zichtbaar voor de app)</span>}
                  </li>
                ))}
              </ul>
            ) : <p className="m-0 text-klein text-muted">Deze kopie is nog gemaakt zonder de mappen van het origineel. Tik op „Kopie vernieuwen” om ze opnieuw te maken in dezelfde mappenstructuur.</p>}
            <p className="m-0 mt-2 text-klein text-muted">De app kan enkel schrijven naar wat in deze testmap staat. Naar de echte bestanden schrijven wordt altijd geweigerd.</p>
          </div>
          <p className="m-0 text-klein text-muted">„Kopie vernieuwen” maakt een nieuwe kopie met de gegevens van vandaag. De vorige gaat naar de prullenbak van je Drive, waar je ze nog 30 dagen kunt terughalen.</p>
        </>) : kopieNodig ? (<>
          <p className="m-0 text-basis">Je bent aangemeld als <b>{kopieNodig.email}</b>. Deze nieuwe versie werkt niet met de echte gegevens, maar met een <b>testkopie in je eigen Drive</b>. De echte spreadsheets worden daarvoor één keer gelezen en nooit aangepast.</p>
          {kopieNodig.clubs.length > 1 && (
            <label className="flex w-full flex-col gap-1 text-klein text-muted">
              Van welke club?
              <select value={keuze} onChange={(e) => setKeuze(e.target.value)} className="h-11 rounded-veld border border-veld bg-vlak px-3 text-basis text-ink">
                {kopieNodig.clubs.map((c) => <option key={c.gid} value={c.gid}>{c.name || 'Club'}</option>)}
              </select>
            </label>
          )}
          <div className="flex flex-wrap gap-2">
            <Knop onClick={() => maakTestkopie(keuze)} disabled={status.bezig || !kopieNodig.clubs.length}>Testkopie maken</Knop>
            <Knop soort="rand" onClick={afmelden}>Afmelden</Knop>
          </div>
          {!kopieNodig.clubs.length && <p className="m-0 text-klein text-fout">Er is geen club gevonden bij dit account. Open eerst één keer de huidige app met dit account.</p>}
        </>) : (<>
          <p className="m-0 text-basis">Je ziet nu voorbeeldgegevens met verzonnen namen. Meld je aan met hetzelfde Google-account als in de huidige app. Daarna maak je een testkopie van je club in je eigen Drive; de echte gegevens blijven onaangeroerd.</p>
          <Knop onClick={aanmelden} disabled={status.bezig}>Aanmelden met Google</Knop>
        </>)}
      </Kaart>

      <Lijst>
        <ListItem href="#/ledenlijst" label="Ledenlijst" description="Alle leden en oud-leden van de club"
          endContent={<Icoon naam="chevron-right" size={16} className="text-zwak" />} />
      </Lijst>

      <h2 className="m-0 text-base font-semibold">Praesidium</h2>
      <Lijst>
        {leden.map((l) => <ListItem key={l.naam} startContent={<Avatar naam={l.naam} />} label={l.naam} endContent={<span className="text-klein text-muted">{l.functie}</span>} />)}
      </Lijst>

      <h2 className="m-0 text-base font-semibold">Over deze app</h2>
      <Kaart className="flex flex-col gap-1 p-4 text-basis">
        <p className="m-0">Je werkt in de <strong>nieuwe versie</strong> (Praesidium-React), op het adres met <strong>/Praesidium-React/</strong>.</p>
        <p className="m-0">Je hebt <strong>{versieNaam()}</strong> open, online gezet op {versieTekst()}.</p>
        <p className="m-0 text-klein text-muted">Elke keer dat er iets verandert, komt er een nieuwe versie online met een nummer hoger. Staat er een nieuwere online, dan zie je bovenaan een blauwe balk.</p>
        <p className="m-0 text-klein text-muted">De huidige app (Quaestor) is een aparte app met een eigen adres. Wat je daar doet, staat los van deze versie.</p>
      </Kaart>

      {!echt && (
        <Kaart className="flex flex-col items-start gap-2 p-4">
          <p className="m-0 text-basis">Wat je in de voorbeeldversie afvinkt of schrijft, blijft enkel op dit toestel.</p>
          <Knop soort="rand" onClick={herbegin}>Voorbeeldgegevens herstellen</Knop>
        </Kaart>
      )}
    </div>
  )
}
