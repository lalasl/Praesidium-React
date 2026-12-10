import { gebruiker, mijnClubs, leesTabs } from './api.js'
import * as K from './kaart.js'

// Haalt alles op wat deze versie toont. Enkel lezen: deze versie schrijft nog niets terug.
export async function laadClub(kies) {
  const ik = await gebruiker()
  const email = String(ik.email || '').toLowerCase()
  const clubs = await mijnClubs()
  if (!clubs.length) {
    const e = new Error('Er is nog geen club gekoppeld aan dit Google-account. Open eerst één keer de huidige app met dit account.')
    e.geenClub = true
    throw e
  }
  const club = clubs.find((c) => c.gid === kies) || clubs[0]

  const boek = await leesTabs(club.gid, ['Gebruikers'])
  const G = K.gebruikers(boek['Gebruikers'])
  const mij = G.find((u) => u.email === email && !/verwijderd/i.test(u.status))
  if (!mij) {
    const e = new Error(`${email} heeft geen account bij ${club.name || 'deze club'}. Vraag de quaestor om je toe te voegen.`)
    e.geenToegang = true
    throw e
  }

  let pr = { Activiteiten: [], Taken: [], Taakopmerkingen: [], Onderdelen: [], Liederen: [] }
  if (club.pgid) pr = await leesTabs(club.pgid, Object.keys(pr))

  const functies = K.functies(pr['Onderdelen'])
  const leden = G.filter((u) => /actief/i.test(u.status) && !/helper/i.test(u.rol)).map((u) => ({
    naam: u.naam,
    functie: functies.filter((f) => f.wie.toLowerCase() === u.naam.toLowerCase()).map((f) => f.titel).join(', ') || u.rol,
  }))

  return {
    modus: 'echt',
    clubs,
    club: { id: club.gid, naam: club.name || 'Club', kort: (club.name || 'Club').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase(), kleur: club.color || '', werkjaar: werkjaar() },
    ik: mij.naam,
    email,
    activiteiten: K.activiteiten(pr['Activiteiten']),
    taken: K.taken(pr['Taken'], pr['Taakopmerkingen']),
    functies,
    leden,
    liederen: K.liederen(pr['Liederen']),
    bonnetjes: [],
    kas: null,
    geladen: Date.now(),
  }
}

function werkjaar() {
  const d = new Date(), j = d.getFullYear(), m = d.getMonth()
  const b = m >= 8 ? j : j - 1
  return `${b}–${b + 1}`
}
