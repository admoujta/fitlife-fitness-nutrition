import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { deleteWorkoutSession, getWorkoutSession } from '../../services/workoutService';
import { confirmWorkoutAction } from './confirmWorkoutAction';

export default function WorkoutDetailsScreen({ route, navigation }) {
  const [session, setSession] = useState(null); const [error, setError] = useState(''); const [loading, setLoading] = useState(true);
  const request = useRef(null);
  const load = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setSession(null);
    setError('');
    try {
      const result = await getWorkoutSession(route.params.sessionId, controller.signal);
      if (!controller.signal.aborted) setSession(result);
    } catch (e) {
      if (!controller.signal.aborted) setError(e?.status === 401 ? 'Votre session a expiré. Reconnectez-vous.' : 'Séance introuvable ou indisponible.');
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [route.params.sessionId]);
  useFocusEffect(useCallback(() => {
    load();
    return () => request.current?.abort();
  }, [load]));
  function remove() {
    confirmWorkoutAction('Supprimer cette séance ?', 'Toutes ses séries seront supprimées.', 'Supprimer', async () => {
      try {
        await deleteWorkoutSession(session.id);
        navigation.goBack();
      } catch (e) {
        setError(e?.message || 'Suppression impossible.');
      }
    }, true);
  }
  if (loading) return <View style={styles.center}><ActivityIndicator color="#147D59"/></View>;
  if (!session) return <View style={styles.center}><Text accessibilityRole="alert" style={styles.error}>{error}</Text><Pressable onPress={load}><Text style={styles.link}>Réessayer</Text></Pressable></View>;
  return <ScrollView style={styles.page} contentContainerStyle={styles.content}><View style={styles.card}><Text style={styles.title}>{session.title}</Text><Text style={styles.muted}>{session.status === 'completed' ? 'Terminée' : 'En cours'} · {session.duration_minutes == null ? 'Durée en cours' : `${session.duration_minutes} min`}</Text><Text style={styles.muted}>Début : {new Date(session.started_at).toLocaleString('fr-FR')}</Text>{session.ended_at && <Text style={styles.muted}>Fin : {new Date(session.ended_at).toLocaleString('fr-FR')}</Text>}{!!session.notes && <Text style={styles.notes}>{session.notes}</Text>}</View>{session.status === 'in_progress' && <Pressable style={styles.resumeButton} onPress={() => navigation.navigate('Nouvelle séance', { sessionId: session.id })}><Text style={styles.resumeText}>Reprendre la séance</Text></Pressable>}<Text style={styles.section}>Exercices et séries</Text>{session.sets.map(set => <View key={set.id} style={styles.set}><Text style={styles.exercise}>{set.exercise_name}</Text><Text style={styles.muted}>Série {set.set_number} · {set.reps == null ? `${set.duration_seconds} secondes` : `${set.reps} répétitions`}{set.weight_kg ? ` · ${set.weight_kg} kg` : ''}</Text></View>)}{session.sets.length === 0 && <Text style={styles.muted}>Aucune série enregistrée.</Text>}{!!error && <Text style={styles.error}>{error}</Text>}<Pressable style={styles.deleteButton} onPress={remove}><Text style={styles.deleteText}>Supprimer la séance</Text></Pressable></ScrollView>;
}
const styles = StyleSheet.create({ page: { flex: 1, backgroundColor: '#F2F7F4' }, content: { padding: 16 }, center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }, card: { backgroundColor: '#FFF', borderColor: '#E2EBE5', borderWidth: 1, borderRadius: 14, padding: 15 }, title: { color: '#12372B', fontSize: 22, fontWeight: '800' }, muted: { color: '#64748B', marginTop: 7 }, notes: { color: '#334155', marginTop: 12 }, section: { color: '#12372B', fontSize: 18, fontWeight: '800', marginTop: 20, marginBottom: 8 }, set: { backgroundColor: '#FFF', borderRadius: 10, padding: 13, marginVertical: 4 }, exercise: { color: '#173B2F', fontWeight: '700' }, link: { color: '#147D59', fontWeight: '700', padding: 10 }, resumeButton: { backgroundColor: '#147D59', borderRadius: 10, padding: 14, alignItems: 'center', marginTop: 12 }, resumeText: { color: '#FFF', fontWeight: '800' }, deleteButton: { padding: 14, alignItems: 'center', marginTop: 15 }, deleteText: { color: '#B42318', fontWeight: '800' }, error: { color: '#B42318', padding: 12 } });
