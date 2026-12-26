import * as Biometrics from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export const idleLimit = 5 * 60 * 1000;
export const expired = (last, now) => now < last || now - last >= idleLimit;

export async function available() {
  return (
    Platform.OS !== 'web' &&
    (await Biometrics.hasHardwareAsync()) &&
    (await Biometrics.isEnrolledAsync()) &&
    SecureStore.canUseBiometricAuthentication()
  );
}

export async function verify() {
  if (!(await available())) return false;
  const result = await Biometrics.authenticateAsync({
    promptMessage: 'FitLife',
    disableDeviceFallback: true,
    fallbackLabel: '',
    biometricsSecurityLevel: 'strong',
  });
  return result.success;
}
