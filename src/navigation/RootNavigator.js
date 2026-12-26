import { useBiometrics } from '../context/useBiometrics';
import React from 'react';
import { ActivityIndicator, View, Image } from 'react-native';
import { useLocale } from '../i18n';
import { Stack, ThemeProvider, DarkTheme, DefaultTheme } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '../context/AuthContext';
import { useFitTheme } from '../context/ThemeContext';
import { Reveal } from '../components/ui/motion';
import { Button, ErrorState, T } from '../components/ui';
import { AppearanceFade } from './Chrome';

function LockedSession({ message, unlock }) {
  const { t } = useLocale();
  const { method, icon, issue } = useBiometrics();
  return (
    <>
      <T kind="section">{t('Session verrouillée')}</T>
      {!!(issue || message) && <T color="muted">{t(issue || message)}</T>}
      <Button label={t('Déverrouiller avec {method}', { method })} icon={icon} onPress={unlock} />
    </>
  );
}

export default function RootNavigator() {
  const { t } = useLocale();
  const { status, message, checkSession, signOut, unlock } = useAuth();
  const { theme, reducedMotion } = useFitTheme();
  const base = theme.dark ? DarkTheme : DefaultTheme;
  const navigationTheme = {
    ...base,
    colors: {
      ...base.colors,
      primary: theme.primary,
      background: theme.background,
      card: theme.surface,
      text: theme.text,
      border: theme.border,
    },
  };
  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      {status === 'loading' || status === 'error' || status === 'locked' ? (
        <View
          style={{
            flex: 1,
            backgroundColor: theme.background,
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
            gap: 20,
          }}
        >
          <Reveal zoom>
            <Image
              source={require('../../assets/brand/mark.png')}
              style={{ width: 96, height: 96, borderRadius: 30 }}
            />
          </Reveal>
          {status === 'loading' ? (
            <ActivityIndicator accessibilityLabel={t('Vérification de la session')} color={theme.primary} />
          ) : (
            <>
              {status === 'locked' ? (
                <LockedSession message={message} unlock={unlock} />
              ) : (
                <ErrorState message={t(message)} retry={checkSession} />
              )}
              <Button secondary label={t('Changer de compte')} onPress={signOut} />
            </>
          )}
        </View>
      ) : (
        <Stack screenOptions={{ headerShown: false, animation: reducedMotion ? 'none' : 'fade' }}>
          <Stack.Protected guard={status === 'guest'}>
            <Stack.Screen name="(auth)" />
          </Stack.Protected>
          <Stack.Protected guard={status === 'member'}>
            <Stack.Screen name="(member)" />
          </Stack.Protected>
        </Stack>
      )}
      <AppearanceFade />
    </ThemeProvider>
  );
}
