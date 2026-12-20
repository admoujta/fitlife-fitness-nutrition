import { useEffect } from 'react';
import { AppState } from 'react-native';
import { supported, switchAccount, syncReminders } from './device';

export default function useReminders(status, id) {
  useEffect(() => {
    if (!supported || !['guest', 'member'].includes(status)) return;
    const refresh = () => syncReminders(id).catch(() => {});
    switchAccount(id ?? null).catch(() => {});
    if (!id) return;
    refresh();
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => listener.remove();
  }, [status, id]);
}
