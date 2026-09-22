// Le propriétaire est souvent loin de la boutique : c'est lui qui envoie le message
// « votre lessive est prête ». Quand l'accueil fait passer une commande en « Prêt »,
// il est prévenu sans avoir à fixer l'écran : petit son + compteur dans l'onglet.

const TITRE = 'SpeedLinge'

let contexte = null

/** Deux notes courtes, sans fichier son à télécharger. */
function sonnerie() {
  try {
    const Audio = window.AudioContext || window.webkitAudioContext
    if (!Audio) return
    contexte ??= new Audio()
    // Les navigateurs suspendent le son tant que la page n'a pas été touchée.
    if (contexte.state === 'suspended') contexte.resume()

    ;[
      [880, 0],
      [1175, 0.18],
    ].forEach(([frequence, retard]) => {
      const debut = contexte.currentTime + retard
      const oscillateur = contexte.createOscillator()
      const volume = contexte.createGain()
      oscillateur.type = 'sine'
      oscillateur.frequency.value = frequence
      volume.gain.setValueAtTime(0.0001, debut)
      volume.gain.exponentialRampToValueAtTime(0.18, debut + 0.02)
      volume.gain.exponentialRampToValueAtTime(0.0001, debut + 0.16)
      oscillateur.connect(volume).connect(contexte.destination)
      oscillateur.start(debut)
      oscillateur.stop(debut + 0.17)
    })
  } catch {
    // Son indisponible : le compteur dans l'onglet suffit.
  }
}

/**
 * Notification du système, quand le navigateur l'autorise. En http (adresse
 * Tailscale ou Wi-Fi), Chrome la refuse : on garde alors le son et le titre.
 */
function notifierSysteme(commandes) {
  try {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
    const noms = commandes.map((c) => c.client?.nom).filter(Boolean).join(', ')
    new Notification(commandes.length > 1 ? `${commandes.length} lessives prêtes` : 'Lessive prête', {
      body: noms ? `${noms} — à prévenir sur WhatsApp` : 'À prévenir sur WhatsApp',
      tag: 'speedlinge-pret',
      renotify: true,
    })
  } catch {
    // Notification refusée : sans importance.
  }
}

/** Demande l'autorisation d'afficher les notifications (à appeler sur un clic). */
export function demanderNotifications() {
  try {
    if (typeof Notification === 'undefined') return Promise.resolve('unsupported')
    return Notification.requestPermission()
  } catch {
    return Promise.resolve('unsupported')
  }
}

/** True si le navigateur peut encore afficher la demande d'autorisation. */
export function notificationsProposables() {
  return typeof Notification !== 'undefined' && Notification.permission === 'default'
}

/**
 * Surveille les commandes passées au statut « Prêt » depuis le dernier passage.
 * `actif` : réservé au propriétaire, seul à envoyer les messages WhatsApp.
 */
export function suivreCommandesPretes(commandes, connues, actif) {
  const pretes = commandes.filter((c) => c.statut === 'pret')
  const ids = new Set(pretes.map((c) => c.id))

  document.title = actif && ids.size ? `(${ids.size}) ${TITRE}` : TITRE

  // Premier chargement : on mémorise sans alerter.
  if (!actif || connues === null) return ids

  const nouvelles = pretes.filter((c) => !connues.has(c.id))
  if (nouvelles.length) {
    sonnerie()
    notifierSysteme(nouvelles)
  }

  return ids
}

export function reinitialiserTitre() {
  document.title = TITRE
}
