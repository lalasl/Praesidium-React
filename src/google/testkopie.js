import { maakMap, kopieer, naarPrullenbak, probeerInfo, leesMetadata, zetMetadata, leesBlad, schrijfCellen, kolom, sta, verbied } from './api.js'

// Maakt een testkopie van een club in je eigen Drive, in dezelfde mappenstructuur als het origineel.
//
// Van de echte bestanden wordt ENKEL gelezen (namen, mappen, instellingen) en gekopieerd.
// Alle echte ID's komen op de lijst "verboden" in api.js: daar kan de app nooit naar schrijven.
//
// Daarna wijzen de instellingen IN DE KOPIE naar de testbestanden in plaats van naar de echte:
//  - de boekhouding verwijst naar de praesidium-testkopie,
//  - de mappen voor bonnetjes en facturen worden de testmappen,
//  - de link naar de agenda wordt leeggemaakt,
//  - mappen in het tabblad Onderdelen worden de testmappen.

const MAP = 'application/vnd.google-apps.folder'
const ID = /^[\w-]{20,}$/

// Haalt een Drive-ID uit een link of tekst.
function idUit(v) {
  const s = String(v ?? '').trim()
  const m = s.match(/\/folders\/([\w-]{20,})/) || s.match(/[?&]id=([\w-]{20,})/) || s.match(/\/d\/([\w-]{20,})/)
  if (m) return m[1]
  return ID.test(s) ? s : ''
}

function json(v) { try { return JSON.parse(v) } catch { return null } }

// Leest de keten van bovenliggende mappen, zo ver de app ze mag zien.
async function keten(startId, info) {
  const L = []
  let id = startId
  for (let i = 0; id && i < 12; i++) {
    if (!info.has(id)) info.set(id, await probeerInfo(id))
    const f = info.get(id)
    L.push(id)
    if (!f || !(f.parents || []).length) break
    id = f.parents[0]
  }
  return L
}

