import React from 'react';
import { Stack } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { useFitTheme } from '../context/ThemeContext';
import { ConfirmProvider } from '../components/ui/Confirm';

export default function MainNavigator() {
  const { user } = useAuth();
  const { reducedMotion } = useFitTheme();
  return (
    <ConfirmProvider key={user?.id}>
      <Stack screenOptions={{ headerShown: false, animation: reducedMotion ? 'none' : 'default' }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="profil" />
        <Stack.Screen name="notifications" />
        <Stack.Screen name="scanner" />
        <Stack.Screen name="sommeil" />
        <Stack.Screen name="vision" />
      </Stack>
    </ConfirmProvider>
  );
}
