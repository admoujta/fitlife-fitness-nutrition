import { useLocale } from '../../i18n';
import React, { useState, useRef } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { AccountPage, webPreview, Field } from '../../components/account/AccountUI';
import { Button, Feedback, PageIntro, T } from '../../components/ui';
import { authErrorMessage } from './authMessages';

export default function LoginScreen() {
  const { t } = useLocale();
  const { signIn } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  async function submit() {
    if (pending.current) return;
    if (!username.trim() || !password) {
      setError('Renseigne ton nom d’utilisateur et ton mot de passe.');
      return;
    }
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      await signIn({ username: username.trim(), password });
    } catch (e) {
      setError(authErrorMessage(e, true));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return (
    <AccountPage back>
      <View style={{ gap: 8 }}>
        <T kind="eyebrow" color="primary">
          {t('Connexion')}
        </T>
        <PageIntro
          icon="lock-closed"
          accent="primary"
          title={t('Bon retour')}
          subtitle={t('Retrouve tes séances et tes objectifs.')}
        />
      </View>
      <Field
        label={t('Nom d’utilisateur')}
        icon="at"
        autoComplete="username"
        editable={!busy && !webPreview}
        value={username}
        onChangeText={(v) => {
          setUsername(v);
          setError('');
        }}
      />
      <Field
        label={t('Mot de passe')}
        icon="lock-closed-outline"
        secret
        autoComplete="current-password"
        editable={!busy && !webPreview}
        value={password}
        onChangeText={(v) => {
          setPassword(v);
          setError('');
        }}
        onSubmitEditing={submit}
      />
      <Feedback message={error} error />
      <Button
        label={t('Se connecter')}
        icon="arrow-forward"
        busy={busy}
        disabled={webPreview}
        onPress={submit}
      />
      <Button
        secondary
        label={t('Créer mon compte')}
        disabled={busy}
        onPress={() => router.replace('/inscription')}
      />
    </AccountPage>
  );
}
