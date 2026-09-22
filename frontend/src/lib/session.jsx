import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, definirJeton, surSessionInvalide } from './api'

const CLE = 'speedlinge.session'
const SessionContext = createContext(null)

function lireSession() {
  try {
    const session = JSON.parse(localStorage.getItem(CLE) ?? 'null')
    if (session?.jeton && session?.employe) {
      definirJeton(session.jeton)
      return session
    }
  } catch {
    // Stockage indisponible : il faudra saisir le code.
  }
  return null
}

export function SessionProvider({ children }) {
  const [session, setSession] = useState(lireSession)

  /** Enregistre la session ouverte après vérification du code PIN. */
  const connecter = useCallback((employe, jeton) => {
    definirJeton(jeton)
    setSession({ employe, jeton })
    try {
      localStorage.setItem(CLE, JSON.stringify({ employe, jeton }))
    } catch {
      // Navigation privée : la session dure le temps de l'onglet.
    }
  }, [])

  const oublier = useCallback(() => {
    definirJeton(null)
    setSession(null)
    try {
      localStorage.removeItem(CLE)
    } catch {
      // ignoré
    }
  }, [])

  const deconnecter = useCallback(() => {
    api('/deconnexion', { method: 'POST' }).catch(() => {})
    oublier()
  }, [oublier])

  useEffect(() => surSessionInvalide(oublier), [oublier])

  const valeur = useMemo(
    () => ({
      employe: session?.employe ?? null,
      estProprietaire: session?.employe?.role === 'owner',
      connecter,
      deconnecter,
    }),
    [session, connecter, deconnecter],
  )

  return <SessionContext.Provider value={valeur}>{children}</SessionContext.Provider>
}

export const useSession = () => useContext(SessionContext)
