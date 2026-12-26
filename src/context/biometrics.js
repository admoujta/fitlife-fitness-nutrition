import { isRunningInExpoGo } from 'expo';
import * as Biometrics from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export const idleLimit = 5 * 60 * 1000;
export const expired = (last, now) => now < last || now - last >= idleLimit;

export const unavailable = 'Biométrie indisponible. Vérifie les réglages de ton appareil.';
export const retryLock = 'Accès refusé ou annulé. Réessaie ou change de compte.';
export const defaultDevice = { methods: [], icon: 'lock-closed-outline', issue: unavailable };

export async function inspectBiometrics() {
  if (Platform.OS === 'web' || !(await Biometrics.hasHardwareAsync())) return defaultDevice;
  const ios = Platform.OS === 'ios';
  const types = await Biometrics.supportedAuthenticationTypesAsync();
  const { FACIAL_RECOGNITION, FINGERPRINT, IRIS } = Biometrics.AuthenticationType;
  const methods = [
    [FACIAL_RECOGNITION, ios ? 'Face ID' : 'Reconnaissance faciale', 'scan-outline'],
    [FINGERPRINT, ios ? 'Touch ID' : 'Empreinte digitale', 'finger-print'],
    [IRIS, 'Iris', 'eye-outline'],
  ].filter(([type]) => types.includes(type));
  let issue = '';
  if (ios && isRunningInExpoGo()) issue = 'Installe FitLife Dev pour utiliser la biométrie sur iOS.';
  else if (!(await Biometrics.isEnrolledAsync()))
    issue = 'Configure la biométrie dans les réglages du téléphone.';
  else if (!methods.length || !SecureStore.canUseBiometricAuthentication()) issue = unavailable;
  return { methods: methods.map(([, name]) => name), icon: methods[0]?.[2] ?? defaultDevice.icon, issue };
}

// Android authenticates the encrypted write itself. iOS only prompts on read or update.
export async function challenge(activating = false) {
  const { issue } = await inspectBiometrics();
  if (issue || (activating && Platform.OS === 'android')) return issue;
  const result = await Biometrics.authenticateAsync({
    promptMessage: 'FitLife',
    disableDeviceFallback: true,
    fallbackLabel: '',
    biometricsSecurityLevel: 'strong',
  });
  if (result.success) return '';
  if (result.error === 'lockout') return 'Biométrie bloquée. Déverrouille ton téléphone puis réessaie.';
  if (result.error === 'user_cancel') return 'Vérification annulée.';
  return retryLock;
}
