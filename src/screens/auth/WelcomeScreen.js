import { useLocale } from '../../i18n';
import React from 'react';
import { View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { AccountPage } from '../../components/account/AccountUI';
import { Button, Feedback, T, row } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useFitTheme } from '../../context/ThemeContext';

export default function WelcomeScreen() {
  const { t } = useLocale();
  const { message } = useAuth();
  const { theme } = useFitTheme();
  const { width } = useWindowDimensions();
  const size = width >= 880 ? 43 : width < 380 ? 29 : 33;
  const title = { fontSize: size, lineHeight: size * 1.15, letterSpacing: -1.7 };
  return (
    <AccountPage welcome>
      <View style={{ gap: 9 }}>
        <View style={[row, { gap: 8 }]}>
          <View style={{ width: 24, height: 3, borderRadius: 4, backgroundColor: theme.fitness }} />
          <T kind="eyebrow" color="fitness">
            {t('Coach, nutrition et sommeil')}
          </T>
        </View>
        <T kind="display" style={title}>
          {t('Entraîne-toi.')} {t('Récupère.')}
          {'\n'}
          <T kind="display" style={title} color="fitness">
            {t('À ton rythme.')}
          </T>
        </T>
        <T color="muted">
          {t(
            'Du premier exercice à la dernière nuit de sommeil, retrouve ton activité dans un seul journal.',
          )}
        </T>
      </View>
      <Feedback message={t(message)} error />
      <View style={{ gap: 10 }}>
        <Button
          label={t('Créer mon compte')}
          icon="arrow-forward"
          accent="fitness"
          onPress={() => router.push('/inscription')}
        />
        <Button label={t('Se connecter')} secondary onPress={() => router.push('/connexion')} />
      </View>
    </AccountPage>
  );
}
