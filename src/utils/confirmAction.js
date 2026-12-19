import { Alert, Platform } from 'react-native';

export function confirmAction(title, message, label, onConfirm, destructive = false, cancelLabel = 'Annuler') {
  if (Platform.OS === 'web') {
    if (globalThis.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }

  Alert.alert(title, message, [
    { text: cancelLabel, style: 'cancel' },
    { text: label, style: destructive ? 'destructive' : 'default', onPress: onConfirm },
  ]);
}
