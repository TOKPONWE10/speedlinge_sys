import { AlertTriangle, Check, History, Package, Pencil, Plus, ShoppingCart, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Bouton, Chargement, EnTetePage, MessageErreur, Modale, Vide, cx, useNotifier } from '../components/ui'
import { ErreurApi, api } from '../lib/api'
import { dateHeure, depuis } from '../lib/format'
import { useSession } from '../lib/session'
import { usePolling } from '../lib/usePolling'

function CarteProduit({ article, onSignaler, onRegler, onDetails }) {
  const { estProprietaire } = useSession()
  const [envoi, setEnvoi] = useState(false)

  const agir = async (action) => {
    setEnvoi(true)
    try {
      await action()
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <article className={cx('carte flex flex-col p-5', article.signale && 'border-red-200 ring-1 ring-red-100')}>
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 truncate text-lg font-semibold">{article.nom}</h3>
        {article.signale ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-xs font-bold text-red-700">
            <AlertTriangle className="size-3.5" /> À racheter
          </span>
        ) : null}
      </div>

      <p className="mt-1 min-h-10 text-sm text-marine-400">
        {article.signale ? (
          <>
            Signalé {depuis(article.signale_le)}
            {article.signale_par ? ` par ${article.signale_par}` : ''}
          </>
        ) : (
          'Il en reste.'
        )}
      </p>

      <div className="mt-4 flex flex-col gap-2">
        {article.signale ? (
          estProprietaire ? (
            <Bouton taille="lg" variante="secondaire" chargement={envoi} onClick={() => agir(() => onRegler(article))}>
              <ShoppingCart className="size-5" /> Je l’ai racheté
            </Bouton>
          ) : (
            <p className="flex items-center justify-center gap-2 rounded-xl bg-marine-50 py-3 text-sm font-medium text-marine-500">
              <Check className="size-4" /> Le patron est prévenu
            </p>
          )
        ) : (
          <Bouton taille="lg" variante="danger" chargement={envoi} onClick={() => agir(() => onSignaler(article))}>
            <AlertTriangle className="size-5" /> Ce produit se termine
          </Bouton>
        )}

        <button
          type="button"
          onClick={() => onDetails(article)}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-medium text-marine-500 hover:bg-marine-50 hover:text-marine"
        >
          <History className="size-4" /> {estProprietaire ? 'Historique et modification' : 'Historique'}
        </button>
      </div>
    </article>
  )
}

function FormulaireProduit({ initial, onEnregistre, onAnnuler }) {
  const notifier = useNotifier()
  const modification = Boolean(initial)
  const [nom, setNom] = useState(initial?.nom ?? '')
  const [erreur, setErreur] = useState(null)
  const [envoi, setEnvoi] = useState(false)

  const enregistrer = async (e) => {
    e.preventDefault()
    setEnvoi(true)
    setErreur(null)
    try {
      const r = modification
        ? await api(`/stock/${initial.id}`, { method: 'PUT', body: { nom } })
        : await api('/stock', { method: 'POST', body: { nom } })
      notifier(modification ? 'Produit renommé' : `« ${r.data.nom} » ajouté à la liste`)
      if (!modification) setNom('')
      onEnregistre(r.data)
    } catch (err) {
      setErreur(err)
    } finally {
      setEnvoi(false)
    }
  }

  const champErreur = erreur instanceof ErreurApi ? erreur.champ('nom') : null

  return (
    <form onSubmit={enregistrer} className="grid gap-4">
      <div>
        <label className="etiquette" htmlFor="stock-nom">Nom du produit</label>
        <input id="stock-nom" className="champ" placeholder="Ex : Eau de javel" value={nom} onChange={(e) => setNom(e.target.value)} />
        <MessageErreur>{champErreur || (erreur ? erreur.message : null)}</MessageErreur>
      </div>
      <div className="flex gap-2">
        {onAnnuler ? (
          <Bouton variante="secondaire" taille="lg" onClick={onAnnuler} className="flex-1">
            Annuler
          </Bouton>
        ) : null}
        <Bouton type="submit" taille="lg" chargement={envoi} className="flex-1">
          {modification ? 'Enregistrer' : 'Ajouter à la liste'}
        </Bouton>
      </div>
    </form>
  )
}

