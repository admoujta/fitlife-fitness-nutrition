import { useNavigation, useLocalSearchParams } from 'expo-router';
import { Celebration } from '../../components/ui/Success';
import { getGoals } from '../../services/dashboardService';
import React, { useCallback } from 'react';
import { View } from 'react-native';
import { getWorkoutSummary, deleteWorkoutSession, getWorkoutSession } from '../../services/workoutService';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Feedback,
  Icon,
  Metric,
  PageIntro,
  Screen,
  SectionHeader,
  Skeleton,
  T,
  row,
} from '../../components/ui';
import { useConfirm } from '../../components/ui/Confirm';
import { dayLabel, number } from '../../constants/format';
import { useMutation } from '../../hooks/useMutation';
import useDashboardLoad from '../dashboard/useDashboardLoad';
import { clockLabel, elapsedSeconds, setName, workoutMetrics } from './workoutValues';

export default function WorkoutDetailsScreen() {
  const navigation = useNavigation();
  const params = useLocalSearchParams();
  const confirmAction = useConfirm();
  const load = useCallback(
    async (signal) => {
      const session = await getWorkoutSession(Number(params.sessionId), signal);
      if (session.status !== 'completed') return session;
      const [goal, week] = await Promise.all([
        getGoals(signal).catch(() => null),
        getWorkoutSummary(signal).catch(() => null),
      ]);
      return { ...session, goal, week };
    },
    [params.sessionId],
  );
  const { data: session, loading, error, refresh } = useDashboardLoad(load);
  const mutation = useMutation();

  if (loading)
    return (
      <Screen>
        <Skeleton height={170} />
      </Screen>
    );
  if (error || !session)
    return (
      <Screen>
        <ErrorState message="Séance introuvable ou indisponible." retry={refresh} />
      </Screen>
    );
  const metrics = workoutMetrics(session.sets);
  const finished = session.status === 'completed';
  const grouped = new Map();
  session.sets.forEach((set) => {
    if (!grouped.has(set.exercise)) grouped.set(set.exercise, []);
    grouped.get(set.exercise).push(set);
  });

  function remove() {
    confirmAction(
      'Supprimer la séance ?',
      'Toutes les séries de cette séance seront supprimées.',
      'Supprimer',
      () =>
        mutation.run(async () => {
          await deleteWorkoutSession(session.id);
          navigation.popTo('index');
        }),
      true,
    );
  }

  return (
    <Screen compact refreshing={loading} onRefresh={refresh}>
      <PageIntro
        title={session.title}
        subtitle={`${dayLabel(session.started_at.slice(0, 10))} · ${new Date(session.started_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`}
      />
      <Card tone="primarySoft">
        {finished && String(params.celebrate) === 'true' ? (
          <Celebration title="Séance terminée !" />
        ) : (
          <View style={row}>
            <Icon name={finished ? 'checkmark-circle-outline' : 'play-circle-outline'} size={30} />
            <T kind="section" style={{ flex: 1 }}>
              {finished ? 'Séance terminée' : 'Séance en cours'}
            </T>
          </View>
        )}
        <View style={row}>
          <Metric
            label="Durée"
            value={
              finished
                ? clockLabel(elapsedSeconds(session.started_at, Date.parse(session.ended_at)))
                : 'En cours'
            }
          />
        </View>
        <View style={row}>
          <Metric label="Exercices" value={metrics.exerciseCount} />
          <Metric label="Séries" value={metrics.setCount} />
        </View>
        <View style={row}>
          <Metric label="Répétitions" value={metrics.reps} />
          <Metric label="Volume soulevé" value={number(metrics.volume, 2)} unit="kg" />
        </View>
        {metrics.volume == null && (
          <T color="muted" kind="small">
            Le volume est calculable pour les séries avec poids et répétitions.
          </T>
        )}
        {session.week && session.goal?.weekly_workout_target > 0 && (
          <T kind="label" color="fitness">
            {session.week.completed_sessions} / {session.goal.weekly_workout_target} séances cette semaine
          </T>
        )}
        {!!session.notes && <T color="muted">{session.notes}</T>}
      </Card>
      {finished && (
        <Button
          label="Retour à l’accueil"
          icon="home-outline"
          accent="fitness"
          onPress={() => {
            navigation.popTo('index');
            navigation.getParent().navigate('accueil');
          }}
        />
      )}
      {!finished && (
        <Button
          label="Reprendre la séance"
          icon="play-outline"
          onPress={() => navigation.navigate('seance', { sessionId: session.id })}
        />
      )}
      <SectionHeader title="Exercices réalisés" />
      {!session.sets.length && (
        <Card>
          <EmptyState icon="barbell-outline" title="Aucune série enregistrée" />
        </Card>
      )}
      {[...grouped.entries()].map(([id, sets]) => (
        <Card key={id}>
          <SectionHeader
            title={setName(sets[0])}
            detail={`${sets.length} série${sets.length > 1 ? 's' : ''}`}
          />
          {sets.map((set) => (
            <View key={set.id} style={row}>
              <T kind="label">Série {set.set_number}</T>
              <T color="muted">
                {set.reps != null ? `${set.reps} répétitions` : `${set.duration_seconds} s`}
                {set.weight_kg != null ? ` · ${number(set.weight_kg, 2)} kg` : ''}
              </T>
            </View>
          ))}
        </Card>
      ))}
      <Feedback message={mutation.error} error />
      <Button
        label="Supprimer la séance"
        icon="trash-outline"
        destructive
        secondary
        busy={mutation.busy}
        onPress={remove}
      />
    </Screen>
  );
}
