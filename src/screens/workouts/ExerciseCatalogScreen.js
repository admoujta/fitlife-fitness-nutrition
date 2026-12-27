import { poses } from '../../components/fitness/mesh';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MovementGuide from '../../components/fitness/MovementGuide';
import { useNavigation, useLocalSearchParams, useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, View, useWindowDimensions } from 'react-native';
import { getExercises, getExerciseHistory, setExerciseFavorite } from '../../services/workoutService';
import { useFitTheme } from '../../context/ThemeContext';
import BodyMap from '../../components/fitness/BodyMap';
import {
  Button, Card, Chips, EmptyState, ErrorState, Icon, IconButton, Input,
  Metric, PageIntro, SectionHeader, Sheet, Skeleton, T, row,
} from '../../components/ui';
import { equipmentLabels, exerciseName, filterCatalogue, groups, levels } from './workoutValues';
import { useLocale } from '../../i18n';
import { uiError, useMutation } from '../../hooks/useMutation';

const muscles = {
  '': 'grid-outline', Chest: 'body', Back: 'accessibility', Shoulders: 'barbell',
  Arms: 'fitness', Biceps: 'fitness', Triceps: 'fitness', Legs: 'walk',
  Core: 'body-outline', Cardio: 'heart', 'Full Body': 'flash',
};
function History({ id }) {
  const { t, number, dayLabel } = useLocale();
  const [history, setHistory] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    getExerciseHistory(id, controller.signal)
      .then((rows) => {
        if (!controller.signal.aborted) setHistory(rows);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(uiError(e));
      });
    return () => controller.abort();
  }, [id]);

  if (error) return <ErrorState message={error} />;
  if (history === null) return <Skeleton />;
  if (!history.length) return (
    <EmptyState
      icon="stats-chart-outline"
      title={t('Aucune performance enregistrée')}
      message={t('Les séries de tes séances terminées apparaîtront ici.')}
    />
  );
  const weights = history.filter(item => item.max_weight_kg != null).map(item => Number(item.max_weight_kg));
  return (
    <>
      <Card tone="primarySoft">
        <View style={row}>
          <Metric label={t('Charge max. récente')} value={weights.length ? number(Math.max(...weights), 2) : null} unit={t('kg')} />
          <Metric label={t('Séances')} value={history.length} />
        </View>
      </Card>
      {history.map((item, index) => (
        <Card key={item.workout_session_id}>
          <T kind="section">{item.workout_session__title}</T>
          <T kind="small" color="muted">
            {dayLabel(item.workout_session__ended_at.slice(0, 10))} · {t('Séries')} {number(item.sets)}
          </T>
          <View style={row}>
            <Metric label={t('Charge max.')} value={number(item.max_weight_kg, 2)} unit={t('kg')} />
            <Metric label={t('Volume')} value={number(item.volume_kg, 2)} unit={t('kg')} />
          </View>
          <View style={row}>
            {item.total_reps != null && <Metric label={t('Répétitions')} value={number(item.total_reps)} />}
            {item.total_duration_seconds != null && <Metric label={t('Temps cumulé')} value={number(item.total_duration_seconds)} unit={t('s')} />}
          </View>
          {item.max_weight_kg != null && history[index + 1]?.max_weight_kg != null && (
            <T color="muted" kind="small">
              {t('Variation de charge')} · {number(Number(item.max_weight_kg) - Number(history[index + 1].max_weight_kg), 2)} {t('kg')}
            </T>
          )}
        </Card>
      ))}
    </>
  );
}

