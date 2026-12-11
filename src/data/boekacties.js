import * as BK from '../google/boekhouding.js'

// Acties van de boekhouding die bij de nieuwe onderdelen horen (aanwezigheid, ...).
// Het scherm past zich meteen aan; in het echt schrijft "bewaar" daarna naar de testkopie
// (en zet de vorige toestand terug als dat niet lukt).
export function boekActies({ data, setData, bewaar, laatste, boek, wacht }) {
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

  // ---------- leden ----------
  const zetB = (fn) => setData((d) => ({ ...d, boekhouding: fn(d.boekhouding) }))
  const zetLid = (id, fn) => zetB((b) => ({ ...b, leden: b.leden.map((l) => (l.id === id ? fn(l) : l)) }))
  // wijz: { status?, tel?, rem?, rn? }
  const pasLidAan = (id, wijz, wat = 'De aanpassing') => {
    const oud = laatste.current.boekhouding.leden.find((l) => l.id === id)
    if (!oud) return
    zetLid(id, (l) => ({ ...l, ...wijz }))
    if (echt) bewaar(() => BK.pasLidAan(kopie, oud, wijz), () => zetLid(id, () => oud), wat)
  }
  const herinner = (id, e, samen) => {
    const l = laatste.current.boekhouding.leden.find((x) => x.id === id)
    if (l) pasLidAan(id, { rem: BK.herinneringErbij(l.rem, e, samen) }, 'De herinnering')
  }
  const zetGecontroleerd = (bid, aan) => {
    const zet = (v) => zetB((b) => ({ ...b, boekingen: b.boekingen.map((t) => (t.id === bid ? { ...t, chk: v } : t)) }))
    zet(aan)
    if (echt) bewaar(() => BK.zetGecontroleerd(kopie, bid, aan), () => zet(!aan), 'Gecontroleerd')
  }

  // ---------- potten ----------
  const zetP = (fn) => setData((d) => ({ ...d, boekhouding: { ...d.boekhouding, potten: fn(d.boekhouding.potten || []) } }))
  const pot = (id) => (laatste.current.boekhouding.potten || []).find((p) => p.id === id)
  const schrijfP = (rijen, terug, wat) => { if (echt) bewaar(() => BK.schrijfPotten(kopie, rijen), terug, wat) }

  // v = { naam, datum, h, s, inleg, spon (bedrag of null), gratis }
  const nieuwePot = (v) => {
    const ts = Date.now()
    const p = { id: BK.nieuwPotId(), datum: v.datum, naam: v.naam, h: v.h, s: v.s, inleg: v.inleg || 0, st: 'open', door: ik, notitie: '', weg: false, ts, c: [] }
    if (v.spon != null) p.c.push({ t: 'sp', n: 'Club', v: v.spon, ts, weg: false })
    if (v.gratis) p.c.push({ t: 'opt', n: '', v: 1, ts, weg: false })
    zetP((L) => [...L, p])
    schrijfP([BK.potRij(p), ...p.c.map((x) => BK.potDeelRij(p, x))], () => zetP((L) => L.filter((x) => x.id !== p.id)), 'De pot')
    return p.id
  }
  // Past de pot zelf aan (inleg, notitie, status, verwijderd).
  const pasPotAan = (id, wijz, wat = 'De aanpassing') => {
    const oud = pot(id)
    if (!oud) return
    const nieuw = { ...oud, ...wijz, ts: Math.max(Date.now(), oud.ts + 1) }
    zetP((L) => L.map((p) => (p.id === id ? { ...nieuw, c: p.c } : p)))
    schrijfP([BK.potRij(nieuw)], () => zetP((L) => L.map((p) => (p.id === id ? { ...oud, c: p.c } : p))), wat)
  }
  // Zet een onderdeel (gratis meedrinker, sponsoring, telling, keuze gratis meedrinkers) of past het aan.
  const zetPotDeel = (id, x, wat = 'De aanpassing') => {
    const p = pot(id)
    if (!p) return
    const k = BK.potSleutel(x), oud = p.c.find((y) => BK.potSleutel(y) === k)
    const nieuw = { ...oud, ...x, ts: Math.max(Date.now(), (oud?.ts || 0) + 1) }
    const zet = (q) => zetP((L) => L.map((y) => (y.id === id ? { ...y, c: [...y.c.filter((z) => BK.potSleutel(z) !== k), ...(q ? [q] : [])] } : y)))
    zet(nieuw)
    schrijfP([BK.potDeelRij(p, nieuw)], () => zet(oud), wat)
  }
  // Inleg of bijdrage (een boeking op naam) of een uitgave (negatieve boeking), gekoppeld aan de pot.
  // v = { naam, v, methode, soort: 'Inleg'|'Bijdrage'|'Uitgave', adv?, nieuwLid? }
  const potBoek = (id, v) => {
    const p = pot(id)
    if (!p) return null
    const uit = v.soort === 'Uitgave'
    const t = boek({ naam: v.naam, nieuwLid: v.nieuwLid || null, h: p.h, s: p.s, methode: v.methode, v: uit ? -v.v : v.v, oms: 'Pot ' + p.naam, uitgave: uit, adv: v.adv || '' })
    if (!t) return null
    const ts = Date.now()
    const x = { t: 'x', so: v.soort, n: v.naam, v: t.v, txid: t.id, cp: false, ts, weg: false }
    const extra = []
    // Een bijdrage van een aspirant of gast: die staat ook bij de gratis meedrinkers.
    if (v.soort === 'Bijdrage' && !p.c.some((y) => y.t === 'g' && !y.weg && BK.sleutel(y.n) === BK.sleutel(v.naam))) extra.push({ t: 'g', n: v.naam, ts, weg: false })
    // Legt een gratis meedrinker toch in als lid, dan is hij geen gratis meedrinker meer.
    if (v.soort === 'Inleg') p.c.filter((y) => y.t === 'g' && !y.weg && BK.sleutel(y.n) === BK.sleutel(v.naam)).forEach((y) => extra.push({ ...y, weg: true, ts }))
    const keys = new Set([x, ...extra].map(BK.potSleutel))
    zetP((L) => L.map((y) => (y.id === id ? { ...y, c: [...y.c.filter((z) => !keys.has(BK.potSleutel(z))), x, ...extra] } : y)))
    schrijfP([BK.potDeelRij(p, x, t), ...extra.map((y) => BK.potDeelRij(p, y))], () => zetP((L) => L.map((y) => (y.id === id ? { ...y, c: y.c.filter((z) => z !== x) } : y))), 'De pot')
    return t
  }

  // ---------- bonnetjes en facturen ----------
  const zetBn = (fn) => setData((d) => ({ ...d, boekhouding: { ...d.boekhouding, bonnetjes: fn(d.boekhouding.bonnetjes || []) } }))
  const bon = (id) => (laatste.current.boekhouding.bonnetjes || []).find((b) => b.id === id)

  // Een nieuw bonnetje (iedereen). b = { winkel, datum, totaal, oms, h, s, pay, adv }, foto = verkleinde JPEG (data-URL)
  const bonIndienen = (v, foto) => {
    const b = { id: BK.nieuwBonId(), ts: Date.now(), status: 'Nieuw', txid: '', items: '', soort: '', full: 0, wie: ik, ...v }
    zetBn((L) => [...L, b])
    if (echt) bewaar(() => BK.schrijfBonnetje(kopie, b, foto), () => zetBn((L) => L.filter((x) => x.id !== b.id)), 'Het bonnetje')
    return b
  }

  const pasBonAan = (id, wijz, wat) => {
    const oud = bon(id)
    if (!oud) return
    const nieuw = { ...oud, ...wijz }
    zetBn((L) => L.map((b) => (b.id === id ? nieuw : b)))
    if (echt) bewaar(() => BK.pasBonnetjeAan(kopie, nieuw), () => zetBn((L) => L.map((b) => (b.id === id ? oud : b))), wat)
  }

  // Inboeken als uitgave (quaestor): v = { v, datum, oms, h, s, methode, adv }
  const bonInboeken = (id, v) => {
    const b = bon(id)
    if (!b) return null
    const t = boek({ naam: b.winkel, h: v.h, s: v.s, methode: v.methode, v: -v.v, oms: v.oms, uitgave: true, adv: v.adv || '', bon: b.id, datum: v.datum })
    if (!t) return null
    pasBonAan(id, { status: 'Ingeboekt', txid: t.id, h: v.h, s: v.s, adv: v.adv || '', pay: v.methode === 'voorschot' ? 'adv' : b.pay === 'open' ? 'open' : 'club' }, 'Het inboeken')
    return t
  }
  const bonAfwijzen = (id) => { const oud = bon(id)?.status; pasBonAan(id, { status: 'Afgewezen' }, 'Afwijzen'); return oud }
  const bonStatus = (id, status) => pasBonAan(id, { status }, 'Ongedaan maken')

  // ---------- kassa tellen ----------
  const zetKt = (fn) => setData((d) => ({ ...d, boekhouding: { ...d.boekhouding, tellingen: fn(d.boekhouding.tellingen || []) } }))
  const bewaarTelling = (c, exp) => {
    const k = { id: BK.nieuwKtId(), ts: Date.now(), datum: BK.vandaag(), door: ik, tot: BK.kTotaal(c), exp: exp == null ? null : exp, c: { ...c } }
    zetKt((L) => [k, ...L])
    if (echt) bewaar(() => BK.schrijfTelling(kopie, k), () => zetKt((L) => L.filter((x) => x.id !== k.id)), 'De telling')
    return k
  }

  // ---------- naar kas- en bankboek ----------
  // Pas na 6 seconden naar de testkopie: tot dan kan je het met "Ongedaan maken" terugdraaien.
  const zetInb = (ids, aan) => setData((d) => ({ ...d, boekhouding: { ...d.boekhouding, boekingen: d.boekhouding.boekingen.map((t) => (ids.includes(t.id) ? { ...t, inb: aan } : t)) } }))
  const naarBoek = (ids) => {
    const T = laatste.current.boekhouding.boekingen.filter((t) => ids.includes(t.id))
    zetInb(ids, true)
    const k = 'kb:' + ids.join(',')
    if (echt) {
      const nu = () => { delete wacht.current[k]; bewaar(() => BK.kbOvernemen(kopie, T), () => zetInb(ids, false), 'Overnemen naar kas- en bankboek') }
      wacht.current[k] = { nu, t: setTimeout(nu, 6000) }
    }
    return k
  }
  const naarBoekTerug = (k, ids) => { if (wacht.current[k]) { clearTimeout(wacht.current[k].t); delete wacht.current[k] } zetInb(ids, false) }

  // ---------- boeking aanpassen (met een regel per veld in Wijzigingen) ----------
  const zetW = (fn) => setData((d) => ({ ...d, boekhouding: { ...d.boekhouding, wijzigingen: fn(d.boekhouding.wijzigingen || []) } }))
  const lbl = (k, v) => (k === 'v' ? new Intl.NumberFormat('nl-BE', { style: 'currency', currency: 'EUR' }).format(Math.abs(v)) : k === 'methode' ? BK.METHODE_LABEL[v] || v : k === 'datum' ? String(v || '').split('-').reverse().join('/') : v)
  const pasBoekingAan = (id, n) => {
    const t = laatste.current.boekhouding.boekingen.find((x) => x.id === id)
    if (!t) return null
    const ch = Object.keys(BK.TXF).filter((k) => k in n && String(n[k] ?? '') !== String(t[k] ?? ''))
    if (!ch.length) return null
    const nieuw = { ...t, ...n }
    const wat = `Boeking ${t.naam || ''}, ${t.s || t.h || ''}`.trim()
    const door = ik + (laatste.current.boekhouding.rol === 'Quaestor' ? ' (quaestor)' : '')
    const W = ch.map((k) => ({ ts: Date.now(), door, soort: 'tx', wat, veld: BK.TXF[k], oud: lbl(k, t[k]), nieuw: lbl(k, nieuw[k]), ref: t.id }))
    const zetT = (x) => setData((d) => ({ ...d, boekhouding: { ...d.boekhouding, boekingen: BK.koppel(d.boekhouding.boekingen.map((y) => (y.id === id ? x : y))) } }))
    zetT(nieuw)
    zetW((L) => [...W.map((x) => ({ ...x, tijd: new Date(x.ts).toLocaleString('nl-BE') })), ...L])
    if (echt) bewaar(async () => { await BK.pasBoekingAan(kopie, nieuw); await BK.schrijfWijzigingen(kopie, W) }, () => { zetT(t); zetW((L) => L.slice(W.length)) }, 'De aanpassing')
    return { oud: Object.fromEntries(ch.map((k) => [k, t[k]])), velden: ch }
  }

  return { pasBoekingAan, naarBoek, naarBoekTerug, bewaarTelling, bonIndienen, bonInboeken, bonAfwijzen, bonStatus, nieuweLijst, pasLijstAan, zetOpLijst, pasLidAan, herinner, zetGecontroleerd, nieuwePot, pasPotAan, zetPotDeel, potBoek }
}
