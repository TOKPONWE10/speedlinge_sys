import { AlertTriangle, ArrowDownLeft, ArrowUpRight, History, Minus, Package, Pencil, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Bouton, Chargement, EnTetePage, MessageErreur, Modale, Vide, cx, useNotifier } from '../components/ui'
import { ErreurApi, api } from '../lib/api'
import { dateHeure, nb } from '../lib/format'
import { useSession } from '../lib/session'
import { usePolling } from '../lib/usePolling'

function BarreNiveau({ article }) {
  // Échelle : 3 × le seuil d'alerte (ou la quantité si elle est plus grande).
  const echelle = Math.max(article.seuil_alerte * 3, article.quantite_actuelle, 1)
  const niveau = Math.min(100, (article.quantite_actuelle / echelle) * 100)
  const seuil = Math.min(100, (article.seuil_alerte / echelle) * 100)

  return (
    <div className="relative mt-3 h-3 rounded-full bg-marine-100" role="meter" aria-valuenow={article.quantite_actuelle} aria-valuemin={0} aria-valuemax={echelle}>
      <div
        className={cx('h-full rounded-full transition-all duration-500', article.stock_bas ? 'bg-red-500' : niveau < seuil * 1.5 ? 'bg-speed' : 'bg-linge')}
        style={{ width: `${Math.max(niveau, article.quantite_actuelle > 0 ? 2 : 0)}%` }}
      />
      {article.seuil_alerte > 0 ? (
        <div className="absolute -top-1 -bottom-1 w-0.5 rounded bg-marine-400" style={{ left: `${seuil}%` }} title={`Seuil d’alerte : ${nb(article.seuil_alerte)}`} />
      ) : null}
    </div>
  )
}

function CarteArticle({ article, onMouvement, onDetails }) {
  const { estProprietaire } = useSession()
  const [pas, setPas] = useState('1')
  const quantite = Number(pas.replace(',', '.')) || 0

  return (
    <article className={cx('carte flex flex-col p-5', article.stock_bas && 'border-red-200 ring-1 ring-red-100')}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-lg font-semibold">{article.nom}</h3>
          <p className="text-sm text-marine-400">
            Seuil d’alerte : {nb(article.seuil_alerte)} {article.unite}
          </p>
          {article.conso_base ? (
            <p className="text-xs font-medium text-linge-700">
              Auto : −{nb(article.conso_quantite)} {article.unite} par {{ depot: 'dépôt', piece: 'pièce lavée', livraison: 'livraison' }[article.conso_base]}
            </p>
          ) : null}
        </div>
        {article.stock_bas ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-xs font-bold text-red-700">
            <AlertTriangle className="size-3.5" /> Stock bas
          </span>
        ) : null}
      </div>

      <p className="mt-4">
        <span className={cx('chiffres text-4xl font-bold', article.stock_bas && 'text-red-700')}>{nb(article.quantite_actuelle)}</span>
        <span className="ml-2 text-marine-400">{article.unite}</span>
      </p>

      <BarreNiveau article={article} />

      <div className="mt-5 flex items-center gap-2">
        <button
          type="button"
          onClick={() => onMouvement(article, 'sortie', quantite)}
          disabled={!quantite || article.quantite_actuelle < quantite}
          aria-label={`Retirer ${pas} ${article.unite}`}
          className="grid size-12 place-items-center rounded-xl border border-marine-200 bg-white transition hover:bg-marine-50 active:scale-95 disabled:opacity-30"
        >
          <Minus className="size-5" strokeWidth={2.5} />
        </button>
        <label className="relative flex-1">
          <span className="sr-only">Quantité à ajouter ou retirer</span>
          <input
            type="text"
            inputMode="decimal"
            value={pas}
            onChange={(e) => setPas(e.target.value.replace(/[^\d.,]/g, ''))}
            onFocus={(e) => e.target.select()}
            className="chiffres h-12 w-full rounded-xl border border-marine-200 bg-white pr-14 text-center text-lg font-bold outline-none focus:border-linge focus:ring-4 focus:ring-linge-100"
          />
          <span className="pointer-events-none absolute top-1/2 right-3 max-w-12 -translate-y-1/2 truncate text-xs text-marine-400">{article.unite}</span>
        </label>
        <button
          type="button"
          onClick={() => onMouvement(article, 'entree', quantite)}
          disabled={!quantite}
          aria-label={`Ajouter ${pas} ${article.unite}`}
          className="grid size-12 place-items-center rounded-xl bg-linge-600 text-white transition hover:bg-linge-700 active:scale-95 disabled:opacity-30"
        >
          <Plus className="size-5" strokeWidth={2.5} />
        </button>
      </div>

      <button type="button" onClick={() => onDetails(article)} className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-medium text-marine-500 hover:bg-marine-50 hover:text-marine">
        <History className="size-4" /> {estProprietaire ? 'Historique et modification' : 'Historique'}
      </button>
    </article>
  )
}