// Stap 1: verkennen (enkel lezen). Geeft een plan terug, met de mappen die de app niet mag zien.
export async function verken(club, voortgang = () => {}) {
  verbied([club.gid, club.pgid])

  // 1. Lezen: welke bestanden en mappen horen bij deze club?
  voortgang('De mappen van je club bekijken…')
  const info = new Map() // id → { name, parents, mimeType } of null als de app het niet mag zien
  const boek = await probeerInfo(club.gid)
  if (!boek) throw new Error('De boekhouding van deze club is niet bereikbaar. Open eerst één keer de huidige app met dit account.')
  const meta = await leesMetadata(club.gid)
  const instRij = meta.find((x) => x.metadataKey === 'quaestor-club')
  const inst = json(instRij?.metadataValue) || {}
  const pgidBron = club.pgid || inst.Praesidium?.gid || ''
  const prae = pgidBron ? await probeerInfo(pgidBron) : null
  verbied([pgidBron])

  // Mappen die de huidige app gebruikt
  const bst = inst.Bestanden && typeof inst.Bestanden === 'object' ? inst.Bestanden : {}
  const vast = new Map() // map-ID → { naam, ouder } die we kennen, ook als de app de map zelf niet ziet
  if (bst.root) {
    if (bst.b) vast.set(bst.b, { naam: 'Bonnetjes', ouder: bst.root })
    if (bst.bp) vast.set(bst.bp, { naam: 'Betaald', ouder: bst.b })
    if (bst.f) vast.set(bst.f, { naam: 'Facturen', ouder: bst.root })
    if (bst.fp) vast.set(bst.fp, { naam: 'Betaald', ouder: bst.f })
    vast.set(bst.root, { naam: bst.name || 'Bonnetjes en facturen', ouder: null })
  }
  let onderdelen = []
  if (prae) { try { onderdelen = await leesBlad(pgidBron, 'Onderdelen') } catch { onderdelen = [] } }
  const kop = (onderdelen[0] || []).map((k) => String(k ?? '').trim())
  const extra = []
  onderdelen.slice(1).forEach((r) => {
    ;['Map', 'Verslagmap'].forEach((k) => { const i = kop.indexOf(k); if (i >= 0) extra.push(idUit(r[i])) })
    const i = kop.indexOf('Instellingen'), o = i >= 0 ? json(r[i]) : null
    if (o) Object.entries(o).forEach(([k, v]) => { if (/dir$/i.test(k)) extra.push(idUit(v)) })
  })

  // Ketens naar boven
  const kB = (boek.parents || []).length ? await keten(boek.parents[0], info) : []
  const kP = prae && (prae.parents || []).length ? await keten(prae.parents[0], info) : []
  const kX = []
  for (const id of [...vast.keys(), ...extra].filter(Boolean)) {
    const k = await keten(id, info)
    // enkel mappen bewaren; een bestand, of een map die de app niet mag zien en niet kent, slaan we over
    if (info.get(id)?.mimeType && info.get(id).mimeType !== MAP) continue
    if (!info.get(id) && !vast.has(id)) continue
    kX.push(k)
  }

  // Gemeenschappelijke bovenmap van beide spreadsheets: die en alles eronder wordt nagemaakt.
  // Wat erboven ligt (bv. "Carpe" en hoger), vervangt de map van de testkopie.
  const gemeen = kB.find((id) => kP.includes(id)) || null
  const boven = new Set()
  if (gemeen) { let id = info.get(gemeen)?.parents?.[0]; while (id) { boven.add(id); id = info.get(id)?.parents?.[0] } }

  const knopen = new Map() // id → { naam, ouder, zeker }
  const voegToe = (L, standaard) => {
    const geldig = []
    for (const id of L) {
      if (boven.has(id)) break
      const f = info.get(id)
      if (f && !(f.parents || []).length && /^(my drive|mijn drive)$/i.test(f.name || '')) break
      geldig.push(id)
      if (id === gemeen) break
    }
    geldig.forEach((id, i) => {
      if (knopen.has(id)) return
      const f = info.get(id), v = vast.get(id)
      const kind = i > 0 ? knopen.get(geldig[i - 1])?.naam : ''
      knopen.set(id, { naam: f?.name || v?.naam || (i === 0 ? standaard : `Map met „${kind}”`), ouder: geldig[i + 1] || null, zeker: !!f?.name })
    })
  }
  voegToe(kB, 'Map van de boekhouding')
  voegToe(kP, 'Map van de praesidium-spreadsheet')
  kX.forEach((k) => voegToe(k, 'Map'))
  // Ouders die we pas later leerden kennen, alsnog koppelen
  for (const [id, k] of knopen) {
    const p = info.get(id)?.parents?.[0] || vast.get(id)?.ouder
    if (!k.ouder && p && knopen.has(p)) k.ouder = p
  }
  verbied([...knopen.keys(), ...info.keys()])


  // Mappen die de app niet mag zien: beschreven via wat erin staat.
  const onbekend = [...knopen].filter(([, k]) => !k.zeker).map(([id]) => {
    const kind = boek.parents?.[0] === id ? boek.name : prae?.parents?.[0] === id ? prae.name
      : [...knopen].find(([, k]) => k.ouder === id && k.zeker)?.[1].naam || ''
    return { id, uitleg: kind ? `de map waarin „${kind}” staat` : 'een map zonder gekende naam' }
  })
  // Een map met een gekend ID maar die zelf niet nagemaakt wordt (bv. de bovenliggende map), helpt om te starten in het keuzevenster.
  const start = gemeen ? (info.get(gemeen)?.parents?.[0] || gemeen) : (prae?.parents?.[0] || boek.parents?.[0] || '')
  return { club, boek, prae, pgidBron, inst, instRij, bst, onderdelen, kop, knopen, onbekend, start }
}

