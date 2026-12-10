import { gebruiker, mijnClubs, leesTabs, leesInstellingen, bewaarInstellingen, maakMap, kopieer, naarPrullenbak } from './api.js'
import * as K from './kaart.js'

// Deze versie werkt NOOIT met de spreadsheets van de huidige app. Ze werkt met een testkopie
// in je eigen Drive. De echte spreadsheets worden enkel gelezen op het moment dat je de kopie maakt.

export async function voorbereiden() {
  const ik = await gebruiker()
  const cfg = await leesInstellingen()
  const clubs = await mijnClubs()
  return { email: String(ik.email || '').toLowerCase(), kopie: cfg.kopie || null, clubs }
}

export async function maakKopie(club, oud) {
  const dag = new Date().toLocaleDateString('nl-BE')
  const map = await maakMap(`Praesidium-React testkopie, ${club.name || 'club'} (${dag})`)
  const gid = (await kopieer(club.gid, `Boekhouding ${club.name || ''} (testkopie ${dag})`.replace(/\s+/g, ' '), map.id)).id
  const pgid = club.pgid ? (await kopieer(club.pgid, `Praesidium ${club.name || ''} (testkopie ${dag})`.replace(/\s+/g, ' '), map.id)).id : ''
  const kopie = { bron: club.gid, naam: club.name || 'Club', kleur: club.color || '', gid, pgid, map: map.id, link: map.webViewLink || '', gemaakt: Date.now() }
  await bewaarInstellingen({ kopie })
  if (oud?.map) await naarPrullenbak(oud.map)
  return kopie
}

export async function laadKopie(kopie, email) {
  const boek = await leesTabs(kopie.gid, ['Gebruikers'])
  const G = K.gebruikers(boek['Gebruikers'])
  const mij = G.find((u) => u.email === email && !/verwijderd/i.test(u.status))
  if (!mij) {
    const e = new Error(`${email} staat niet in de gebruikerslijst van deze club.`)
    e.geenToegang = true
    throw e
  }
  let pr = { Activiteiten: [], Taken: [], Taakopmerkingen: [], Onderdelen: [], Liederen: [] }
  if (kopie.pgid) pr = await leesTabs(kopie.pgid, Object.keys(pr))

  const functies = K.functies(pr['Onderdelen'])
  const leden = G.filter((u) => /actief/i.test(u.status) && !/helper/i.test(u.rol)).map((u) => ({
    naam: u.naam,
    functie: functies.filter((f) => f.wie.toLowerCase() === u.naam.toLowerCase()).map((f) => f.titel).join(', ') || u.rol,
  }))
  // "Iedereen" = alle actieve leden van het praesidium; zo kan ieder zijn eigen deel afvinken.
  const alleNamen = leden.map((l) => l.naam)
  const taken = K.taken(pr['Taken'], pr['Taakopmerkingen']).map((t) =>
    t.iedereen ? { ...t, wie: alleNamen.slice(), klaar: t.afgerond ? alleNamen.slice() : t.klaar } : t)
  const naam = kopie.naam
  return {
    modus: 'echt',
    kopie,
    club: { id: kopie.gid, naam, kort: naam.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase(), kleur: kopie.kleur, werkjaar: werkjaar() },
    ik: mij.naam,
    email,
    activiteiten: K.activiteiten(pr['Activiteiten']),
    taken,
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
