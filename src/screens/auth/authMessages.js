export function authErrorMessage(error, signingIn = false) {
  if (error?.code === 'session_expired') return 'Ta session a expiré. Reconnecte-toi.';
  if (error?.code === 'network_error') return 'Impossible de joindre FitLife. Vérifie que le serveur est démarré puis réessaie.';
  if (error?.code === 'timeout') return 'FitLife met trop de temps à répondre. Réessaie.';
  if (error?.code === 'configuration_error') return 'L’adresse de l’API FitLife est incorrecte. Vérifie la configuration Expo.';
  if (error?.code === 'storage_error') return 'Impossible d’accéder au stockage de session. Réessaie.';
  if (error?.code === 'server_error') return 'Le serveur FitLife rencontre une erreur. Réessaie.';
  if (error?.status === 400) return 'La demande de connexion a été refusée. Vérifie les informations saisies.';
  if (error?.status === 401 && signingIn) return 'Identifiant ou mot de passe incorrect.';
  if (error?.status === 429) return 'Trop de tentatives. Réessaie plus tard.';
  if (error?.status === 403) return 'Accès refusé.';
  if (error?.status === 404) return 'Le service de connexion est introuvable. Vérifie l’adresse de l’API.';
  return 'Impossible de vérifier ta session. Réessaie.';
}
