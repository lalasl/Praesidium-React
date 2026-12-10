import { useMemo, useState } from 'react'
import { ListItem } from '@astryxdesign/core/List'
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl'
import { useStore, isKlaar, magBewerken } from '../data/store.jsx'
import { useBron } from '../data/bron.js'
import { Terug, Titel, Lijst, KopTussen, Knop, Label } from '../components/ui.jsx'
import { Icoon } from '../components/Icoon.jsx'
import TaakRij from '../components/TaakRij.jsx'
import { kort, vandaag, relatief } from '../data/datum.js'

// Overzichten met eigen logica, per functie (zoals in de huidige app).
export const OVERZICHTEN = { lt: 1, act: 1, pr: 1, wj: 1, aw: 1, ov: 1, dl: 1, vg: 1 }

const dagenErbij = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10) }
const json = (v, std) => { try { const x = JSON.parse(v || ''); return x && typeof x === 'object' ? x : std } catch { return std } }

function TeLaat() {
  const { taken } = useStore()
  const nu = vandaag()
  const laat = taken.filter((t) => !isKlaar(t) && t.deadline && t.deadline < nu).sort((a, b) => a.deadline.localeCompare(b.deadline))
  const niemand = taken.filter((t) => !isKlaar(t) && !t.iedereen && !t.wie.length)
  return (<>
    <KopTussen>{laat.length ? `${laat.length} te laat` : 'Niets te laat'}</KopTussen>
    {laat.length > 0 && <Lijst>{laat.map((t) => <TaakRij key={t.id} t={t} />)}</Lijst>}
    {niemand.length > 0 && (<><KopTussen>Nog niemand aangeduid</KopTussen><Lijst>{niemand.map((t) => <TaakRij key={t.id} t={t} />)}</Lijst></>)}
  </>)
}

function Komend() {
  const { activiteiten, taken } = useStore()
  const nu = vandaag(), tot = dagenErbij(nu, 42)
  const A = activiteiten.filter((a) => (a.tot || a.datum) >= nu && a.datum <= tot)
  if (!A.length) return <p className="m-0 text-basis text-muted">Geen activiteiten in de komende zes weken.</p>
  return (
    <Lijst>
      {A.map((a) => {
        const T = taken.filter((t) => t.activiteit === a.id), open = T.filter((t) => !isKlaar(t)).length
        return <ListItem key={a.id} href={`#/kalender/${encodeURIComponent(a.id)}`} label={a.titel} description={`${kort(a.datum)}, ${relatief(a.datum)}`}
          endContent={<span className="flex items-center gap-2">{!T.length ? <Label toon="waarschuwing">nog geen taken</Label> : open ? <Label toon="waarschuwing">{open} open</Label> : <Label toon="goed">klaar</Label>}<Icoon naam="chevron-right" size={16} className="text-zwak" /></span>} />
      })}
    </Lijst>
  )
}

function Praesidium() {
  const { functies } = useStore()
  return (
    <Lijst>
      {(functies || []).map((f) => (
        <ListItem key={f.k} href={`#/functie/${f.k}`} label={f.k === 'vice' ? 'Vice-praeses en schachtenmeester' : f.titel}
          description={[f.wie || 'nog niemand', f.helpers.length ? `helpers: ${f.helpers.join(', ')}` : ''].filter(Boolean).join(', ')}
          endContent={<Icoon naam="chevron-right" size={16} className="text-zwak" />} />
      ))}
    </Lijst>
  )
}

function Werkjaar() {
  const { functies, activiteiten } = useStore()
  const mijlpalen = (functies || []).find((f) => f.k === 'praeses')?.instellingen?.mile || []
  if (!mijlpalen.length) return <p className="m-0 text-basis text-muted">Er zijn nog geen vaste momenten van het werkjaar ingesteld (bv. doop, dies natalis, ontgroening).</p>
  return (
    <Lijst>
      {mijlpalen.map((m) => {
        const a = activiteiten.find((x) => x.titel.toLowerCase().includes(String(m).toLowerCase()))
        return <ListItem key={m} label={m} href={a ? `#/kalender/${encodeURIComponent(a.id)}` : undefined}
          description={a ? `${kort(a.datum)}, ${relatief(a.datum)}` : 'nog geen datum in de kalender'}
          endContent={a ? <Label toon="goed">gepland</Label> : <Label toon="waarschuwing">zonder datum</Label>} />
      })}
    </Lijst>
  )
}

