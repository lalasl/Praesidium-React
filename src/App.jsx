import { Routes, Route, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { useEffect } from 'react'
import Layout from './components/Layout.jsx'
import Start from './pages/Start.jsx'
import Taken from './pages/Taken.jsx'
import Taak from './pages/Taak.jsx'
import TaakBewerken from './pages/TaakBewerken.jsx'
import Zoeken from './pages/Zoeken.jsx'
import Kalender from './pages/Kalender.jsx'
import Activiteit from './pages/Activiteit.jsx'
import ActiviteitBewerken from './pages/ActiviteitBewerken.jsx'
import Functie from './pages/Functie.jsx'
import FunctiePagina from './pages/FunctiePagina.jsx'
import LijstPagina from './pages/LijstPagina.jsx'
import RijPagina from './pages/RijPagina.jsx'
import Meer from './pages/Meer.jsx'
import Instellingen from './pages/Instellingen.jsx'
import { LidPagina } from './pages/Leden.jsx'
import { AanwezigheidsLijst } from './pages/Aanwezigheid.jsx'
import { PotPagina } from './pages/Pot.jsx'
import BoekingAanpassen from './pages/BoekingAanpassen.jsx'

function BoekingRoute() {
  const { id } = useParams()
  return <BoekingAanpassen id={id} />
}

function Deurlijst() {
  const { id } = useParams()
  const [qs] = useSearchParams()
  return <AanwezigheidsLijst id={id} al={!!qs.get('al')} />
}

function PotRoute() {
  const { id } = useParams()
  return <PotPagina id={id} />
}

function Schuld() {
  const { naam } = useParams()
  return <LidPagina naam={decodeURIComponent(naam)} />
}

export default function App() {
  const { pathname, search } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    <Layout>
      {/* key: elk scherm begint vers, ook als je van het ene formulier naar een gelijkaardig gaat */}
      <Routes key={pathname + search}>
        <Route path="/" element={<Start />} />
        <Route path="/taken" element={<Taken />} />
        <Route path="/taken/nieuw" element={<TaakBewerken />} />
        <Route path="/taken/:id" element={<Taak />} />
        <Route path="/taken/:id/aanpassen" element={<TaakBewerken />} />
        <Route path="/zoeken" element={<Zoeken />} />
        <Route path="/kalender" element={<Kalender />} />
        <Route path="/kalender/nieuw" element={<ActiviteitBewerken />} />
        <Route path="/kalender/:id" element={<Activiteit />} />
        <Route path="/kalender/:id/aanpassen" element={<ActiviteitBewerken />} />
        <Route path="/functie" element={<Functie />} />
        <Route path="/functie/:k" element={<FunctiePagina />} />
        <Route path="/functie/:k/:deel" element={<LijstPagina />} />
        <Route path="/functie/quaestor/sd/:naam" element={<Schuld />} />
        <Route path="/functie/quaestor/boeking/:id" element={<BoekingRoute />} />
        <Route path="/functie/quaestor/att/:id" element={<Deurlijst />} />
        <Route path="/functie/quaestor/pot/:id" element={<PotRoute />} />
        <Route path="/functie/:k/:deel/:id" element={<RijPagina />} />
        <Route path="/ledenlijst" element={<LijstPagina vast={{ k: 'abactis', deel: 'll', naam: 'Ledenlijst' }} />} />
        <Route path="/ledenlijst/:id" element={<RijPagina vast={{ k: 'abactis', deel: 'll' }} />} />
        <Route path="/meer" element={<Meer />} />
        <Route path="/instellingen" element={<Instellingen />} />
        <Route path="*" element={<Start />} />
      </Routes>
    </Layout>
  )
}
