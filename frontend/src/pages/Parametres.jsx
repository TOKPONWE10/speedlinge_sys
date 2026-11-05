import { AlertTriangle, CheckCircle2, Cloud, HardDriveDownload, Gift, KeyRound, MessageCircle, Plus, Tag, Trash2, UserPlus, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Avatar, Bouton, Chargement, Choix, EnTetePage, Interrupteur, MessageErreur, Modale, cx, useNotifier } from '../components/ui'
import { ErreurApi, api } from '../lib/api'
import { dateHeure } from '../lib/format'
import { useSession } from '../lib/session'
import { rechargerTarifs } from '../lib/tarifs'

function Carte({ icone: Icone, titre, description, children, actions }) {
  return (
    <section className="carte p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-speed-100 text-speed-700">
            <Icone className="size-5" />
          </span>
          <div>
            <h2 className="text-lg font-semibold">{titre}</h2>
            {description ? <p className="text-sm text-marine-400">{description}</p> : null}
          </div>
        </div>
        {actions}
      </div>
      {children}
    </section>
  )
}

const champErreur = (erreur, nom) => (erreur instanceof ErreurApi ? erreur.champ(nom) : null)

/* ------------------------------------------------------------------ Tarifs */

function LigneTarif({ tarif, onEnregistre }) {
  const notifier = useNotifier()
  const [prix, setPrix] = useState(String(tarif.prix_unitaire))
  const [piecesMax, setPiecesMax] = useState(String(tarif.pieces_max ?? ''))
  const [envoi, setEnvoi] = useState(false)
  const modifie = Number(prix) !== tarif.prix_unitaire || (tarif.calcul === 'forfait' && Number(piecesMax) !== tarif.pieces_max)

  const enregistrer = async (changements = {}) => {
    setEnvoi(true)
    try {
      await api(`/parametres/tarifs/${tarif.id}`, {
        method: 'PUT',
        body: { libelle: tarif.libelle, prix_unitaire: Number(prix), pieces_max: Number(piecesMax) || null, actif: tarif.actif, ...changements },
      })
      notifier(`Tarif « ${tarif.libelle} » enregistré`)
      onEnregistre()
    } catch (e) {
      notifier(e.message, 'erreur')
    } finally {
      setEnvoi(false)
    }
  }

  const detail = { piece: tarif.groupe === 'lavage' ? 'par pièce lavée' : 'par pièce', forfait: 'forfait' }[tarif.calcul]

  return (
    <li className={cx('flex flex-wrap items-center gap-3 py-3', !tarif.actif && 'opacity-50')}>
      <div className="min-w-32 flex-1">
        <p className="font-semibold">{tarif.libelle}</p>
        <p className="text-sm text-marine-400">{detail}</p>
      </div>
      <div className="relative w-32">
        <input type="number" inputMode="numeric" min="0" value={prix} onChange={(e) => setPrix(e.target.value)} aria-label={`Prix ${tarif.libelle}`} className="champ chiffres py-2.5 pr-14 font-semibold" />
        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-marine-400">FCFA</span>
      </div>
      {tarif.calcul === 'forfait' ? (
        <label className="flex items-center gap-2 text-sm text-marine-500">
          jusqu’à
          <input type="number" inputMode="numeric" min="1" value={piecesMax} onChange={(e) => setPiecesMax(e.target.value)} className="champ chiffres w-20 py-2.5 text-center font-semibold" />
          pièces
        </label>
      ) : null}
      <div className="flex gap-1">
        <Bouton taille="sm" variante={modifie ? 'primaire' : 'secondaire'} disabled={!modifie} chargement={envoi} onClick={() => enregistrer()}>
          Enregistrer
        </Bouton>
        {!['linge', 'sechage', 'repassage', 'pressing'].includes(tarif.categorie) ? (
          <Bouton taille="sm" variante="fantome" title={tarif.actif ? 'Ne plus proposer ce type de pièce au dépôt' : undefined} onClick={() => enregistrer({ actif: !tarif.actif })}>
            {tarif.actif ? 'Masquer' : 'Réactiver'}
          </Bouton>
        ) : null}
      </div>
    </li>
  )
}

