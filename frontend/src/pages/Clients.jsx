import { ArrowLeft, ChevronRight, Search, Users } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { FicheCommande, ListeArticles } from '../components/Commandes'
import { Avatar, BadgePaiement, BadgeStatut, Chargement, EnTetePage, IconeWhatsApp, LienBouton, Vide, cx } from '../components/ui'
import { api } from '../lib/api'
import { dateCourte, dateHeure, fcfa, initiales, nb, normaliser, telephone } from '../lib/format'
import { useSession } from '../lib/session'
import { usePolling } from '../lib/usePolling'
import { lienWhatsApp, salutation } from '../lib/whatsapp'

function FicheClient({ id, onRetour }) {
  const { estProprietaire } = useSession()
  const { donnees: client, erreur, recharger } = usePolling(() => api(`/clients/${id}`).then((r) => r.data), [id])
  const [commande, setCommande] = useState(null)

  if (!client) {
    return erreur ? <p className="p-8 text-center font-medium text-red-700">{erreur.message}</p> : <Chargement />
  }

  const { stats } = client

  return (
    <div className="anim-fondu">
      <button type="button" onClick={onRetour} className="mb-4 inline-flex items-center gap-2 rounded-lg py-2 pr-3 font-medium text-marine-500 hover:text-marine lg:hidden">
        <ArrowLeft className="size-5" /> Tous les clients
      </button>

      <div className="carte p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar initiales={initiales(client.nom)} role="client" taille="lg" />
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-2xl font-bold">{client.nom}</h2>
            <p className="chiffres text-lg text-marine-500">{telephone(client.telephone)}</p>
            <p className="text-sm text-marine-400">Client depuis le {new Date(client.created_at).toLocaleDateString('fr-FR')}</p>
          </div>
          {estProprietaire ? (
            <LienBouton variante="whatsapp" taille="lg" href={lienWhatsApp(client.telephone, `${salutation(client)},\n\n`)} target="_blank" rel="noreferrer">
              <IconeWhatsApp /> WhatsApp
            </LienBouton>
          ) : null}
        </div>

        <div className={cx('mt-6 grid gap-3', estProprietaire ? 'grid-cols-2 2xl:grid-cols-4' : 'grid-cols-1')}>
          {(estProprietaire
            ? [
                ['Commandes', nb(stats.nb_commandes)],
                ['Total dépensé', fcfa(stats.total_depense)],
                ['Déjà payé', fcfa(stats.total_paye)],
                ['En cours', nb(stats.en_cours)],
              ]
            : [['Commandes en cours', nb(stats.en_cours)]]
          ).map(([libelle, valeur]) => (
            <div key={libelle} className="rounded-2xl bg-marine-50/70 p-3">
              <p className="text-sm text-marine-400">{libelle}</p>
              <p className="chiffres text-xl font-bold">{valeur}</p>
            </div>
          ))}
        </div>
      </div>

      <h3 className="mt-6 mb-3 text-lg font-semibold">{estProprietaire ? 'Historique des commandes' : 'Linge encore à la boutique'}</h3>
      <div className="carte divide-y divide-marine-100 overflow-hidden">
        {client.commandes.length ? (
          client.commandes.map((c) => (
            <button key={c.id} type="button" onClick={() => setCommande(c)} className="flex w-full items-start gap-4 px-4 py-4 text-left transition hover:bg-marine-50/60 sm:px-5">
              <div className="w-24 shrink-0">
                <p className="chiffres font-bold">{c.numero}</p>
                <p className="text-sm text-marine-400">{dateCourte(c.created_at)}</p>
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <ListeArticles commande={c} />
                <div className="flex flex-wrap items-center gap-2">
                  <BadgeStatut statut={c.statut} />
                  <BadgePaiement statut={c.statut_paiement} />
                </div>
              </div>
              <p className="chiffres shrink-0 text-right font-bold">{fcfa(c.total_montant)}</p>
            </button>
          ))
        ) : (
          <Vide titre={estProprietaire ? 'Aucune commande pour ce client' : 'Aucun linge en cours pour ce client'} />
        )}
      </div>

      {commande ? (
        <FicheCommande
          initiale={client.commandes.find((c) => c.id === commande.id) ?? commande}
          onFermer={() => setCommande(null)}
          onModifiee={recharger}
        />
      ) : null}
    </div>
  )
}