const AWST = [['a', 'Aanwezig'], ['v', 'Verontschuldigd'], ['x', 'Afwezig']]
function Aanwezigheid() {
  const store = useStore()
  const bron = useBron()
  const [act, setAct] = useState('')
  const mag = magBewerken('vice', store)
  const schachten = bron.schachtRijen.filter((s) => !['gestopt', 'ontgroend'].includes(s['Status']))
  const nu = vandaag()
  const A = store.activiteiten.filter((a) => a.datum >= dagenErbij(nu, -75) && a.datum <= dagenErbij(nu, 14)).sort((a, b) => b.datum.localeCompare(a.datum))
  const R = (store.tabellen || {})['Schachten aanwezig'] || []
  const kaart = (id) => json(R.find((r) => r['Activiteit-ID'] === id)?.['Aanwezigheid'], {})
  if (!schachten.length) return <p className="m-0 text-basis text-muted">Zet eerst schachten op de lijst.</p>
  if (act) {
    const a = store.activiteiten.find((x) => x.id === act), m = kaart(act)
    const zet = (sid, v) => { const n = { ...m }; if (n[sid] === v) delete n[sid]; else n[sid] = v; store.zetAanwezigheid(act, n) }
    return (<>
      <div><Knop soort="link" icoon="chevron-left" onClick={() => setAct('')}>Andere activiteit</Knop></div>
      <KopTussen>{`${a?.titel}, ${kort(a?.datum)}`}</KopTussen>
      <Lijst>
        {schachten.map((s) => (
          <ListItem key={s['Schacht-ID']} label={s['Naam']}
            endContent={mag
              ? <SegmentedControl label={`Aanwezigheid van ${s['Naam']}`} size="sm" value={m[s['Schacht-ID']] || ''} onChange={(v) => zet(s['Schacht-ID'], v)}>
                  {AWST.map(([k, l]) => <SegmentedControlItem key={k} value={k} label={l} />)}
                </SegmentedControl>
              : <span className="text-klein text-muted">{(AWST.find((x) => x[0] === m[s['Schacht-ID']]) || [, 'niet ingevuld'])[1]}</span>} />
        ))}
      </Lijst>
      {mag && <div><Knop soort="rand" onClick={() => { const n = { ...m }; schachten.forEach((s) => { if (!n[s['Schacht-ID']]) n[s['Schacht-ID']] = 'a' }); store.zetAanwezigheid(act, n) }}>Iedereen aanwezig</Knop></div>}
    </>)
  }
  const perSchacht = schachten.map((s) => { const L = R.map((r) => json(r['Aanwezigheid'], {})[s['Schacht-ID']]).filter(Boolean); return [s, L.filter((v) => v === 'a').length, L.length] }).filter((x) => x[2])
  return (<>
    <p className="m-0 text-basis text-tekst2">Kies een activiteit om in te vullen welke schachten er waren.</p>
    {A.length ? <Lijst>{A.map((a) => {
      const m = kaart(a.id), ingevuld = R.some((r) => r['Activiteit-ID'] === a.id), n = schachten.filter((s) => m[s['Schacht-ID']] === 'a').length
      return <ListItem key={a.id} onClick={() => setAct(a.id)} label={a.titel} description={kort(a.datum)}
        endContent={ingevuld ? <Label>{`${n} van ${schachten.length} aanwezig`}</Label> : a.datum > nu ? <Label>komt nog</Label> : <Label toon="waarschuwing">nog invullen</Label>} />
    })}</Lijst> : <p className="m-0 text-basis text-muted">Geen activiteiten in de kalender.</p>}
    {perSchacht.length > 0 && (<><KopTussen>Per schacht</KopTussen><Lijst>{perSchacht.map(([s, a, n]) => <ListItem key={s['Schacht-ID']} label={s['Naam']} endContent={<span className="text-klein text-muted">{a} van {n}</span>} />)}</Lijst></>)}
  </>)
}

// Welke liederen een schacht kent (kolom Liederen bij Schachten: {lied-ID: ...}).
const kent = (s) => json(s['Liederen'], {})

