import { useNavigation, useLocalSearchParams, useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Image, Pressable, View, useWindowDimensions } from 'react-native';
import { getExercises, getExerciseHistory } from '../../services/workoutService';
import { useFitTheme } from '../../context/ThemeContext';
import {
  Button,
  Card,
  Chips,
  EmptyState,
  ErrorState,
  Icon,
  Input,
  Metric,
  PageIntro,
  SectionHeader,
  Sheet,
  Skeleton,
  T,
  row,
} from '../../components/ui';
import { equipmentLabels, exerciseName, groups } from './workoutValues';
import { number } from '../../constants/format';
import { uiError } from '../../hooks/useMutation';

const muscles = {
  '': 'grid-outline',
  Chest: 'body',
  Back: 'accessibility',
  Shoulders: 'barbell',
  Arms: 'fitness',
  Legs: 'walk',
  Core: 'body-outline',
  Cardio: 'heart',
  'Full Body': 'flash',
};
const catalogueImage = require('../../../assets/fitness/catalogue.jpg');
const exerciseImages = {
  Squat: require('../../../assets/fitness/squat.jpg'),
  Plank: require('../../../assets/fitness/plank.jpg'),
};

export default function ExerciseCatalogScreen() {
  const navigation = useNavigation();
  const params = useLocalSearchParams();
  const { theme } = useFitTheme();
  const { width } = useWindowDimensions();
  const [search, setSearch] = useState('');
  const [muscle, setMuscle] = useState('');
  const [equipment, setEquipment] = useState('');
  const [items, setItems] = useState([]);
  const [facets, setFacets] = useState({ equipment: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [history, setHistory] = useState(null);
  const [historyError, setHistoryError] = useState('');
  const request = useRef(null);
  const selecting = String(params.selectForWorkout) === 'true';

  useFocusEffect(
    useCallback(() => {
      const controller = new AbortController();
      getExercises('', '', controller.signal)
        .then((rows) => {
          if (!controller.signal.aborted)
            setFacets({ equipment: [...new Set(rows.map((item) => item.equipment).filter(Boolean))] });
        })
        .catch(() => {});
      return () => controller.abort();
    }, []),
  );

  const load = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError('');
    try {
      const rows = await getExercises(search, muscle, controller.signal, equipment);
      if (!controller.signal.aborted) setItems(rows);
    } catch (e) {
      if (!controller.signal.aborted) setError(uiError(e, 'Catalogue indisponible.'));
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [search, muscle, equipment]);
  useFocusEffect(
    useCallback(() => {
      const timer = setTimeout(load, 180);
      return () => {
        clearTimeout(timer);
        request.current?.abort();
      };
    }, [load]),
  );

  useEffect(() => {
    if (!selected || selecting) return;
    const controller = new AbortController();
    getExerciseHistory(selected.id, controller.signal)
      .then((rows) => {
        if (!controller.signal.aborted) setHistory(rows);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setHistoryError(uiError(e));
      });
    return () => controller.abort();
  }, [selected, selecting]);

  function open(item) {
    if (selecting) navigation.popTo('seance', { exerciseId: item.id }, { merge: true });
    else {
      setSelected(item);
      setHistory(null);
      setHistoryError('');
    }
  }

  return (
    <>
      <FlatList
        style={{ flex: 1, backgroundColor: theme.background }}
        contentContainerStyle={{
          width: '100%',
          maxWidth: 1080,
          alignSelf: 'center',
          padding: width >= 768 ? 28 : 16,
        }}
        data={items}
        keyExtractor={(item) => String(item.id)}
        onRefresh={load}
        refreshing={loading}
        renderItem={({ item }) => (
          <Pressable accessibilityRole="button" onPress={() => open(item)}>
            <Card style={{ marginBottom: 10 }}>
              <View style={row}>
                <View
                  style={{
                    width: 48,
                    height: 48,
                    backgroundColor: theme.fitness + '18',
                    borderRadius: 14,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {exerciseImages[item.name] ? (
                    <Image
                      source={exerciseImages[item.name]}
                      style={{ width: 48, height: 48, borderRadius: 14 }}
                    />
                  ) : (
                    <Icon name={muscles[item.muscle_group] || 'barbell-outline'} size={26} color="fitness" />
                  )}
                </View>
                <View style={{ flex: 1, gap: 4, minWidth: 0 }}>
                  <T kind="section">{exerciseName(item)}</T>
                  <T kind="small" color="muted">
                    {groups[item.muscle_group] || item.muscle_group} ·{' '}
                    {equipmentLabels[item.equipment] || item.equipment}
                  </T>
                </View>
                <Icon name={selecting ? 'add-circle-outline' : 'chevron-forward'} />
              </View>
              {!selecting && (
                <T color="muted" kind="small" numberOfLines={2}>
                  {item.description_fr || item.description}
                </T>
              )}
            </Card>
          </Pressable>
        )}
        ListHeaderComponent={
          <View style={{ gap: 14, marginBottom: 14 }}>
            <PageIntro
              title={selecting ? 'Choisir un exercice' : 'Catalogue'}
              subtitle="Trouve les mouvements pour ta séance."
            />
            {!selecting && (
              <Image
                source={catalogueImage}
                resizeMode="cover"
                style={{ width: '100%', height: width >= 768 ? 210 : 140, borderRadius: 20 }}
              />
            )}
            <Input
              label="Rechercher un exercice"
              placeholder="Squat, rowing, gainage…"
              value={search}
              onChangeText={setSearch}
            />
            <SectionHeader title="Groupe musculaire" />
            <Chips
              horizontal
              accent="fitness"
              values={Object.entries(muscles).map(([value, icon]) => ({
                value,
                icon,
                label: groups[value] || 'Tous',
              }))}
              value={muscle}
              onChange={setMuscle}
            />
            <SectionHeader title="Équipement" />
            <Chips
              horizontal
              accent="fitness"
              values={[
                { value: '', label: 'Tous' },
                ...facets.equipment.map((value) => ({ value, label: equipmentLabels[value] || value })),
              ]}
              value={equipment}
              onChange={setEquipment}
            />
            <T kind="label" color="muted">
              {loading ? 'Recherche…' : `${items.length} exercice(s)`}
            </T>
            {!!error && <ErrorState message={error} retry={load} />}
            {loading && !items.length && <Skeleton />}
            {!loading && !items.length && !error && (
              <EmptyState icon="search-outline" title="Aucun exercice trouvé" />
            )}
          </View>
        }
      />
      <Sheet
        visible={Boolean(selected)}
        title={selected ? exerciseName(selected) : 'Exercice'}
        onClose={() => setSelected(null)}
      >
        {selected && (
          <>
            {exerciseImages[selected.name] && (
              <Image
                source={exerciseImages[selected.name]}
                accessibilityLabel={exerciseName(selected)}
                resizeMode="cover"
                style={{ width: '100%', aspectRatio: 1.6, borderRadius: 16 }}
              />
            )}
            <Card tone="surfaceAlt">
              <T kind="label" color="primary">
                {groups[selected.muscle_group] || selected.muscle_group} ·{' '}
                {equipmentLabels[selected.equipment] || selected.equipment}
              </T>
              <T>{selected.description_fr || selected.description}</T>
            </Card>
            <SectionHeader
              title="Tes performances"
              detail="30 dernières séances terminées avec cet exercice"
            />
            {historyError ? (
              <ErrorState message={historyError} />
            ) : history === null ? (
              <Skeleton />
            ) : !history.length ? (
              <EmptyState
                icon="stats-chart-outline"
                title="Aucune performance enregistrée"
                message="Les séries de tes séances terminées apparaîtront ici."
              />
            ) : (
              <>
                <Card tone="primarySoft">
                  <View style={row}>
                    <Metric
                      label="Charge max. récente"
                      value={
                        history.some((item) => item.max_weight_kg != null)
                          ? number(
                              Math.max(
                                ...history
                                  .filter((item) => item.max_weight_kg != null)
                                  .map((item) => Number(item.max_weight_kg)),
                              ),
                              2,
                            )
                          : null
                      }
                      unit="kg"
                    />
                    <Metric label="Séances" value={history.length} />
                  </View>
                </Card>
                {history.map((item, index) => (
                  <Card key={item.workout_session_id}>
                    <T kind="section">{item.workout_session__title}</T>
                    <T kind="small" color="muted">
                      {item.workout_session__ended_at.slice(0, 10)} · {item.sets} série(s)
                    </T>
                    <View style={row}>
                      <Metric label="Charge max." value={number(item.max_weight_kg, 2)} unit="kg" />
                      <Metric label="Volume" value={number(item.volume_kg, 2)} unit="kg" />
                    </View>
                    {item.max_weight_kg != null && history[index + 1]?.max_weight_kg != null && (
                      <T color="muted" kind="small">
                        Variation de charge :{' '}
                        {number(Number(item.max_weight_kg) - Number(history[index + 1].max_weight_kg), 2)} kg
                      </T>
                    )}
                  </Card>
                ))}
              </>
            )}
            <Button
              label="Utiliser dans une nouvelle séance"
              accent="fitness"
              icon="add"
              onPress={() => {
                setSelected(null);
                navigation.push('seance', { exerciseId: selected.id });
              }}
            />
          </>
        )}
      </Sheet>
    </>
  );
}
