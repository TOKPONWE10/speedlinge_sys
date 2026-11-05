import { BarChart3, LayoutDashboard, LogOut, Package, PlusCircle, Settings, Users, WifiOff, Wrench } from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { ecouterConnexion } from '../lib/api'
import { useSession } from '../lib/session'
import { Avatar, Marque, cx } from './ui'

const NAVIGATION = [
  { to: '/', libelle: 'Tableau de bord', court: 'Accueil', icone: LayoutDashboard, fin: true },
  { to: '/depot', libelle: 'Nouveau dépôt', court: 'Dépôt', icone: PlusCircle },
  { to: '/clients', libelle: 'Clients', court: 'Clients', icone: Users },
  { to: '/stock', libelle: 'Produits', court: 'Produits', icone: Package },
]

export const GESTION = [
  { to: '/statistiques', libelle: 'Statistiques', icone: BarChart3, description: 'Chiffre d’affaires, encaissé, meilleurs clients' },
  { to: '/parametres', libelle: 'Paramètres', icone: Settings, description: 'Tarifs, message WhatsApp, fidélité, employés' },
]

function BandeauHorsLigne() {
  const [connecte, setConnecte] = useState(true)
  useEffect(() => ecouterConnexion(setConnecte), [])
  if (connecte) return null
  return (
    <div className="sticky top-0 z-40 flex items-center justify-center gap-2 bg-red-700 px-4 py-2 text-sm font-medium text-white">
      <WifiOff className="size-4" />
      Serveur injoignable — nouvel essai automatique…
    </div>
  )
}

function LienLateral({ to, libelle, icone: Icone, fin }) {
  return (
    <NavLink
      to={to}
      end={fin}
      className={({ isActive }) =>
        cx('flex items-center gap-3 rounded-xl px-4 py-2.5 font-medium transition', isActive ? 'bg-white/10 text-white' : 'text-marine-200 hover:bg-white/5 hover:text-white')
      }
    >
      {({ isActive }) => (
        <>
          <Icone className={cx('size-5', isActive ? 'text-speed' : '')} />
          {libelle}
        </>
      )}
    </NavLink>
  )
}

export default function Layout() {
  const { employe, estProprietaire, deconnecter } = useSession()
  const navigationBasse = estProprietaire ? [...NAVIGATION, { to: '/gestion', court: 'Gestion', icone: Wrench }] : NAVIGATION

  return (
    <div className="min-h-dvh lg:pl-64">
      {/* Barre latérale (ordinateur, tablette en paysage) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-marine text-white lg:flex">
        <div className="px-6 pt-7 pb-7">
          <Marque sombre className="text-[28px]" />
          <p className="mt-1 text-xs tracking-wide text-marine-300 uppercase">Buanderie · Parakou</p>
        </div>

        <nav className="defilement-fin flex-1 space-y-1 overflow-y-auto px-3">
          {NAVIGATION.map((lien) => (
            <LienLateral key={lien.to} {...lien} />
          ))}
          {estProprietaire ? (
            <>
              <p className="px-4 pt-6 pb-2 text-xs font-semibold tracking-wider text-marine-400 uppercase">Gestion</p>
              {GESTION.map((lien) => (
                <LienLateral key={lien.to} {...lien} />
              ))}
            </>
          ) : null}
        </nav>

        <div className="m-3 rounded-2xl bg-white/5 p-3">
          <div className="flex items-center gap-3">
            <Avatar initiales={employe.initiales} role={employe.role} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{employe.nom}</p>
              <p className="text-xs text-marine-300">{estProprietaire ? 'Propriétaire' : 'Employé'}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={deconnecter}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium text-marine-200 hover:bg-white/10 hover:text-white"
          >
            <LogOut className="size-4" />
            Changer de profil
          </button>
        </div>
      </aside>

      {/* En-tête (tablette en portrait, téléphone) */}
      <header className="sticky top-0 z-30 flex items-center justify-between bg-marine px-4 py-3 text-white lg:hidden">
        <Marque sombre className="text-2xl" />
        <button type="button" onClick={deconnecter} className="flex items-center gap-2 rounded-full py-1 pr-1 pl-3 hover:bg-white/10">
          <span className="text-sm text-marine-200">{employe.nom.split(' ')[0]}</span>
          <LogOut className="size-4 text-marine-300" />
          <Avatar initiales={employe.initiales} role={employe.role} taille="sm" />
        </button>
      </header>

      <BandeauHorsLigne />

      <main className="mx-auto w-full max-w-[1600px] px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:pt-8 lg:pb-10">
        <Outlet />
      </main>

      {/* Navigation basse (tablette en portrait, téléphone) */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 grid border-t border-marine-100 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
        style={{ gridTemplateColumns: `repeat(${navigationBasse.length}, minmax(0, 1fr))` }}
      >
        {navigationBasse.map(({ to, court, icone: Icone, fin }) => (
          <NavLink
            key={to}
            to={to}
            end={fin}
            className={({ isActive }) => cx('flex flex-col items-center gap-1 py-2.5 text-xs font-semibold', isActive ? 'text-marine' : 'text-marine-300')}
          >
            {({ isActive }) => (
              <>
                <span className={cx('grid h-8 w-12 place-items-center rounded-full transition', isActive ? 'bg-speed-100 text-speed-700' : '')}>
                  <Icone className="size-5" />
                </span>
                {court}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