function FormulaireArticle({ initial, onEnregistre, onAnnuler }) {
  const notifier = useNotifier()
  const modification = Boolean(initial)
  const [f, setF] = useState({
    nom: initial?.nom ?? '',
    unite: initial?.unite ?? '',
    quantite_actuelle: '',
    seuil_alerte: initial ? String(initial.seuil_alerte) : '',
    conso_quantite: initial?.conso_quantite ? String(initial.conso_quantite) : '',
    conso_base: initial?.conso_base ?? 'depot',
  })
  const [erreur, setErreur] = useState(null)
  const [envoi, setEnvoi] = useState(false)
  const maj = (champ) => (e) => setF({ ...f, [champ]: e.target.value })
  const nombre = (v) => Number(String(v).replace(',', '.'))

  const enregistrer = async (e) => {
    e.preventDefault()
    setEnvoi(true)
    setErreur(null)
    try {
      const conso = nombre(f.conso_quantite || 0)
      const corps = {
        nom: f.nom,
        unite: f.unite,
        seuil_alerte: nombre(f.seuil_alerte || 0),
        conso_quantite: conso > 0 ? conso : null,
        conso_base: conso > 0 ? f.conso_base : null,
      }
      const r = modification
        ? await api(`/stock/${initial.id}`, { method: 'PUT', body: corps })
        : await api('/stock', { method: 'POST', body: { ...corps, quantite_actuelle: nombre(f.quantite_actuelle || 0) } })
      notifier(modification ? 'Article modifié' : `« ${r.data.nom} » ajouté au stock`)
      if (!modification) setF({ nom: '', unite: '', quantite_actuelle: '', seuil_alerte: '', conso_quantite: '', conso_base: 'depot' })
      onEnregistre(r.data)
    } catch (err) {
      setErreur(err)
    } finally {
      setEnvoi(false)
    }
  }

  const champErreur = (nom) => (erreur instanceof ErreurApi ? erreur.champ(nom) : null)

  return (
    <form onSubmit={enregistrer} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label className="etiquette" htmlFor="stock-nom">Nom de l’article</label>
        <input id="stock-nom" className="champ" placeholder="Ex : Eau de javel" value={f.nom} onChange={maj('nom')} />
        <MessageErreur>{champErreur('nom')}</MessageErreur>
      </div>
      <div>
        <label className="etiquette" htmlFor="stock-unite">Unité</label>
        <input id="stock-unite" className="champ" placeholder="litres, pièces…" list="unites" value={f.unite} onChange={maj('unite')} />
        <datalist id="unites">
          {['litres', 'pièces', 'kg', 'flacons', 'paquets', 'bidons'].map((u) => (
            <option key={u} value={u} />
          ))}
        </datalist>
        <MessageErreur>{champErreur('unite')}</MessageErreur>
      </div>
      <div>
        <label className="etiquette" htmlFor="stock-seuil">Seuil d’alerte</label>
        <input id="stock-seuil" className="champ chiffres" inputMode="decimal" placeholder="0" value={f.seuil_alerte} onChange={maj('seuil_alerte')} />
        <MessageErreur>{champErreur('seuil_alerte')}</MessageErreur>
      </div>
      {!modification ? (
        <div className="sm:col-span-2">
          <label className="etiquette" htmlFor="stock-quantite">Quantité actuelle</label>
          <input id="stock-quantite" className="champ chiffres" inputMode="decimal" placeholder="0" value={f.quantite_actuelle} onChange={maj('quantite_actuelle')} />
          <MessageErreur>{champErreur('quantite_actuelle')}</MessageErreur>
        </div>
      ) : null}
      <div className="rounded-2xl bg-marine-50/70 p-4 sm:col-span-2">
        <label className="etiquette" htmlFor="stock-conso">Consommation automatique (facultatif)</label>
        <p className="mb-3 text-sm text-marine-400">Retirée du stock quand une commande part « En lavage ». Laissez vide pour gérer à la main.</p>
        <div className="flex flex-wrap items-center gap-2">
          <input id="stock-conso" className="champ chiffres w-28" inputMode="decimal" placeholder="0" value={f.conso_quantite} onChange={maj('conso_quantite')} />
          <span className="text-marine-500">{f.unite || 'unité(s)'} par</span>
          <select className="champ w-auto" value={f.conso_base} onChange={maj('conso_base')} aria-label="Base de consommation">
            <option value="depot">dépôt</option>
            <option value="piece">pièce lavée</option>
            <option value="livraison">livraison</option>
          </select>
        </div>
        <MessageErreur>{champErreur('conso_quantite') || champErreur('conso_base')}</MessageErreur>
      </div>
      {erreur && !champErreur('nom') && !champErreur('unite') && !champErreur('seuil_alerte') && !champErreur('quantite_actuelle') ? (
        <MessageErreur className="sm:col-span-2">{erreur.message}</MessageErreur>
      ) : null}
      <div className="flex gap-2 sm:col-span-2">
        {onAnnuler ? (
          <Bouton variante="secondaire" taille="lg" onClick={onAnnuler} className="flex-1">
            Annuler
          </Bouton>
        ) : null}
        <Bouton type="submit" taille="lg" chargement={envoi} className="flex-1">
          {modification ? 'Enregistrer' : 'Ajouter au stock'}
        </Bouton>
      </div>
    </form>
  )
}

