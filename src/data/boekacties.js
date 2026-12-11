import * as BK from '../google/boekhouding.js'

// Acties van de boekhouding die bij de nieuwe onderdelen horen (aanwezigheid, ...).
// Het scherm past zich meteen aan; in het echt schrijft "bewaar" daarna naar de testkopie
// (en zet de vorige toestand terug als dat niet lukt).
export function boekActies({ data, setData, bewaar, laatste }) {
  const echt = data.modus === 'echt'
  const kopie = data.kopie
  const ik = data.ik

  // ---------- aanwezigheidslijsten ----------
  const zetA = (fn) => setData((d) => ({ ...d, boekhouding: { ...d.boekhouding, aanw: fn(d.boekhouding.aanw || []) } }))
  const schrijfA = (rijen, terug, wat) => { if (echt) bewaar(() => BK.schrijfAanwezigheid(kopie, rijen), terug, wat) }
  const lijst = (id) => (laatste.current.boekhouding.aanw || []).find((a) => a.id === id)

  // Eén lijst per activiteit (datum + hoofd- en subcategorie). Bestaat ze al, dan krijg je die terug.
  const nieuweLijst = ({ datum, h, s }) => {
    const al = (laatste.current.boekhouding.aanw || []).find((a) => !a.weg && a.datum === datum && a.h === h && a.s === s)
    if (al) return { id: al.id, bestond: true }
    const a = { id: BK.nieuwLijstId(), datum, h, s, door: ik, notitie: '', weg: false, ts: Date.now(), p: [] }
    zetA((L) => [...L, a])
    schrijfA([BK.lijstRij(a)], () => zetA((L) => L.filter((x) => x.id !== a.id)), 'De lijst')
    return { id: a.id, bestond: false }
  }

  const pasLijstAan = (id, wijz, wat = 'De aanpassing') => {
    const oud = lijst(id)
    if (!oud) return
    const nieuw = { ...oud, ...wijz, ts: Math.max(Date.now(), oud.ts + 1) }
    zetA((L) => L.map((a) => (a.id === id ? { ...nieuw, p: a.p } : a)))
    schrijfA([BK.lijstRij(nieuw)], () => zetA((L) => L.map((a) => (a.id === id ? { ...oud, p: a.p } : a))), wat)
  }

  // Zet iemand op de lijst (weg = false) of haalt hem eraf (weg = true).
  const zetOpLijst = (id, naam, weg = false) => {
    const a = lijst(id)
    if (!a) return
    const oud = a.p.find((x) => BK.sleutel(x.n) === BK.sleutel(naam))
    const p = { n: oud?.n || naam, ts: Math.max(Date.now(), (oud?.ts || 0) + 1), door: ik, weg }
    const zetP = (q) => zetA((L) => L.map((x) => (x.id === id ? { ...x, p: [...x.p.filter((y) => BK.sleutel(y.n) !== BK.sleutel(naam)), ...(q ? [q] : [])] } : x)))
    zetP(p)
    schrijfA([BK.persoonRij(a, p)], () => zetP(oud), weg ? 'Van de lijst halen' : 'Op de lijst zetten')
  }

  return { nieuweLijst, pasLijstAan, zetOpLijst }
}
