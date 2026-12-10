import { TextInput } from '@astryxdesign/core/TextInput'
import { TextArea } from '@astryxdesign/core/TextArea'
import { DateInput } from '@astryxdesign/core/DateInput'
import { TimeInput } from '@astryxdesign/core/TimeInput'
import { Selector } from '@astryxdesign/core/Selector'
import { MultiSelector } from '@astryxdesign/core/MultiSelector'
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput'
import { kort } from '../data/datum.js'

// Eén invulveld van een lijst (zie data/modules.js). Waarden zijn altijd tekst, zoals in de spreadsheet:
// een vinkje is 'ja' of leeg, meerdere namen staan met komma's, liederen als ID's.
const lijst = (v, sep = ',') => String(v || '').split(sep === ',' ? /\s*,\s*/ : sep).map((x) => x.trim()).filter(Boolean)
const json = (v) => { try { const x = JSON.parse(v || '[]'); return Array.isArray(x) ? x.map(String) : [] } catch { return [] } }

export default function Veld({ v, waarde, zet, fout, bron }) {
  const st = fout ? { type: 'error', message: fout } : undefined
  const gemeen = { label: v.label, isOptional: !v.verplicht }
  switch (v.type) {
    case 'lang':
      return <TextArea {...gemeen} value={waarde || ''} onChange={(x) => zet(x)} rows={3} status={st} statusVariant="detached" width="100%" />
    case 'datum':
      return <DateInput {...gemeen} width="100%" value={waarde || undefined} onChange={(x) => zet(x || '')} status={st} />
    case 'uur':
      return <TimeInput {...gemeen} width="100%" value={waarde || undefined} onChange={(x) => zet(x || '')} />
    case 'getal':
      return <TextInput {...gemeen} value={waarde || ''} onChange={(x) => zet(x.replace(/[^\d]/g, '').slice(0, 6))} width="100%" status={st} />
    case 'ja':
      return <CheckboxInput label={v.label} value={/^ja$/i.test(waarde || '')} onChange={(x) => zet(x ? 'ja' : '')} />
    case 'keuze':
      return <Selector {...gemeen} value={waarde || (v.verplicht ? undefined : '')} onChange={(x) => zet(x || '')} status={st}
        options={[...(v.verplicht ? [] : [{ value: '', label: 'Geen' }]), ...v.opties.map(([value, label]) => ({ value, label }))]} />
    case 'persoon':
      return <Selector {...gemeen} value={waarde || ''} onChange={(x) => zet(x || '')} hasSearch status={st}
        options={[{ value: '', label: 'Niemand' }, ...[...new Set([...bron.namen, ...(waarde ? [waarde] : [])])].map((n) => ({ value: n, label: n }))]} />
    case 'personen':
    case 'schachten': {
      const opties = v.type === 'schachten' ? bron.schachten : bron.namen
      const gekozen = lijst(waarde)
      return <MultiSelector {...gemeen} value={gekozen} hasSearch placeholder="Kies…" onChange={(x) => zet(x.join(', '))}
        options={[...new Set([...opties, ...gekozen])].map((n) => ({ value: n, label: n }))} />
    }
    case 'liederen': {
      const gekozen = v.json ? json(waarde) : lijst(waarde)
      return <MultiSelector {...gemeen} value={gekozen} hasSearch placeholder="Kies liederen…"
        onChange={(x) => zet(v.json ? JSON.stringify(x) : x.join(','))}
        options={bron.liederen.map((l) => ({ value: l.id, label: l.pagina ? `${l.titel} (p. ${l.pagina})` : l.titel }))} />
    }
    case 'activiteit':
      return <Selector {...gemeen} value={waarde || ''} onChange={(x) => zet(x || '')} hasSearch status={st}
        options={[...(v.verplicht ? [] : [{ value: '', label: 'Geen' }]), ...bron.activiteiten.map((a) => ({ value: a.id, label: `${a.titel}${a.datum ? ', ' + kort(a.datum) : ''}` }))]} />
    case 'ref':
      return <Selector {...gemeen} value={waarde || ''} onChange={(x) => zet(x || '')} hasSearch status={st}
        options={[...(v.verplicht ? [] : [{ value: '', label: 'Geen' }]), ...bron.ref(v.naar).map((r) => ({ value: r.id, label: r.titel }))]} />
    default:
      return <TextInput {...gemeen} value={waarde || ''} onChange={(x) => zet(v.max ? x.slice(0, v.max) : x)} width="100%" status={st} statusVariant="detached" />
  }
}
