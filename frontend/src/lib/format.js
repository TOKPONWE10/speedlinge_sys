const nombre = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })

/** Remplace les espaces fines insécables (U+202F) par des espaces insécables classiques. */
const espaces = (texte) => texte.replace(/ /g, ' ')

export const nb = (n) => espaces(nombre.format(Number(n) || 0))

export const fcfa = (n) => `${nb(n)} FCFA`

/** Même règle que le serveur : chiffres seuls, sans indicatif 229, préfixe 01 pour les anciens numéros à 8 chiffres. */
export function normaliserTelephone(tel = '') {
  let chiffres = tel.replace(/\D/g, '')
  if (chiffres.startsWith('00229')) chiffres = chiffres.slice(5)
  else if (chiffres.startsWith('229') && chiffres.length > 10) chiffres = chiffres.slice(3)
  return chiffres.length === 8 ? `01${chiffres}` : chiffres
}

/** "0197452310" → "01 97 45 23 10" */
export function telephone(tel = '') {
  const chiffres = tel.replace(/\D/g, '')
  if (chiffres.length === 10) return chiffres.replace(/(\d{2})(?=\d)/g, '$1 ')
  if (chiffres.length === 8) return chiffres.replace(/(\d{2})(?=\d)/g, '$1 ')
  return tel
}

export function initiales(nom = '') {
  return nom
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((m) => m[0] ?? '')
    .join('')
    .toUpperCase()
}

/** Recherche insensible aux accents et à la casse. */
export function normaliser(texte = '') {
  return texte
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
}

export const heure = (iso) =>
  new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

export const dateCourte = (iso) =>
  espaces(new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }))

export const dateLongue = (date = new Date()) =>
  new Date(date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

export function dateHeure(iso) {
  const d = new Date(iso)
  const aujourdhui = new Date()
  const hier = new Date()
  hier.setDate(aujourdhui.getDate() - 1)

  if (d.toDateString() === aujourdhui.toDateString()) return `Aujourd’hui, ${heure(iso)}`
  if (d.toDateString() === hier.toDateString()) return `Hier, ${heure(iso)}`
  return `${dateCourte(iso)}, ${heure(iso)}`
}

/** "il y a 3 h", "il y a 12 min", "il y a 2 j" */
export function depuis(iso, maintenant = Date.now()) {
  const minutes = Math.max(0, Math.round((maintenant - new Date(iso).getTime()) / 60000))
  if (minutes < 1) return 'à l’instant'
  if (minutes < 60) return `il y a ${minutes} min`
  const heures = Math.floor(minutes / 60)
  if (heures < 24) return `il y a ${heures} h`
  return `il y a ${Math.floor(heures / 24)} j`
}

export const STATUTS = [
  { cle: 'depose', libelle: 'Déposé', action: 'Mettre en lavage' },
  { cle: 'lavage', libelle: 'En lavage', action: 'Marquer prêt' },
  { cle: 'pret', libelle: 'Prêt', action: 'Marquer retiré' },
  { cle: 'retire', libelle: 'Retiré', action: null },
]

export const statut = (cle) => STATUTS.find((s) => s.cle === cle) ?? STATUTS[0]

export const STATUTS_PAIEMENT = {
  paye: 'Payé',
  acompte: 'Acompte',
  en_attente: 'En attente',
}

export const MODES_PAIEMENT = [
  { cle: 'cash', libelle: 'Cash' },
  { cle: 'mtn_momo', libelle: 'MTN MoMo' },
  { cle: 'moov_money', libelle: 'Moov Money' },
]

export const modePaiement = (cle) => MODES_PAIEMENT.find((m) => m.cle === cle)?.libelle ?? cle

const LIBELLES_CATEGORIES = {
  linge: 'Linge',
  serviette: 'Serviette',
  drap: 'Drap',
  pull: 'Pull',
  sechage: 'Séchage',
  repassage: 'Repassage',
  pressing: 'Pressing',
}

export const OPTIONS = ['sechage', 'repassage', 'pressing']

export const estOption = (cle) => OPTIONS.includes(cle)

/** Libellé d'une catégorie : celui envoyé par le serveur (catégories ajoutées dans Paramètres), sinon le libellé connu. */
export const categorie = (cle, libelle) => libelle || LIBELLES_CATEGORIES[cle] || cle.charAt(0).toUpperCase() + cle.slice(1).replace(/_/g, ' ')

const FEMININ = ['serviette']
const MASCULIN = ['linge', 'drap', 'pull']

// Catégories ajoutées dans Paramètres : un libellé terminé par « e » est supposé féminin (couverture, nappe…).
const estFeminin = (cle, libelle) => FEMININ.includes(cle) || (!MASCULIN.includes(cle) && /[^é]e$/i.test((libelle ?? '').split(' ')[0]))

// Pluriel du premier mot uniquement (« tapis de bain » → « tapis de bain », « couverture » → « couvertures »).
const pluriel = (n, mot) => (n > 1 ? mot.replace(/^(\S*?)([sxz]?)(?=\s|$)/, (_, debut, fin) => (fin ? debut + fin : /(eau|au|eu)$/.test(debut) ? `${debut}x` : `${debut}s`)) : mot)

/** Libellé d'une ligne facturée : « 5 linges lavés », « 2 serviettes lavées », « Séchage (12 pièces) »… */
export function libelleLigne({ categorie: cle, libelle, quantite: n }) {
  if (cle === 'sechage') return `Séchage (${n} ${pluriel(n, 'pièce')})`
  if (cle === 'repassage') return `${n} ${pluriel(n, 'pièce')} ${pluriel(n, 'repassée')}`
  if (cle === 'pressing') return `${n} ${pluriel(n, 'pièce')} pressing`
  const participe = estFeminin(cle, libelle) ? 'lavée' : 'lavé'
  return `${n} ${pluriel(n, categorie(cle, libelle).toLowerCase())} ${pluriel(n, participe)}`
}

/** Nombre de pièces déposées (hors lignes d'options). */
export const nbPieces = (articles = []) => articles.filter((a) => !estOption(a.categorie)).reduce((s, a) => s + a.quantite, 0)