export default function Clients() {
  const { id } = useParams()
  const naviguer = useNavigate()
  const { estProprietaire } = useSession()
  const [recherche, setRecherche] = useState('')
  const { donnees, erreur } = usePolling(() => api('/clients').then((r) => r.data))

  // Filtrage local, insensible aux accents : "aicha" trouve "Aïcha", "9745" trouve "01 97 45 23 10".
  const clients = useMemo(() => {
    if (!donnees) return []
    const texte = normaliser(recherche.trim())
    const chiffres = recherche.replace(/\D/g, '')
    if (!texte) return donnees
    return donnees.filter((c) => normaliser(c.nom).includes(texte) || (chiffres.length >= 2 && c.telephone.includes(chiffres)))
  }, [donnees, recherche])

  return (
    <>
      <EnTetePage titre="Clients" sousTitre={donnees ? `${nb(donnees.length)} client${donnees.length > 1 ? 's' : ''} enregistré${donnees.length > 1 ? 's' : ''}` : ' '} />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(320px,420px)_minmax(0,1fr)]">
        <div className={cx('lg:sticky lg:top-8', id && 'hidden lg:block')}>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-marine-300" />
            <input
              type="search"
              className="champ h-14 pl-12 text-lg"
              placeholder="Rechercher par nom ou téléphone"
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
            />
          </div>

          <div className="carte defilement-fin mt-3 divide-y divide-marine-100 overflow-hidden lg:max-h-[calc(100dvh-230px)] lg:overflow-y-auto">
            {!donnees ? (
              erreur ? <p className="p-6 text-center text-red-700">{erreur.message}</p> : <Chargement />
            ) : clients.length ? (
              clients.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => naviguer(`/clients/${c.id}`)}
                  className={cx('flex w-full items-center gap-3 px-4 py-3.5 text-left transition', String(c.id) === id ? 'bg-speed-50' : 'hover:bg-marine-50/60')}
                >
                  <Avatar initiales={initiales(c.nom)} role="client" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{c.nom}</p>
                    <p className="chiffres text-sm text-marine-400">{telephone(c.telephone)}</p>
                  </div>
                  <div className="text-right">
                    {estProprietaire ? (
                      <>
                        <p className="chiffres text-sm font-semibold">{fcfa(c.total_depense)}</p>
                        <p className="text-xs text-marine-400">
                          {c.nb_commandes} cde{c.nb_commandes > 1 ? 's' : ''}
                          {c.derniere_commande ? ` · ${dateHeure(c.derniere_commande.replace(' ', 'T')).split(',')[0]}` : ''}
                        </p>
                      </>
                    ) : c.en_cours ? (
                      <p className="rounded-full bg-linge-50 px-2.5 py-0.5 text-xs font-semibold text-linge-700">
                        {c.en_cours} en cours
                      </p>
                    ) : null}
                  </div>
                  <ChevronRight className="size-4 text-marine-300" />
                </button>
              ))
            ) : (
              <Vide icone={Users} titre="Aucun client trouvé">
                {recherche ? 'Vérifiez l’orthographe ou le numéro.' : 'Les clients sont créés automatiquement lors d’un dépôt.'}
              </Vide>
            )}
          </div>
        </div>

        <div className={cx(!id && 'hidden lg:block')}>
          {id ? (
            <FicheClient key={id} id={id} onRetour={() => naviguer('/clients')} />
          ) : (
            <div className="carte">
              <Vide icone={Users} titre="Sélectionnez un client">
                {estProprietaire
                  ? 'Sa fiche, ses statistiques et l’historique de ses commandes s’afficheront ici.'
                  : 'Sa fiche et le linge encore à la boutique s’afficheront ici.'}
              </Vide>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
