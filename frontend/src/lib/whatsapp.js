import { libelleLigne, nb } from './format'

/**
 * Numéro au format international pour WhatsApp (Bénin : +229).
 * Les anciens numéros à 8 chiffres reçoivent le préfixe 01.
 */
export function numeroInternational(tel = '') {
  let chiffres = tel.replace(/\D/g, '')
  if (chiffres.startsWith('00')) chiffres = chiffres.slice(2)
  if (chiffres.startsWith('229') && chiffres.length > 10) return chiffres
  if (chiffres.length === 8) chiffres = `01${chiffres}`
  return `229${chiffres}`
}

/** Lien qui ouvre WhatsApp (application ou WhatsApp Web) avec un message pré-rempli. */
export function lienWhatsApp(tel, message) {
  const base = `https://wa.me/${numeroInternational(tel)}`
  return message ? `${base}?text=${encodeURIComponent(message)}` : base
}

const francs = (n) => `${nb(n).replace(/\s/g, '')}f`

export function salutation(client) {
  if (client?.civilite === 'madame') return 'Bonjour madame'
  if (client?.civilite === 'monsieur') return 'Bonjour monsieur'
  return `Bonjour ${client?.nom ?? ''}`.trim()
}

/** Message « lessive prête », sur le modèle utilisé à la boutique. */
export function messageCommandePrete(commande, parametres = {}) {
  const { heure_retrait: heure = '19h30', momo_code: code = '*000*00*000000', signature = '' } = parametres
  const aPayer = commande.reste_a_payer
  const lignes = commande.articles.map((a) => `- ${libelleLigne(a)} ${francs(a.sous_total)}`)
  if (commande.remise) lignes.push(`- Réduction fidélité -${francs(commande.remise)}`)

  const paiement =
    aPayer > 0
      ? [
          ...(commande.montant_paye > 0 ? [`Déjà payé = ${francs(commande.montant_paye)}`, `Reste à payer = ${francs(aPayer)}`, ''] : []),
          'Vous pouvez payer par momopay ou en espèces',
          '',
          'Augmenter 50f au lieu de 125f au frais svp Mtn prends des frais pour momopay. Merci',
          '',
          `${code}*${aPayer}#`,
        ]
      : ['Votre commande est déjà réglée. Merci !']

  return [
    salutation(commande.client),
    'J’espère que vous vous portez bien. Votre lessive est prête.',
    '',
    `Commande ${commande.numero}`,
    ...lignes,
    '',
    `Total = ${francs(commande.total_montant)}`,
    '',
    commande.livraison
      ? 'Nous allons vous la livrer (les frais de livraison sont à votre charge).'
      : `Vous pouvez passer récupérer avant ${heure}`,
    '',
    ...paiement,
    signature,
  ].join('\n')
}
