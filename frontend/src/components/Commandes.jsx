import { ArrowRight, Check, Clock, ShieldCheck, StickyNote, Truck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ErreurApi, api } from '../lib/api'
import {
  MODES_PAIEMENT,
  STATUTS,
  categorie,
  dateHeure,
  depuis,
  estOption,
  fcfa,
  libelleLigne,
  modePaiement,
  nbPieces,
  statut as infoStatut,
  telephone,
} from '../lib/format'
import { useSession } from '../lib/session'
import { formule as infoFormule, useTarifs } from '../lib/tarifs'
import { usePolling } from '../lib/usePolling'
import { lienWhatsApp, messageCommandePrete } from '../lib/whatsapp'
import {
  Avatar,
  BadgePaiement,
  BadgeStatut,
  Bouton,
  Choix,
  IconeWhatsApp,
  LienBouton,
  MessageErreur,
  Modale,
  cx,
  useNotifier,
} from './ui'

/* ------------------------------------------------------------------ WhatsApp */

/** Aperçu du message « lessive prête », modifiable avant d'ouvrir WhatsApp. */
function EnvoiWhatsApp({ commande, onFermer }) {
  const parametres = useTarifs()?.parametres
  const [message, setMessage] = useState(() => messageCommandePrete(commande, parametres))

  useEffect(() => {
    if (parametres) setMessage(messageCommandePrete(commande, parametres))
    // Le message n'est régénéré qu'à l'arrivée des réglages, pour ne pas écraser une modification.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parametres])

  return (
    <Modale
      ouverte
      largeur="max-w-lg"
      onFermer={onFermer}
      titre={
        <div>
          <h2 className="text-xl font-bold">Prévenir {commande.client?.nom}</h2>
          <p className="chiffres text-sm text-marine-400">
            {commande.numero} · {telephone(commande.client?.telephone)}
          </p>
        </div>
      }
      pied={
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-marine-400">Il restera à appuyer sur « Envoyer » dans WhatsApp.</p>
          <LienBouton variante="whatsapp" taille="lg" href={lienWhatsApp(commande.client.telephone, message)} target="_blank" rel="noreferrer" onClick={() => setTimeout(onFermer, 300)}>
            <IconeWhatsApp /> Ouvrir WhatsApp
          </LienBouton>
        </div>
      }
    >
      <label htmlFor="message-whatsapp" className="etiquette">Message (vous pouvez le modifier)</label>
      <textarea
        id="message-whatsapp"
        rows={16}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        className="champ resize-y bg-[#f0fdf4] font-sans text-[15px] leading-relaxed"
      />
    </Modale>
  )
}

/** Bouton réservé au propriétaire, sur les commandes prêtes. */
export function BoutonWhatsAppCommande({ commande, taille = 'sm', className = '', libelle = 'WhatsApp' }) {
  const { estProprietaire } = useSession()
  const [ouvert, setOuvert] = useState(false)
  if (!estProprietaire || commande.statut !== 'pret' || !commande.client) return null

  return (
    <>
      <Bouton
        variante="whatsapp"
        taille={taille}
        className={className}
        onClick={(e) => {
          e.stopPropagation()
          setOuvert(true)
        }}
      >
        <IconeWhatsApp className="size-4" />
        {libelle}
      </Bouton>
      {ouvert ? <EnvoiWhatsApp commande={commande} onFermer={() => setOuvert(false)} /> : null}
    </>
  )
}

/* ------------------------------------------------------------------ Carte Kanban */

/** Pièces déposées + options (séchage, repassage, pressing) d'une commande. */
export function ListeArticles({ commande, className = '' }) {
  const pieces = commande.articles.filter((a) => !estOption(a.categorie))
  const options = commande.articles.filter((a) => estOption(a.categorie))

  return (
    <div className={cx('flex flex-wrap gap-1.5', className)}>
      {pieces.map((a) => (
        <span key={a.categorie} className="rounded-md bg-marine-50 px-2 py-0.5 text-xs font-medium text-marine-600">
          {categorie(a.categorie, a.libelle)} <span className="chiffres font-semibold text-marine">×{a.quantite}</span>
        </span>
      ))}
      {options.map((a) => (
        <span key={a.categorie} className="rounded-md bg-speed-50 px-2 py-0.5 text-xs font-semibold text-speed-700">
          {categorie(a.categorie, a.libelle)}
          {a.categorie === 'sechage' ? null : <span className="chiffres"> ×{a.quantite}</span>}
        </span>
      ))}
    </div>
  )
}

export function CarteCommande({ commande, onOuvrir, onAvancer, enCours }) {
  const suivant = commande.statut_suivant ? infoStatut(commande.statut_suivant) : null

  return (
    <article onClick={() => onOuvrir(commande)} className="carte group cursor-pointer p-4 transition hover:border-marine-200 hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="chiffres text-[15px] font-bold tracking-tight">{commande.numero}</p>
          <p className="truncate font-semibold text-marine-700">{commande.client?.nom}</p>
        </div>
        <Avatar initiales={commande.employe?.initiales} role={commande.employe?.role} taille="sm" />
      </div>

      <ListeArticles commande={commande} className="mt-3" />

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-marine-400">
        <span className="inline-flex items-center gap-1" title={dateHeure(commande.created_at)}>
          <Clock className="size-3.5" />
          {commande.statut === 'retire' ? dateHeure(commande.updated_at) : depuis(commande.created_at)}
        </span>
        {commande.livraison ? (
          <span className="inline-flex items-center gap-1 font-medium text-linge-700">
            <Truck className="size-3.5" /> Livraison
          </span>
        ) : null}
        {commande.note ? (
          <span className="inline-flex items-center gap-1 font-medium text-amber-700" title={commande.note}>
            <StickyNote className="size-3.5" /> Commentaire
          </span>
        ) : null}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-marine-100 pt-3">
        <span className="chiffres text-lg font-bold">{fcfa(commande.total_montant)}</span>
        <BadgePaiement statut={commande.statut_paiement} />
      </div>

      {suivant || commande.statut === 'pret' ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <BoutonWhatsAppCommande commande={commande} className="grow basis-28" />
          {suivant ? (
            <Bouton
              variante={commande.statut === 'pret' ? 'marine' : 'secondaire'}
              taille="sm"
              className="grow basis-28"
              chargement={enCours}
              onClick={(e) => {
                e.stopPropagation()
                onAvancer(commande)
              }}
            >
              {suivant.libelle}
              <ArrowRight className="size-4" />
            </Bouton>
          ) : null}
        </div>
      ) : null}
    </article>
  )
}

/* ------------------------------------------------------------------ Fiche commande */

function Etapes({ statut }) {
  const index = STATUTS.findIndex((s) => s.cle === statut)
  return (
    <ol className="grid grid-cols-4 gap-1.5">
      {STATUTS.map((s, i) => (
        <li key={s.cle}>
          <div className={cx('h-1.5 rounded-full', i <= index ? (i === 3 ? 'bg-emerald-500' : 'bg-speed') : 'bg-marine-100')} />
          <p className={cx('mt-1.5 text-xs font-semibold', i === index ? 'text-marine' : i < index ? 'text-marine-400' : 'text-marine-300')}>
            {s.libelle}
          </p>
        </li>
      ))}
    </ol>
  )
}

/** Points à contrôler sur la capture d'écran d'un paiement mobile. */
function VerificationCapture({ montant, verifie, onChange }) {
  const beneficiaire = useTarifs()?.parametres?.momo_beneficiaire
  const aujourdhui = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
  const points = [
    ['Date', `aujourd’hui (${aujourdhui})`],
    ['Heure', 'récente, cohérente avec l’arrivée du client'],
    ['Montant', `au moins ${fcfa(montant)}`],
    ['Envoyé à', beneficiaire || 'le compte SpeedLinge'],
  ]

  return (
    <div className="anim-fondu mt-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
      <p className="mb-2 flex items-center gap-2 font-semibold">
        <ShieldCheck className="size-4" /> Vérifiez la capture du client
      </p>
      <ul className="space-y-1">
        {points.map(([libelle, valeur]) => (
          <li key={libelle}>
            <span className="font-semibold">{libelle} :</span> {valeur}
          </li>
        ))}
      </ul>
      <label className="mt-3 flex cursor-pointer items-center gap-3 rounded-lg bg-white px-3 py-2.5 font-semibold ring-1 ring-amber-200">
        <input type="checkbox" checked={verifie} onChange={(e) => onChange(e.target.checked)} className="size-5 accent-emerald-600" />
        J’ai vérifié la capture
      </label>
    </div>
  )
}

function FormulairePaiement({ commande, onEnregistre }) {
  const notifier = useNotifier()
  const [mode, setMode] = useState('cash')
  const [montant, setMontant] = useState(String(commande.reste_a_payer))
  const [verifie, setVerifie] = useState(false)
  const [erreur, setErreur] = useState(null)
  const [envoi, setEnvoi] = useState(false)
  const mobile = mode !== 'cash'

  useEffect(() => setMontant(String(commande.reste_a_payer)), [commande.reste_a_payer])

  const enregistrer = async (e) => {
    e.preventDefault()
    setEnvoi(true)
    setErreur(null)
    try {
      const r = await api(`/commandes/${commande.id}/paiements`, {
        method: 'POST',
        body: { mode, montant: Number(montant) },
      })
      notifier(`${fcfa(montant)} encaissés (${modePaiement(mode)})`)
      setVerifie(false)
      onEnregistre(r.data)
    } catch (err) {
      setErreur(err instanceof ErreurApi ? err.champ('montant') || err.champ('mode') || err.message : err.message)
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <form onSubmit={enregistrer} className="mt-4 rounded-2xl border border-marine-100 bg-marine-50/50 p-4">
      <p className="mb-3 text-sm font-semibold text-marine-600">Encaisser</p>
      <Choix
        options={MODES_PAIEMENT}
        valeur={mode}
        onChange={(v) => {
          setMode(v)
          setVerifie(false)
        }}
      />
      {mobile ? <VerificationCapture montant={Number(montant) || 0} verifie={verifie} onChange={setVerifie} /> : null}
      <div className="mt-3 flex gap-2">
        <div className="relative flex-1">
          <input
            type="number"
            inputMode="numeric"
            min="1"
            max={commande.reste_a_payer}
            value={montant}
            onChange={(e) => setMontant(e.target.value)}
            className="champ chiffres pr-16 text-lg font-semibold"
            aria-label="Montant encaissé"
          />
          <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-sm text-marine-400">FCFA</span>
        </div>
        <Bouton type="submit" taille="lg" chargement={envoi} disabled={!Number(montant) || (mobile && !verifie)}>
          Encaisser
        </Bouton>
      </div>
      <MessageErreur>{erreur}</MessageErreur>
    </form>
  )
}

/**
 * Fiche détaillée d'une commande. Actualisée automatiquement ; `initiale`
 * permet un affichage immédiat avant la première réponse du serveur.
 */
export function FicheCommande({ initiale, onFermer, onModifiee }) {
  const notifier = useNotifier()
  const { donnees, modifier } = usePolling(() => api(`/commandes/${initiale.id}`).then((r) => r.data), [initiale.id])
  const commande = donnees ?? initiale
  const [avance, setAvance] = useState(false)
  const suivant = commande.statut_suivant ? infoStatut(commande.statut_suivant) : null

  const miseAJour = (c) => {
    modifier(c)
    onModifiee?.(c)
  }

  const avancer = async () => {
    setAvance(true)
    try {
      const r = await api(`/commandes/${commande.id}/avancer`, { method: 'POST' })
      miseAJour(r.data)
      notifier(`${r.data.numero} → ${infoStatut(r.data.statut).libelle}`)
    } catch (e) {
      notifier(e.message, 'erreur')
    } finally {
      setAvance(false)
    }
  }

  const retraitAvecReste = commande.statut === 'pret' && commande.reste_a_payer > 0
  const pieces = nbPieces(commande.articles)

  return (
    <Modale
      ouverte
      onFermer={onFermer}
      titre={
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="chiffres text-2xl font-bold">{commande.numero}</h2>
            <BadgeStatut statut={commande.statut} />
          </div>
          <p className="mt-0.5 text-sm text-marine-400">
            Déposée {dateHeure(commande.created_at).toLowerCase()} · par {commande.employe?.nom}
          </p>
        </div>
      }
      pied={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <BoutonWhatsAppCommande commande={commande} taille="lg" libelle="Prévenir sur WhatsApp" />
          {retraitAvecReste ? (
            <p className="py-3 text-center font-semibold text-rose-700 sm:text-right">
              Encaissez {fcfa(commande.reste_a_payer)} pour pouvoir remettre le linge.
            </p>
          ) : suivant ? (
            <Bouton taille="lg" chargement={avance} onClick={avancer}>
              Passer à « {suivant.libelle} »
              <ArrowRight className="size-5" />
            </Bouton>
          ) : (
            <p className="inline-flex items-center gap-2 py-3 font-semibold text-emerald-700">
              <Check className="size-5" /> Commande retirée {dateHeure(commande.updated_at).toLowerCase()}
            </p>
          )}
        </div>
      }
    >
      <Etapes statut={commande.statut} />

      <section className="mt-6 flex items-center justify-between gap-4 rounded-2xl bg-marine-50/70 p-4">
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold">
            {commande.client?.civilite ? <span className="font-normal text-marine-400">{commande.client.civilite === 'madame' ? 'Mme ' : 'M. '}</span> : null}
            {commande.client?.nom}
          </p>
          <p className="chiffres text-marine-500">{telephone(commande.client?.telephone)}</p>
        </div>
        {commande.livraison ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-linge-100 px-3 py-1.5 text-sm font-semibold text-linge-700">
            <Truck className="size-4" /> Livraison
          </span>
        ) : null}
      </section>

      {commande.livraison ? (
        <p className="mt-2 text-sm text-marine-400">Livraison souhaitée — les frais de livraison sont à la charge du client.</p>
      ) : null}

      {commande.note ? (
        <section className="mt-4 flex gap-3 rounded-2xl bg-amber-50 p-4 text-amber-900">
          <StickyNote className="mt-0.5 size-5 shrink-0" />
          <p className="whitespace-pre-line font-medium">{commande.note}</p>
        </section>
      ) : null}

      <section className="mt-6">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-sm font-semibold tracking-wide text-marine-400 uppercase">Détail</h3>
          <p className="text-sm font-semibold text-marine-600">
            {infoFormule(commande.formule).libelle} · {pieces} pièce{pieces > 1 ? 's' : ''}
          </p>
        </div>
        <div className="divide-y divide-marine-100 rounded-2xl border border-marine-100">
          {commande.articles.map((a) => (
            <div key={a.categorie} className="flex items-center justify-between gap-3 px-4 py-3">
              <span>
                <span className="font-medium">{libelleLigne(a)}</span>
                <span className="chiffres ml-2 text-sm text-marine-400">
                  {a.categorie === 'sechage' ? `forfait ${fcfa(a.prix_unitaire)}` : `× ${fcfa(a.prix_unitaire)}`}
                </span>
              </span>
              <span className="chiffres font-semibold whitespace-nowrap">{fcfa(a.sous_total)}</span>
            </div>
          ))}
          {commande.remise ? (
            <div className="flex items-center justify-between gap-3 px-4 py-3 font-semibold text-speed-700">
              <span>Réduction fidélité</span>
              <span className="chiffres whitespace-nowrap">−{fcfa(commande.remise)}</span>
            </div>
          ) : null}
          <div className="flex items-center justify-between bg-marine-50/60 px-4 py-3">
            <span className="font-semibold">Total</span>
            <span className="chiffres text-xl font-bold">{fcfa(commande.total_montant)}</span>
          </div>
        </div>
      </section>

      <section className="mt-6">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-semibold tracking-wide text-marine-400 uppercase">Paiement</h3>
          <BadgePaiement statut={commande.statut_paiement} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-marine-100 p-3">
            <p className="text-sm text-marine-400">Payé</p>
            <p className="chiffres text-lg font-bold text-emerald-700">{fcfa(commande.montant_paye)}</p>
          </div>
          <div className={cx('rounded-2xl border p-3', commande.reste_a_payer > 0 ? 'border-rose-200 bg-rose-50/60' : 'border-marine-100')}>
            <p className="text-sm text-marine-400">Reste à payer</p>
            <p className={cx('chiffres text-lg font-bold', commande.reste_a_payer > 0 ? 'text-rose-700' : 'text-marine-300')}>
              {fcfa(commande.reste_a_payer)}
            </p>
          </div>
        </div>

        {commande.paiements.some((p) => p.montant_paye > 0) ? (
          <ul className="mt-3 space-y-1.5 text-sm">
            {commande.paiements
              .filter((p) => p.montant_paye > 0)
              .map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-2 text-marine-500">
                  <span>
                    {dateHeure(p.date_paiement)} · {modePaiement(p.mode)}
                    {p.employe ? <span className="text-marine-300"> · {p.employe}</span> : null}
                  </span>
                  <span className="chiffres font-semibold text-marine">{fcfa(p.montant_paye)}</span>
                </li>
              ))}
          </ul>
        ) : null}

        {retraitAvecReste ? (
          <p className="mt-4 rounded-xl bg-speed-50 px-4 py-3 text-sm font-medium text-speed-700">
            Encaissez le paiement avant de remettre le linge au client.
          </p>
        ) : null}

        {commande.reste_a_payer > 0 ? <FormulairePaiement commande={commande} onEnregistre={miseAJour} /> : null}
      </section>
    </Modale>
  )
}
