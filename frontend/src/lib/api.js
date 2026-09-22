// Client HTTP minimal pour l'API Laravel.
// La session ouverte avec le code PIN est transmise dans l'en-tête Authorization.

let jeton = null
let surDeconnexion = null
const ecouteursConnexion = new Set()
let connecte = true

export function definirJeton(valeur) {
  jeton = valeur
}

export function surSessionInvalide(callback) {
  surDeconnexion = callback
}

/** S'abonner à l'état de la connexion au serveur (true / false). */
export function ecouterConnexion(callback) {
  ecouteursConnexion.add(callback)
  callback(connecte)
  return () => ecouteursConnexion.delete(callback)
}

function signalerConnexion(etat) {
  if (etat === connecte) return
  connecte = etat
  ecouteursConnexion.forEach((cb) => cb(etat))
}

export class ErreurApi extends Error {
  constructor(message, status = 0, errors = {}) {
    super(message)
    this.status = status
    this.errors = errors
  }

  /** Premier message d'erreur pour un champ donné (ex : "client.nom"). */
  champ(nom) {
    return this.errors?.[nom]?.[0]
  }
}

export async function api(chemin, { method = 'GET', body } = {}) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (jeton) headers.Authorization = `Bearer ${jeton}`

  let reponse
  try {
    reponse = await fetch(`/api${chemin}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    signalerConnexion(false)
    throw new ErreurApi('Impossible de joindre le serveur. Vérifiez le Wi-Fi et que l’ordinateur de la boutique est allumé.')
  }

  signalerConnexion(true)

  if (reponse.status === 204) return null

  const donnees = await reponse.json().catch(() => ({}))

  if (!reponse.ok) {
    if (reponse.status === 401 && jeton) surDeconnexion?.()
    throw new ErreurApi(donnees.message || `Erreur du serveur (${reponse.status})`, reponse.status, donnees.errors)
  }

  return donnees
}
