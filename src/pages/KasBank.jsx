import { useState } from 'react'
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput'
import { useStore } from '../data/store.jsx'
import * as BK from '../google/boekhouding.js'
import { Kaart, Knop, KopTussen } from '../components/ui.jsx'
import { euro, datumNL, useNet, Melding } from '../components/kas.jsx'
import { useKasboek } from './Kassa.jsx'

// Naar kas- en bankboek, zoals in de huidige app: betalingen uit de app waarbij echt geld binnenkwam of
// buitenging, maar die nog niet in het kasboek (cash) of bankboek (Payconiq, overschrijving) staan.
const MV = { cash: 'cash', payconiq: 'met Payconiq', overschrijving: 'met een overschrijving' }
function zin(t) {
  const ty = BK.typeVan(t), n = t.naam || t.adv || '', a = euro(Math.abs(t.v)), hoe = MV[t.methode] || t.methode
  return ty === 'Uitgave' ? `De club betaalde ${a} ${hoe}${n ? ' aan ' + n : ''}` : ty === 'Terugbetaling' ? `De club betaalde ${a} ${hoe} terug aan ${n}` : t.v < 0 ? `${a} ${hoe} terug aan ${n}` : `${n || 'Iemand'} betaalde ${a} ${hoe}`
}
function wat(t) {
  const ty = BK.typeVan(t), om = String(t.oms || '').replace(/^(afbetaling|terugbetaling)\s*:?\s*/i, '').trim(), cat = [t.h, t.s].filter(Boolean).join(', ')
  return ty === 'Afbetaling' ? 'Afbetaling van een schuld' + (om ? ': ' + om : '') : ty === 'Uitgave' ? (om || 'Uitgave') + (cat ? ' (' + cat + ')' : '') : ty === 'Terugbetaling' ? 'Voorschot terugbetaald' + (om ? ': ' + om : '') : om || cat || 'Betaling'
}

export default function KasBank() {
  const store = useStore()
  const b = store.boekhouding
  const [boeken, fout] = useKasboek(store)
  const [kies, setKies] = useState(() => new Set())
  const [net, setNet] = useNet()
  const L = boeken ? BK.kbLijst(boeken, b.boekingen) : null
  const klaar = b.boekingen.filter((t) => t.inb && !t.storno).sort((x, y) => y.datum.localeCompare(x.datum)).slice(0, 30)
  if (store.modus === 'echt' && b.rol !== 'Quaestor') return <p className="m-0 text-basis text-muted">Het kas- en bankboek beheert de quaestor.</p>
  const zet = (id, aan) => setKies((s) => { const x = new Set(s); if (aan) x.add(id); else x.delete(id); return x })

  const overnemen = () => {
    const ids = L.todo.filter((t) => kies.has(t.id)).map((t) => t.id)
    if (!ids.length) return setNet({ tekst: 'Vink eerst de betalingen aan die je nagekeken hebt.' })
    const nk = L.todo.filter((t) => ids.includes(t.id) && BK.KBM[t.methode] === 'kas').length, nb = ids.length - nk
    const k = store.naarBoek(ids)
    setKies(new Set())
    setNet({ tekst: [nk ? `${nk} naar het kasboek` : '', nb ? `${nb} naar het bankboek` : ''].filter(Boolean).join(', ') + '. Ze komen onder je laatste regel.', terug: () => store.naarBoekTerug(k, ids) })
  }

  return (
    <div className="flex flex-col gap-4">
      <Melding net={net} terug={setNet} />
      <Kaart className="flex flex-col gap-2 p-4">
        <p className="m-0 text-basis text-tekst2">Dit zijn betalingen die in de app geboekt zijn, waarbij echt geld binnenkwam of buitenging, maar die nog niet in je kasboek of bankboek staan.</p>
        <ol className="m-0 flex list-decimal flex-col gap-1 pl-5 text-klein text-tekst2">
          <li>Kijk elke betaling na: staat ze op de rekening, of zat het geld in de kassa?</li>
          <li>Vink aan wat klopt en tik op Overnemen. De app zet ze als gewone regels onder je laatste regel in je Kasboek (cash) of Bankboek (Payconiq en overschrijving). Daarna kan je gewoon zelf verder typen eronder: de app overschrijft nooit iets.</li>
        </ol>
      </Kaart>

      {!L ? <p className="m-0 text-basis text-muted">{fout ? `Je kas- en bankboek konden niet gelezen worden (${fout}).` : 'Je kas- en bankboek worden gelezen…'}</p>
        : !L.klaar ? <p className="m-0 text-basis text-muted">Geen kas- of bankboek gevonden. De app herkent een tabblad met Kas of Bank in de naam en de kolommen Datum, IN en UIT (of Bedrag).</p>
        : (<>
          <KopTussen>
            {L.todo.length ? `${L.todo.length} betaling${L.todo.length === 1 ? '' : 'en'} nog niet in je boeken` : 'Alles staat in je kas- en bankboek'}
          </KopTussen>
          {L.todo.length > 0 && (
            <Kaart className="px-4">
              {L.todo.map((t) => (
                <div key={t.id} className="flex items-start gap-3 border-b border-line py-3 last:border-b-0">
                  <span className="pt-0.5"><CheckboxInput label={`${zin(t)}: nagekeken`} isLabelHidden value={kies.has(t.id)} onChange={(v) => zet(t.id, v)} /></span>
                  <div className="min-w-0 flex-1">
                    <b className="text-basis font-semibold">{zin(t)}</b>
                    <p className="m-0 text-klein">Waarvoor: {wat(t)}</p>
                    <p className="m-0 text-klein text-muted">Betaald op {datumNL(t.datum)}, geboekt door {t.wie || 'een helper'}</p>
                    <p className="m-0 text-mini text-muted">In je {BK.KBM[t.methode] === 'kas' ? 'kasboek' : 'bankboek'}: „{BK.kbTekst(t)}”</p>
                  </div>
                  <span className={`tabular-nums text-basis font-semibold ${t.v < 0 ? 'text-fout' : ''}`}>{t.v < 0 ? '−' : ''}{euro(Math.abs(t.v))}</span>
                </div>
              ))}
              <div className="flex flex-wrap gap-2 py-3"><Knop onClick={overnemen}>Overnemen{kies.size ? ` (${kies.size})` : ''}</Knop><Knop soort="rand" onClick={() => setKies(new Set(L.todo.map((t) => t.id)))}>Alles aanvinken</Knop></div>
            </Kaart>
          )}
          {L.gevonden > 0 && <p className="m-0 text-klein text-muted">{L.gevonden} betaling{L.gevonden === 1 ? '' : 'en'} uit de app {L.gevonden === 1 ? 'staat' : 'staan'} al in je boeken (zelfde bedrag, datum en naam).</p>}
        </>)}

      {klaar.length > 0 && (<>
        <KopTussen>Al overgenomen</KopTussen>
        <Kaart className="px-4">{klaar.map((t) => (
          <div key={t.id} className="flex items-center gap-3 border-b border-line py-3 last:border-b-0">
            <div className="min-w-0 flex-1"><b className="text-basis font-semibold">{BK.kbTekst(t)}</b><p className="m-0 text-klein text-muted">{datumNL(t.datum)}, {BK.KBM[t.methode] === 'kas' ? 'kasboek' : 'bankboek'}</p></div>
            <span className="tabular-nums text-basis">{t.v < 0 ? '−' : ''}{euro(Math.abs(t.v))}</span>
          </div>
        ))}</Kaart>
      </>)}
    </div>
  )
}
