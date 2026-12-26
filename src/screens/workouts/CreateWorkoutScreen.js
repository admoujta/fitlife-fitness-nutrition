import { useNavigation, useLocalSearchParams, useIsFocused } from 'expo-router';
import { CircularProgress } from '../../components/charts';
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import {
  addWorkoutSet,
  createWorkoutSession,
  deleteWorkoutSet,
  finishWorkoutSession,
  getWorkoutSession,
  getExercise,
  updateWorkoutSet,
} from '../../services/workoutService';
import {
  Button,
  Card,
  Chips,
  Columns,
  EmptyState,
  ErrorState,
  Feedback,
  IconButton,
  Input,
  Metric,
  PageIntro,
  Screen,
  SectionHeader,
  Skeleton,
  T,
  row,
} from '../../components/ui';
import { useConfirm } from '../../components/ui/Confirm';
import { useLocale } from '../../i18n';
import { useMutation, uiError } from '../../hooks/useMutation';
import { clockLabel, elapsedSeconds, exerciseName, setName, workoutMetrics } from './workoutValues';

export default function CreateWorkoutScreen() {
  const { t, number } = useLocale();
  const navigation = useNavigation();
  const params = useLocalSearchParams();
  const confirmAction = useConfirm();
  const focused = useIsFocused();
  const sessionId = Number(params.sessionId) || undefined;
  const [session, setSession] = useState(null);
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [exercise, setExercise] = useState(null);
  const [reps, setReps] = useState('');
  const [weight, setWeight] = useState('');
  const [duration, setDuration] = useState('');
  const [editing, setEditing] = useState(null);
  const [readError, setReadError] = useState('');
  const [revision, setRevision] = useState(0);
  const [now, setNow] = useState(Date.now);
  const [recoveryLength, setRecoveryLength] = useState(60);
  const [recoveryUntil, setRecoveryUntil] = useState(null);
  const { run, busy, error, setError } = useMutation();

  useEffect(() => {
    if (!params.exerciseId) return;
    const controller = new AbortController();
    getExercise(Number(params.exerciseId), controller.signal)
      .then((item) => {
        if (controller.signal.aborted) return;
        setExercise(item);
        navigation.setParams({ exerciseId: undefined });
      })
      .catch(() => {
        if (!controller.signal.aborted) setError('Exercice indisponible. Sélectionne-le à nouveau.');
      });
    return () => controller.abort();
  }, [params.exerciseId, navigation, setError]);

  useEffect(() => {
    if (!sessionId) return;
    const controller = new AbortController();
    getWorkoutSession(sessionId, controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) {
          setSession(value);
          setReadError('');
        }
      })
      .catch((e) => {
        if (!controller.signal.aborted) setReadError(uiError(e, 'Impossible de reprendre la séance.'));
      });
    return () => controller.abort();
  }, [sessionId, revision]);

  useEffect(() => {
    if (!focused || !session || session.status === 'completed') return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [session, focused]);

  function start() {
    if (!title.trim()) {
      setError('Saisis un titre pour la séance.');
      return;
    }
    run(async () => {
      const created = await createWorkoutSession({ title: title.trim(), notes: notes.trim() });
      setSession(created);
      setNow(Date.now());
    }, 'La séance n’a pas pu être créée.');
  }

  function clearFields() {
    setEditing(null);
    setReps('');
    setWeight('');
    setDuration('');
  }

  function saveSet() {
    const repetitions = reps.trim() ? Number(reps) : null;
    const kilograms = weight.trim() ? Number(weight.replace(',', '.')) : null;
    const seconds = duration.trim() ? Number(duration) : null;
    if (
      !exercise ||
      (repetitions == null && seconds == null) ||
      (repetitions != null && (!Number.isInteger(repetitions) || repetitions < 0)) ||
      (seconds != null && (!Number.isInteger(seconds) || seconds < 0)) ||
      (kilograms != null && (!Number.isFinite(kilograms) || kilograms < 0))
    ) {
      setError('Indique un exercice et des répétitions ou une durée valide.');
      return;
    }
    const nextNumber =
      session.sets
        .filter((set) => set.exercise === exercise.id)
        .reduce((highest, set) => Math.max(highest, set.set_number), 0) + 1;
    const payload = {
      exercise: exercise.id,
      set_number: editing?.exercise === exercise.id ? editing.set_number : nextNumber,
      reps: repetitions,
      weight_kg: kilograms,
      duration_seconds: seconds,
    };
    run(async () => {
      const saved = editing
        ? await updateWorkoutSet(editing.id, payload)
        : await addWorkoutSet(session.id, payload);
      setSession((current) => ({
        ...current,
        sets: [...current.sets.filter((set) => set.id !== saved.id), saved].sort(
          (a, b) => a.set_number - b.set_number || a.id - b.id,
        ),
      }));
      if (!editing) {
        setNow(Date.now());
        setRecoveryUntil(Date.now() + recoveryLength * 1000);
      }
      clearFields();
    }, 'La série n’a pas pu être enregistrée.');
  }

  function edit(set) {
    setEditing(set);
    setExercise({ id: set.exercise, name: set.exercise_name, display_name_fr: set.exercise_name_fr });
    setReps(set.reps == null ? '' : String(set.reps));
    setWeight(set.weight_kg == null ? '' : String(set.weight_kg));
    setDuration(set.duration_seconds == null ? '' : String(set.duration_seconds));
  }

  function remove(set) {
    confirmAction(
      t('Supprimer la série ?'),
      t('La série sera retirée de la séance.'),
      t('Supprimer'),
      () =>
        run(async () => {
          await deleteWorkoutSet(set.id);
          setSession((current) => ({ ...current, sets: current.sets.filter((item) => item.id !== set.id) }));
          if (editing?.id === set.id) clearFields();
        }),
      true,
    );
  }

  function finish() {
    confirmAction(
      t('Terminer la séance ?'),
      t('Tu pourras consulter le résumé de tes exercices.'),
      t('Terminer'),
      () =>
        run(async () => {
          await finishWorkoutSession(session.id);
          navigation.replace('detail', { sessionId: session.id, celebrate: true });
        }, 'Impossible de terminer la séance.'),
    );
  }

  if (sessionId && session?.id !== sessionId)
    return (
      <Screen compact>
        {readError ? (
          <ErrorState
            message={readError}
            retry={() => {
              setReadError('');
              setRevision((value) => value + 1);
            }}
          />
        ) : (
          <Skeleton height={170} />
        )}
      </Screen>
    );
  if (session?.status === 'completed')
    return (
      <Screen compact>
        <Card>
          <T kind="title">{t('Séance terminée')}</T>
          <Button
            label={t('Voir le résumé')}
            onPress={() => navigation.replace('detail', { sessionId: session.id })}
          />
        </Card>
      </Screen>
    );
  if (!session)
    return (
      <Screen compact>
        <PageIntro title={t('Nouvelle séance')} subtitle={t('Prépare ton entraînement.')} />
        <Card>
          <Input
            label={t('Titre de la séance')}
            value={title}
            onChangeText={setTitle}
            placeholder={t('Ex. Haut du corps')}
            editable={!busy}
          />
          <Input
            label={t('Notes (facultatives)')}
            value={notes}
            onChangeText={setNotes}
            multiline
            editable={!busy}
          />
          <Feedback message={error} error />
          {exercise && <T color="fitness">{t(exerciseName(exercise))}</T>}
          <Button
            accent="fitness"
            label={t('Démarrer la séance')}
            icon="play-outline"
            busy={busy}
            onPress={start}
          />
        </Card>
      </Screen>
    );

  const metrics = workoutMetrics(session.sets);
  const recovery = recoveryUntil == null ? null : Math.max(0, Math.ceil((recoveryUntil - now) / 1000));
  const grouped = new Map();
  for (const set of session.sets) {
    if (!grouped.has(set.exercise)) grouped.set(set.exercise, []);
    grouped.get(set.exercise).push(set);
  }
  return (
    <Screen compact>
      <PageIntro title={session.title} subtitle={t('Séance en cours')} />
      {!!session.notes && <Card><T selectable>{session.notes}</T></Card>}
      <Card>
        <View style={{ alignItems: 'center' }}>
          <T kind="eyebrow" color="fitness">{t('Temps de séance')}</T>
          <T kind="display" style={{ fontVariant: ['tabular-nums'] }}>
            {clockLabel(elapsedSeconds(session.started_at, now))}
          </T>
        </View>
        <View style={row}>
          <Metric label={t('Séries')} value={metrics.setCount} />
          <Metric label={t('Exercices')} value={metrics.exerciseCount} />
        </View>
      </Card>
      <Card>
        <SectionHeader title={t('Récupération')} detail={t('Minuteur entre les séries')} />
        <View style={row}>
          <CircularProgress
            key={recoveryUntil}
            size={102}
            color="fitness"
            value={recovery}
            target={recoveryLength}
          >
            <T kind="section">{clockLabel(recovery ?? recoveryLength).slice(3)}</T>
          </CircularProgress>
          <View style={{ flex: 1, gap: 5 }}>
            {recovery === 0 && (
              <T color="success" kind="label">{t('Prêt pour la prochaine série')}</T>
            )}
            <Chips
              accent="fitness"
              values={[30, 60, 90, 120].map((value) => ({ value, label: number(value) + ' ' + t('s') }))}
              value={recoveryLength}
              onChange={(value) => {
                setRecoveryLength(value);
                setRecoveryUntil(null);
              }}
            />
          </View>
        </View>
        <View style={row}>
          <Button
            label={t('Démarrer')}
            accent="fitness"
            secondary
            onPress={() => {
              setNow(Date.now());
              setRecoveryUntil(Date.now() + recoveryLength * 1000);
            }}
            style={{ flex: 1 }}
          />
          <Button
            label={t('Arrêter')}
            secondary
            disabled={recoveryUntil == null}
            onPress={() => setRecoveryUntil(null)}
            style={{ flex: 1 }}
          />
        </View>
      </Card>
      <Card>
        <SectionHeader title={t(editing ? 'Modifier une série' : 'Nouvelle série')} />
        <Button
          label={exercise ? t(exerciseName(exercise)) : t('Choisir un exercice')}
          secondary
          icon="add-outline"
          disabled={busy}
          onPress={() => navigation.navigate('exercices', { selectForWorkout: true })}
        />
        {exercise && (
          <>
            <Columns>
              <Input
                label={t('Répétitions')}
                value={reps}
                onChangeText={setReps}
                keyboardType="number-pad"
                editable={!busy}
              />
              <Input
                label={t('Poids (kg)')}
                value={weight}
                onChangeText={setWeight}
                keyboardType="decimal-pad"
                editable={!busy}
              />
            </Columns>
            <Input
              label={t('Durée (secondes)')}
              value={duration}
              onChangeText={setDuration}
              keyboardType="number-pad"
              editable={!busy}
              placeholder={t('Facultative si répétitions')}
            />
            <Button
              accent="fitness"
              label={t(editing ? 'Enregistrer la série' : 'Ajouter la série')}
              icon="checkmark-outline"
              onPress={saveSet}
              busy={busy}
            />
            {editing && (
              <Button label={t('Annuler la modification')} secondary onPress={clearFields} disabled={busy} />
            )}
          </>
        )}
        <Feedback message={error} error />
      </Card>
      <SectionHeader title={t('Exercices enregistrés')} />
      {grouped.size === 0 && (
        <Card>
          <EmptyState
            icon="barbell-outline"
            title={t('Aucune série')}
            message={t('Choisis un exercice pour commencer.')}
          />
        </Card>
      )}
      {[...grouped.entries()].map(([id, sets]) => (
        <Card key={id}>
          <SectionHeader
            title={t(setName(sets[0]))}
            detail={t('Séries') + ' · ' + number(sets.length)}
          />
          {sets.map((set) => (
            <View key={set.id} style={row}>
              <View style={{ flex: 1, gap: 4 }}>
                <T kind="label" color="success">
                  ✓ {t('Série')} {number(set.set_number)}
                </T>
                <T color="muted" kind="small">
                  {set.reps != null ? number(set.reps) + ' ' + t('répétitions') : number(set.duration_seconds) + ' ' + t('s')}
                  {set.weight_kg != null ? ` · ${number(set.weight_kg, 2)} ${t('kg')}` : ''}
                </T>
              </View>
              <IconButton
                icon="pencil-outline"
                label={t('Modifier la série') + ' ' + number(set.set_number)}
                onPress={() => edit(set)}
                disabled={busy}
              />
              <IconButton
                icon="trash-outline"
                label={t('Supprimer la série') + ' ' + number(set.set_number)}
                color="error"
                onPress={() => remove(set)}
                disabled={busy}
              />
            </View>
          ))}
        </Card>
      ))}
      <Button
        accent="fitness"
        label={t('Terminer la séance')}
        icon="checkmark-circle-outline"
        onPress={finish}
        busy={busy}
      />
    </Screen>
  );
}