function Overhoren() {
  const bron = useBron()
  const [ronde, setRonde] = useState(0)
  const schachten = bron.schachtRijen.filter((s) => !['gestopt', 'ontgroend'].includes(s['Status']))
  const verplicht = bron.liederen.filter((l) => l.verplicht)
  const pool = verplicht.length ? verplicht : bron.liederen
  const keuze = useMemo(() => schachten.map((s) => {
    const k = kent(s), open = pool.filter((l) => !k[l.id]), uit = open.length ? open : pool
    return [s, uit.length ? uit[Math.floor(Math.random() * uit.length)] : null]
  }), [ronde, schachten.length, pool.length]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!schachten.length) return <p className="m-0 text-basis text-muted">Zet eerst schachten op de lijst.</p>
  if (!pool.length) return <p className="m-0 text-basis text-muted">Zet eerst liederen op de lijst.</p>
  return (<>
    <p className="m-0 text-basis text-tekst2">Een willekeurig {verplicht.length ? 'verplicht ' : ''}lied per schacht, bij voorkeur een dat de schacht nog niet kent.</p>
    <Lijst>{keuze.map(([s, l]) => <ListItem key={s['Schacht-ID']} label={s['Naam']} description={l ? `${l.titel}${l.pagina ? ', p. ' + l.pagina : ''}` : undefined} />)}</Lijst>
    <div><Knop soort="rand" icoon="music" onClick={() => setRonde((x) => x + 1)}>Andere liederen</Knop></div>
  </>)
}

function Delen() {
  const bron = useBron()
  const schachten = bron.schachtRijen.filter((s) => !['gestopt', 'ontgroend'].includes(s['Status']))
  const verplicht = bron.liederen.filter((l) => l.verplicht)
  if (!schachten.length || !verplicht.length) return <p className="m-0 text-basis text-muted">Zet eerst schachten en verplichte liederen op de lijst.</p>
  const regels = schachten.map((s) => { const k = kent(s); return `${s['Naam']}: ${verplicht.filter((l) => k[l.id]).length} van ${verplicht.length}` })
  const tekst = `Stand van de verplichte liederen\n${regels.join('\n')}`
  return (<>
    <Lijst>{regels.map((r) => <ListItem key={r} label={r} />)}</Lijst>
    <div className="flex flex-wrap gap-2">
      <Knop soort="hoofd" href={`https://wa.me/?text=${encodeURIComponent(tekst)}`} target="_blank" rel="noopener">Delen via WhatsApp</Knop>
      <Knop soort="rand" onClick={() => navigator.clipboard?.writeText(tekst)}>Tekst kopiëren</Knop>
    </div>
  </>)
}

function Vergaderingen() {
  const store = useStore()
  const V = ((store.tabellen || {})['Vergaderingen'] || [])
  const naam = (v) => (v['Soort'] === 'av' ? 'Algemene vergadering' : v['Soort'] === 'w' ? 'Werkgroep' : 'Vergadering') + (v['Nummer'] && v['Soort'] !== 'av' ? ' ' + v['Nummer'] : '')
  const datum = (v) => store.activiteiten.find((a) => a.id === v['Activiteit-ID'])?.datum || ''
  const L = [...V].sort((a, b) => datum(b).localeCompare(datum(a)))
  return (<>
    <p className="m-0 text-basis text-tekst2">Verslagen maken en inlezen doe je voorlopig nog in de huidige app.</p>
    {L.length ? <Lijst>{L.map((v) => <ListItem key={v['Vergadering-ID']} label={naam(v)} description={[datum(v) && kort(datum(v)), v['Status']].filter(Boolean).join(', ')}
      href={v['Activiteit-ID'] ? `#/kalender/${encodeURIComponent(v['Activiteit-ID'])}` : undefined} />)}</Lijst>
      : <p className="m-0 text-basis text-muted">Nog geen vergaderingen.</p>}
  </>)
}

const DELEN = { lt: TeLaat, act: Komend, pr: Praesidium, wj: Werkjaar, aw: Aanwezigheid, ov: Overhoren, dl: Delen, vg: Vergaderingen }

export default function Overzicht({ deel, naam, terug }) {
  const C = DELEN[deel]
  return (
    <div className="flex flex-col gap-4">
      <div>
        <Terug naar={terug}>Functie</Terug>
        <Titel>{naam}</Titel>
      </div>
      <C />
    </div>
  )
}
