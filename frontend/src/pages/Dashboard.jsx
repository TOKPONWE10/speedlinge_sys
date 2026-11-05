import { AlertTriangle, Bell, Inbox, Plus, Search, ShoppingBasket, Wallet, WashingMachine } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useSession } from '../lib/session'
import { CarteCommande, FicheCommande } from '../components/Commandes'
import { Bouton, Chargement, EnTetePage, PASTILLE_STATUT, cx, useNotifier } from '../components/ui'
import { demanderNotifications, notificationsProposables, reinitialiserTitre, suivreCommandesPretes } from '../lib/alerte'
import { api } from '../lib/api'
import { STATUTS, dateLongue, fcfa, nb, normaliser, statut as infoStatut } from '../lib/format'
import { usePolling } from '../lib/usePolling'

function Statistique({ icone: Icone, libelle, valeur, detail, accent = 'marine', to }) {
  const couleurs = {
    marine: 'bg-marine-50 text-marine-600',
    orange: 'bg-speed-100 text-speed-700',
    bleu: 'bg-linge-100 text-linge-700',
    alerte: 'bg-red-100 text-red-700',
  }
  const Conteneur = to ? Link : 'div'

  return (
    <Conteneur to={to} className={cx('carte block p-4 sm:p-5', to && 'transition hover:border-marine-200 hover:shadow-md')}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm leading-snug text-marine-500">{libelle}</p>
        <span className={cx('grid size-9 shrink-0 place-items-center rounded-lg', couleurs[accent])}>
          <Icone className="size-5" />
        </span>
      </div>
      <p className="chiffres mt-1 text-[26px] leading-tight font-bold">{valeur}</p>
      {detail ? <p className="mt-0.5 line-clamp-2 text-xs text-marine-400">{detail}</p> : null}
    </Conteneur>
  )
}

/** Recherche au retrait : le client donne son nom, son numéro ou le numéro de commande. */
function filtrer(commandes, recherche) {
  const texte = normaliser(recherche.trim())
  if (!texte) return commandes
  const chiffres = recherche.replace(/\D/g, '')
  return commandes.filter(
    (c) =>
      normaliser(c.client?.nom ?? '').includes(texte) ||
      normaliser(c.numero).includes(texte) ||
      (chiffres.length >= 3 && (c.client?.telephone ?? '').includes(chiffres)),
  )
}

