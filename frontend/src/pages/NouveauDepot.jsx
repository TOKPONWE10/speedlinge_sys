import { CheckCircle2, Gift, Minus, Phone, Plus, User } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ListeArticles } from '../components/Commandes'
import { Avatar, Bouton, Chargement, Choix, EnTetePage, Interrupteur, MessageErreur, Modale, cx } from '../components/ui'
import { ErreurApi, api } from '../lib/api'
import { MODES_PAIEMENT, fcfa, initiales, libelleLigne, normaliser, normaliserTelephone, telephone as formaterTelephone } from '../lib/format'
import { FORMULES, avecRepassage, avecSechage, calculerLignes, prixLibre, remiseFidelite, useTarifs } from '../lib/tarifs'

const STATUTS_PAIEMENT = [
  { cle: 'en_attente', libelle: 'Au retrait' },
  { cle: 'paye', libelle: 'Payé maintenant' },
  { cle: 'acompte', libelle: 'Acompte versé' },
]

const CIVILITES = [
  { cle: 'madame', libelle: 'Madame' },
  { cle: 'monsieur', libelle: 'Monsieur' },
]

const FORMULAIRE_VIDE = {
  civilite: null,
  nom: '',
  telephone: '',
  quantites: {},
  formule: 'lavage',
  repassage: 0,
  pressing: 0,
  prix: {},
  livraison: false,
  note: '',
  mode: 'cash',
  statutPaiement: 'en_attente',
  acompte: '',
}

const chiffres = (texte) => texte.replace(/\D/g, '')

function Section({ numero, titre, children, className = '' }) {
  return (
    <section className={cx('carte p-5 sm:p-6', className)}>
      <h2 className="mb-4 flex items-center gap-3 text-lg font-semibold">
        <span className="chiffres grid size-7 place-items-center rounded-full bg-marine text-sm text-white">{numero}</span>
        {titre}
      </h2>
      {children}
    </section>
  )
}

/** Ligne avec boutons − / + ; `onChange` reçoit une valeur ou une fonction de mise à jour. */
function Compteur({ libelle, detail, quantite, max = 999, sousTotal, onChange }) {
  const actif = quantite > 0

  return (
    <div className={cx('flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border p-3 transition sm:p-4', actif ? 'border-linge-200 bg-linge-50/60' : 'border-marine-100')}>
      <div className="min-w-[120px] flex-1">
        <p className="text-lg font-semibold">{libelle}</p>
        {detail ? <p className="text-sm text-marine-400">{detail}</p> : null}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label={`Retirer : ${libelle}`}
          onClick={() => onChange((q) => Math.max(0, q - 1))}
          disabled={!quantite}
          className="grid size-12 place-items-center rounded-xl border border-marine-200 bg-white text-marine transition hover:bg-marine-50 active:scale-95 disabled:opacity-30"
        >
          <Minus className="size-5" strokeWidth={2.5} />
        </button>
        <input
          type="number"
          inputMode="numeric"
          min="0"
          max={max}
          value={quantite || ''}
          placeholder="0"
          onChange={(e) => onChange(Math.min(max, Math.max(0, parseInt(e.target.value, 10) || 0)))}
          onFocus={(e) => e.target.select()}
          aria-label={`Quantité : ${libelle}`}
          className="chiffres h-12 w-16 rounded-xl border border-marine-200 bg-white text-center text-xl font-bold outline-none placeholder:text-marine-200 focus:border-linge focus:ring-4 focus:ring-linge-100"
        />
        <button
          type="button"
          aria-label={`Ajouter : ${libelle}`}
          onClick={() => onChange((q) => Math.min(max, q + 1))}
          disabled={quantite >= max}
          className="grid size-12 place-items-center rounded-xl bg-linge-600 text-white transition hover:bg-linge-700 active:scale-95 disabled:opacity-30"
        >
          <Plus className="size-5" strokeWidth={2.5} />
        </button>
      </div>

      {sousTotal !== undefined ? (
        <p className={cx('chiffres w-28 text-right text-lg font-bold', actif ? 'text-marine' : 'text-marine-200')}>{fcfa(sousTotal)}</p>
      ) : null}
    </div>
  )
}

