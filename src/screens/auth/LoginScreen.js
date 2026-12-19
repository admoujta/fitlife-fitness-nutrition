import React, { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { COLORS } from '../../constants/theme';
import { authErrorMessage } from './authMessages';

export default function LoginScreen({ onSignIn, onRetry, message }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);

  async function submit() {
    if (pending.current) return;
    if (!username.trim() || !password) {
      setError('Saisis ton identifiant et ton mot de passe.');
      return;
    }

    pending.current = true;
    setBusy(true);
    setError('');
    try {
      await onSignIn({ username: username.trim(), password });
    } catch (err) {
      setError(authErrorMessage(err, true));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.page}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <Text style={styles.title}>FitLife</Text>
          <Text style={styles.subtitle}>Connecte-toi pour retrouver tes données.</Text>

          <Text style={styles.label}>Identifiant</Text>
          <TextInput
            style={styles.input}
            accessibilityLabel="Identifiant"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username"
            value={username}
            editable={!busy}
            onChangeText={setUsername}
          />

          <Text style={styles.label}>Mot de passe</Text>
          <TextInput
            style={styles.input}
            accessibilityLabel="Mot de passe"
            secureTextEntry
            autoComplete="current-password"
            value={password}
            editable={!busy}
            onChangeText={setPassword}
            onSubmitEditing={submit}
          />

          {(error || message) ? <Text accessibilityRole="alert" style={styles.error}>{error || message}</Text> : null}

          <Pressable accessibilityRole="button" disabled={busy} style={[styles.button, busy && styles.disabled]} onPress={submit}>
            {busy ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.buttonText}>Se connecter</Text>}
          </Pressable>

          {message && onRetry ? (
            <Pressable accessibilityRole="button" disabled={busy} onPress={onRetry}>
              <Text style={styles.retry}>Réessayer la session</Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: COLORS.background },
  content: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  card: { width: '100%', maxWidth: 420, padding: 24, backgroundColor: COLORS.white, borderRadius: 16, borderWidth: 1, borderColor: COLORS.border },
  title: { fontSize: 32, fontWeight: '800', color: COLORS.primaryDark },
  subtitle: { color: COLORS.gray, marginTop: 6, marginBottom: 24 },
  label: { fontWeight: '600', color: COLORS.primaryDark, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, padding: 13, marginBottom: 16, color: COLORS.text },
  error: { color: COLORS.error, marginBottom: 14 },
  button: { backgroundColor: COLORS.primary, borderRadius: 10, alignItems: 'center', padding: 14 },
  buttonText: { color: COLORS.white, fontWeight: '700', fontSize: 16 },
  retry: { color: COLORS.primary, fontWeight: '600', textAlign: 'center', paddingTop: 16 },
  disabled: { opacity: 0.6 },
});
