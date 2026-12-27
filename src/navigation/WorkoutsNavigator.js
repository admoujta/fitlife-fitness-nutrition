import { useLocale } from '../i18n';
import React from 'react';
import { Stack } from 'expo-router';
import { useFitTheme } from '../context/ThemeContext';

export default function WorkoutsNavigator() {
  const { t } = useLocale();
  const { theme, reducedMotion } = useFitTheme();
  return (
    <Stack
      screenOptions={{
        headerTitleAlign: 'center',
        headerTintColor: theme.primary,
        headerStyle: { backgroundColor: theme.surface },
        headerTitleStyle: { color: theme.text },
        contentStyle: { backgroundColor: theme.background },
        animation: reducedMotion ? 'none' : 'default',
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="exercices" options={{ title: t('Exercices') }} />
      <Stack.Screen name="seance" options={{ title: t('Ma séance') }} />
      <Stack.Screen name="detail" options={{ title: t('Détail') }} />
    </Stack>
  );
}
