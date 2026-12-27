import { useLocale } from '../../i18n';
import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Screen, IconButton, T, row } from './index';
import { useFitTheme } from '../../context/ThemeContext';

export default function FeaturePage({ title, back, children, ...props }) {
  const { t } = useLocale();
  const { theme } = useFitTheme();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }}>
      <Screen compact style={{ paddingBottom: 38 }} {...props}>
        <View style={row}>
          <IconButton
            label={t('Retour')}
            icon="arrow-back"
            onPress={() => (router.canGoBack() ? router.back() : router.replace(back))}
          />
          <T kind="title" style={{ flex: 1 }}>
            {title}
          </T>
        </View>
        {children}
      </Screen>
    </SafeAreaView>
  );
}
