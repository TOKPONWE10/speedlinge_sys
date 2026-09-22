import { ChevronLeft, ChevronRight } from 'lucide-react'

/** Mois en cours (heure locale de la tablette, pas UTC). */
export const moisActuel = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function decalerMois(mois, delta) {
  const [a, m] = mois.split('-').map(Number)
  const d = new Date(a, m - 1 + delta, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export const libelleMois = (mois) =>
  new Date(`${mois}-01T12:00:00`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })

/** ‹ septembre 2026 › — impossible d'aller dans le futur. */
export function SelecteurMois({ mois, onChange }) {
  const dernier = mois >= moisActuel()
  return (
    <div className="inline-flex items-center rounded-xl border border-marine-200 bg-white">
      <button type="button" onClick={() => onChange(decalerMois(mois, -1))} aria-label="Mois précédent" className="grid size-12 place-items-center rounded-l-xl hover:bg-marine-50">
        <ChevronLeft className="size-5" />
      </button>
      <span className="min-w-40 px-2 text-center font-display font-semibold first-letter:uppercase">{libelleMois(mois)}</span>
      <button
        type="button"
        onClick={() => onChange(decalerMois(mois, 1))}
        disabled={dernier}
        aria-label="Mois suivant"
        className="grid size-12 place-items-center rounded-r-xl hover:bg-marine-50 disabled:opacity-30"
      >
        <ChevronRight className="size-5" />
      </button>
    </div>
  )
}