function DetailsArticle({ article, onFermer, onModifie }) {
  const notifier = useNotifier()
  const { estProprietaire } = useSession()
  const [edition, setEdition] = useState(false)
  const { donnees: mouvements } = usePolling(() => api(`/stock/${article.id}/mouvements`).then((r) => r.data), [article.id, article.quantite_actuelle])

  const supprimer = async () => {
    if (!window.confirm(`Supprimer « ${article.nom} » et tout son historique ?`)) return
    try {
      await api(`/stock/${article.id}`, { method: 'DELETE' })
      notifier(`« ${article.nom} » supprimé`)
      onModifie()
      onFermer()
    } catch (e) {
      notifier(e.message, 'erreur')
    }
  }

  return (
    <Modale
      ouverte
      onFermer={onFermer}
      largeur="max-w-xl"
      titre={
        <div>
          <h2 className="text-xl font-bold">{article.nom}</h2>
          <p className="text-sm text-marine-400">
            {nb(article.quantite_actuelle)} {article.unite} en stock · seuil {nb(article.seuil_alerte)}
          </p>
        </div>
      }
    >
      {!estProprietaire ? null : edition ? (
        <FormulaireArticle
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
            <Pencil className="size-4" /> Modifier
          </Bouton>
          <Bouton variante="danger" onClick={supprimer}>
            <Trash2 className="size-4" /> Supprimer
          </Bouton>
        </div>
      )}

      <h3 className="mt-6 mb-2 text-sm font-semibold tracking-wide text-marine-400 uppercase">Mouvements</h3>
      {!mouvements ? (
        <Chargement />
      ) : mouvements.length ? (
        <ul className="divide-y divide-marine-100 rounded-2xl border border-marine-100">
          {mouvements.map((m) => (
            <li key={m.id} className="flex items-center gap-3 px-4 py-3">
              <span className={cx('grid size-9 place-items-center rounded-full', m.type === 'entree' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700')}>
                {m.type === 'entree' ? <ArrowDownLeft className="size-4" /> : <ArrowUpRight className="size-4" />}
              </span>
              <div className="flex-1">
                <p className="font-medium">
                  {m.type === 'entree' ? 'Entrée' : 'Sortie'}
                  {m.commande ? <span className="ml-2 rounded-md bg-linge-50 px-1.5 py-0.5 text-xs font-semibold text-linge-700">Auto · {m.commande}</span> : null}
                </p>
                <p className="text-sm text-marine-400">
                  {dateHeure(m.date)} · {m.employe ?? '—'}
                </p>
              </div>
              <span className={cx('chiffres font-bold', m.type === 'entree' ? 'text-emerald-700' : 'text-rose-700')}>
                {m.type === 'entree' ? '+' : '−'}
                {nb(m.quantite)} {article.unite}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <Vide titre="Aucun mouvement enregistré" />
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

  const mouvement = async (article, type, quantite) => {
    if (!quantite) return
    const delta = type === 'entree' ? quantite : -quantite
    modifier((liste) =>
      liste.map((a) => {
        if (a.id !== article.id) return a
        const nouvelle = Math.round((a.quantite_actuelle + delta) * 100) / 100
        return { ...a, quantite_actuelle: nouvelle, stock_bas: nouvelle < a.seuil_alerte }
      }),
    )
    try {
      await api(`/stock/${article.id}/mouvements`, { method: 'POST', body: { type, quantite } })
    } catch (e) {
      notifier(e instanceof ErreurApi ? e.champ('quantite') || e.message : e.message, 'erreur')
    } finally {
      recharger()
    }
  }

  if (!articles) {
    return erreur ? <p className="py-20 text-center font-medium text-red-700">{erreur.message}</p> : <Chargement />
  }

  const bas = articles.filter((a) => a.stock_bas)

  return (
    <>
      <EnTetePage
        titre="Stock"
        sousTitre="Consommables de la buanderie. Chaque ajout ou retrait est enregistré."
        actions={
          estProprietaire ? (
            <Bouton taille="lg" variante={ajout ? 'secondaire' : 'primaire'} onClick={() => setAjout(!ajout)}>
              <Plus className="size-5" /> Nouvel article
            </Bouton>
          ) : null
        }
      />

      {bas.length ? (
        <div className="mb-5 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-800">
          <AlertTriangle className="mt-0.5 size-5 shrink-0" />
          <p>
            <span className="font-semibold">
              {bas.length} article{bas.length > 1 ? 's' : ''} sous le seuil d’alerte :
            </span>{' '}
            {bas.map((a) => a.nom).join(', ')}. Pensez à réapprovisionner.
          </p>
        </div>
      ) : null}

      {ajout && estProprietaire ? (
        <section className="carte anim-apparition mb-5 p-5 sm:p-6">
          <h2 className="mb-4 text-lg font-semibold">Ajouter un article de stock</h2>
          <div className="max-w-2xl">
            <FormulaireArticle onEnregistre={() => recharger()} onAnnuler={articles.length ? () => setAjout(false) : null} />
          </div>
        </section>
      ) : null}

      {articles.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {articles.map((a) => (
            <CarteArticle key={a.id} article={a} onMouvement={mouvement} onDetails={setDetails} />
          ))}
        </div>
      ) : (
        <div className="carte">
          <Vide icone={Package} titre="Aucun article suivi">
            {estProprietaire
              ? 'Ajoutez vos consommables (détergent, adoucissant, cintres…) avec le formulaire ci-dessus.'
              : 'La liste des produits est créée par le propriétaire.'}
          </Vide>
        </div>
      )}

      {details ? (
        <DetailsArticle
          article={articles.find((a) => a.id === details.id) ?? details}
          onFermer={() => setDetails(null)}
          onModifie={recharger}
        />
      ) : null}
    </>
  )
}
