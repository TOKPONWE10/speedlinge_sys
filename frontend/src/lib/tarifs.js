import { useEffect, useState } from 'react'
import { api } from './api'

// Tarifs et réglages (message WhatsApp, MoMo Pay, fidélité) : affichés tout de suite depuis
// la mémoire, puis rechargés à chaque ouverture d'écran pour suivre les changements de Paramètres.
let cache = null
const abonnes = new Set()

export async function rechargerTarifs() {
  const r = await api('/tarifs')
  cache = { tarifs: r.data, parametres: r.parametres }
  abonnes.forEach((cb) => cb(cache))
  return cache
}

export function useTarifs() {
  const [valeur, setValeur] = useState(cache)
  useEffect(() => {
    abonnes.add(setValeur)
    rechargerTarifs().catch(() => {})
    return () => abonnes.delete(setValeur)
  }, [])
  return valeur
}

export const FORMULES = [
  { cle: 'lavage', libelle: 'Lavage simple', detail: 'Lavage et essorage' },
  { cle: 'lavage_sechage', libelle: 'Lavage + séchage', detail: 'Séchage au forfait' },
  { cle: 'lavage_sechage_repassage', libelle: 'Lavage + séchage + repassage', detail: 'Repassage à la pièce' },
]

export const formule = (cle) => FORMULES.find((f) => f.cle === cle) ?? FORMULES[0]

export const avecSechage = (cle) => cle === 'lavage_sechage' || cle === 'lavage_sechage_repassage'
export const avecRepassage = (cle) => cle === 'lavage_sechage_repassage'

/** Forfait dépassé (séchage de plus de 25 pièces) : le prix est saisi par l'accueil. */
export const prixLibre = (tarif, quantite) => tarif?.calcul === 'forfait' && tarif.pieces_max != null && quantite > tarif.pieces_max

export function montant(tarif, quantite, prix = tarif.prix_unitaire) {
  return tarif.calcul === 'forfait' ? prix : quantite * prix
}

/**
 * Même calcul que le serveur (app/Services/Tarification.php), pour afficher le total en direct.
 * Le serveur recalcule toujours le montant réel à l'enregistrement.
 */
export function calculerLignes(tarifs, { formule: cleFormule, quantites, repassage = 0, pressing = 0, prix = {} }) {
  const parCategorie = Object.fromEntries(tarifs.map((t) => [t.categorie, t]))
  const lignes = []

  const ajouter = (tarif, quantite) => {
    if (!tarif || quantite <= 0) return
    const prixUnitaire = prixLibre(tarif, quantite) ? Number(prix[tarif.categorie]) || 0 : tarif.prix_unitaire
    lignes.push({
      categorie: tarif.categorie,
      libelle: tarif.libelle,
      groupe: tarif.groupe,
      quantite,
      prix_unitaire: prixUnitaire,
      sous_total: montant(tarif, quantite, prixUnitaire),
    })
  }

  tarifs.filter((t) => t.groupe === 'lavage').forEach((t) => ajouter(t, quantites[t.categorie] || 0))
  const pieces = lignes.reduce((s, l) => s + l.quantite, 0)

  if (avecSechage(cleFormule)) ajouter(parCategorie.sechage, pieces)
  if (avecRepassage(cleFormule)) ajouter(parCategorie.repassage, Math.min(repassage, pieces))
  ajouter(parCategorie.pressing, pressing)

  return { lignes, pieces, total: lignes.reduce((s, l) => s + l.sous_total, 0) }
}

/** Réduction de fidélité pour le `rang`-ième dépôt (même règle que le serveur). */
export function remiseFidelite(parametres, rang, total) {
  const { fidelite_active: active, fidelite_nombre: n, fidelite_remise: pourcent } = parametres ?? {}
  if (!active || !n || n < 2 || !rang || rang % n !== 0) return 0
  return Math.floor((total * pourcent) / 100 / 5) * 5
}
