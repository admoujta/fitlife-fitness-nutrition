import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { registerAccount } from '../../services/accountService';
import { AccountPage, webPreview, Field, NameFields, EmailField } from '../../components/account/AccountUI';
import { Button, Feedback, PageIntro, T, ProgressBar } from '../../components/ui';
import { Celebration } from '../../components/ui/Success';
import { useMutation } from '../../hooks/useMutation';
import { accountErrors, strength, validateIdentity } from './accountValues';
import { authErrorMessage } from './authMessages';

const blank = { username: '', email: '', first_name: '', last_name: '', password: '', password_confirm: '' };

export default function RegisterScreen() {
  const [form, setForm] = useState(blank);
  const [touched, setTouched] = useState({});
  const [issues, setIssues] = useState({});
  const [success, setSuccess] = useState(false);
  const { busy, run, error, setError } = useMutation();
  const meter = strength(form.password);
  const invalid = validateIdentity(form);
  function field(key) {
    return {
      value: form[key],
      editable: !busy && !webPreview,
      onChangeText: (value) => {
        setForm((previous) => ({ ...previous, [key]: value }));
        setError('');
        setIssues((previous) => ({ ...previous, [key]: undefined }));
      },
      onBlur: () => setTouched((previous) => ({ ...previous, [key]: true })),
      error: issues[key] || (touched[key] || form[key] ? invalid[key] : null),
    };
  }
  function submit() {
    setTouched(Object.fromEntries(Object.keys(form).map((key) => [key, true])));
    if (Object.keys(invalid).length) return;
    run(async () => {
      try {
        await registerAccount(form);
        setForm(blank);
        setSuccess(true);
      } catch (e) {
        const fields = accountErrors(e);
        setIssues(fields);
        setError(Object.keys(fields).length ? 'Vérifie les champs indiqués.' : authErrorMessage(e));
      }
    });
  }
  if (success)
    return (
      <AccountPage>
        <Celebration title="Compte créé !" />
        <T color="muted" style={{ textAlign: 'center' }}>
          Connecte-toi pour démarrer ton suivi.
        </T>
        <Button label="Se connecter" icon="arrow-forward" onPress={() => router.replace('/connexion')} />
      </AccountPage>
    );
  return (
    <AccountPage back>
      <PageIntro title="Créer mon compte" subtitle="Le prénom et le nom sont facultatifs." />
      <NameFields field={field} />
      <Field
        {...field('username')}
        label="Nom d’utilisateur"
        icon="at"
        autoComplete="username"
        maxLength={150}
      />
      <EmailField field={field} />
      <View style={{ gap: 7 }}>
        <Field
          {...field('password')}
          label="Mot de passe"
          secret
          autoComplete="new-password"
          icon="lock-closed-outline"
        />
        <ProgressBar value={meter / 4} color={['primary', 'error', 'energy', 'water', 'fitness'][meter]} />
        <T kind="small" color="muted">
          {['8 caractères minimum', 'Très faible', 'Faible', 'Moyen', 'Fort'][meter]}
        </T>
      </View>
      <Field
        {...field('password_confirm')}
        label="Confirmer le mot de passe"
        secret
        autoComplete="new-password"
        icon="shield-checkmark-outline"
        onSubmitEditing={submit}
      />
      <Feedback message={error} error />
      <Button
        label="Créer mon compte"
        accent="fitness"
        icon="arrow-forward"
        busy={busy}
        disabled={webPreview}
        onPress={submit}
      />
      <Button label="Se connecter" secondary disabled={busy} onPress={() => router.replace('/connexion')} />
    </AccountPage>
  );
}
