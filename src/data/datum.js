const DAG = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za']
const MAAND = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec']

export const vandaag = () => new Date().toISOString().slice(0, 10)
const d = (s) => new Date(s + 'T12:00:00')

// "do 10 dec", met het jaar erbij als het niet dit jaar is
export function kort(s) {
  const x = d(s)
  const jaar = x.getFullYear() !== new Date().getFullYear() ? ' ' + x.getFullYear() : ''
  return `${DAG[x.getDay()]} ${x.getDate()} ${MAAND[x.getMonth()]}${jaar}`
}

export const dagNaam = (s) => DAG[d(s).getDay()]
export const dagNr = (s) => d(s).getDate()
export const maandKort = (s) => MAAND[d(s).getMonth()]

export function dagenTot(s) {
  return Math.round((d(s) - d(vandaag())) / 86400000)
}

export function relatief(s) {
  const n = dagenTot(s)
  if (n === 0) return 'vandaag'
  if (n === 1) return 'morgen'
  if (n === -1) return 'gisteren'
  if (n > 1) return `over ${n} dagen`
  return `${-n} dagen geleden`
}

export function tijdstip(iso) {
  const [dag, uur] = iso.split('T')
  const n = dagenTot(dag)
  const wanneer = n === 0 ? 'vandaag' : n === -1 ? 'gisteren' : kort(dag)
  return `${wanneer} ${uur}`
}
