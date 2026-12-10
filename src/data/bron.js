import { useStore } from './store.jsx'
import { LIJSTEN } from './modules.js'

// Gegevens die de lijsten nodig hebben: namen, schachten, liederen, activiteiten, verwijzingen.
export const fdt = (d) => (d ? String(d).split('-').reverse().join('/') : '')

export function rijenVan(store, sleutel) {
  const L = LIJSTEN[sleutel]
  return ((store.tabellen || {})[L.tab] || []).filter((r) => !r._weg)
}

export function useBron() {
  const store = useStore()
  const namen = store.namen || store.leden.map((l) => l.naam)
  const schachtRijen = rijenVan(store, 'sch')
  const schachten = schachtRijen.filter((s) => !['gestopt', 'ontgroend'].includes(s['Status'])).map((s) => s['Naam']).filter(Boolean)
  const liederen = rijenVan(store, 'li').map((r) => ({ id: r['Lied-ID'], titel: r['Titel'], pagina: r['Nummer'], verplicht: /^ja$/i.test(r['Verplicht'] || '') }))
    .sort((a, b) => (parseInt(a.pagina) || 9999) - (parseInt(b.pagina) || 9999))
  const activiteiten = [...store.activiteiten].sort((a, b) => b.datum.localeCompare(a.datum))
  const actNaam = (id) => store.activiteiten.find((a) => a.id === id)?.titel || ''
  const ref = (naar) => rijenVan(store, naar).map((r) => ({ id: r[LIJSTEN[naar].id], titel: LIJSTEN[naar].rij(r, hulp).titel }))
  const lijst = (v) => String(v || '').split(/\s*,\s*/).filter(Boolean)
  const lijstJson = (v) => { try { const x = JSON.parse(v || '[]'); return Array.isArray(x) ? x : [] } catch { return [] } }
  const hulp = { actNaam, lijst, lijstJson }
  // De tekst die naast een verwijzing bewaard wordt (zoals de huidige app: "Titel (dd/mm/jjjj)" voor activiteiten).
  const labelVoor = (v, waarde) => {
    if (!waarde) return ''
    if (v.type === 'activiteit') { const a = store.activiteiten.find((x) => x.id === waarde); return a ? a.titel + (a.datum ? ' (' + fdt(a.datum) + ')' : '') : '' }
    if (v.type === 'ref') return ref(v.naar).find((r) => r.id === waarde)?.titel || ''
    return ''
  }
  return { store, namen, schachten, schachtRijen, liederen, activiteiten, actNaam, ref, hulp, labelVoor }
}