function AjoutTarif({ onAjoute }) {
  const notifier = useNotifier()
  const [libelle, setLibelle] = useState('')
  const [prix, setPrix] = useState('')
  const [erreur, setErreur] = useState(null)

  const ajouter = async (e) => {
    e.preventDefault()
    try {
      await api('/parametres/tarifs', { method: 'POST', body: { libelle, prix_unitaire: Number(prix) } })
      notifier(`Catégorie « ${libelle} » ajoutée au dépôt`)
      setLibelle('')
      setPrix('')
      setErreur(null)
      onAjoute()
    } catch (err) {
      setErreur(err)
    }
  }

  return (
    <form onSubmit={ajouter} className="mt-4 rounded-2xl bg-marine-50/70 p-4">
      <p className="mb-3 text-sm font-semibold text-marine-600">Ajouter un type de pièce (ex : couverture, rideau)</p>
      <div className="flex flex-wrap gap-2">
        <input className="champ min-w-40 flex-1 py-2.5" placeholder="Nom" value={libelle} onChange={(e) => setLibelle(e.target.value)} />
        <div className="relative w-36">
          <input type="number" inputMode="numeric" min="0" className="champ chiffres py-2.5 pr-14" placeholder="Prix" value={prix} onChange={(e) => setPrix(e.target.value)} />
          <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-marine-400">FCFA</span>
        </div>
        <Bouton type="submit" disabled={!libelle.trim() || prix === ''}>
          <Plus className="size-4" /> Ajouter
        </Bouton>
      </div>
      <MessageErreur>{champErreur(erreur, 'libelle') || champErreur(erreur, 'prix_unitaire')}</MessageErreur>
    </form>
  )
}

/* ------------------------------------------------------------------ Réglages */

function Reglages({ initiaux, sauvegarde, onEnregistre }) {
  const notifier = useNotifier()
  const [r, setR] = useState(initiaux)
  const [erreur, setErreur] = useState(null)
  const [envoi, setEnvoi] = useState(false)
  // Corriger un champ efface son message d'erreur : il ne doit pas rester sous une valeur déjà rectifiée.
  const maj = (champ) => (valeur) => {
    setErreur(null)
    setR((a) => ({ ...a, [champ]: valeur }))
  }
  const modifie = JSON.stringify(r) !== JSON.stringify(initiaux)

  useEffect(() => setR(initiaux), [initiaux])

  const enregistrer = async () => {
    setEnvoi(true)
    setErreur(null)
    try {
      await api('/parametres/reglages', {
        method: 'PUT',
        body: { ...r, fidelite_nombre: Number(r.fidelite_nombre), fidelite_remise: Number(r.fidelite_remise) },
      })
      notifier('Réglages enregistrés')
      onEnregistre()
    } catch (e) {
      setErreur(e)
    } finally {
      setEnvoi(false)
    }
  }

  const champ = (nom, libelle, props = {}) => (
    <div>
      <label htmlFor={`reg-${nom}`} className="etiquette">{libelle}</label>
      <input id={`reg-${nom}`} className="champ" value={r[nom] ?? ''} onChange={(e) => maj(nom)(e.target.value)} {...props} />
      <MessageErreur>{champErreur(erreur, nom)}</MessageErreur>
    </div>
  )

  const boutonEnregistrer = (
    <Bouton taille="lg" disabled={!modifie} chargement={envoi} onClick={enregistrer} className="w-full sm:w-auto">
      Enregistrer les réglages
    </Bouton>
  )

  return (
    <>
      <Carte icone={MessageCircle} titre="Message WhatsApp et MoMo Pay" description="Utilisés dans le message « Votre lessive est prête » et la vérification des captures.">
        <div className="grid gap-4 sm:grid-cols-2">
          {champ('heure_retrait', 'Heure limite de retrait', { placeholder: '19h30' })}
          {champ('signature', 'Signature du message', { placeholder: 'Nom signé en bas des messages' })}
          {champ('momo_code', 'Code marchand MoMo Pay', { placeholder: '*000*00*000000', className: 'champ chiffres' })}
          {champ('momo_beneficiaire', 'Nom du bénéficiaire (visible sur les captures)', { placeholder: 'Nom du compte MoMo' })}
        </div>
        <div className="mt-5 flex justify-end">{boutonEnregistrer}</div>
      </Carte>

      <Carte icone={Gift} titre="Fidélité" description="Réduction automatique offerte aux clients réguliers.">
        <Interrupteur
          actif={r.fidelite_active}
          onChange={maj('fidelite_active')}
          libelle="Programme de fidélité actif"
          description={r.fidelite_active ? `Réduction de ${r.fidelite_remise} % tous les ${r.fidelite_nombre} dépôts.` : 'Aucune réduction automatique.'}
        />
        {r.fidelite_active ? (
          <div className="anim-fondu mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-nombre" className="etiquette">Réduction tous les… dépôts</label>
              <input id="reg-nombre" type="number" inputMode="numeric" min="2" className="champ chiffres" value={r.fidelite_nombre} onChange={(e) => maj('fidelite_nombre')(e.target.value)} />
              <MessageErreur>{champErreur(erreur, 'fidelite_nombre')}</MessageErreur>
            </div>
            <div>
              <label htmlFor="reg-remise" className="etiquette">Réduction (%)</label>
              <input id="reg-remise" type="number" inputMode="numeric" min="1" max="100" className="champ chiffres" value={r.fidelite_remise} onChange={(e) => maj('fidelite_remise')(e.target.value)} />
              <MessageErreur>{champErreur(erreur, 'fidelite_remise')}</MessageErreur>
            </div>
          </div>
        ) : null}
        <div className="mt-5 flex justify-end">{boutonEnregistrer}</div>
      </Carte>

      <Sauvegarde
        infos={sauvegarde}
        onSauvegarde={onEnregistre}
        boutonEnregistrer={boutonEnregistrer}
        champDossier={champ('dossier_sauvegarde', 'Dossier où sont rangées les copies', { className: 'champ' })}
      />
    </>
  )
}

