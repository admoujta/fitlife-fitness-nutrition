import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getExercises } from '../../services/workoutService';

export default function ExerciseCatalogScreen({ navigation, route }) {
  const [search, setSearch] = useState('');
  const [muscleGroup, setMuscleGroup] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const request = useRef(null);
  const load = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setItems([]);
    setError('');
    try {
      const result = await getExercises(search, muscleGroup, controller.signal);
      if (!controller.signal.aborted) setItems(Array.isArray(result) ? result : result.results || []);
    } catch (e) {
      if (!controller.signal.aborted) setError(e?.status === 401 ? 'Votre session a expiré. Reconnectez-vous.' : 'Impossible de charger les exercices.');
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [search, muscleGroup]);
  useFocusEffect(useCallback(() => {
    const timer = setTimeout(load, 250);
    return () => {
      clearTimeout(timer);
      request.current?.abort();
    };
  }, [load]));
  function select(item) {
    if (route.params?.selectForWorkout) navigation.popTo('Nouvelle séance', { exercise: item }, { merge: true });
  }
  return <FlatList style={styles.page} contentContainerStyle={styles.content} data={items} keyExtractor={item => String(item.id)}
    renderItem={({ item }) => <Pressable style={styles.card} onPress={() => select(item)}><Text style={styles.name}>{item.name}</Text><Text style={styles.meta}>{item.muscle_group} · {item.equipment || 'Sans équipement'}</Text>{!!item.description && <Text style={styles.description}>{item.description}</Text>}{route.params?.selectForWorkout && <Text style={styles.choose}>Ajouter à la séance  ›</Text>}</Pressable>}
    ListHeaderComponent={<><TextInput style={styles.input} value={search} onChangeText={setSearch} placeholder="Rechercher un exercice" returnKeyType="search"/><TextInput style={styles.input} value={muscleGroup} onChangeText={setMuscleGroup} placeholder="Groupe musculaire (facultatif)"/>{!!error && <Text accessibilityRole="alert" style={styles.error}>{error}  <Text onPress={load}>Réessayer</Text></Text>}{loading && <ActivityIndicator color="#147D59"/>}{!loading && items.length === 0 && !error && <Text style={styles.muted}>Aucun exercice trouvé.</Text>}</>}
    onRefresh={load} refreshing={loading}/>
}
const styles = StyleSheet.create({ page: { flex: 1, backgroundColor: '#F2F7F4' }, content: { padding: 16 }, input: { backgroundColor: '#FFF', borderColor: '#D8E2DC', borderWidth: 1, borderRadius: 9, padding: 12, marginBottom: 8 }, card: { backgroundColor: '#FFF', borderRadius: 12, borderWidth: 1, borderColor: '#E2EBE5', padding: 14, marginTop: 8 }, name: { color: '#173B2F', fontSize: 16, fontWeight: '800' }, meta: { color: '#147D59', marginTop: 5 }, description: { color: '#64748B', marginTop: 6 }, choose: { color: '#147D59', fontWeight: '700', marginTop: 8 }, muted: { color: '#64748B', textAlign: 'center', padding: 20 }, error: { color: '#B42318', padding: 10 } });
