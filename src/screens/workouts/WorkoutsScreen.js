import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, FlatList } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getWorkoutSessions, getWorkoutSummary } from '../../services/workoutService';

export default function WorkoutsScreen({ navigation }) {
  const [sessions, setSessions] = useState([]);
  const [summary, setSummary] = useState(null);
  const [nextPage, setNextPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const request = useRef(null);

  const load = useCallback(async (page = 1) => {
    if (page > 1 && request.current) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    if (page === 1) {
      setSessions([]);
      setSummary(null);
      setHasMore(false);
    }
    setLoading(true);
    setError('');
    try {
      const [result, weekly] = await Promise.all([
        getWorkoutSessions(page, '', controller.signal),
        getWorkoutSummary(controller.signal),
      ]);
      if (controller.signal.aborted) return;
      const rows = result.results || [];
      setSessions(current => page === 1 ? rows : [...current, ...rows]);
      setHasMore(Boolean(result.next));
      setNextPage(page + 1);
      setSummary(weekly);
      setError('');
    } catch (requestError) {
      if (controller.signal.aborted) return;
      setError(requestError?.status === 401 ? 'Votre session a expiré. Reconnectez-vous.' : 'Impossible de charger vos entraînements. Vérifiez votre connexion.');
    } finally {
      if (request.current === controller) {
        request.current = null;
        setLoading(false);
      }
    }
  }, []);

  useFocusEffect(useCallback(() => {
    load();
    return () => {
      request.current?.abort();
      request.current = null;
    };
  }, [load]));

  const renderSession = ({ item }) => <Pressable style={styles.session} onPress={() => navigation.navigate('Détail', { sessionId: item.id })}>
    <View style={styles.sessionHeader}><Text style={styles.sessionTitle}>{item.title}</Text><Text style={styles.status}>{item.status === 'completed' ? 'Terminée' : 'En cours'}</Text></View>
    <Text style={styles.muted}>{new Date(item.started_at).toLocaleDateString('fr-FR')} · {item.duration_minutes == null ? 'En cours' : `${item.duration_minutes} min`}</Text>
    <Text style={styles.link}>Voir le détail  ›</Text>
  </Pressable>;

  return <FlatList
    style={styles.page} contentContainerStyle={styles.content} data={sessions} keyExtractor={item => String(item.id)} renderItem={renderSession}
    onRefresh={() => load()} refreshing={loading} onEndReached={() => { if (hasMore && !loading) load(nextPage); }} onEndReachedThreshold={0.4}
    ListHeaderComponent={<>
      <Text style={styles.title}>Entraînements</Text><Text style={styles.subtitle}>Construisez votre routine, séance après séance.</Text>
      <Pressable style={styles.button} onPress={() => navigation.navigate('Nouvelle séance')}><Text style={styles.buttonText}>＋  Nouvelle séance</Text></Pressable>
      <Pressable style={styles.secondary} onPress={() => navigation.navigate('Exercices')}><Text style={styles.link}>Parcourir le catalogue d’exercices</Text></Pressable>
      {summary && <View style={styles.summary}><Text style={styles.heading}>Cette semaine</Text><Text style={styles.metric}>{summary.completed_sessions} séance{summary.completed_sessions === 1 ? '' : 's'} terminée{summary.completed_sessions === 1 ? '' : 's'}</Text><Text style={styles.muted}>{summary.total_duration_minutes} min · du {summary.week_start} au {summary.week_end_exclusive}</Text></View>}
      <Text style={styles.heading}>Historique</Text>
      {!!error && <View><Text accessibilityRole="alert" style={styles.error}>{error}</Text><Pressable onPress={() => load()}><Text style={styles.link}>Réessayer</Text></Pressable></View>}
      {loading && sessions.length === 0 && <ActivityIndicator color="#147D59" />}
      {!loading && !error && sessions.length === 0 && <Text style={styles.empty}>Aucune séance enregistrée. Lancez votre premier entraînement.</Text>}
    </>}
    ListFooterComponent={hasMore ? <Pressable style={styles.secondary} onPress={() => load(nextPage)}><Text style={styles.link}>Charger la suite</Text></Pressable> : null}
  />;
}

const styles = StyleSheet.create({ page: { flex: 1, backgroundColor: '#F2F7F4' }, content: { padding: 16, paddingBottom: 32 }, title: { color: '#12372B', fontSize: 26, fontWeight: '800', marginTop: 8 }, subtitle: { color: '#64748B', marginTop: 4, marginBottom: 14 }, button: { backgroundColor: '#147D59', borderRadius: 10, padding: 14, alignItems: 'center' }, buttonText: { color: '#FFF', fontWeight: '800' }, secondary: { paddingVertical: 12 }, link: { color: '#147D59', fontWeight: '700' }, summary: { backgroundColor: '#E6F4EC', borderRadius: 14, padding: 15, marginVertical: 8 }, heading: { color: '#12372B', fontWeight: '800', fontSize: 18, marginVertical: 10 }, metric: { color: '#147D59', fontSize: 20, fontWeight: '800', marginTop: 5 }, muted: { color: '#64748B', fontSize: 13, marginTop: 5 }, session: { backgroundColor: '#FFF', borderColor: '#E2EBE5', borderWidth: 1, borderRadius: 12, padding: 14, marginVertical: 5 }, sessionHeader: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 }, sessionTitle: { color: '#173B2F', fontWeight: '700', flex: 1 }, status: { color: '#147D59', fontSize: 12, fontWeight: '700' }, empty: { color: '#64748B', textAlign: 'center', padding: 18 }, error: { color: '#B42318', backgroundColor: '#FEE4E2', borderRadius: 9, padding: 11 } });