export default function Dashboard() {
  const naviguer = useNavigate()
  const notifier = useNotifier()
  const { estProprietaire } = useSession()
  const { donnees, erreur, recharger, modifier } = usePolling(() => api('/dashboard'))
  const [ouverte, setOuverte] = useState(null)
  const [enCours, setEnCours] = useState(null)
  const [recherche, setRecherche] = useState('')
  const [proposerAlertes, setProposerAlertes] = useState(() => notificationsProposables())
  const pretesConnues = useRef(null)

  // Le propriétaire est prévenu (son + compteur dans l'onglet) dès qu'une lessive est prête.
  useEffect(() => {
    if (donnees) pretesConnues.current = suivreCommandesPretes(donnees.commandes, pretesConnues.current, estProprietaire)
  }, [donnees, estProprietaire])

  useEffect(() => reinitialiserTitre, [])

  const remplacer = (commande) =>
    modifier((d) => d && { ...d, commandes: d.commandes.map((c) => (c.id === commande.id ? commande : c)) })

  const avancer = async (commande) => {
    // Retrait d'une commande pas entièrement payée : ouvrir la fiche pour encaisser le solde.
    if (commande.statut === 'pret' && commande.reste_a_payer > 0) {
      setOuverte(commande)
      return
    }

    setEnCours(commande.id)
    remplacer({ ...commande, statut: commande.statut_suivant, statut_suivant: null, updated_at: new Date().toISOString() })
    try {
      const r = await api(`/commandes/${commande.id}/avancer`, { method: 'POST' })
      remplacer(r.data)
      notifier(`${r.data.numero} → ${infoStatut(r.data.statut).libelle}`)
    } catch (e) {
      notifier(e.message, 'erreur')
    } finally {
      setEnCours(null)
      recharger()
    }
  }

  if (!donnees) {
    return erreur ? <p className="py-20 text-center font-medium text-red-700">{erreur.message}</p> : <Chargement />
  }

  const { stats, produits_signales: signales } = donnees
  const commandes = filtrer(donnees.commandes, recherche)

  return (
    <>
      <EnTetePage
        titre="Tableau de bord"
        sousTitre={dateLongue()}
        actions={
          <Bouton taille="lg" onClick={() => naviguer('/depot')}>
            <Plus className="size-5" strokeWidth={2.5} />
            Nouveau dépôt
          </Bouton>
        }
      />

      {estProprietaire && proposerAlertes ? (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-marine-100 bg-white p-4">
          <Bell className="size-5 shrink-0 text-speed-700" />
          <p className="min-w-0 flex-1 text-marine-600">
            Être prévenu dès qu’une lessive est prête, même quand SpeedLinge n’est pas à l’écran.
          </p>
          <Bouton
            variante="secondaire"
            onClick={() => demanderNotifications().finally(() => setProposerAlertes(notificationsProposables()))}
          >
            Activer les alertes
          </Bouton>
        </div>
      ) : null}

      {estProprietaire && donnees.sauvegarde?.alerte ? (
        <Link to="/parametres" className="mb-4 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-800 transition hover:border-red-300">
          <AlertTriangle className="mt-0.5 size-5 shrink-0" />
          <p>
            <span className="font-semibold">Sauvegarde manquante.</span>{' '}
            {donnees.sauvegarde.derniere ? 'La dernière date de plus de 2 jours.' : 'Aucune sauvegarde n’a encore été faite.'} Ouvrez Paramètres pour la lancer.
          </p>
        </Link>
      ) : null}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Statistique icone={ShoppingBasket} libelle="Commandes du jour" valeur={nb(stats.commandes_jour)} detail={`${nb(stats.en_cours)} en cours au total`} accent="bleu" />
        <Statistique icone={Wallet} libelle="Chiffre d’affaires du jour" valeur={fcfa(stats.chiffre_affaires_jour)} detail={`Encaissé aujourd’hui : ${fcfa(stats.encaisse_jour)}`} accent="orange" />
        <Statistique icone={WashingMachine} libelle="Prêtes à retirer" valeur={nb(donnees.commandes.filter((c) => c.statut === 'pret').length)} detail="Clients à prévenir" />
        <Statistique
          icone={AlertTriangle}
          libelle="Produits à racheter"
          valeur={nb(stats.produits_signales)}
          detail={signales.length ? signales.map((a) => a.nom).join(', ') : 'Rien n’a été signalé'}
          accent={stats.produits_signales ? 'alerte' : 'marine'}
          to="/stock"
        />
      </div>

      <div className="relative mt-6 max-w-xl">
        <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-marine-300" />
        <input
          type="search"
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
          placeholder="Retrouver une commande : nom, téléphone ou SPL-…"
          className="champ h-13 pl-12"
        />
        {recherche ? (
          <p className="mt-2 text-sm text-marine-500">
            {commandes.length} commande{commandes.length > 1 ? 's' : ''} trouvée{commandes.length > 1 ? 's' : ''}
          </p>
        ) : null}
      </div>

      {/* Kanban : défilement horizontal sur petit écran, 4 colonnes sur grand écran */}
      <div className="defilement-fin -mx-4 mt-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:snap-none lg:grid-cols-4 lg:overflow-visible lg:px-0">
        {STATUTS.map((s) => {
          const colonne = commandes.filter((c) => c.statut === s.cle)
          if (s.cle === 'retire') colonne.reverse()
          return (
            <section key={s.cle} className="flex w-[82vw] max-w-[340px] shrink-0 snap-start flex-col rounded-2xl bg-marine-100/50 p-2.5 sm:w-[300px] lg:w-auto lg:max-w-none">
              <header className="flex items-center justify-between px-2 pt-1 pb-3">
                <h2 className="flex items-center gap-2 font-display font-semibold">
                  <span className={cx('size-2.5 rounded-full', PASTILLE_STATUT[s.cle])} />
                  {s.libelle}
                  {s.cle === 'retire' ? <span className="text-xs font-normal text-marine-400">aujourd’hui</span> : null}
                </h2>
                <span className="chiffres rounded-full bg-white px-2.5 py-0.5 text-sm font-semibold text-marine-500">{colonne.length}</span>
              </header>
              <div className="flex flex-1 flex-col gap-2.5">
                {colonne.length ? (
                  colonne.map((c) => (
                    <CarteCommande key={c.id} commande={c} onOuvrir={setOuverte} onAvancer={avancer} enCours={enCours === c.id} />
                  ))
                ) : (
                  <div className="grid flex-1 place-items-center rounded-xl border-2 border-dashed border-marine-200/70 px-4 py-10 text-center text-sm text-marine-400">
                    <span>
                      <Inbox className="mx-auto mb-2 size-6 text-marine-300" />
                      Aucune commande
                    </span>
                  </div>
                )}
              </div>
            </section>
          )
        })}
      </div>

      {ouverte ? (
        <FicheCommande
          initiale={donnees.commandes.find((c) => c.id === ouverte.id) ?? ouverte}
          onFermer={() => setOuverte(null)}
          onModifiee={(c) => {
            remplacer(c)
            recharger()
          }}
        />
      ) : null}
    </>
  )
}
