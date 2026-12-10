import { CheckboxInput } from '@astryxdesign/core/CheckboxInput'
import { Button } from '@astryxdesign/core/Button'
import { ListItem } from '@astryxdesign/core/List'
import { useNavigate } from 'react-router-dom'
import { Icoon } from './Icoon.jsx'
import { useStore, isKlaar, mijnDeelKlaar, isVanMij } from '../data/store.jsx'
import { kort, dagenTot } from '../data/datum.js'

export function wieTekst(t, ik) {
  if (t.iedereen) return 'Iedereen'
  const namen = t.wie.map((n) => (n.toLowerCase() === String(ik).toLowerCase() ? 'jij' : n))
  const tekst = namen.length > 1 ? namen.slice(0, -1).join(', ') + ' en ' + namen.at(-1) : namen[0] || 'Nog niemand'
  return tekst[0].toUpperCase() + tekst.slice(1)
}

// Eén taak in een lijst. Afvinken gebeurt in de rij zelf; daarna verschijnt
// "Ongedaan maken" op dezelfde plek, zonder pop-up.
export default function TaakRij({ t }) {
  const { ik, zetKlaar, net } = useStore()
  const naar = useNavigate()
  const mijn = isVanMij(t, ik)
  const aan = mijnDeelKlaar(t, ik)
  const klaar = isKlaar(t)
  const n = dagenTot(t.deadline)
  const laat = !klaar && !!t.deadline && n < 0

  const vink = () => zetKlaar(t.id, ik, !aan)

  // Net afgevinkt: op dezelfde plek "Ongedaan maken", zonder pop-up.
  if (net.includes(t.id) && aan) {
    return (
      <ListItem role="status" startContent={<Icoon naam="check" size={18} className="text-goed" />}
        label={t.wie.length > 1 ? 'Jouw deel is afgevinkt' : 'Afgevinkt'} description={t.titel}
        endContent={<Button variant="ghost" label="Ongedaan maken" onClick={() => zetKlaar(t.id, ik, false)} />} />
    )
  }

  const wanneer = !t.deadline ? '' : n === -1 ? 'gisteren' : n === 0 ? 'vandaag' : n === 1 ? 'morgen' : kort(t.deadline)
  return (
    <ListItem
      startContent={mijn ? <CheckboxInput label={aan ? `${t.titel}: niet klaar` : `${t.titel}: afvinken`} isLabelHidden value={aan} onChange={vink} /> : null}
      label={<span className={klaar ? 'text-muted line-through' : ''}>{t.titel}</span>}
      description={`${wieTekst(t, ik)}${t.wie.length > 1 ? `: ${t.klaar.length} van ${t.wie.length} klaar` : ''}`}
      endContent={wanneer ? <span className={`whitespace-nowrap text-xs font-semibold ${laat ? 'text-fout' : 'text-tekst2'}`}>{wanneer}</span> : null}
      onClick={() => naar(`/taken/${t.id}`)} />
  )
}
