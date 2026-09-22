import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { SelecteurMois, decalerMois, libelleMois, moisActuel } from '../components/Mois'
import { Chargement, EnTetePage, Vide, cx } from '../components/ui'
import { api } from '../lib/api'
import { categorie, fcfa, modePaiement, nb } from '../lib/format'
import { formule as infoFormule } from '../lib/tarifs'
import { usePolling } from '../lib/usePolling'

// Une seule teinte pour toutes les barres (grandeur, pas d'identité) : bleu SpeedLinge 600, contraste ≥ 3:1 sur blanc.
const BARRE = 'bg-linge-600'

/** Montant court pour les axes : 12 500 → « 12,5 k ». */
const court = (n) => (n >= 1000 ? `${nb(Math.round(n / 100) / 10)} k` : nb(n))

/** Évolution en % par rapport à la période de comparaison. */
function Evolution({ actuel, precedent, reference }) {
  if (!precedent) return <span className="text-xs text-marine-400">Pas de comparaison</span>
  const ecart = Math.round(((actuel - precedent) / precedent) * 100)
  const hausse = ecart > 0
  const bon = hausse
  const Icone = ecart === 0 ? Minus : hausse ? ArrowUpRight : ArrowDownRight
  return (
    <span className={cx('inline-flex items-center gap-0.5 text-xs font-semibold', ecart === 0 ? 'text-marine-400' : bon ? 'text-emerald-700' : 'text-red-700')}>
      <Icone className="size-3.5" />
      {ecart > 0 ? '+' : ''}
      {ecart} % <span className="font-normal text-marine-400">{reference}</span>
    </span>
  )
}

function Tuile({ libelle, valeur, detail, children, accent }) {
  return (
    <div className="carte p-4 sm:p-5">
      <p className="text-sm text-marine-500">{libelle}</p>
      <p className={cx('chiffres mt-1 text-[26px] leading-tight font-bold', accent)}>{valeur}</p>
      {detail ? <p className="text-xs text-marine-400">{detail}</p> : null}
      <div className="mt-1">{children}</div>
    </div>
  )
}

