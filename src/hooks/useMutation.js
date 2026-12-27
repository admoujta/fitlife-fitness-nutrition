import { useRef, useState } from 'react';

export function uiError(error, fallback = 'Impossible de terminer cette opération. Réessaie.') {
  if (error?.status === 401 || error?.code === 'session_expired')
    return 'Ta session a expiré. Reconnecte-toi.';
  if (error?.code === 'network_error') return 'Connexion indisponible. Vérifie le réseau puis réessaie.';
  if (error?.code === 'timeout') return 'Le serveur met trop de temps à répondre.';
  if (error?.status === 429) return 'Trop de tentatives. Réessaie plus tard.';
  if (error?.status === 400) return 'Vérifie les valeurs saisies.';
  return fallback;
}

export function useMutation() {
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function run(operation, fallback) {
    if (pending.current) return false;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      await operation();
      return true;
    } catch (e) {
      setError(uiError(e, fallback));
      return false;
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return { run, busy, error, setError };
}
