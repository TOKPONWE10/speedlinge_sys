import { X } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { STATUTS_PAIEMENT, statut as infoStatut } from '../lib/format'

export function cx(...classes) {
  return classes.filter(Boolean).join(' ')
}

/* ------------------------------------------------------------------ Marque */

export function Marque({ className = '', sombre = false }) {
  return (
    <span className={cx('font-display font-bold tracking-tight', className)}>
      <span className="text-speed">Speed</span>
      <span className={sombre ? 'text-linge' : 'text-linge-600'}>Linge</span>
    </span>
  )
}

/* ------------------------------------------------------------------ Boutons */

const VARIANTES = {
  primaire: 'bg-speed text-marine hover:bg-speed-600 active:bg-speed-600 shadow-sm shadow-speed/30',
  secondaire: 'bg-white text-marine border border-marine-200 hover:bg-marine-50 active:bg-marine-100',
  bleu: 'bg-linge-600 text-white hover:bg-linge-700 active:bg-linge-700',
  marine: 'bg-marine text-white hover:bg-marine-700 active:bg-marine-900',
  fantome: 'text-marine-600 hover:bg-marine-50 active:bg-marine-100',
  danger: 'bg-white text-red-700 border border-red-200 hover:bg-red-50',
  whatsapp: 'bg-[#25D366] text-[#073b1d] hover:bg-[#1fbe5a] active:bg-[#1fbe5a]',
}

const TAILLES = {
  sm: 'h-9 px-3 text-sm gap-1.5 rounded-lg',
  md: 'h-11 px-4 text-[15px] gap-2 rounded-xl',
  lg: 'h-14 px-6 text-base gap-2.5 rounded-xl',
}

export function Bouton({ variante = 'primaire', taille = 'md', className = '', chargement = false, children, ...props }) {
  return (
    <button
      type="button"
      {...props}
      disabled={props.disabled || chargement}
      className={cx(
        'inline-flex select-none items-center justify-center font-semibold whitespace-nowrap transition disabled:opacity-50',
        VARIANTES[variante],
        TAILLES[taille],
        className,
      )}
    >
      {chargement ? <Rouage /> : null}
      {children}
    </button>
  )
}

export function LienBouton({ variante = 'primaire', taille = 'md', className = '', children, ...props }) {
  return (
    <a
      {...props}
      className={cx(
        'inline-flex select-none items-center justify-center font-semibold whitespace-nowrap transition',
        VARIANTES[variante],
        TAILLES[taille],
        className,
      )}
    >
      {children}
    </a>
  )
}

export function Rouage({ className = 'size-4' }) {
  return <span className={cx('inline-block animate-spin rounded-full border-2 border-current border-r-transparent', className)} />
}

/* ------------------------------------------------------------------ Badges */

const COULEURS_STATUT = {
  depose: 'bg-marine-100 text-marine-700',
  lavage: 'bg-linge-100 text-linge-700',
  pret: 'bg-speed-100 text-speed-700',
  retire: 'bg-emerald-100 text-emerald-800',
}

export const PASTILLE_STATUT = {
  depose: 'bg-marine-400',
  lavage: 'bg-linge',
  pret: 'bg-speed',
  retire: 'bg-emerald-500',
}

export function BadgeStatut({ statut, className = '' }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold', COULEURS_STATUT[statut], className)}>
      <span className={cx('size-1.5 rounded-full', PASTILLE_STATUT[statut])} />
      {infoStatut(statut).libelle}
    </span>
  )
}

const COULEURS_PAIEMENT = {
  paye: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  acompte: 'bg-amber-50 text-amber-800 ring-amber-200',
  en_attente: 'bg-rose-50 text-rose-700 ring-rose-200',
}

export function BadgePaiement({ statut, className = '' }) {
  return (
    <span className={cx('inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset', COULEURS_PAIEMENT[statut], className)}>
      {STATUTS_PAIEMENT[statut]}
    </span>
  )
}

export function Avatar({ initiales, role, taille = 'md', className = '' }) {
  const tailles = { sm: 'size-7 text-[11px]', md: 'size-10 text-sm', lg: 'size-16 text-xl', xl: 'size-20 text-2xl' }
  return (
    <span
      title={role === 'owner' ? 'Propriétaire' : undefined}
      className={cx(
        'inline-flex shrink-0 items-center justify-center rounded-full font-display font-bold',
        role === 'owner' ? 'bg-speed text-marine' : role === 'client' ? 'bg-marine-100 text-marine-700' : 'bg-linge-100 text-linge-700',
        tailles[taille],
        className,
      )}
    >
      {initiales}
    </span>
  )
}

/* ------------------------------------------------------------------ Contrôles */

