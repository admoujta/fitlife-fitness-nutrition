import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useRef, useState } from 'react';
import { FlatList, ImageBackground, Pressable, View, useWindowDimensions } from 'react-native';
import { useFocusEffect, useNavigation } from 'expo-router';
import { getWorkoutSessions, getWorkoutSummary } from '../../services/workoutService';
import { useFitTheme } from '../../context/ThemeContext';
import {
  Button,
  Card,
  Chips,
  EmptyState,
  ErrorState,
  Icon,
  PageIntro,
  SectionHeader,
  Skeleton,
  T,
  row,
} from '../../components/ui';
import { dayLabel, durationLabel } from '../../constants/format';
import { uiError } from '../../hooks/useMutation';

const filters = [
  { value: '', label: 'Toutes' },
  { value: 'in_progress', label: 'En cours' },
  { value: 'completed', label: 'Terminées' },
];

export default function WorkoutsScreen() {
  const navigation = useNavigation();
  const { theme } = useFitTheme();
  const { width } = useWindowDimensions();
  const [sessions, setSessions] = useState([]);
  const [summary, setSummary] = useState(null);
  const [active, setActive] = useState(null);
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(1);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [summaryError, setSummaryError] = useState('');
  const request = useRef(null);

  const load = useCallback(
    async (targetPage = 1) => {
      if (targetPage > 1 && request.current) return;
      request.current?.abort();
      const controller = new AbortController();
      request.current = controller;
      const signal = controller.signal;
      setLoading(true);
      setError('');
      if (targetPage === 1) {
        setSessions([]);
        setMore(false);
        setSummaryError('');
        setSummary(null);
        setActive(null);
      }
      try {
        const jobs = [getWorkoutSessions(targetPage, filter, signal)];
        if (targetPage === 1)
          jobs.push(getWorkoutSummary(signal), getWorkoutSessions(1, 'in_progress', signal));
        const [history, weekly, current] = await Promise.allSettled(jobs);
        if (signal.aborted) return;
        if (history.status === 'fulfilled') {
          const result = history.value;
          setSessions((previous) => (targetPage === 1 ? result.results : [...previous, ...result.results]));
          setMore(Boolean(result.next));
          setPage(targetPage + 1);
        } else setError(uiError(history.reason, 'Historique indisponible.'));
        if (weekly?.status === 'fulfilled') setSummary(weekly.value);
        else if (weekly) setSummaryError('Résumé hebdomadaire indisponible.');
        if (current?.status === 'fulfilled') setActive(current.value.results[0] || null);
      } finally {
        if (request.current === controller) {
          request.current = null;
          setLoading(false);
        }
      }
    },
    [filter],
  );
  useFocusEffect(
    useCallback(() => {
      load();
      return () => {
        request.current?.abort();
        request.current = null;
      };
    }, [load]),
  );

  function renderSession({ item, index }) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Ouvrir ${item.title}`}
        onPress={() => navigation.navigate('detail', { sessionId: item.id })}
      >
        {(index === 0 || sessions[index - 1].started_at.slice(0, 10) !== item.started_at.slice(0, 10)) && (
          <T kind="label" color="muted" style={{ marginVertical: 10 }}>
            {dayLabel(item.started_at.slice(0, 10))}
          </T>
        )}
        <Card style={{ marginBottom: 6 }}>
          <View style={row}>
            <View style={{ padding: 12, borderRadius: 16, backgroundColor: theme.fitness + '16' }}>
              <Icon name="barbell" color="fitness" />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <T kind="section">{item.title}</T>
              <T kind="small" color="muted">
                {item.status === 'completed' ? 'Terminée' : 'En cours'}
              </T>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 3 }}>
              <T kind="label" color="fitness">
                {durationLabel(item.duration_minutes)}
              </T>
              <T kind="small" color="muted">
                {item.sets.length} série{item.sets.length > 1 ? 's' : ''}
              </T>
            </View>
            <Icon name="chevron-forward" size={18} />
          </View>
        </Card>
      </Pressable>
    );
  }

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={{
        width: '100%',
        maxWidth: 1080,
        alignSelf: 'center',
        padding: width >= 768 ? 28 : 16,
        paddingBottom: 32,
      }}
      data={sessions}
      keyExtractor={(item) => String(item.id)}
      renderItem={renderSession}
      onRefresh={() => load()}
      refreshing={loading}
      onEndReached={() => {
        if (more && !loading && !error) load(page);
      }}
      onEndReachedThreshold={0.3}
      ListHeaderComponent={
        <View style={{ gap: 14, marginBottom: 12 }}>
          <PageIntro title="Entraînements" />
          <ImageBackground
            imageStyle={{
              width: '100%',
              height: width >= 760 ? Math.max(275, Math.min(width - 56, 1024) * 0.66) : '100%',
            }}
            source={require('../../../assets/fitness/catalogue.jpg')}
            resizeMode="cover"
            style={{ borderRadius: 24, overflow: 'hidden' }}
          >
            <LinearGradient
              colors={['#080C18F5', '#090B14BB', '#090B1438']}
              start={{ x: 0, y: 1 }}
              end={{ x: 1, y: 0 }}
              style={{
                padding: 22,
                minHeight: width >= 760 ? 275 : 238,
                justifyContent: 'space-between',
                gap: 15,
              }}
            >
              <T kind="eyebrow" color="#C4FF47">
                Cette semaine
              </T>
              {summary ? (
                <View style={{ gap: 4 }}>
                  <T kind="display" color="#FFFFFF" style={{ fontSize: 36, lineHeight: 46 }}>
                    {durationLabel(summary.total_duration_minutes)}
                  </T>
                  <T color="#F8FAFC">
                    {summary.completed_sessions} séance{summary.completed_sessions > 1 ? 's' : ''} terminée
                    {summary.completed_sessions > 1 ? 's' : ''}
                  </T>
                </View>
              ) : loading ? (
                <Skeleton height={60} />
              ) : (
                <ErrorState message={summaryError} retry={() => load()} />
              )}
              <Button
                label="Démarrer une séance"
                accent="fitness"
                icon="play"
                onPress={() => navigation.navigate('seance')}
                style={{ alignSelf: 'flex-start' }}
              />
            </LinearGradient>
          </ImageBackground>
          {active && (
            <Card>
              <View style={row}>
                <Icon name="play-circle-outline" size={28} />
                <View style={{ flex: 1 }}>
                  <T kind="label" color="primary">
                    Séance en cours
                  </T>
                  <T kind="section">{active.title}</T>
                </View>
              </View>
              <Button
                label="Reprendre la séance"
                icon="play-outline"
                onPress={() => navigation.navigate('seance', { sessionId: active.id })}
              />
            </Card>
          )}
          <Button
            label="Explorer les exercices"
            icon="grid-outline"
            secondary
            accent="fitness"
            onPress={() => navigation.navigate('exercices')}
          />
          <SectionHeader title="Historique" />
          <Chips values={filters} value={filter} onChange={setFilter} accent="fitness" />
          {!!error && <ErrorState message={error} retry={() => load()} />}
          {loading && sessions.length === 0 && <Skeleton />}
          {!loading && !error && !sessions.length && (
            <EmptyState
              title="Aucune séance"
              icon="barbell-outline"
              message="Ton historique apparaîtra ici."
            />
          )}
        </View>
      }
      ListFooterComponent={
        more && !error ? (
          <Button label="Charger la suite" secondary busy={loading} onPress={() => load(page)} />
        ) : null
      }
    />
  );
}
