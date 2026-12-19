import { router } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { useFitTheme } from '../../context/ThemeContext';
import { Reveal, Touch } from '../../components/ui/motion';
import React from 'react';
import { View, useWindowDimensions } from 'react-native';

import { getDailySummary } from '../../services/nutritionService';
import { getGoals } from '../../services/dashboardService';
import { getWorkoutSummary } from '../../services/workoutService';
import { getAnalytics, getTrackingTargets } from '../../services/trackingService';
import {
  Card,
  Columns,
  Counter,
  ErrorState,
  Icon,
  Screen,
  SectionHeader,
  Skeleton,
  T,
  row,
} from '../../components/ui';
import { CircularProgress, DailyChart, MacroChart } from '../../components/charts';
import { dayLabel, durationLabel, number, todayUTC } from '../../constants/format';
import { uiError } from '../../hooks/useMutation';
import useDashboardLoad from './useDashboardLoad';

async function loadHome(signal) {
  const [nutrition, goals, workouts, analytics, targets] = await Promise.allSettled([
    getDailySummary(undefined, signal),
    getGoals(signal),
    getWorkoutSummary(signal),
    getAnalytics(7, signal),
    getTrackingTargets(signal),
  ]);
  return { nutrition, goals, workouts, analytics, targets };
}

const valueOf = (result) => (result?.status === 'fulfilled' ? result.value : null);
const failed = (result) => result?.status === 'rejected';

