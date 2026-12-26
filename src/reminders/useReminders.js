import { useEffect } from 'react';
import { AppState } from 'react-native';
import { supported, switchAccount, syncReminders } from './device';

export default function useReminders(status, id, lang) {
  useEffect(() => {
    if (!supported || !['guest', 'member'].includes(status)) return;
    const refresh = () => syncReminders(id).catch(() => {});
    switchAccount(id ?? null, lang).catch(() => {});
    if (!id) return;
    refresh();
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    const zone = () =>
      Intl.DateTimeFormat().resolvedOptions().timeZone + ':' + new Date().getTimezoneOffset();
    let current = zone();
    const timer = setInterval(() => {
      if (AppState.currentState === 'active' && current !== zone()) {
        current = zone();
        refresh();
      }
    }, 60000);
    return () => {
      clearInterval(timer);
      listener.remove();
    };
  }, [status, id, lang]);
}
