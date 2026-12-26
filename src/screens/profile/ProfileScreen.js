import { useLocale } from '../../i18n';
import { available } from '../../context/biometrics';
import React, { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Avatar, ThemeChoices, LanguageChoices } from '../../components/account/Identity';
import { EmailField, NameFields } from '../../components/account/AccountUI';
import {
  Screen,
  Card,
  Button,
  IconButton,
  Chips,
  Sheet,
  Feedback,
  SuccessToast,
  Metric,
  ErrorState,
  Skeleton,
  T,
  row,
} from '../../components/ui';
import { useConfirm } from '../../components/ui/Confirm';
import { useFitTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useMutation } from '../../hooks/useMutation';
import { getGoals } from '../../services/dashboardService';
import { getWorkoutSummary } from '../../services/workoutService';
import { getAnalytics, getTrackingTargets, getWeightEntries } from '../../services/trackingService';
import { getDailySummary } from '../../services/nutritionService';
import useDashboardLoad from '../dashboard/useDashboardLoad';
import { validateIdentity, accountErrors } from '../auth/accountValues';

const FITNESS_GOALS = [
  { value: 'weight_loss', label: 'Perte de poids' },
  { value: 'muscle_gain', label: 'Prise de muscle' },
  { value: 'maintenance', label: 'Maintien du poids' },
  { value: 'general_fitness', label: 'Forme générale' },
];

const ACTIVITY_LEVELS = [
  { value: 'beginner', label: 'Débutant' },
  { value: 'intermediate', label: 'Intermédiaire' },
  { value: 'advanced', label: 'Avancé' },
];

async function loadActivity(signal) {
  const [analytics, fitness, goals, targets, weights, nutrition] = await Promise.all([
    getAnalytics(7, signal),
    getWorkoutSummary(signal),
    getGoals(signal),
    getTrackingTargets(signal),
    getWeightEntries(signal),
    getDailySummary(undefined, signal),
  ]);
  return {
    badges: Object.values(analytics.milestones).filter(Boolean).length,
    sessions: fitness.completed_sessions,
    goals,
    targets,
    weight: weights[0]?.weight_kg,
    calories: nutrition.totals.calories,
  };
}

function ProfileEditor({ user, onClose, onSaved }) {
  const { t } = useLocale();
  const { saveProfile } = useAuth();
  const { run, busy, error, setError } = useMutation();
  const [form, setForm] = useState(() =>
    Object.fromEntries(
      ['first_name', 'last_name', 'email', 'fitness_goal', 'activity_level'].map((key) => [
        key,
        user[key] ?? '',
      ]),
    ),
  );
  const [issues, setIssues] = useState({});
  const changes = Object.fromEntries(Object.entries(form).filter(([key, value]) => value !== user[key]));
  function field(key) {
    return {
      value: form[key],
      error: issues[key],
      editable: !busy,
      onChangeText: (value) => {
        if (busy) return;
        setForm((previous) => ({ ...previous, [key]: value }));
        setIssues((previous) => ({ ...previous, [key]: undefined }));
        setError('');
      },
    };
  }
  function submit() {
    if ('email' in changes) {
      const invalid = validateIdentity(form);
      if (invalid.email) {
        setIssues(invalid);
        return;
      }
    }
    run(async () => {
      try {
        await saveProfile(changes);
        onSaved();
      } catch (e) {
        setIssues(accountErrors(e, t));
        throw e;
      }
    });
  }
  return (
    <Sheet
      visible
      title={t('Modifier mon profil')}
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <NameFields field={field} />
      <EmailField field={field} />
      <T kind="section">{t('Motivation')}</T>
      <Chips
        values={FITNESS_GOALS.map((item) => ({ ...item, label: t(item.label) }))}
        value={form.fitness_goal}
        onChange={field('fitness_goal').onChangeText}
      />
      <T kind="section">{t('Niveau sportif')}</T>
      <Chips
        values={ACTIVITY_LEVELS.map((item) => ({ ...item, label: t(item.label) }))}
        value={form.activity_level}
        onChange={field('activity_level').onChangeText}
      />
      <Feedback message={error} error />
      <Button
        busy={busy}
        label={t('Enregistrer les modifications')}
        icon="checkmark"
        onPress={submit}
        disabled={!Object.keys(changes).length}
      />
    </Sheet>
  );
}

function DeviceLock() {
  const { t } = useLocale();
  const { protectedSession, toggleProtection } = useAuth();
  const [supported, setSupported] = useState(null);
  const [busy, wait] = useState(false);
  const [issue, warn] = useState(false);
  useEffect(() => {
    available()
      .then(setSupported)
      .catch(() => setSupported(false));
  }, []);
  if (Platform.OS === 'web' || supported === null) return null;
  return (
    <Card>
      <T kind="section">{t('Verrou biométrique')}</T>
      <T color="muted">
        {t(
          supported
            ? 'Au lancement et après 5 minutes d’inactivité sur cet appareil. La déconnexion désactive le verrou.'
            : 'Biométrie indisponible. Vérifie les réglages de ton appareil.',
        )}
      </T>
      {supported && (
        <Button
          secondary
          busy={busy}
          icon="finger-print"
          label={t(protectedSession ? 'Désactiver le verrou' : 'Activer le verrou')}
          onPress={async () => {
            wait(true);
            try {
              warn(!(await toggleProtection()));
            } catch {
              warn(true);
            } finally {
              wait(false);
            }
          }}
        />
      )}
      {issue && <Feedback error message={t('Vérification interrompue. Réessaie ou reconnecte-toi.')} />}
    </Card>
  );
}

