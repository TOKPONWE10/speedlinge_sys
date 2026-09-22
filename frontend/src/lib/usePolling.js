import { useCallback, useEffect, useRef, useState } from 'react'

export const INTERVALLE_ACTUALISATION = 4000

/**
 * Charge des données puis les actualise toutes les 4 secondes (synchronisation
 * entre la tablette et l'ordinateur). Les réponses arrivées dans le désordre
 * sont ignorées pour ne pas écraser une mise à jour plus récente.
 */
export function usePolling(chargeur, dependances = [], { actif = true } = {}) {
  const [donnees, setDonnees] = useState(null)
  const [erreur, setErreur] = useState(null)
  const [chargement, setChargement] = useState(true)
  const sequence = useRef(0)

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const charger = useCallback(chargeur, dependances)

  const recharger = useCallback(async () => {
    const numero = ++sequence.current
    try {
      const resultat = await charger()
      if (numero === sequence.current) {
        setDonnees(resultat)
        setErreur(null)
      }
    } catch (e) {
      if (numero === sequence.current) setErreur(e)
    } finally {
      if (numero === sequence.current) setChargement(false)
    }
  }, [charger])

  /** Mise à jour locale immédiate (optimiste) ; invalide les requêtes en cours. */
  const modifier = useCallback((transformation) => {
    sequence.current++
    setDonnees((actuelles) => (typeof transformation === 'function' ? transformation(actuelles) : transformation))
  }, [])

  useEffect(() => {
    if (!actif) return undefined
    setChargement(true)
    recharger()
    const minuteur = setInterval(() => {
      if (!document.hidden) recharger()
    }, INTERVALLE_ACTUALISATION)
    const auRetour = () => !document.hidden && recharger()
    document.addEventListener('visibilitychange', auRetour)
    return () => {
      clearInterval(minuteur)
      document.removeEventListener('visibilitychange', auRetour)
    }
  }, [recharger, actif])

  return { donnees, erreur, chargement, recharger, modifier }
}