/** Groupe de boutons à choix unique (mode de paiement, statut...). */
export function Choix({ options, valeur, onChange, className = '', colonnes }) {
  return (
    <div
      role="radiogroup"
      className={cx('grid gap-2', className)}
      // colonnes={false} : la grille est définie par className (ex. disposition responsive).
      style={colonnes === false ? undefined : { gridTemplateColumns: `repeat(${colonnes ?? options.length}, minmax(0, 1fr))` }}
    >
      {options.map((o) => {
        const actif = o.cle === valeur
        return (
          <button
            key={o.cle}
            type="button"
            role="radio"
            aria-checked={actif}
            onClick={() => onChange(o.cle)}
            className={cx(
              'min-h-12 rounded-xl border px-2 py-2 text-sm font-semibold leading-tight transition',
              actif
                ? 'border-marine bg-marine text-white shadow-sm'
                : 'border-marine-200 bg-white text-marine-600 hover:border-marine-300 hover:bg-marine-50',
            )}
          >
            {o.libelle}
            {o.detail ? (
              <span className={cx('mt-1 block text-xs font-normal', actif ? 'text-marine-200' : 'text-marine-400')}>{o.detail}</span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}

export function Interrupteur({ actif, onChange, libelle, description }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={actif}
      onClick={() => onChange(!actif)}
      className="flex w-full items-center justify-between gap-4 rounded-xl text-left"
    >
      <span>
        <span className="block font-semibold text-marine">{libelle}</span>
        {description ? <span className="block text-sm text-marine-400">{description}</span> : null}
      </span>
      <span className={cx('relative h-8 w-14 shrink-0 rounded-full transition', actif ? 'bg-linge-600' : 'bg-marine-200')}>
        <span className={cx('absolute top-1 size-6 rounded-full bg-white shadow transition-all', actif ? 'left-7' : 'left-1')} />
      </span>
    </button>
  )
}

export function MessageErreur({ children, className = '' }) {
  if (!children) return null
  return <p className={cx('mt-1.5 text-sm font-medium text-red-700', className)}>{children}</p>
}

/* ------------------------------------------------------------------ Modale */

export function Modale({ ouverte, onFermer, titre, children, pied, largeur = 'max-w-2xl' }) {
  const panneau = useRef(null)
  const fermer = useRef(onFermer)
  useEffect(() => {
    fermer.current = onFermer
  })

  // Dépend uniquement de `ouverte` : l'actualisation automatique ne doit pas voler le focus d'un champ.
  useEffect(() => {
    if (!ouverte) return undefined
    const surTouche = (e) => e.key === 'Escape' && fermer.current()
    document.addEventListener('keydown', surTouche)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panneau.current?.focus()
    return () => {
      document.removeEventListener('keydown', surTouche)
      document.body.style.overflow = overflow
    }
  }, [ouverte])

  if (!ouverte) return null

  return (
    // Les événements React remontent l'arbre des composants : une modale ouverte depuis une carte
    // cliquable ne doit pas déclencher le clic de la carte.
    <div
      className="anim-fondu fixed inset-0 z-50 flex items-end justify-center bg-marine-900/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-6"
      onMouseDown={onFermer}
      onClick={(e) => e.stopPropagation()}
    >
      <div
        ref={panneau}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        onMouseDown={(e) => e.stopPropagation()}
        className={cx('anim-apparition flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl outline-none sm:rounded-3xl', largeur)}
      >
        <div className="flex items-start justify-between gap-4 border-b border-marine-100 px-5 py-4 sm:px-6">
          <div className="min-w-0 flex-1">{titre}</div>
          <button type="button" onClick={onFermer} aria-label="Fermer" className="-mr-2 grid size-10 place-items-center rounded-full text-marine-400 hover:bg-marine-50 hover:text-marine">
            <X className="size-5" />
          </button>
        </div>
        <div className="defilement-fin flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        {pied ? <div className="border-t border-marine-100 bg-marine-50/60 px-5 py-4 sm:px-6">{pied}</div> : null}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ Notifications */

const NotificationsContext = createContext(() => {})

export function NotificationsProvider({ children }) {
  const [liste, setListe] = useState([])

  const notifier = useCallback((message, type = 'succes') => {
    const id = Math.random().toString(36).slice(2)
    setListe((l) => [...l.slice(-2), { id, message, type }])
    setTimeout(() => setListe((l) => l.filter((n) => n.id !== id)), type === 'erreur' ? 6000 : 3500)
  }, [])

  return (
    <NotificationsContext.Provider value={notifier}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4 lg:bottom-6">
        {liste.map((n) => (
          <div
            key={n.id}
            role="status"
            className={cx(
              'anim-apparition pointer-events-auto max-w-md rounded-xl px-4 py-3 text-sm font-medium shadow-lg',
              n.type === 'erreur' ? 'bg-red-700 text-white' : 'bg-marine text-white',
            )}
          >
            {n.message}
          </div>
        ))}
      </div>
    </NotificationsContext.Provider>
  )
}

export const useNotifier = () => useContext(NotificationsContext)

/* ------------------------------------------------------------------ Divers */

export function EnTetePage({ titre, sousTitre, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{titre}</h1>
        {sousTitre ? <p className="mt-1 text-marine-400 first-letter:uppercase">{sousTitre}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  )
}

export function Vide({ icone: Icone, titre, children }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      {Icone ? (
        <span className="mb-3 grid size-12 place-items-center rounded-full bg-marine-50 text-marine-300">
          <Icone className="size-6" />
        </span>
      ) : null}
      <p className="font-semibold text-marine-600">{titre}</p>
      {children ? <p className="mt-1 max-w-sm text-sm text-marine-400">{children}</p> : null}
    </div>
  )
}

export function Chargement() {
  return (
    <div className="grid place-items-center py-20 text-marine-300">
      <Rouage className="size-8" />
    </div>
  )
}

/** Icône WhatsApp (non fournie par la bibliothèque d'icônes). */
export function IconeWhatsApp({ className = 'size-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.88-.79-1.48-1.76-1.66-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.08.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.18-1.41-.08-.13-.27-.2-.57-.35M12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.31l-.34-.2-3.57.93.96-3.48-.23-.36a9.43 9.43 0 0 1-1.44-5.02c0-5.2 4.24-9.44 9.45-9.44 2.52 0 4.9.99 6.68 2.77a9.37 9.37 0 0 1 2.76 6.68c0 5.2-4.24 9.43-9.46 9.43M20.1 3.9A11.3 11.3 0 0 0 12.05.56C5.78.56.67 5.67.67 11.95c0 2 .52 3.96 1.52 5.69L.57 23.5l6-1.57a11.4 11.4 0 0 0 5.47 1.4h.01c6.27 0 11.38-5.11 11.38-11.39 0-3.04-1.18-5.9-3.33-8.05" />
    </svg>
  )
}