export default function NouveauDepot() {
  const naviguer = useNavigate()
  const donneesTarifs = useTarifs()
  const [clients, setClients] = useState([])
  const [f, setF] = useState(FORMULAIRE_VIDE)
  const [erreur, setErreur] = useState(null)
  const [envoi, setEnvoi] = useState(false)
  const [creee, setCreee] = useState(null)
  const [suggestionsOuvertes, setSuggestionsOuvertes] = useState(false)

  useEffect(() => {
    api('/clients').then((r) => setClients(r.data)).catch(() => {})
  }, [])

  const maj = (champ, valeur) => {
    // Le message d'erreur disparaît dès que l'accueil corrige le formulaire.
    setErreur(null)
    setF((actuel) => ({ ...actuel, [champ]: typeof valeur === 'function' ? valeur(actuel[champ]) : valeur }))
  }

  const tarifs = useMemo(() => donneesTarifs?.tarifs ?? [], [donneesTarifs])
  const parCategorie = Object.fromEntries(tarifs.map((t) => [t.categorie, t]))
  const tarifsLavage = tarifs.filter((t) => t.groupe === 'lavage')

  const { lignes, pieces, total: totalBrut } = useMemo(() => calculerLignes(tarifs, f), [tarifs, f])
  const nbRepassage = Math.min(f.repassage, pieces)
  const acompte = Number(f.acompte) || 0

  // Client existant reconnu par son numéro, ou suggestions pendant la saisie.
  const telephoneNormalise = normaliserTelephone(f.telephone)
  const clientConnu = telephoneNormalise.length >= 10 ? clients.find((c) => c.telephone === telephoneNormalise) : null

  // Fidélité : réduction sur le Nᵉ dépôt d'un client déjà connu (le serveur applique la même règle).
  const parametres = donneesTarifs?.parametres
  const rang = clientConnu ? clientConnu.nb_commandes + 1 : 1
  const remise = remiseFidelite(parametres, rang, totalBrut)
  const total = totalBrut - remise
  const dejaPaye = { paye: total, acompte, en_attente: 0 }[f.statutPaiement]
  const reste = Math.max(0, total - dejaPaye)
  const suggestions = useMemo(() => {
    const nom = normaliser(f.nom.trim())
    const tel = chiffres(f.telephone)
    if (nom.length < 2 && tel.length < 3) return []
    return clients
      .filter((c) => (nom.length >= 2 && normaliser(c.nom).includes(nom)) || (tel.length >= 3 && c.telephone.includes(tel)))
      .slice(0, 5)
  }, [clients, f.nom, f.telephone])

  const choisirClient = (c) => {
    setF((actuel) => ({ ...actuel, nom: c.nom, telephone: formaterTelephone(c.telephone), civilite: c.civilite ?? actuel.civilite }))
    setSuggestionsOuvertes(false)
  }

  useEffect(() => {
    if (clientConnu?.civilite) setF((actuel) => (actuel.civilite ? actuel : { ...actuel, civilite: clientConnu.civilite }))
  }, [clientConnu])

  const sechageLibre = avecSechage(f.formule) && prixLibre(parCategorie.sechage, pieces)

  const champErreur = (nom) => (erreur instanceof ErreurApi ? erreur.champ(nom) : null)

  const erreurLocale = (() => {
    if (!f.nom.trim()) return 'Indiquez le nom du client.'
    if (chiffres(f.telephone).length < 8) return 'Indiquez un numéro de téléphone valide (8 chiffres minimum).'
    if (!total) return 'Ajoutez au moins une pièce.'
    if (avecRepassage(f.formule) && nbRepassage < 1) return 'Indiquez le nombre de pièces à repasser.'
    if (sechageLibre && !(Number(f.prix.sechage) > 0)) return `Plus de ${parCategorie.sechage.pieces_max} pièces : indiquez le prix du séchage.`
    if (f.statutPaiement === 'acompte' && (acompte <= 0 || acompte >= total)) return 'L’acompte doit être compris entre 1 et le total.'
    return null
  })()

  const enregistrer = async (e) => {
    e.preventDefault()
    if (erreurLocale) {
      setErreur(new Error(erreurLocale))
      return
    }

    setEnvoi(true)
    setErreur(null)
    try {
      const prix = Object.fromEntries(Object.entries(f.prix).filter(([, v]) => v !== '' && v !== undefined).map(([k, v]) => [k, Number(v)]))
      const r = await api('/commandes', {
        method: 'POST',
        body: {
          client: { nom: f.nom.trim(), telephone: f.telephone, civilite: f.civilite },
          formule: f.formule,
          articles: Object.fromEntries(tarifsLavage.map((t) => [t.categorie, f.quantites[t.categorie] || 0])),
          options: { repassage: avecRepassage(f.formule) ? nbRepassage : 0, pressing: f.pressing },
          prix,
          livraison: f.livraison,
          note: f.note.trim() || null,
          paiement: {
            mode: f.statutPaiement === 'en_attente' ? null : f.mode,
            statut: f.statutPaiement,
            montant: f.statutPaiement === 'acompte' ? acompte : null,
          },
        },
      })
      setCreee(r.data)
      api('/clients').then((res) => setClients(res.data)).catch(() => {})
    } catch (err) {
      setErreur(err)
    } finally {
      setEnvoi(false)
    }
  }

  const recommencer = () => {
    setCreee(null)
    setF(FORMULAIRE_VIDE)
    setErreur(null)
    window.scrollTo({ top: 0 })
  }

  if (!donneesTarifs) return <Chargement />

  const sechage = parCategorie.sechage
  const repassage = parCategorie.repassage
  const pressing = parCategorie.pressing
  const ligne = (cle) => lignes.find((l) => l.categorie === cle)

  return (
    <form onSubmit={enregistrer} noValidate className="pb-16 xl:pb-0">
      <EnTetePage titre="Nouveau dépôt" sousTitre="Comptez les pièces avec le client, puis choisissez la formule." />

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="space-y-5">
          <Section numero="1" titre="Client">
            <Choix options={CIVILITES} valeur={f.civilite} onChange={(v) => maj('civilite', v === f.civilite ? null : v)} className="mb-4 max-w-xs" />

            <div className="relative grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="nom" className="etiquette">Nom du client</label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-marine-300" />
                  <input
                    id="nom"
                    className="champ pl-12"
                    autoComplete="off"
                    placeholder="Ex : Aïcha Moussa"
                    value={f.nom}
                    onChange={(e) => {
                      maj('nom', e.target.value)
                      setSuggestionsOuvertes(true)
                    }}
                    onBlur={() => setTimeout(() => setSuggestionsOuvertes(false), 150)}
                  />
                </div>
                <MessageErreur>{champErreur('client.nom')}</MessageErreur>
              </div>
              <div>
                <label htmlFor="telephone" className="etiquette">Téléphone (WhatsApp)</label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-marine-300" />
                  <input
                    id="telephone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="off"
                    className="champ chiffres pl-12"
                    placeholder="01 97 00 00 00"
                    value={f.telephone}
                    onChange={(e) => {
                      maj('telephone', e.target.value)
                      setSuggestionsOuvertes(true)
                    }}
                    onBlur={() => setTimeout(() => setSuggestionsOuvertes(false), 150)}
                  />
                </div>
                <MessageErreur>{champErreur('client.telephone')}</MessageErreur>
              </div>

              {suggestionsOuvertes && suggestions.length && !clientConnu ? (
                <ul className="anim-fondu absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-2xl border border-marine-100 bg-white shadow-xl">
                  <li className="px-4 pt-3 pb-1 text-xs font-semibold tracking-wide text-marine-400 uppercase">Clients existants</li>
                  {suggestions.map((c) => (
                    <li key={c.id}>
                      <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => choisirClient(c)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-marine-50">
                        <Avatar initiales={initiales(c.nom)} role="client" taille="sm" />
                        <span className="flex-1 font-medium">{c.nom}</span>
                        <span className="chiffres text-sm text-marine-400">{formaterTelephone(c.telephone)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>

            {clientConnu ? (
              <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-medium text-emerald-800">
                <CheckCircle2 className="size-4" />
                Client déjà enregistré : {clientConnu.nom} · {clientConnu.nb_commandes} commande{clientConnu.nb_commandes > 1 ? 's' : ''}
              </p>
            ) : null}
            {clientConnu && parametres?.fidelite_active && rang % parametres.fidelite_nombre === 0 ? (
              <p className="anim-fondu mt-3 flex items-center gap-2 rounded-xl bg-speed-50 px-4 py-3 font-semibold text-speed-700">
                <Gift className="size-5" />
                {rang}ᵉ dépôt de ce client : réduction fidélité de {parametres.fidelite_remise} % !
              </p>
            ) : null}
          </Section>

          <Section numero="2" titre="Pièces déposées">
            <div className="space-y-3">
              {tarifsLavage.map((t) => (
                <Compteur
                  key={t.categorie}
                  libelle={t.libelle}
                  detail={`${fcfa(t.prix_unitaire)} / pièce`}
                  quantite={f.quantites[t.categorie] || 0}
                  sousTotal={(f.quantites[t.categorie] || 0) * t.prix_unitaire}
                  onChange={(q) => maj('quantites', (actuelles) => ({ ...actuelles, [t.categorie]: typeof q === 'function' ? q(actuelles[t.categorie] || 0) : q }))}
                />
              ))}
            </div>
            <p className="mt-3 text-right text-sm text-marine-500">
              <span className="chiffres font-bold text-marine">{pieces}</span> pièce{pieces > 1 ? 's' : ''} au total
            </p>
            <MessageErreur>{champErreur('articles')}</MessageErreur>
          </Section>

          <Section numero="3" titre="Formule">
            <Choix options={FORMULES} valeur={f.formule} onChange={(v) => maj('formule', v)} colonnes={false} className="grid-cols-1 sm:grid-cols-3" />

            {avecSechage(f.formule) && sechage ? (
              <div className="anim-fondu mt-5 rounded-2xl border border-marine-100 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-semibold">Séchage</p>
                    <p className="text-sm text-marine-400">
                      Forfait de {fcfa(sechage.prix_unitaire)} pour 1 à {sechage.pieces_max} pièces
                    </p>
                  </div>
                  <p className="chiffres text-lg font-bold">{fcfa(ligne('sechage')?.sous_total ?? 0)}</p>
                </div>
                {sechageLibre ? (
                  <div className="anim-fondu mt-3 rounded-xl bg-speed-50 p-3">
                    <label htmlFor="prix-sechage" className="etiquette text-speed-700">
                      {pieces} pièces (plus de {sechage.pieces_max}) : prix du séchage
                    </label>
                    <div className="relative max-w-56">
                      <input
                        id="prix-sechage"
                        type="number"
                        inputMode="numeric"
                        min="1"
                        placeholder="Prix"
                        value={f.prix.sechage ?? ''}
                        onChange={(e) => maj('prix', (p) => ({ ...p, sechage: e.target.value }))}
                        className="champ chiffres pr-16 font-semibold"
                      />
                      <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-sm text-marine-400">FCFA</span>
                    </div>
                    <MessageErreur>{champErreur('prix.sechage')}</MessageErreur>
                  </div>
                ) : null}
              </div>
            ) : null}

            {avecRepassage(f.formule) && repassage ? (
              <div className="anim-fondu mt-4 space-y-3">
                <Compteur
                  libelle="Pièces à repasser"
                  detail={pieces ? `${fcfa(repassage.prix_unitaire)} / pièce · sur ${pieces} déposée${pieces > 1 ? 's' : ''}` : 'Comptez d’abord les pièces déposées'}
                  quantite={nbRepassage}
                  max={pieces}
                  sousTotal={ligne('repassage')?.sous_total ?? 0}
                  onChange={(q) => maj('repassage', (actuel) => (typeof q === 'function' ? q(Math.min(actuel, pieces)) : q))}
                />
                <MessageErreur>{champErreur('options.repassage')}</MessageErreur>
              </div>
            ) : null}

            {pressing ? (
              <div className="mt-4">
                <Compteur
                  libelle="Pressing"
                  detail={`${fcfa(pressing.prix_unitaire)} / pièce (costume, robe…)`}
                  quantite={f.pressing}
                  sousTotal={f.pressing * pressing.prix_unitaire}
                  onChange={(q) => maj('pressing', q)}
                />
              </div>
            ) : null}
          </Section>

          <Section numero="4" titre="Commentaire et livraison">
            <label htmlFor="note" className="etiquette">Commentaire du client (facultatif)</label>
            <textarea
              id="note"
              rows={2}
              className="champ resize-none"
              placeholder="Ex : faire attention à la chemise blanche"
              value={f.note}
              onChange={(e) => maj('note', e.target.value)}
            />

            <div className="mt-5">
              <Interrupteur
                actif={f.livraison}
                onChange={(v) => maj('livraison', v)}
                libelle="Livraison souhaitée"
                description="Le client souhaite être livré une fois le linge prêt."
              />
              {f.livraison ? (
                <p className="anim-fondu mt-3 rounded-xl bg-linge-50 px-4 py-3 text-sm font-medium text-linge-700">
                  Rappel : les frais de livraison sont à la charge du client.
                </p>
              ) : null}
            </div>
          </Section>
        </div>

        {/* Rappel du total, collé en bas de l'écran quand le récapitulatif n'est pas visible à côté */}
        {total ? (
          <div className="anim-fondu fixed inset-x-0 bottom-[68px] z-20 flex items-center justify-between gap-3 border-t border-marine-100 bg-white/95 px-4 py-2.5 shadow-[0_-4px_16px_rgba(19,43,76,0.08)] backdrop-blur sm:px-6 lg:bottom-0 lg:left-64 xl:hidden">
            <span className="text-sm text-marine-500">
              {pieces} pièce{pieces > 1 ? 's' : ''} · Total <span className="chiffres ml-1 text-xl font-bold text-marine">{fcfa(total)}</span>
            </span>
            <Bouton taille="sm" variante="marine" onClick={() => document.getElementById('paiement')?.scrollIntoView({ behavior: 'smooth' })}>
              Paiement
            </Bouton>
          </div>
        ) : null}

        {/* Récapitulatif et paiement */}
        <div id="paiement" className="scroll-mt-20 xl:sticky xl:top-8">
          <Section numero="5" titre="Récapitulatif et paiement">
            <div className="rounded-2xl bg-marine p-5 text-white">
              <div className="space-y-1.5 text-sm">
                {lignes.map((l) => (
                  <div key={l.categorie} className="flex justify-between gap-3 text-marine-200">
                    <span>{libelleLigne(l)}</span>
                    {l.categorie === 'sechage' && sechageLibre && !l.sous_total ? (
                      <span className="font-semibold whitespace-nowrap text-speed">prix à saisir</span>
                    ) : (
                      <span className="chiffres whitespace-nowrap">{fcfa(l.sous_total)}</span>
                    )}
                  </div>
                ))}
                {remise ? (
                  <div className="flex justify-between gap-3 font-semibold text-speed">
                    <span>Réduction fidélité ({parametres.fidelite_remise} %)</span>
                    <span className="chiffres whitespace-nowrap">−{fcfa(remise)}</span>
                  </div>
                ) : null}
                {!lignes.length ? <p className="text-marine-300">Aucune pièce pour l’instant.</p> : null}
              </div>
              <div className="mt-4 flex items-end justify-between border-t border-white/15 pt-4">
                <span className="text-marine-200">Total</span>
                <span className="chiffres text-3xl font-bold text-speed">{fcfa(total)}</span>
              </div>
              {total && f.statutPaiement !== 'paye' ? (
                <div className="mt-1 flex justify-between text-sm text-marine-200">
                  <span>À payer au retrait</span>
                  <span className="chiffres font-semibold text-white">{fcfa(reste)}</span>
                </div>
              ) : null}
            </div>

            <p className="etiquette mt-5">Paiement</p>
            <Choix options={STATUTS_PAIEMENT} valeur={f.statutPaiement} onChange={(v) => maj('statutPaiement', v)} />

            {f.statutPaiement !== 'en_attente' ? (
              <div className="anim-fondu">
                <p className="etiquette mt-4">Mode de paiement</p>
                <Choix options={MODES_PAIEMENT} valeur={f.mode} onChange={(v) => maj('mode', v)} />
              </div>
            ) : null}

            {f.statutPaiement === 'acompte' ? (
              <div className="anim-fondu mt-4">
                <label htmlFor="acompte" className="etiquette">Montant de l’acompte</label>
                <div className="relative">
                  <input
                    id="acompte"
                    type="number"
                    inputMode="numeric"
                    min="1"
                    className="champ chiffres pr-16 text-lg font-semibold"
                    placeholder="0"
                    value={f.acompte}
                    onChange={(e) => maj('acompte', e.target.value)}
                  />
                  <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-sm text-marine-400">FCFA</span>
                </div>
                <MessageErreur>{champErreur('paiement.montant')}</MessageErreur>
              </div>
            ) : null}

            {erreur && !(erreur instanceof ErreurApi && Object.keys(erreur.errors ?? {}).length) ? (
              <MessageErreur className="mt-4">{erreur.message}</MessageErreur>
            ) : null}

            <Bouton type="submit" taille="lg" className="mt-5 w-full text-lg" chargement={envoi}>
              Enregistrer le dépôt
            </Bouton>
          </Section>
        </div>
      </div>

      {creee ? (
        <Modale
          ouverte
          largeur="max-w-md"
          onFermer={recommencer}
          titre={<h2 className="text-xl font-bold">Dépôt enregistré</h2>}
          pied={
            <div className="grid grid-cols-2 gap-2">
              <Bouton variante="secondaire" taille="lg" onClick={() => naviguer('/')}>
                Tableau de bord
              </Bouton>
              <Bouton taille="lg" onClick={recommencer}>
                Nouveau dépôt
              </Bouton>
            </div>
          }
        >
          <div className="text-center">
            <CheckCircle2 className="mx-auto size-14 text-emerald-500" />
            <p className="mt-3 text-marine-400">Numéro de commande à communiquer au client</p>
            <p className="chiffres mt-1 text-4xl font-bold tracking-tight">{creee.numero}</p>
            <p className="mt-4 font-semibold">{creee.client.nom}</p>
            <ListeArticles commande={creee} className="mt-2 justify-center" />
            <p className="chiffres mt-4 text-2xl font-bold">{fcfa(creee.total_montant)}</p>
            {creee.reste_a_payer > 0 ? (
              <p className="mt-1 text-sm font-medium text-marine-500">À payer au retrait : {fcfa(creee.reste_a_payer)}</p>
            ) : (
              <p className="mt-1 text-sm font-medium text-emerald-700">Payé en totalité</p>
            )}
          </div>
        </Modale>
      ) : null}
    </form>
  )
}
