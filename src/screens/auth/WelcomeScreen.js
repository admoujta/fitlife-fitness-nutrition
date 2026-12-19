import React from 'react';
import { View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { AccountPage } from '../../components/account/AccountUI';
import { Button, Feedback, T, row } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useFitTheme } from '../../context/ThemeContext';

export default function WelcomeScreen() {
  const { message } = useAuth();
  const { theme } = useFitTheme();
  const { width } = useWindowDimensions();
  const size = width >= 880 ? 49 : width < 380 ? 34 : 39;
  const title = { fontSize: size, lineHeight: size * 1.15, letterSpacing: -1.7 };
  return (
    <AccountPage welcome>
      <View style={{ gap: 9 }}>
        <View style={[row, { gap: 8 }]}>
          <View style={{ width: 24, height: 3, borderRadius: 4, backgroundColor: theme.fitness }} />
          <T kind="eyebrow" color="fitness">
            Fitness & nutrition
          </T>
        </View>
        <T kind="display" style={title}>
          Ton rythme.{'\n'}
          <T kind="display" style={title} color="primary">
            Tes progrès.
          </T>
        </T>
        <T color="muted">Planifie tes séances, note tes repas et suis tes progrès au fil des jours.</T>
      </View>
      <Feedback message={message} error />
      <View style={{ gap: 10 }}>
        <Button
          label="Créer mon compte"
          icon="arrow-forward"
          accent="fitness"
          onPress={() => router.push('/inscription')}
        />
        <Button label="Se connecter" secondary onPress={() => router.push('/connexion')} />
      </View>
    </AccountPage>
  );
}