export default function HomeScreen() {
  const { user } = useAuth();
  const { data, loading, error, refresh } = useDashboardLoad(loadHome);
  const nutrition = valueOf(data?.nutrition);
  const goal = valueOf(data?.goals);
  const fitness = valueOf(data?.workouts);
  const analytics = valueOf(data?.analytics);
  const targets = valueOf(data?.targets);
  const consumed = nutrition?.totals?.calories;
  const target = goal?.daily_calorie_target;
  const ratio = target && consumed != null ? consumed / target : null;
  const workoutTarget = goal?.weekly_workout_target;
  const water = analytics?.daily.at(-1)?.water_ml;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Bonjour' : hour < 18 ? 'Bon après-midi' : 'Bonsoir';
  const errors = data ? Object.values(data).filter(failed) : [];
  const allFailed = data && errors.length === Object.values(data).length;

  const { theme } = useFitTheme();
  const { width } = useWindowDimensions();
  const rings = [
    { color: 'energy', label: 'Calories · jour', value: consumed, target, unit: 'kcal' },
    {
      color: 'fitness',
      label: 'Séances · sem.',
      value: fitness?.completed_sessions,
      target: workoutTarget,
      unit: '',
    },
    { color: 'water', label: 'Eau · jour', value: water, target: targets?.daily_water_target_ml, unit: 'ml' },
  ];
  const remaining = workoutTarget > 0 && fitness ? workoutTarget - fitness.completed_sessions : null;
  const size = width < 380 || (width >= 760 && width < 850) ? 158 : width >= 940 ? 212 : 176;
  const actions = [
    [
      'Repas',
      'Ajouter un repas',
      'restaurant',
      'energy',
      () => router.navigate({ pathname: '/nutrition', params: { addRequest: Date.now() } }),
    ],
    [
      'Séance',
      'Démarrer une séance',
      'barbell',
      'fitness',
      () => router.navigate('/fitness/seance', { withAnchor: true }),
    ],
    [
      'Eau',
      'Ajouter de l’eau',
      'water',
      'water',
      () => router.navigate({ pathname: '/progression', params: { section: 'water' } }),
    ],
    ['Objectifs', 'Modifier mes objectifs', 'flag', 'goals', () => router.navigate('/objectifs')],
  ];
  return (
    <Screen refreshing={loading} onRefresh={refresh}>
      <View style={{ gap: 2 }}>
        <T kind="eyebrow" color="primary">
          {dayLabel(todayUTC())}
        </T>
        <T kind="display">
          {greeting}
          {user?.first_name ? ', ' + user.first_name : ''} !
        </T>
      </View>
      {loading ? (
        <>
          <Skeleton height={270} />
          <Skeleton height={86} />
          <Skeleton height={160} />
        </>
      ) : error || allFailed || !data ? (
        <ErrorState message={uiError(error || errors[0]?.reason)} retry={refresh} />
      ) : (
        <>
          <Columns>
            <Card
              gradient={theme.hero}
              style={{ padding: width < 380 ? 12 : 16, justifyContent: 'space-between', flexGrow: 1 }}
            >
              <View style={row}>
                <T kind="section" style={{ flex: 1 }}>
                  Performance
                </T>
                <Icon name="pulse" color="primary" />
                <T kind="label" color="primary">
                  Aujourd’hui
                </T>
              </View>
              <View style={[row, { gap: width < 380 ? 10 : 16, justifyContent: 'space-evenly' }]}>
                <CircularProgress size={size} rings={rings}>
                  <Counter value={consumed} style={{ fontSize: size < 170 ? 20 : 25 }} />
                  <T kind="small" color="muted">
                    kcal
                  </T>
                  <T kind="label" color="energy">
                    {ratio == null ? '—' : number(ratio * 100, 0) + ' %'}
                  </T>
                </CircularProgress>
                <View style={{ flex: 1, gap: 12 }}>
                  {rings.map((item) => (
                    <View key={item.color} style={{ gap: 2 }}>
                      <View style={[row, { gap: 5 }]}>
                        <View
                          style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: theme[item.color] }}
                        />
                        <T kind="small" color="muted">
                          {item.label}
                        </T>
                      </View>
                      <T kind="label" style={{ fontSize: width < 380 ? 13 : 15, lineHeight: 21 }}>
                        {number(item.value, 0)}
                        <T kind="small" color="muted">
                          {item.target > 0 ? ' / ' + number(item.target, 0) : ''} {item.unit}
                        </T>
                      </T>
                    </View>
                  ))}
                </View>
              </View>
              <Touch
                onPress={() => router.navigate('/objectifs')}
                style={[row, { borderTopWidth: 1, borderColor: theme.border, paddingTop: 12, gap: 8 }]}
              >
                <Icon
                  name={remaining != null && remaining <= 0 ? 'trophy' : 'flash'}
                  color="fitness"
                  size={19}
                />
                <T kind="label" style={{ flex: 1 }}>
                  {failed(data.workouts) || failed(data.goals)
                    ? 'Voir mes objectifs'
                    : remaining == null
                      ? workoutTarget === 0
                        ? 'Objectif sportif désactivé'
                        : 'Personnalise tes objectifs'
                      : remaining <= 0
                        ? 'Objectif sportif de la semaine atteint !'
                        : remaining === 1
                          ? 'Encore une séance cette semaine !'
                          : `Encore ${remaining} séances cette semaine`}
                </T>
                <Icon name="chevron-forward" color="muted" size={16} />
              </Touch>
            </Card>
            <View style={{ gap: 14, flexGrow: 1, justifyContent: 'space-evenly' }}>
              <Reveal delay={60} style={{ flexDirection: 'row', gap: 8 }}>
                {actions.map(([label, description, icon, accent, action]) => (
                  <Touch
                    key={label}
                    accessibilityLabel={description}
                    onPress={action}
                    style={{
                      flex: 1,
                      alignItems: 'center',
                      gap: 6,
                      paddingVertical: 10,
                      borderRadius: 18,
                      backgroundColor: theme[accent] + '14',
                    }}
                  >
                    <Icon name={icon} color={accent} size={23} />
                    <T kind="label" style={{ fontSize: 12 }}>
                      {label}
                    </T>
                  </Touch>
                ))}
              </Reveal>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                {[
                  [
                    target && consumed > target ? 'Dépassement' : 'Restantes',
                    ratio == null ? null : Math.abs(target - consumed),
                    'kcal',
                    'flame',
                    'energy',
                  ],
                  ['Protéines', nutrition?.totals.protein, 'g', 'nutrition', 'primary'],
                  [
                    'Temps · semaine',
                    fitness?.total_duration_minutes == null
                      ? null
                      : durationLabel(fitness.total_duration_minutes),
                    '',
                    'timer',
                    'fitness',
                  ],
                  ['Eau · jour', water, 'ml', 'water', 'water'],
                ].map(([label, value, unit, icon, color], i) => (
                  <Card
                    key={label}
                    delay={95 + i * 36}
                    style={{ flexBasis: '46%', flexGrow: 1, padding: 13, gap: 5, borderRadius: 18 }}
                  >
                    <View style={[row, { gap: 6 }]}>
                      <Icon name={icon} size={17} color={color} />
                      <T kind="small" color="muted">
                        {label}
                      </T>
                    </View>
                    <View style={[row, { gap: 5, alignItems: 'baseline', flexWrap: 'wrap' }]}>
                      {typeof value === 'string' ? (
                        <T kind="metric" style={{ fontSize: 21 }}>
                          {value}
                        </T>
                      ) : (
                        <Counter value={value} digits={unit === 'g' ? 1 : 0} />
                      )}
                      {!!unit && (
                        <T kind="small" color="muted">
                          {unit}
                        </T>
                      )}
                    </View>
                  </Card>
                ))}
              </View>
            </View>
          </Columns>
          {errors.length > 0 && (
            <ErrorState message="Certaines données sont indisponibles." retry={refresh} />
          )}
          <Columns>
            {analytics && (
              <Card delay={180}>
                <SectionHeader
                  title="Les 7 derniers jours"
                  action="Détails"
                  onPress={() =>
                    router.navigate({ pathname: '/progression', params: { section: 'analytics' } })
                  }
                />
                <View style={row}>
                  <T kind="label" color="energy">
                    ━ Calories
                  </T>
                  <T kind="label" color="fitness">
                    ● Jour de séance
                  </T>
                </View>
                <DailyChart days={analytics.daily} color="energy" weekly />
              </Card>
            )}
            <View style={{ gap: 14 }}>
              {nutrition && (
                <Card delay={220}>
                  <SectionHeader title="Macronutriments" detail="Énergie issue des macros · aujourd’hui" />
                  <MacroChart totals={nutrition.totals} />
                </Card>
              )}
              {fitness && (
                <Card delay={245}>
                  <SectionHeader
                    title="Dernière séance"
                    detail={fitness.last_session?.title || 'Aucune séance terminée cette semaine'}
                    action="Historique"
                    onPress={() => router.navigate('/fitness')}
                  />
                </Card>
              )}
            </View>
          </Columns>
          <T kind="small" color="muted">
            Journées en UTC · Semaine du lundi au dimanche
          </T>
        </>
      )}
    </Screen>
  );
}
