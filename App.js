import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import AppNavigator from './src/navigation/AppNavigator';
import LoginScreen from './src/screens/auth/LoginScreen';
import { authErrorMessage } from './src/screens/auth/authMessages';
import { api, login, clearSession, onSessionExpired } from './src/services/api';

export default function App() {
  const [authenticated, setAuthenticated] = useState(false);
  const [restoring, setRestoring] = useState(true);
  const [message, setMessage] = useState('');

  const restore = useCallback(async (signal) => {
    setRestoring(true);
    setMessage('');
    try {
      await api.get('auth/me/', { signal });
      if (!signal?.aborted) setAuthenticated(true);
    } catch (error) {
      if (signal?.aborted) return;
      setAuthenticated(false);
      if (error?.status !== 401 || error?.code === 'session_expired') {
        setMessage(authErrorMessage(error));
      }
    } finally {
      if (!signal?.aborted) setRestoring(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const unsubscribe = onSessionExpired(() => {
      setAuthenticated(false);
      setMessage('Ta session a expiré. Reconnecte-toi.');
    });
    restore(controller.signal);
    return () => {
      controller.abort();
      unsubscribe();
    };
  }, [restore]);

  async function signIn(credentials) {
    setMessage('');
    await login(credentials);
    await api.get('auth/me/');
    setAuthenticated(true);
  }

  async function signOut() {
    setMessage('');
    try {
      await clearSession();
    } catch (error) {
      setMessage(authErrorMessage(error));
    } finally {
      setAuthenticated(false);
    }
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {restoring ? (
        <View style={styles.loading}><ActivityIndicator size="large" color="#147D59" /></View>
      ) : authenticated ? (
        <NavigationContainer>
          <AppNavigator onLogout={signOut} />
        </NavigationContainer>
      ) : (
        <LoginScreen onSignIn={signIn} onRetry={() => restore()} message={message} />
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F2F7F4' },
});
