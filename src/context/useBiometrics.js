import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { defaultDevice, inspectBiometrics } from './biometrics';
import { useLocale } from '../i18n';

export function useBiometrics() {
  const { t } = useLocale();
  const [device, setDevice] = useState(null);
  useEffect(() => {
    let alive = true;
    async function update(state) {
      if (state !== 'active') return;
      const next = await inspectBiometrics().catch(() => defaultDevice);
      if (alive) setDevice(next);
    }
    update('active');
    const subscription = AppState.addEventListener('change', update);
    return () => {
      alive = false;
      subscription.remove();
    };
  }, []);
  const { icon, methods, issue } = device || defaultDevice;
  return {
    icon,
    method: methods.map((name) => t(name)).join(' / ') || t('Verrou biométrique'),
    issue: device ? issue : '',
    loaded: !!device,
  };
}