function DetailsProduit({ article, onFermer, onModifie }) {
  const notifier = useNotifier()
  const { estProprietaire } = useSession()
  const [edition, setEdition] = useState(false)
  const { donnees: signalements } = usePolling(
    () => api(`/stock/${article.id}/signalements`).then((r) => r.data),
    [article.id, article.signale],
  )

  const supprimer = async () => {
    if (!window.confirm(`Retirer « ${article.nom} » de la liste, avec son historique ?`)) return
    try {
      await api(`/stock/${article.id}`, { method: 'DELETE' })
      notifier(`« ${article.nom} » retiré de la liste`)
      onModifie()
      onFermer()
    } catch (e) {
      notifier(e.message, 'erreur')
    }
  }

  return (
    <Modale ouverte onFermer={onFermer} largeur="max-w-xl" titre={<h2 className="text-xl font-bold">{article.nom}</h2>}>
      {!estProprietaire ? null : edition ? (
        <FormulaireProduit
          initial={article}
          onAnnuler={() => setEdition(false)}
          onEnregistre={() => {
            setEdition(false)
            onModifie()
          }}
        />
      ) : (
        <div className="flex gap-2">
          <Bouton variante="secondaire" onClick={() => setEdition(true)}>
            <Pencil className="size-4" /> Renommer
          </Bouton>
          <Bouton variante="danger" onClick={supprimer}>
            <Trash2 className="size-4" /> Retirer de la liste
          </Bouton>
        </div>
      )}

      <h3 className="mt-6 mb-2 text-sm font-semibold tracking-wide text-marine-400 uppercase">Signalements</h3>
      {!signalements ? (
        <Chargement />
      ) : signalements.length ? (
        <ul className="divide-y divide-marine-100 rounded-2xl border border-marine-100">
          {signalements.map((s) => (
            <li key={s.id} className="flex items-start gap-3 px-4 py-3">
              <span
                className={cx(
                  'mt-0.5 grid size-9 shrink-0 place-items-center rounded-full',
                  s.regle_le ? 'bg-marine-50 text-marine-400' : 'bg-red-50 text-red-700',
                )}
              >
                {s.regle_le ? <ShoppingCart className="size-4" /> : <AlertTriangle className="size-4" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-medium">{s.regle_le ? 'Racheté' : 'En attente de rachat'}</p>
                <p className="text-sm text-marine-400">
                  Signalé {dateHeure(s.signale_le)}
                  {s.signale_par ? ` par ${s.signale_par}` : ''}
                </p>
                {s.regle_le ? (
                  <p className="text-sm text-marine-400">
                    Racheté {dateHeure(s.regle_le)}
                    {s.regle_par ? ` par ${s.regle_par}` : ''}
                  </p>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <Vide titre="Ce produit n’a jamais été signalé" />
      )}
    </Modale>
  )
}

export default function Stock() {
  const notifier = useNotifier()
  const { estProprietaire } = useSession()
  const { donnees: articles, erreur, recharger, modifier } = usePolling(() => api('/stock').then((r) => r.data))
  const [details, setDetails] = useState(null)
  const [ajout, setAjout] = useState(false)

  useEffect(() => {
    if (estProprietaire && articles && articles.length === 0) setAjout(true)
  }, [estProprietaire, articles])

  const appeler = async (article, chemin, signale, message) => {
    modifier((liste) => liste.map((a) => (a.id === article.id ? { ...a, signale } : a)))
    try {
      await api(`/stock/${article.id}/${chemin}`, { method: 'POST' })
      notifier(message)
    } catch (e) {
      notifier(e.message, 'erreur')
    } finally {
      recharger()
    }
  }

  const signaler = (article) => appeler(article, 'signaler', true, `« ${article.nom} » signalé au patron`)
  const regler = (article) => appeler(article, 'regler', false, `« ${article.nom} » racheté`)

  if (!articles) {
    return erreur ? <p className="py-20 text-center font-medium text-red-700">{erreur.message}</p> : <Chargement />
  }

  const signales = articles.filter((a) => a.signale)

  return (
    <>
      <EnTetePage
        titre="Produits"
        sousTitre="Quand un produit se termine, signalez-le : le patron le voit tout de suite."
        actions={
          estProprietaire ? (
            <Bouton taille="lg" variante={ajout ? 'secondaire' : 'primaire'} onClick={() => setAjout(!ajout)}>
              <Plus className="size-5" /> Nouveau produit
            </Bouton>
          ) : null
        }
      />

      {signales.length ? (
        <div className="mb-5 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-800">
          <AlertTriangle className="mt-0.5 size-5 shrink-0" />
          <p>
            <span className="font-semibold">
              {signales.length} produit{signales.length > 1 ? 's' : ''} à racheter :
            </span>{' '}
            {signales.map((a) => a.nom).join(', ')}.
          </p>
        </div>
      ) : null}

      {ajout && estProprietaire ? (
        <section className="carte anim-apparition mb-5 p-5 sm:p-6">
          <h2 className="mb-4 text-lg font-semibold">Ajouter un produit</h2>
          <div className="max-w-md">
            <FormulaireProduit onEnregistre={() => recharger()} onAnnuler={articles.length ? () => setAjout(false) : null} />
          </div>
        </section>
      ) : null}

      {articles.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {articles.map((a) => (
            <CarteProduit key={a.id} article={a} onSignaler={signaler} onRegler={regler} onDetails={setDetails} />
          ))}
        </div>
      ) : (
        <div className="carte">
          <Vide icone={Package} titre="Aucun produit dans la liste">
            {estProprietaire
              ? 'Ajoutez vos consommables (détergent, adoucissant, sachets, cintres…) avec le formulaire ci-dessus.'
              : 'La liste des produits est créée par le patron.'}
          </Vide>
        </div>
      )}

      {details ? (
        <DetailsProduit
          article={articles.find((a) => a.id === details.id) ?? details}
          onFermer={() => setDetails(null)}
          onModifie={recharger}
        />
      ) : null}
    </>
  )
}
