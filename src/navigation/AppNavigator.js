import React, { useState } from 'react';
import { useLocale } from '../i18n';
import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { SmartHeader, CustomTabBar } from './Chrome';
import { useFitTheme } from '../context/ThemeContext';
import { Sheet } from '../components/ui';
import { ThemeChoices } from '../components/account/Identity';

export default function AppNavigator() {
  const { theme, reducedMotion } = useFitTheme();
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  return (
    <>
      <SmartHeader onAppearance={() => setOpen(true)} onProfile={() => router.push('/profil')} />
      <Tabs
        backBehavior="initialRoute"
        tabBar={(props) => <CustomTabBar {...props} />}
        screenOptions={{
          sceneStyle: { backgroundColor: theme.background },
          animation: reducedMotion ? 'none' : 'fade',
          headerShown: false,
        }}
      >
        <Tabs.Screen name="accueil" />
        <Tabs.Screen name="fitness" />
        <Tabs.Screen name="coach" />
        <Tabs.Screen name="nutrition" />
        <Tabs.Screen name="progression" />
        <Tabs.Screen name="objectifs" />
      </Tabs>
      <Sheet title={t('Apparence')} visible={open} onClose={() => setOpen(false)}>
        <ThemeChoices onSelect={() => setOpen(false)} />
      </Sheet>
    </>
  );
}