export default function ProfileScreen() {
  const { t, number } = useLocale();
  const { user, signOut } = useAuth();
  const { theme } = useFitTheme();
  const confirm = useConfirm();
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState('');
  const { data, loading, error, refresh } = useDashboardLoad(loadActivity);
  if (!user) return null;
  const displayName = [user.first_name, user.last_name].filter(Boolean).join(' ') || user.username;
  const motivation = FITNESS_GOALS.find((option) => option.value === user.fitness_goal)?.label;
  const level = ACTIVITY_LEVELS.find((option) => option.value === user.activity_level)?.label;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }}>
      <Screen compact refreshing={loading} onRefresh={refresh} style={{ paddingBottom: 30 }}>
        <View style={row}>
          <IconButton
            label={t('Retour')}
            icon="arrow-back"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/accueil'))}
          />
          <T kind="title">{t('Mon profil')}</T>
        </View>
        <Card gradient={theme.hero}>
          <View style={row}>
            <View style={{ padding: 4, borderWidth: 2, borderRadius: 44, borderColor: theme.water }}>
              <Avatar user={user} size={64} />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <T kind="title">{displayName}</T>
              <T kind="label" color="primary">
                @{user.username}
              </T>
              <T color="muted" kind="label">
                {user.email || t('Adresse e-mail non renseignée')}
              </T>
            </View>
          </View>
          <T kind="label" color="fitness">
            {t(motivation)} · {t(level)}
          </T>
          <Button label={t('Modifier mon profil')} icon="create-outline" onPress={() => setEditing(true)} />
        </Card>
        <Card>
          <T kind="section">{t('Langue')}</T>
          <LanguageChoices />
          <T kind="section">{t('Apparence')}</T>
          <ThemeChoices />
        </Card>
        {loading ? (
          <Skeleton height={190} />
        ) : error ? (
          <ErrorState message={t('Activité indisponible.')} retry={refresh} />
        ) : (
          data && (
            <>
              <Card>
                <T kind="section">{t('Mon activité')}</T>
                <View style={row}>
                  <Metric
                    icon="barbell"
                    color="fitness"
                    label={t('Séances cette semaine')}
                    value={data.sessions}
                  />
                  <Metric icon="trophy" color="goals" label={t('Badges obtenus')} value={data.badges} />
                </View>
                <View style={row}>
                  <Metric
                    icon="flame"
                    color="energy"
                    label={t('Aujourd’hui')}
                    value={data.calories}
                    unit={t('kcal')}
                  />
                  <Metric
                    icon="scale-outline"
                    color="water"
                    label={t('Dernière pesée · 90 j')}
                    value={number(data.weight, 2)}
                    unit={data.weight ? t('kg') : ''}
                  />
                </View>
              </Card>
              <Card>
                <T kind="section">{t('Mes objectifs')}</T>
                {[
                  [t('Calories par jour'), data.goals?.daily_calorie_target, 'kcal'],
                  [t('Séances par semaine'), data.goals?.weekly_workout_target, ''],
                  [t('Eau par jour'), data.targets.daily_water_target_ml, 'ml'],
                  [t('Poids cible'), data.targets.target_weight_kg, 'kg'],
                ].map(([label, value, unit]) => (
                  <View key={label} style={[row, { justifyContent: 'space-between' }]}>
                    <T color="muted">{label}</T>
                    <T kind="label">
                      {value == null
                        ? t('À définir')
                        : value === 0
                          ? t('Désactivé')
                          : [number(value, 2), t(unit)].join(' ').trim()}
                    </T>
                  </View>
                ))}
                <Button
                  secondary
                  label={t('Gérer mes objectifs')}
                  icon="flag-outline"
                  onPress={() => router.dismissTo('/objectifs')}
                />
              </Card>
            </>
          )
        )}
        <DeviceLock />
        <Button
          label={t('Notifications')}
          icon="notifications-outline"
          secondary
          onPress={() => router.push('/notifications')}
        />
        <Button
          label={t('Déconnexion')}
          destructive
          icon="log-out-outline"
          onPress={() =>
            confirm(
              t('Se déconnecter ?'),
              t('Tes données resteront disponibles lors de ta prochaine connexion.'),
              t('Se déconnecter'),
              signOut,
              true,
            )
          }
        />
      </Screen>
      {editing && (
        <ProfileEditor
          user={user}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            setMessage('Profil mis à jour');
          }}
        />
      )}
      <SuccessToast message={message} clear={() => setMessage('')} />
    </SafeAreaView>
  );
}