function Section({ titre, description, children, className = '' }) {
  return (
    <section className={cx('carte p-5 sm:p-6', className)}>
      <h2 className="text-lg font-semibold">{titre}</h2>
      {description ? <p className="text-sm text-marine-400">{description}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  )
}

/** Chiffre d'affaires jour par jour : barres verticales, info-bulle au survol ou au toucher. */
function GraphiqueJours({ jours }) {
  const [actif, setActif] = useState(null)
  const max = Math.max(...jours.map((j) => j.chiffre_affaires), 1)
  const graduations = [max, max / 2, 0]
  const survol = actif !== null ? jours[actif] : null

  return (
    <div>
      <div className="relative flex h-56 gap-2">
        <div className="flex w-10 shrink-0 flex-col justify-between pb-6 text-right text-[11px] text-marine-400">
          {graduations.map((g) => (
            <span key={g} className="chiffres -translate-y-1/2 first:translate-y-0 last:translate-y-0">
              {court(g)}
            </span>
          ))}
        </div>
        <div className="relative flex-1">
          {/* Grille discrète */}
          <div className="pointer-events-none absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between">
            {graduations.map((g) => (
              <div key={g} className="border-t border-marine-100" />
            ))}
          </div>
          <div className="absolute inset-x-0 top-0 bottom-6 flex items-end gap-[2px]" onMouseLeave={() => setActif(null)}>
            {jours.map((j, i) => (
              <button
                key={j.date}
                type="button"
                onMouseEnter={() => setActif(i)}
                onFocus={() => setActif(i)}
                onClick={() => setActif(i)}
                aria-label={`${new Date(`${j.date}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} : ${fcfa(j.chiffre_affaires)}`}
                className="group flex h-full flex-1 items-end"
              >
                <span
                  className={cx('w-full rounded-t transition-opacity', BARRE, actif !== null && actif !== i && 'opacity-40')}
                  style={{ height: j.chiffre_affaires ? `max(3px, ${(j.chiffre_affaires / max) * 100}%)` : 0 }}
                />
              </button>
            ))}
          </div>
          <div className="absolute inset-x-0 bottom-0 flex h-5 items-end gap-[2px] text-[11px] text-marine-400">
            {jours.map((j, i) => (
              <span key={j.date} className="flex-1 text-center">
                {i === 0 || (i + 1) % 5 === 0 ? Number(j.date.slice(8)) : ''}
              </span>
            ))}
          </div>

          {survol ? (
            <div
              className="pointer-events-none absolute -top-2 z-10 w-44 -translate-x-1/2 -translate-y-full rounded-xl bg-marine px-3 py-2 text-xs text-white shadow-lg"
              style={{ left: `clamp(88px, ${((actif + 0.5) / jours.length) * 100}%, calc(100% - 88px))` }}
            >
              <p className="font-semibold first-letter:uppercase">
                {new Date(`${survol.date}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
              </p>
              <p className="mt-1 flex justify-between gap-2">
                <span className="text-marine-200">Dépôts</span> <span className="chiffres font-semibold">{fcfa(survol.chiffre_affaires)}</span>
              </p>
              <p className="flex justify-between gap-2">
                <span className="text-marine-200">Encaissé</span> <span className="chiffres font-semibold">{fcfa(survol.encaisse)}</span>
              </p>
              <p className="flex justify-between gap-2">
                <span className="text-marine-200">Commandes</span> <span className="chiffres font-semibold">{survol.commandes}</span>
              </p>
            </div>
          ) : null}
        </div>
      </div>

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer font-medium text-marine-500 hover:text-marine">Voir les chiffres jour par jour</summary>
        <div className="mt-2 max-h-64 overflow-auto rounded-xl border border-marine-100">
          <table className="w-full text-left">
            <thead className="sticky top-0 bg-marine-50 text-xs text-marine-500 uppercase">
              <tr>
                <th className="px-3 py-2">Jour</th>
                <th className="px-3 py-2 text-right">Commandes</th>
                <th className="px-3 py-2 text-right">Dépôts</th>
                <th className="px-3 py-2 text-right">Encaissé</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-marine-100">
              {jours.filter((j) => j.commandes || j.encaisse).map((j) => (
                <tr key={j.date}>
                  <td className="px-3 py-1.5">{new Date(`${j.date}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' })}</td>
                  <td className="chiffres px-3 py-1.5 text-right">{j.commandes}</td>
                  <td className="chiffres px-3 py-1.5 text-right">{fcfa(j.chiffre_affaires)}</td>
                  <td className="chiffres px-3 py-1.5 text-right">{fcfa(j.encaisse)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  )
}

/** Barres horizontales avec libellé et valeur écrits (lisible sans la couleur). */
function Barres({ lignes, valeur = (l) => l.valeur, format = nb, vide = 'Aucune donnée' }) {
  const max = Math.max(...lignes.map(valeur), 1)
  if (!lignes.length || !lignes.some(valeur)) return <p className="py-4 text-sm text-marine-400">{vide}</p>
  return (
    <ul className="space-y-3">
      {lignes.map((l) => (
        <li key={l.cle} title={`${l.libelle} : ${format(valeur(l))}`}>
          <div className="flex justify-between gap-3 text-sm">
            <span className="font-medium">{l.libelle}</span>
            <span className="chiffres font-semibold whitespace-nowrap">
              {format(valeur(l))}
              {l.complement ? <span className="font-normal text-marine-400"> · {l.complement}</span> : null}
            </span>
          </div>
          <div className="mt-1 h-2.5 rounded-full bg-marine-50">
            <div className={cx('h-full rounded-full', BARRE)} style={{ width: `${(valeur(l) / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

export default function Statistiques() {
  const [mois, setMois] = useState(moisActuel)
  const { donnees: s, erreur } = usePolling(() => api(`/statistiques?mois=${mois}`), [mois])

  if (!s || s.mois !== mois) return erreur ? <p className="py-20 text-center font-medium text-red-700">{erreur.message}</p> : <Chargement />

  const { resume: r, mois_precedent: p } = s
  const enCours = mois === moisActuel()
  const moisAvant = libelleMois(decalerMois(mois, -1)).split(' ')[0]
  const reference = p.jusqu_au ? `vs 1–${p.jusqu_au} ${moisAvant}` : `vs ${moisAvant}`

  return (
    <>
      <EnTetePage
        titre="Statistiques"
        sousTitre={enCours ? `${libelleMois(mois)} (mois en cours)` : libelleMois(mois)}
        actions={<SelecteurMois mois={mois} onChange={setMois} />}
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Tuile libelle="Chiffre d’affaires" valeur={fcfa(r.chiffre_affaires)} detail="Total des dépôts enregistrés">
          <Evolution actuel={r.chiffre_affaires} precedent={p.chiffre_affaires} reference={reference} />
        </Tuile>
        <Tuile libelle="Encaissé" valeur={fcfa(r.encaisse)} detail="Cash et paiements mobiles reçus">
          <Evolution actuel={r.encaisse} precedent={p.encaisse} reference={reference} />
        </Tuile>
        <Tuile libelle="Dépôts" valeur={nb(r.commandes)} detail={`${nb(r.pieces)} pièces · ${nb(r.clients)} clients différents`}>
          <Evolution actuel={r.commandes} precedent={p.commandes} reference={reference} />
        </Tuile>
        <Tuile libelle="Panier moyen" valeur={fcfa(r.panier_moyen)} detail="Montant moyen d’un dépôt">
          <Evolution actuel={r.panier_moyen} precedent={p.commandes ? Math.round(p.chiffre_affaires / p.commandes) : 0} reference={reference} />
        </Tuile>
      </div>

      {r.commandes === 0 ? (
        <div className="carte mt-5">
          <Vide titre="Aucun dépôt ce mois-ci">Les statistiques apparaîtront dès le premier dépôt enregistré.</Vide>
        </div>
      ) : (
        <div className="mt-5 grid gap-5 xl:grid-cols-3">
          <Section titre="Dépôts jour par jour" description={`Montant des dépôts chaque jour (fermé le lundi)${r.remises ? ` · ${fcfa(r.remises)} de réductions fidélité` : ''}`} className="xl:col-span-2">
            <GraphiqueJours jours={s.par_jour} />
          </Section>

          <Section titre="Jours les plus chargés" description="Nombre de dépôts par jour de la semaine">
            <Barres lignes={s.jours_semaine.map((j) => ({ cle: j.jour, libelle: j.jour, valeur: j.commandes }))} />
          </Section>

          <Section titre="Formules" description="Nombre de dépôts et chiffre d’affaires">
            <Barres
              lignes={s.formules.map((f) => ({ cle: f.formule, libelle: infoFormule(f.formule).libelle, valeur: f.commandes, complement: fcfa(f.chiffre_affaires) }))}
              format={(n) => `${nb(n)} dépôt${n > 1 ? 's' : ''}`}
            />
            <div className="mt-5 grid grid-cols-3 gap-2 border-t border-marine-100 pt-4 text-center">
              {s.options.map((o) => (
                <div key={o.categorie}>
                  <p className="text-xs text-marine-400">{categorie(o.categorie)}</p>
                  <p className="chiffres text-sm font-bold">{fcfa(o.montant)}</p>
                  <p className="text-xs text-marine-400">
                    {o.categorie === 'sechage' ? `${nb(o.quantite)} pièces séchées` : `${nb(o.quantite)} pièces`}
                  </p>
                </div>
              ))}
            </div>
          </Section>

          <Section titre="Pièces lavées" description="Par type de pièce">
            <Barres lignes={s.pieces.map((l) => ({ cle: l.categorie, libelle: categorie(l.categorie), valeur: l.quantite }))} />
          </Section>

          <Section titre="Paiements reçus" description="Répartition par moyen de paiement">
            <Barres lignes={s.modes_paiement.map((m) => ({ cle: m.mode, libelle: modePaiement(m.mode), valeur: m.montant }))} format={fcfa} vide="Aucun paiement reçu" />
          </Section>

          <Section titre="Meilleurs clients" description="Les 5 clients qui ont le plus dépensé">
            <ol className="divide-y divide-marine-100">
              {s.meilleurs_clients.map((c, i) => (
                <li key={c.id}>
                  <Link to={`/clients/${c.id}`} className="flex items-center gap-3 py-2.5 hover:text-linge-700">
                    <span className="chiffres grid size-7 place-items-center rounded-full bg-marine-50 text-sm font-bold text-marine-500">{i + 1}</span>
                    <span className="flex-1 truncate font-medium">{c.nom}</span>
                    <span className="text-right">
                      <span className="chiffres block font-semibold">{fcfa(c.total)}</span>
                      <span className="block text-xs text-marine-400">{c.commandes} dépôt{c.commandes > 1 ? 's' : ''}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </Section>

          <Section titre="Employés" description="Dépôts enregistrés et paiements encaissés">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-marine-400 uppercase">
                <tr>
                  <th className="pb-2 font-semibold">Nom</th>
                  <th className="pb-2 text-right font-semibold">Dépôts</th>
                  <th className="pb-2 text-right font-semibold">Encaissé</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-marine-100">
                {s.employes.map((e) => (
                  <tr key={e.nom}>
                    <td className="py-2.5 font-medium">{e.nom}</td>
                    <td className="chiffres py-2.5 text-right">{e.depots}</td>
                    <td className="chiffres py-2.5 text-right font-semibold">{fcfa(e.encaisse)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Section>

        </div>
      )}
    </>
  )
}
