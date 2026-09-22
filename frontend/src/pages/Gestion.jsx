import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { GESTION } from '../components/Layout'
import { EnTetePage } from '../components/ui'

/** Accès aux écrans de gestion depuis la navigation basse (tablette en portrait, téléphone). */
export default function Gestion() {
  return (
    <>
      <EnTetePage titre="Gestion" sousTitre="Réservé au propriétaire." />
      <div className="grid gap-3 sm:grid-cols-2">
        {GESTION.map(({ to, libelle, description, icone: Icone }) => (
          <Link key={to} to={to} className="carte flex items-center gap-4 p-5 transition hover:border-marine-200 hover:shadow-md">
            <span className="grid size-12 place-items-center rounded-xl bg-speed-100 text-speed-700">
              <Icone className="size-6" />
            </span>
            <span className="flex-1">
              <span className="block font-display text-lg font-semibold">{libelle}</span>
              <span className="block text-sm text-marine-400">{description}</span>
            </span>
            <ChevronRight className="size-5 text-marine-300" />
          </Link>
        ))}
      </div>
    </>
  )
}
