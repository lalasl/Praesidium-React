import { gebruiker, mijnClubs, leesTabs, leesInstellingen, bewaarInstellingen, sta, verbied, vergeetToegang } from './api.js'
import { verken, bouw } from './testkopie.js'
import { kiesMappen } from './kiezer.js'
import * as K from './kaart.js'
import * as BK from './boekhouding.js'
import { TABBLADEN } from '../data/modules.js'

// Deze versie werkt NOOIT met de spreadsheets van de huidige app. Ze werkt met een testkopie
// in je eigen Drive. De echte spreadsheets worden enkel gelezen op het moment dat je de kopie maakt.

export async function voorbereiden() {
  const ik = await gebruiker()
  const cfg = await leesInstellingen()
  const clubs = await mijnClubs()
  // De echte spreadsheets van alle clubs: daar mag nooit naar geschreven worden.
  verbied(clubs.flatMap((c) => [c.gid, c.pgid]))
  return { email: String(ik.email || '').toLowerCase(), kopie: cfg.kopie || null, clubs }
}

// Bekijkt de mappen van de club. Geeft het plan terug; plan.onbekend = mappen die je nog moet aanduiden.
export const verkenKopie = (club, voortgang) => verken(club, voortgang)

// Laat je de onbekende mappen aanduiden in het keuzevenster van Google, en bekijkt daarna opnieuw.
export async function duidMappenAan(plan, voortgang) {
  const n = plan.onbekend.length
  await kiesMappen({ start: plan.start, titel: n > 1 ? `Duid ${n} mappen aan` : 'Duid de map aan' })
  return verken(plan.club, voortgang)
}

export async function bouwKopie(plan, oud, voortgang) {
  const kopie = await bouw(plan, oud, voortgang)
  await bewaarInstellingen({ kopie })
  return kopie
}

export async function laadKopie(kopie, email) {
  // Enkel de bestanden en mappen van deze testkopie mogen aangepast worden.
  vergeetToegang()
  sta([kopie.gid, kopie.pgid, kopie.map, ...(kopie.mappen || [])])
  const inst = await BK.leesInstellingenBoek(kopie.gid)
  const boek = await leesTabs(kopie.gid, ['Gebruikers', 'Leden', 'Prijzen', inst.catTab, 'Boekingen', BK.TAB_A, BK.TAB_PT, BK.TAB_BN, BK.TAB_KT, BK.TAB_W])
  const G = K.gebruikers(boek['Gebruikers'])
  const mij = G.find((u) => u.email === email && !/verwijderd/i.test(u.status))
  if (!mij) {
    const e = new Error(`${email} staat niet in de gebruikerslijst van deze club.`)
    e.geenToegang = true
    throw e
  }
  let pr = { Activiteiten: [], Taken: [], Taakopmerkingen: [], Onderdelen: [], Liederen: [] }
  TABBLADEN.forEach((t) => { pr[t] = [] })
  if (kopie.pgid) pr = await leesTabs(kopie.pgid, Object.keys(pr))

  const functies = K.functies(pr['Onderdelen'])
  const leden = G.filter((u) => /actief/i.test(u.status) && !/helper/i.test(u.rol)).map((u) => ({
    naam: u.naam,
    functie: functies.filter((f) => f.wie.toLowerCase() === u.naam.toLowerCase()).map((f) => f.titel).join(', ') || u.rol,
  }))
  // Namen om een taak aan te geven, zoals in de huidige app: actieve leden (geen helpers),
  // plus verantwoordelijken en helpers van de functies. Alfabetisch.
  const N = new Map()
  const zet = (n) => { n = String(n || '').trim(); if (n && !N.has(n.toLowerCase())) N.set(n.toLowerCase(), n) }
  leden.forEach((l) => zet(l.naam))
  functies.forEach((f) => { zet(f.wie); f.helpers.forEach(zet) })
  const namen = [...N.values()].sort((a, b) => a.localeCompare(b, 'nl'))
  // "Iedereen" = dezelfde namenlijst; zo kan ieder zijn eigen deel afvinken.
  const alleNamen = namen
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
    namen,
    liederen: K.liederen(pr['Liederen']),
    // Alle lijsten per functie (zie data/modules.js), als rijen met kolomnamen.
    tabellen: Object.fromEntries(TABBLADEN.map((t) => [t, K.tabel(pr[t])])),
    boekhouding: boekhouding(boek, inst, mij, functies),
    bonnetjes: [],
    kas: null,
    geladen: Date.now(),
  }
}

// Leden, prijzen, categorieën en boekingen uit de testkopie van de boekhouding.
function boekhouding(boek, inst, mij, functies) {
  const leden = BK.leesLeden(boek['Leden'], inst.statussen)
  const statussen = [...new Set([...inst.statussen, ...leden.map((l) => l.status)].filter(Boolean))]
  const q = functies.find((f) => f.k === 'quaestor')
  const zelfde = (a, b) => String(a).toLowerCase() === String(b).toLowerCase()
  const quaestor = /^(q|quaestor|developer)$/i.test(mij.rol) || (!!q && zelfde(q.wie, mij.naam))
  const helper = /^(h|helper)$/i.test(mij.rol) || (!!q && q.helpers.some((h) => zelfde(h, mij.naam)))
  return {
    leden,
    statussen: statussen.length ? statussen : ['lid', 'niet-lid', 'oud-lid'],
    prijzen: BK.leesPrijzen(boek['Prijzen']),
    cats: BK.leesCategorieen(boek[inst.catTab]),
    boekingen: BK.leesBoekingen(boek['Boekingen'], inst),
    aanw: BK.leesAanwezigheid(boek[BK.TAB_A]),
    potten: BK.leesPotten(boek[BK.TAB_PT]),
    tellingen: BK.leesTellingen(boek[BK.TAB_KT]),
    wijzigingen: BK.leesWijzigingen(boek[BK.TAB_W]),
    bonnetjes: BK.leesBonnetjes(boek[BK.TAB_BN], BK.leesCategorieen(boek[inst.catTab])),
    werkjaar: inst.werkjaar,
    catTab: inst.catTab,
    // Boeken mag de quaestor en zijn helpers, zoals in de huidige app. Een afgesloten werkjaar is enkel lezen.
    rol: quaestor ? 'Quaestor' : helper ? 'Helper' : '',
    afgesloten: !!inst.afgesloten,
    lim: inst.lim,
    rmd: inst.rmd,
  }
}

function werkjaar() {
  const d = new Date(), j = d.getFullYear(), m = d.getMonth()
  const b = m >= 8 ? j : j - 1
  return `${b}–${b + 1}`
}
