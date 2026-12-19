import React from 'react';
import { Stack } from 'expo-router';
import { useFitTheme } from '../context/ThemeContext';

export default function AuthNavigator() {
  const { reducedMotion } = useFitTheme();
  return (
    <Stack screenOptions={{ headerShown: false, animation: reducedMotion ? 'none' : 'fade' }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="connexion" />
      <Stack.Screen name="inscription" />
    </Stack>
  );
}