/* ------------------------------------------------------------------ Sauvegarde */

function Sauvegarde({ infos, champDossier, boutonEnregistrer, onSauvegarde }) {
  const notifier = useNotifier()
  const [envoi, setEnvoi] = useState(false)

  const sauvegarder = async () => {
    setEnvoi(true)
    try {
      const r = await api('/parametres/sauvegarder', { method: 'POST' })
      notifier(`Sauvegarde enregistrée : ${r.fichier}`)
      onSauvegarde()
    } catch (e) {
      notifier(e.message, 'erreur')
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <Carte
      icone={HardDriveDownload}
      titre="Sauvegarde automatique"
      description="Une copie complète des données est enregistrée chaque jour, sans rien avoir à lancer."
    >
      <div className={cx('flex items-start gap-3 rounded-2xl p-4', infos.alerte ? 'bg-red-50 text-red-800' : 'bg-emerald-50 text-emerald-900')}>
        {infos.alerte ? <AlertTriangle className="mt-0.5 size-5 shrink-0" /> : <CheckCircle2 className="mt-0.5 size-5 shrink-0" />}
        <div>
          <p className="font-semibold">
            {infos.derniere ? `Dernière sauvegarde : ${dateHeure(infos.derniere).toLowerCase()}` : 'Aucune sauvegarde pour l’instant'}
          </p>
          <p className="text-sm">
            {infos.alerte
              ? 'Faites une sauvegarde maintenant : sans elle, une panne de l’ordinateur ferait tout perdre.'
              : `${infos.copies} copie${infos.copies > 1 ? 's' : ''} conservée${infos.copies > 1 ? 's' : ''} (les 30 derniers jours).`}
          </p>
        </div>
      </div>

      <div className="mt-4">{champDossier}</div>

      <div className="mt-3 flex items-start gap-3 rounded-2xl bg-marine-50/70 p-4 text-sm text-marine-600">
        <Cloud className="mt-0.5 size-5 shrink-0 text-marine-400" />
        <p>
          <span className="font-semibold text-marine">Mettez ce dossier dans Google Drive ou OneDrive.</span> Tant que les copies restent sur cet
          ordinateur, un vol ou une panne de disque fait tout perdre d’un coup — les sauvegardes comprises. Un dossier synchronisé les met à l’abri
          sans rien avoir à faire de plus.
        </p>
      </div>

      {infos.fichiers?.length ? (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer font-medium text-marine-500 hover:text-marine">Voir les dernières sauvegardes</summary>
          <ul className="mt-2 divide-y divide-marine-100 rounded-xl border border-marine-100">
            {infos.fichiers.map((f) => (
              <li key={f.nom} className="flex items-center justify-between gap-3 px-3 py-2">
                <span className="chiffres truncate text-marine-600">{f.nom}</span>
                <span className="whitespace-nowrap text-marine-400">{Math.round(f.taille / 1024)} Ko</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-marine-400">
            Pour restaurer une sauvegarde : fermez SpeedLinge, copiez le fichier choisi dans <span className="chiffres">backend\database</span> et renommez-le
            <span className="chiffres"> database.sqlite</span>.
          </p>
        </details>
      ) : null}

      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <Bouton variante="secondaire" taille="lg" chargement={envoi} onClick={sauvegarder}>
          Sauvegarder maintenant
        </Bouton>
        {boutonEnregistrer}
      </div>
    </Carte>
  )
}

/* ------------------------------------------------------------------ Employés */

function FicheEmploye({ employe, estMoi, onFermer, onEnregistre }) {
  const notifier = useNotifier()
  const [suppression, setSuppression] = useState(false)
  const creation = !employe
  const [f, setF] = useState({ nom: employe?.nom ?? '', role: employe?.role ?? 'employe', pin: '', actif: employe?.actif ?? true })
  const [erreur, setErreur] = useState(null)
  const [envoi, setEnvoi] = useState(false)
  const maj = (champ) => (valeur) => setF((a) => ({ ...a, [champ]: valeur }))

  const enregistrer = async () => {
    setEnvoi(true)
    setErreur(null)
    try {
      await api(creation ? '/parametres/employes' : `/parametres/employes/${employe.id}`, {
        method: creation ? 'POST' : 'PUT',
        body: { ...f, pin: f.pin || null },
      })
      notifier(creation ? `« ${f.nom} » ajouté` : 'Profil enregistré')
      onEnregistre()
      onFermer()
    } catch (e) {
      setErreur(e)
    } finally {
      setEnvoi(false)
    }
  }

  const supprimer = async () => {
    if (!window.confirm(`Supprimer le compte de « ${employe.nom} » ?\n\nIl ne pourra plus se connecter. Son nom restera visible dans l’historique des commandes qu’il a enregistrées.`)) return
    setSuppression(true)
    try {
      await api(`/parametres/employes/${employe.id}`, { method: 'DELETE' })
      notifier(`Compte de « ${employe.nom} » supprimé`)
      onEnregistre()
      onFermer()
    } catch (e) {
      setErreur(e)
    } finally {
      setSuppression(false)
    }
  }

  return (
    <Modale
      ouverte
      largeur="max-w-md"
      onFermer={onFermer}
      titre={<h2 className="text-xl font-bold">{creation ? 'Nouvel employé' : employe.nom}</h2>}
      pied={
        <Bouton taille="lg" className="w-full" chargement={envoi} disabled={!f.nom.trim() || (creation && f.pin.length !== 4)} onClick={enregistrer}>
          Enregistrer
        </Bouton>
      }
    >
      <div className="space-y-4">
        <div>
          <label htmlFor="emp-nom" className="etiquette">Nom</label>
          <input id="emp-nom" className="champ" value={f.nom} onChange={(e) => maj('nom')(e.target.value)} />
          <MessageErreur>{champErreur(erreur, 'nom')}</MessageErreur>
        </div>
        <div>
          <p className="etiquette">Rôle</p>
          <Choix
            options={[
              { cle: 'employe', libelle: 'Employé', detail: 'Dépôts, clients, stock' },
              { cle: 'owner', libelle: 'Propriétaire', detail: 'Tout, y compris gestion et WhatsApp' },
            ]}
            valeur={f.role}
            onChange={maj('role')}
          />
          <MessageErreur>{champErreur(erreur, 'role')}</MessageErreur>
        </div>
        <div>
          <label htmlFor="emp-pin" className="etiquette">{creation ? 'Code PIN (4 chiffres)' : 'Nouveau code PIN (laisser vide pour garder l’actuel)'}</label>
          <input
            id="emp-pin"
            type="password"
            inputMode="numeric"
            autoComplete="new-password"
            maxLength={4}
            className="champ chiffres text-center text-2xl tracking-[0.5em]"
            value={f.pin}
            onChange={(e) => maj('pin')(e.target.value.replace(/\D/g, '').slice(0, 4))}
          />
          <MessageErreur>{champErreur(erreur, 'pin')}</MessageErreur>
        </div>
        {!creation ? (
          <div>
            <Interrupteur actif={f.actif} onChange={maj('actif')} libelle="Profil actif" description="Un profil inactif n’apparaît plus à la connexion (son historique est conservé)." />
            <MessageErreur>{champErreur(erreur, 'actif')}</MessageErreur>
          </div>
        ) : null}
        {erreur && !Object.keys(erreur.errors ?? {}).length ? <MessageErreur>{erreur.message}</MessageErreur> : null}

        {!creation && !estMoi ? (
          <div className="border-t border-marine-100 pt-4">
            <Bouton variante="danger" className="w-full" chargement={suppression} onClick={supprimer}>
              <Trash2 className="size-4" /> Supprimer le compte
            </Bouton>
            <p className="mt-2 text-center text-xs text-marine-400">L’historique de ses commandes est conservé.</p>
          </div>
        ) : null}
      </div>
    </Modale>
  )
}

/* ------------------------------------------------------------------ Page */

export default function Parametres() {
  const { employe: moi } = useSession()
  const [donnees, setDonnees] = useState(null)
  const [erreur, setErreur] = useState(null)
  const [fiche, setFiche] = useState(null) // null | 'nouveau' | employé

  const charger = () =>
    api('/parametres')
      .then((r) => {
        setDonnees({ ...r, employes: r.employes })
        rechargerTarifs().catch(() => {})
      })
      .catch(setErreur)

  useEffect(() => {
    charger()
  }, [])

  if (!donnees) return erreur ? <p className="py-20 text-center font-medium text-red-700">{erreur.message}</p> : <Chargement />

  const lavage = donnees.tarifs.filter((t) => t.groupe === 'lavage')
  const options = donnees.tarifs.filter((t) => t.groupe === 'option')

  return (
    <>
      <EnTetePage titre="Paramètres" sousTitre="Les changements s’appliquent immédiatement sur tous les appareils." />

      <div className="grid items-start gap-5 xl:grid-cols-2">
        <div className="space-y-5">
          <Carte icone={Tag} titre="Tarifs" description="Les nouveaux prix s’appliquent aux prochains dépôts ; les commandes existantes gardent leur prix.">
            <h3 className="text-sm font-semibold tracking-wide text-marine-400 uppercase">Lavage</h3>
            <ul className="divide-y divide-marine-100">
              {lavage.map((t) => (
                <LigneTarif key={`${t.id}-${t.prix_unitaire}-${t.actif}`} tarif={t} onEnregistre={charger} />
              ))}
            </ul>
            <AjoutTarif onAjoute={charger} />

            <h3 className="mt-6 text-sm font-semibold tracking-wide text-marine-400 uppercase">Options</h3>
            <ul className="divide-y divide-marine-100">
              {options.map((t) => (
                <LigneTarif key={`${t.id}-${t.prix_unitaire}-${t.pieces_max}`} tarif={t} onEnregistre={charger} />
              ))}
            </ul>
            <p className="mt-2 text-sm text-marine-400">Séchage : au-delà du nombre de pièces du forfait, l’accueil saisit le prix au moment du dépôt.</p>
          </Carte>
        </div>

        <div className="space-y-5">
          <Reglages initiaux={donnees.reglages} sauvegarde={donnees.sauvegarde} onEnregistre={charger} />

          <Carte
            icone={Users}
            titre="Employés et codes PIN"
            description="Chaque personne se connecte avec son propre code : on sait qui a fait quoi."
            actions={
              <Bouton variante="secondaire" onClick={() => setFiche('nouveau')}>
                <UserPlus className="size-4" /> Ajouter
              </Bouton>
            }
          >
            <ul className="divide-y divide-marine-100">
              {donnees.employes.map((e) => (
                <li key={e.id} className={cx('flex items-center gap-3 py-3', !e.actif && 'opacity-50')}>
                  <Avatar initiales={e.initiales} role={e.role} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">
                      {e.nom} {e.id === moi.id ? <span className="font-normal text-marine-400">(vous)</span> : null}
                    </p>
                    <p className="flex items-center gap-2 text-sm text-marine-400">
                      {e.role === 'owner' ? 'Propriétaire' : 'Employé'}
                      {!e.actif ? ' · inactif' : null}
                      {!e.a_un_pin ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                          <KeyRound className="size-3.5" /> sans code
                        </span>
                      ) : null}
                    </p>
                  </div>
                  <Bouton variante="secondaire" taille="sm" onClick={() => setFiche(e)}>
                    Modifier
                  </Bouton>
                </li>
              ))}
            </ul>
          </Carte>
        </div>
      </div>

      {fiche ? <FicheEmploye employe={fiche === 'nouveau' ? null : fiche} estMoi={fiche !== 'nouveau' && fiche.id === moi.id} onFermer={() => setFiche(null)} onEnregistre={charger} /> : null}
    </>
  )
}

