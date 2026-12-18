import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { addWorkoutSet, createWorkoutSession, deleteWorkoutSet, finishWorkoutSession, getWorkoutSession, updateWorkoutSet } from '../../services/workoutService';
import { confirmWorkoutAction } from './confirmWorkoutAction';

export default function CreateWorkoutScreen({ navigation, route }) {
  const [session, setSession] = useState(null);
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [exercise, setExercise] = useState(route.params?.exercise || null);
  const [reps, setReps] = useState('');
  const [weight, setWeight] = useState('');
  const [duration, setDuration] = useState('');
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [resumeAttempt, setResumeAttempt] = useState(0);
  const pending = useRef(false);
  const sessionId = route.params?.sessionId;

  useEffect(() => {
    if (!route.params?.exercise) return;
    const timer = setTimeout(() => {
      setExercise(route.params.exercise);
      navigation.setParams({ exercise: undefined });
    }, 0);
    return () => clearTimeout(timer);
  }, [route.params?.exercise, navigation]);

  useEffect(() => {
    if (!sessionId) return;
    const controller = new AbortController();
    getWorkoutSession(sessionId, controller.signal).then(value => {
      if (!controller.signal.aborted) setSession(value);
    }).catch(e => {
      if (!controller.signal.aborted) setError(e?.message || 'Impossible de reprendre cette séance.');
    });
    return () => controller.abort();
  }, [sessionId, resumeAttempt]);

  async function runMutation(operation, fallback) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      await operation();
    } catch (e) {
      setError(e?.status === 401 || e?.code === 'session_expired'
        ? 'Votre session a expiré. Reconnectez-vous.'
        : e?.message || fallback);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  function start() {
    if (!title.trim()) {
      setError('Saisissez un titre pour la séance.');
      return;
    }
    return runMutation(async () => {
      const created = await createWorkoutSession({ title: title.trim(), notes: notes.trim() });
      setSession(created);
    }, 'La séance n’a pas pu être créée.');
  }

  function clearSetFields() {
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
      !exercise || (repetitions == null && seconds == null) ||
      (repetitions != null && (!Number.isInteger(repetitions) || repetitions < 0)) ||
      (seconds != null && (!Number.isInteger(seconds) || seconds < 0)) ||
      (kilograms != null && (!Number.isFinite(kilograms) || kilograms < 0))
    ) {
      setError('Choisissez un exercice et saisissez des répétitions ou une durée valide.');
      return;
    }

    const currentSets = session.sets.filter(set => set.exercise === exercise.id);
    const nextNumber = currentSets.reduce((highest, set) => Math.max(highest, set.set_number), 0) + 1;
    const payload = {
      exercise: exercise.id,
      set_number: editing?.exercise === exercise.id ? editing.set_number : nextNumber,
      reps: repetitions,
      weight_kg: kilograms,
      duration_seconds: seconds,
    };

    return runMutation(async () => {
      const saved = editing
        ? await updateWorkoutSet(editing.id, payload)
        : await addWorkoutSet(session.id, payload);
      setSession(current => ({
        ...current,
        sets: [...current.sets.filter(set => set.id !== saved.id), saved]
          .sort((a, b) => a.set_number - b.set_number || a.id - b.id),
      }));
      clearSetFields();
    }, 'La série n’a pas pu être enregistrée.');
  }

  function edit(set) {
    setEditing(set);
    setExercise({ id: set.exercise, name: set.exercise_name });
    setReps(set.reps == null ? '' : String(set.reps));
    setWeight(set.weight_kg == null ? '' : String(set.weight_kg));
    setDuration(set.duration_seconds == null ? '' : String(set.duration_seconds));
  }

  function remove(set) {
    return runMutation(async () => {
      await deleteWorkoutSet(set.id);
      setSession(current => ({
        ...current,
        sets: current.sets.filter(item => item.id !== set.id),
      }));
      if (editing?.id === set.id) clearSetFields();
    }, 'Suppression impossible.');
  }

  function finish() {
    confirmWorkoutAction('Terminer la séance ?', 'Vous ne pourrez plus modifier ses séries.', 'Terminer', () =>
      runMutation(async () => {
        await finishWorkoutSession(session.id);
        navigation.goBack();
      }, 'Impossible de terminer la séance.')
    );
  }

  if (sessionId && session?.id !== sessionId) {
    return <View style={styles.content}>
      {error ? <>
        <Text accessibilityRole="alert" style={styles.error}>{error}</Text>
        <Pressable onPress={() => { setError(''); setResumeAttempt(attempt => attempt + 1); }}>
          <Text style={styles.link}>Réessayer</Text>
        </Pressable>
      </> : <ActivityIndicator color="#147D59" />}
    </View>;
  }
  if (session?.status === 'completed') {
    return <View style={styles.content}>
      <Text style={styles.muted}>Cette séance est déjà terminée.</Text>
      <Pressable onPress={() => navigation.goBack()}><Text style={styles.link}>Retour</Text></Pressable>
    </View>;
  }
  return <ScrollView style={styles.page} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    {!session ? <View style={styles.card}><Text style={styles.heading}>Nouvelle séance</Text><TextInput style={styles.input} value={title} onChangeText={setTitle} placeholder="Titre de la séance" editable={!busy}/><TextInput style={[styles.input, styles.notes]} value={notes} onChangeText={setNotes} placeholder="Notes (facultatives)" multiline editable={!busy}/><Pressable disabled={busy} style={styles.button} onPress={start}>{busy ? <ActivityIndicator color="#FFF"/> : <Text style={styles.buttonText}>Démarrer la séance</Text>}</Pressable></View> : <>
      <View style={styles.card}><Text style={styles.heading}>{session.title}</Text><Text style={styles.muted}>Séance en cours · les modifications sont enregistrées sur votre compte.</Text><Pressable disabled={busy} style={styles.secondary} onPress={() => navigation.navigate('Exercices', { selectForWorkout: true })}><Text style={styles.link}>＋ Ajouter un exercice</Text></Pressable>{exercise && <><Text style={styles.selected}>{exercise.name}</Text><View style={styles.row}><TextInput style={[styles.input, styles.half]} value={reps} onChangeText={setReps} placeholder="Répétitions" keyboardType="number-pad" editable={!busy}/><TextInput style={[styles.input, styles.half]} value={weight} onChangeText={setWeight} placeholder="Poids (kg)" keyboardType="decimal-pad" editable={!busy}/></View><TextInput style={styles.input} value={duration} onChangeText={setDuration} placeholder="Durée (secondes, facultative)" keyboardType="number-pad" editable={!busy}/><Pressable disabled={busy} style={styles.button} onPress={saveSet}><Text style={styles.buttonText}>{editing ? 'Enregistrer la série' : 'Ajouter la série'}</Text></Pressable></>}{session.sets.map(set => <View key={set.id} style={styles.setRow}><Text style={styles.setText}>{set.exercise_name} · série {set.set_number} · {set.reps == null ? `${set.duration_seconds} s` : `${set.reps} répétitions`}{set.weight_kg ? ` · ${set.weight_kg} kg` : ''}</Text><Pressable disabled={busy} onPress={() => edit(set)}><Text style={styles.link}>Modifier</Text></Pressable><Pressable disabled={busy} onPress={() => confirmWorkoutAction('Supprimer la série ?', 'Cette action est définitive.', 'Supprimer', () => remove(set), true)}><Text style={styles.delete}>Supprimer</Text></Pressable></View>)}</View><Pressable disabled={busy} style={styles.finish} onPress={finish}><Text style={styles.link}>Terminer la séance</Text></Pressable>
    </>}{!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}</ScrollView>;
}
const styles = StyleSheet.create({ page: { flex: 1, backgroundColor: '#F2F7F4' }, content: { padding: 16 }, card: { backgroundColor: '#FFF', borderColor: '#E2EBE5', borderWidth: 1, borderRadius: 14, padding: 14 }, heading: { color: '#12372B', fontSize: 19, fontWeight: '800', marginBottom: 10 }, input: { backgroundColor: '#F8FAF9', borderWidth: 1, borderColor: '#D8E2DC', borderRadius: 9, padding: 11, color: '#172B25', marginVertical: 5 }, notes: { minHeight: 80, textAlignVertical: 'top' }, button: { backgroundColor: '#147D59', borderRadius: 10, padding: 13, alignItems: 'center', marginTop: 7 }, buttonText: { color: '#FFF', fontWeight: '800' }, secondary: { paddingVertical: 14 }, link: { color: '#147D59', fontWeight: '700', paddingVertical: 5 }, selected: { color: '#147D59', fontWeight: '700' }, row: { flexDirection: 'row', gap: 8 }, half: { flex: 1 }, setRow: { borderTopWidth: 1, borderTopColor: '#E8EFEB', paddingVertical: 8, gap: 6 }, setText: { color: '#475569' }, delete: { color: '#B42318', fontWeight: '700', paddingVertical: 4 }, muted: { color: '#64748B' }, finish: { padding: 15, alignItems: 'center' }, error: { color: '#B42318', backgroundColor: '#FEE4E2', borderRadius: 9, padding: 11, marginTop: 10 } });
