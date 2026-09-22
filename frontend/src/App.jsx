import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { NotificationsProvider } from './components/ui'
import { SessionProvider, useSession } from './lib/session'
import Clients from './pages/Clients'
import Connexion from './pages/Connexion'
import Dashboard from './pages/Dashboard'
import Gestion from './pages/Gestion'
import NouveauDepot from './pages/NouveauDepot'
import Parametres from './pages/Parametres'
import Statistiques from './pages/Statistiques'
import Stock from './pages/Stock'

function Routeur() {
  const { employe, estProprietaire } = useSession()

  if (!employe) return <Connexion />

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="depot" element={<NouveauDepot />} />
        <Route path="clients" element={<Clients />} />
        <Route path="clients/:id" element={<Clients />} />
        <Route path="stock" element={<Stock />} />
        {estProprietaire ? (
          <>
            <Route path="gestion" element={<Gestion />} />
            <Route path="statistiques" element={<Statistiques />} />
            <Route path="parametres" element={<Parametres />} />
          </>
        ) : null}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <SessionProvider>
        <NotificationsProvider>
          <Routeur />
        </NotificationsProvider>
      </SessionProvider>
    </BrowserRouter>
  )
}
