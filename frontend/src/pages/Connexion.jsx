import { ArrowLeft, Clock, Delete, MapPin, RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Avatar, Bouton, Chargement, Marque, Rouage, cx } from '../components/ui'
import { api } from '../lib/api'
import { dateLongue } from '../lib/format'
import { useSession } from '../lib/session'

function Logo() {
  const [disponible, setDisponible] = useState(true)

  // Le logo (fond blanc) se place dans backend/public/logo.png ; à défaut, on affiche le nom.
  if (!disponible) return <Marque className="text-5xl sm:text-6xl" />

  return <img src="/logo.png" alt="SpeedLinge" onError={() => setDisponible(false)} className="mx-auto max-h-36 w-auto max-w-[280px] object-contain" />
}

const TOUCHES = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'retour', '0', 'effacer']

/** Pavé numérique : la connexion part automatiquement au 4ᵉ chiffre. */
function SaisieCode({ employe, onRetour, onConnecte }) {
  const [code, setCode] = useState('')
  const [erreur, setErreur] = useState(null)
  const [envoi, setEnvoi] = useState(false)

  const valider = useCallback(
    async (saisi) => {
      setEnvoi(true)
      setErreur(null)
      try {
        const r = await api('/connexion', { method: 'POST', body: { employe_id: employe.id, pin: saisi } })
        onConnecte(r.employe, r.jeton)
      } catch (e) {
        setErreur(e.message)
        setCode('')
      } finally {
        setEnvoi(false)
      }
    },
    [employe.id, onConnecte],
  )

  const taper = useCallback(
    (touche) => {
      if (envoi) return
      if (touche === 'effacer') return setCode((c) => c.slice(0, -1))
      if (touche === 'retour') return onRetour()
      setErreur(null)
      const suivant = (code + touche).slice(0, 4)
      setCode(suivant)
      if (suivant.length === 4) valider(suivant)
    },
    [code, envoi, onRetour, valider],
  )

  // Saisie possible aussi au clavier sur l'ordinateur.
  useEffect(() => {
    const surTouche = (e) => {
      if (/^\d$/.test(e.key)) taper(e.key)
      else if (e.key === 'Backspace') taper('effacer')
      else if (e.key === 'Escape') taper('retour')
    }
    window.addEventListener('keydown', surTouche)
    return () => window.removeEventListener('keydown', surTouche)
  }, [taper])

  return (
    <div className="anim-apparition mx-auto max-w-xs text-center">
      <Avatar initiales={employe.initiales} role={employe.role} taille="xl" className="mx-auto" />
      <p className="mt-3 font-display text-xl font-semibold">{employe.nom}</p>
      <p className="text-marine-400">Entrez votre code à 4 chiffres</p>

      <div className={cx('my-6 flex justify-center gap-4', erreur && 'animate-[secousse_0.3s]')}>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={cx('size-4 rounded-full transition', i < code.length ? 'scale-110 bg-marine' : 'bg-marine-200')} />
        ))}
      </div>

      <p className="-mt-2 mb-4 min-h-6 text-sm font-medium text-red-700">{envoi ? <Rouage className="size-5 text-marine-300" /> : erreur}</p>

      <div className="grid grid-cols-3 gap-3">
        {TOUCHES.map((t) =>
          t === 'retour' ? (
            <button key={t} type="button" onClick={() => taper(t)} aria-label="Changer de profil" className="grid h-16 place-items-center rounded-2xl text-marine-400 hover:bg-marine-50">
              <ArrowLeft className="size-6" />
            </button>
          ) : t === 'effacer' ? (
            <button key={t} type="button" onClick={() => taper(t)} aria-label="Effacer" className="grid h-16 place-items-center rounded-2xl text-marine-400 hover:bg-marine-50">
              <Delete className="size-6" />
            </button>
          ) : (
            <button
              key={t}
              type="button"
              onClick={() => taper(t)}
              className="chiffres h-16 rounded-2xl border border-marine-100 bg-white text-2xl font-semibold shadow-sm transition hover:bg-marine-50 active:scale-95 active:bg-marine-100"
            >
              {t}
            </button>
          ),
        )}
      </div>
    </div>
  )
}

export default function Connexion() {
  const { connecter } = useSession()
  const [employes, setEmployes] = useState(null)
  const [erreur, setErreur] = useState(null)
  const [choisi, setChoisi] = useState(null)

  const charger = () => {
    setErreur(null)
    api('/employes')
      .then((r) => setEmployes(r.data))
      .catch(setErreur)
  }

  useEffect(charger, [])

  const choisir = async (employe) => {
    // Profil sans code (ancienne installation) : connexion directe.
    if (!employe.a_un_pin) {
      try {
        const r = await api('/connexion', { method: 'POST', body: { employe_id: employe.id } })
        connecter(r.employe, r.jeton)
      } catch (e) {
        setErreur(e)
      }
      return
    }
    setChoisi(employe)
  }

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-white">
      <div aria-hidden className="pointer-events-none absolute -top-40 -right-40 size-[520px] rounded-full bg-linge-50" />
      <div aria-hidden className="pointer-events-none absolute -bottom-48 -left-40 size-[480px] rounded-full bg-speed-50" />

      <main className="relative mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-5 py-10">
        <div className="mb-8 text-center">
          <Logo />
          <p className="mt-4 text-marine-400 first-letter:uppercase">{dateLongue()}</p>
        </div>

        <div className="carte w-full p-6 sm:p-8">
          {choisi ? (
            <SaisieCode employe={choisi} onRetour={() => setChoisi(null)} onConnecte={connecter} />
          ) : (
            <>
              <h1 className="text-center text-2xl font-bold">Qui utilise l’application ?</h1>
              <p className="mt-1 text-center text-marine-400">Touchez votre profil puis entrez votre code.</p>

              {erreur ? (
                <div className="mt-8 text-center">
                  <p className="font-medium text-red-700">{erreur.message}</p>
                  <Bouton variante="secondaire" className="mt-4" onClick={charger}>
                    <RefreshCw className="size-4" /> Réessayer
                  </Bouton>
                </div>
              ) : !employes ? (
                <Chargement />
              ) : (
                <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
                  {employes.map((e) => (
                    <button
                      key={e.id}
                      type="button"
                      onClick={() => choisir(e)}
                      className="group flex flex-col items-center rounded-2xl border border-marine-100 bg-white px-3 py-6 text-center transition hover:-translate-y-0.5 hover:border-speed hover:shadow-lg hover:shadow-speed/10 active:translate-y-0"
                    >
                      <Avatar initiales={e.initiales} role={e.role} taille="xl" className="transition group-hover:scale-105" />
                      <span className="mt-4 font-display text-lg leading-tight font-semibold">{e.nom}</span>
                      <span className={e.role === 'owner' ? 'mt-1 text-sm font-medium text-speed-700' : 'mt-1 text-sm text-marine-400'}>
                        {e.role === 'owner' ? 'Propriétaire' : 'Employé'}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-marine-400">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="size-4" /> Quartier Arafat, Parakou
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="size-4" /> Mardi – dimanche · 9h – 19h
          </span>
        </div>
      </main>
    </div>
  )
}