export default function ExerciseCatalogScreen() {
  const navigation = useNavigation();
  const params = useLocalSearchParams();
  const selecting = String(params.selectForWorkout) === 'true';
  const { theme } = useFitTheme();
  const { bottom } = useSafeAreaInsets();
  const [anatomy, showAnatomy] = useState(false);
  const [openedId, setOpenedId] = useState(null);
  const [demo, showDemo] = useState(false);
  const [dragging, setDragging] = useState(false);
  // Native back swipes can start before JS receives the first movement.
  // Reserve the gesture only while the interactive area is present.
  React.useLayoutEffect(() => {
    navigation.setOptions({ gestureEnabled: !(anatomy || (demo && openedId != null)) });
  }, [navigation, anatomy, demo, openedId]);
  const { t, number } = useLocale();
  const { width } = useWindowDimensions();
  const [search, setSearch] = useState('');
  const [muscle, setMuscle] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [equipment, setEquipment] = useState('');
  const [favorites, setFavorites] = useState(false);
  const [catalogue, setCatalogue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const request = useRef(null);
  const mutation = useMutation();
  const selected = catalogue.find(item => item.id === openedId);
  const canFavorite = catalogue.some(item => typeof item.is_favorite === 'boolean');
  const equipmentTypes = [...new Set(catalogue.map(item => item.equipment).filter(Boolean))];

  // The reference list is small. Fetch it once to also support Arabic search and instant 3D filtering.
  const items = useMemo(() => filterCatalogue(catalogue, { search, muscle, equipment, difficulty, favorites }, t),
    [catalogue, search, muscle, equipment, difficulty, favorites, t]);
  const load = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError('');
    try {
      const rows = await getExercises('', '', controller.signal);
      if (!controller.signal.aborted) setCatalogue(rows);
    } catch (e) {
      if (!controller.signal.aborted) setError(uiError(e, 'Exercices indisponibles.'));
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, []);
  useFocusEffect(useCallback(() => {
    load();
    return () => request.current?.abort();
  }, [load]));

  function open(item) {
    if (selecting) navigation.popTo('seance', { exerciseId: item.id }, { merge: true });
    else {
      mutation.setError('');
      showDemo(false);
      setOpenedId(item.id);
    }
  }
  function toggleFavorite(item) {
    mutation.run(async () => {
      const next = !item.is_favorite;
      await setExerciseFavorite(item.id, next);
      setCatalogue(rows => rows.map(row => row.id === item.id ? { ...row, is_favorite: next } : row));
    }, 'Impossible de modifier le favori.');
  }
  function information(item) {
    return [groups[item.muscle_group] || item.muscle_group, equipmentLabels[item.equipment] || item.equipment,
      levels[item.guide?.difficulty]].filter(Boolean).map(key => t(key)).join(' · ');
  }
  function favorite(item) {
    return canFavorite && (
      <IconButton
        icon={item.is_favorite ? 'heart' : 'heart-outline'}
        label={t(item.is_favorite ? 'Retirer des favoris' : 'Ajouter aux favoris')}
        disabled={mutation.busy || loading}
        onPress={() => toggleFavorite(item)}
        color={item.is_favorite ? 'goals' : 'muted'}
      />
    );
  }

  return (
    <>
      <FlatList
        style={{ flex: 1, backgroundColor: theme.background }}
        contentContainerStyle={{ width: '100%', maxWidth: 1080, alignSelf: 'center', padding: width >= 768 ? 28 : 16, paddingBottom: bottom + 28 }}
        scrollEnabled={!dragging}
        data={items}
        keyExtractor={(item) => String(item.id)}
        onRefresh={mutation.busy ? undefined : load}
        refreshing={loading}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => (
          <Card style={{ marginBottom: 10 }}>
            <View style={row}>
              <Pressable accessibilityRole="button" onPress={() => open(item)} style={[row, { flex: 1 }]}>
                <View style={{
                  width: 44, height: 44, backgroundColor: theme.fitness + '18',
                  borderRadius: 14, alignItems: 'center', justifyContent: 'center',
                }}>
                  <Icon name={muscles[item.muscle_group] || 'barbell-outline'} size={24} color="fitness" />
                </View>
                <View style={{ flex: 1, gap: 4, minWidth: 0 }}>
                  <T kind="section">{t(exerciseName(item))}</T>
                  <T kind="small" color="muted">{information(item)}</T>
                </View>
                <Icon name={selecting ? 'add-circle-outline' : 'chevron-forward'} size={18} />
              </Pressable>
              {favorite(item)}
            </View>
            {!selecting && (
              <Pressable onPress={() => open(item)} accessible={false}>
                <T color="muted" kind="small" numberOfLines={2}>{t(item.description_fr || item.description)}</T>
              </Pressable>
            )}
          </Card>
        )}
        ListHeaderComponent={
          <View style={{ gap: 14, marginBottom: 14 }}>
            <PageIntro title={t(selecting ? 'Choisir un exercice' : 'Exercices')} />
            {!selecting && (
              <Button secondary icon={anatomy ? 'chevron-up' : 'body-outline'}
                label={t(anatomy ? 'Masquer l’anatomie' : 'Anatomie 3D')}
                onPress={() => showAnatomy(!anatomy)} />
            )}
            {!selecting && anatomy && <BodyMap muscle={muscle} onSelect={setMuscle} onDrag={setDragging} />}
            <SectionHeader title={t('Groupe musculaire')} />
            <Chips
              horizontal
              accent="fitness"
              values={Object.entries(muscles).map(([value, icon]) => ({ value, icon, label: t(groups[value] || 'Tous') }))}
              value={muscle}
              onChange={setMuscle}
            />
            <SectionHeader title={t('Équipement')} />
            <Chips
              horizontal
              accent="fitness"
              values={[
                { value: '', label: t('Tous') },
                ...equipmentTypes.map(value => ({ value, label: t(equipmentLabels[value] || value) })),
              ]}
              value={equipment}
              onChange={setEquipment}
            />
            <Chips
              values={[{value: '', label: t('Tous niveaux')},
                ...Object.entries(levels).map(([value, label]) => ({value, label: t(label)}))]}
              value={difficulty}
              onChange={setDifficulty}
            />
            <Input
              accessibilityLabel={t('Rechercher un exercice')}
              placeholder={t('Squat, rowing, gainage…')}
              value={search}
              onChangeText={setSearch}
            />
            <View style={[row, { flexWrap: 'wrap', justifyContent: 'space-between' }]}>
              <T kind="label" color="muted">{t('Exercices')} · {number(items.length)}</T>
              {canFavorite && (
                <Chips
                  values={[{ value: false, label: t('Tous') }, { value: true, icon: 'heart', label: t('Mes favoris') }]}
                  value={favorites}
                  onChange={setFavorites}
                  accent="fitness"
                />
              )}
            </View>
            {!!error && <ErrorState message={error} retry={load} />}
            {!!mutation.error && <ErrorState message={mutation.error} />}
            {loading && !items.length && <Skeleton />}
            {!loading && !items.length && !error && (
              <EmptyState
                icon="search-outline"
                title={t('Aucun exercice trouvé')}
                action={catalogue.length ? t('Voir tous les exercices') : undefined}
                onPress={() => { setSearch(''); setMuscle(''); setEquipment(''); setDifficulty(''); setFavorites(false); }}
              />
            )}
          </View>
        }
      />
      <Sheet
        scrollEnabled={!dragging}
        visible={Boolean(selected)}
        title={selected ? t(exerciseName(selected)) : t('Exercice')}
        onClose={() => setOpenedId(null)}
      >
        {selected && (
          <>
            <Card tone="surfaceAlt">
              <View style={row}>
                <T kind="label" color="primary" style={{ flex: 1 }}>{information(selected)}</T>
                {favorite(selected)}
              </View>
              <T>{t(selected.description_fr || selected.description)}</T>
              {!!selected.guide?.secondary_groups?.length && (
                <T kind="small" color="muted">{t('En appui')} · {selected.guide.secondary_groups.map(key => t(groups[key] || key)).join(' · ')}</T>
              )}
              <MovementGuide name={selected.name} label={t(exerciseName(selected))} />
              {selected.guide && (
                <>
                  <T kind="label" color="energy">{t('À éviter')}</T>
                  <T>{t(selected.guide.mistake_fr)}</T>
                </>
              )}
              {!!mutation.error && <ErrorState message={mutation.error} />}
            </Card>
            {poses.includes(selected.name) && (
              <>
                <Button
                  secondary
                  icon={demo ? 'chevron-up' : 'play'}
                  label={t(demo ? 'Masquer la démonstration' : 'Voir le mouvement')}
                  onPress={() => showDemo(!demo)}
                />
                {demo && (
                  <BodyMap
                    muscle={selected.muscle_group}
                    secondary={selected.guide?.secondary_groups}
                    motion={selected.name}
                    title={t(exerciseName(selected))}
                    onDrag={setDragging}
                  />
                )}
              </>
            )}
            <Button
              label={t('Utiliser dans une nouvelle séance')}
              accent="fitness"
              icon="add"
              onPress={() => {
                setOpenedId(null);
                navigation.push('seance', { exerciseId: selected.id });
              }}
            />
            <SectionHeader title={t('Tes performances')} detail={t('30 dernières séances terminées avec cet exercice')} />
            <History key={selected.id} id={selected.id} />
          </>
        )}
      </Sheet>
    </>
  );
}