// Stap 2: bouwen (testmap, mappen, kopieën, koppelingen omzetten).
export async function bouw(plan, oud, voortgang = () => {}) {
  const { club, boek, prae, pgidBron, inst, instRij, bst, onderdelen, kop, knopen } = plan
  const naamClub = club.name || 'Club'
  const dag = new Date().toLocaleDateString('nl-BE')
  verbied([club.gid, club.pgid, pgidBron, ...knopen.keys()])

  // 2. Maken: de testmap en de mappenstructuur
  voortgang('Mappen maken in je Drive…')
  const top = await maakMap(`Praesidium-React testkopie, ${naamClub} (${dag})`)
  const nieuw = new Map() // echte map-ID → test-map-ID
  const mappen = [top.id]
  const boom = []
  const maak = async (ouder, diepte) => {
    const kids = [...knopen].filter(([, k]) => (k.ouder || null) === ouder).sort((a, b) => a[1].naam.localeCompare(b[1].naam, 'nl'))
    for (const [id, k] of kids) {
      const f = await maakMap(k.naam, ouder ? nieuw.get(ouder) : top.id)
      nieuw.set(id, f.id)
      mappen.push(f.id)
      boom.push({ id, naam: k.naam, diepte, soort: 'map', zeker: k.zeker })
      await maak(id, diepte + 1)
    }
  }
  await maak(null, 0)

  // 3. Kopiëren: de spreadsheets in hun nagemaakte map
  voortgang('Spreadsheets kopiëren…')
  const naamKopie = (n) => `${n} (testkopie)`
  const gid = (await kopieer(club.gid, naamKopie(boek.name), nieuw.get(boek.parents?.[0]) || top.id)).id
  const pgid = prae ? (await kopieer(pgidBron, naamKopie(prae.name), nieuw.get(prae.parents?.[0]) || top.id)).id : ''
  const plaats = (bestand, naam, soort) => {
    const ouder = bestand?.parents?.[0]
    const i = boom.findIndex((b) => b.id === ouder)
    const item = { id: '', naam, diepte: i >= 0 ? boom[i].diepte + 1 : 0, soort, zeker: true }
    if (i < 0) boom.unshift(item)
    else { let j = i + 1; while (j < boom.length && boom[j].diepte > boom[i].diepte) j++; boom.splice(j, 0, item) }
  }
  plaats(boek, naamKopie(boek.name), 'boekhouding')
  if (prae) plaats(prae, naamKopie(prae.name), 'praesidium')

  // 4. Omzetten: de instellingen in de kopie wijzen naar de testbestanden
  voortgang('Koppelingen in de kopie naar de testbestanden zetten…')
  const vervang = (id) => (id ? nieuw.get(id) || '' : '')
  if (instRij) {
    const o = { ...inst }
    o.Praesidium = { ...(inst.Praesidium || {}), gid: pgid, name: prae ? naamKopie(prae.name) : '', cal: '', calName: '', gcal: '', gcalName: '' }
    if (inst.Bestanden) o.Bestanden = { ...bst, root: vervang(bst.root), b: vervang(bst.b), bp: vervang(bst.bp), f: vervang(bst.f), fp: vervang(bst.fp) }
    await zetMetadata(gid, 'quaestor-club', JSON.stringify(o))
  }
  if (pgid && onderdelen.length > 1) {
    const cellen = []
    onderdelen.slice(1).forEach((r, j) => {
      r.forEach((v, i) => {
        if (typeof v !== 'string' || !v) return
        let w = v
        for (const [echt, test] of nieuw) w = w.split(echt).join(test)
        if (['Map', 'Verslagmap'].includes(kop[i]) && idUit(w) && !mappen.includes(idUit(w))) w = '' // echte map die niet nagemaakt kon worden
        if (w !== v) cellen.push({ tab: 'Onderdelen', cel: kolom(i) + (j + 2), waarde: w })
      })
    })
    if (cellen.length) await schrijfCellen(pgid, cellen)
  }

  // 5. De vorige testkopie naar de prullenbak (enkel als het echt een testmap van deze app is)
  if (oud?.map) {
    const f = await probeerInfo(oud.map)
    if (f && f.mimeType === MAP && /^Praesidium-React testkopie/.test(f.name || '')) {
      sta([oud.map])
      await naarPrullenbak(oud.map)
    }
  }

  return {
    v: 2, bron: club.gid, naam: naamClub, kleur: club.color || inst.Kleur || '', gid, pgid,
    map: top.id, link: top.webViewLink || '', mappen, boom, gemaakt: Date.now(),
  }
}
