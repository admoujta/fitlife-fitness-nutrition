import { useLocale } from '../../i18n';
import { router } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { useFitTheme } from '../../context/ThemeContext';
import { Reveal, Touch } from '../../components/ui/motion';
import React from 'react';
import { View, useWindowDimensions } from 'react-native';

import { getSleep } from '../../services/recoveryService';
import { localDay } from '../recovery/sleep';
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
import { shiftDay, todayUTC } from '../../constants/format';
import { uiError } from '../../hooks/useMutation';
import useDashboardLoad from './useDashboardLoad';

async function loadHome(signal) {
  const [nutrition, goals, workouts, analytics, targets, sleep] = await Promise.allSettled([
    getDailySummary(undefined, signal),
    getGoals(signal),
    getWorkoutSummary(signal),
    getAnalytics(7, signal),
    getTrackingTargets(signal),
    getSleep(7, localDay(), signal),
  ]);
  return { nutrition, goals, workouts, analytics, targets, sleep };
}

const valueOf = (result) => (result?.status === 'fulfilled' ? result.value : null);
const failed = (result) => result?.status === 'rejected';

export default function HomeScreen() {
  const { t, dayLabel, durationLabel, number } = useLocale();
  const { user } = useAuth();
  const { data, loading, error, refresh } = useDashboardLoad(loadHome, { meals: true });
  const nutrition = valueOf(data?.nutrition);
  const goal = valueOf(data?.goals);
  const fitness = valueOf(data?.workouts);
  const analytics = valueOf(data?.analytics);
  const targets = valueOf(data?.targets);
  const consumed = nutrition?.totals?.calories;
  const target = goal?.daily_calorie_target;
  const [selected, select] = React.useState(0);
  const sleep = valueOf(data?.sleep);
  const workoutTarget = goal?.weekly_workout_target;
  const water = analytics?.daily.at(-1)?.water_ml;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? t('Bonjour') : hour < 18 ? t('Bon après-midi') : t('Bonsoir');
  const errors = data ? Object.values(data).filter(failed) : [];
  const allFailed = data && errors.length === Object.values(data).length;

  const { theme } = useFitTheme();
  const { width } = useWindowDimensions();
  const rings = [
    { color: 'goals', label: t('Calories · jour'), value: consumed, target, unit: 'kcal' },
    {
      color: 'fitness',
      label: t('Séances · sem.'),
      value: fitness?.completed_sessions,
      target: workoutTarget,
      unit: '',
    },
    {
      color: 'water',
      label: t('Eau · jour'),
      value: water,
      target: targets?.daily_water_target_ml,
      unit: 'ml',
    },
  ];
  const focus = rings[selected];
  const ratio = focus.target && focus.value != null ? focus.value / focus.target : null;
  const remaining = workoutTarget > 0 && fitness ? workoutTarget - fitness.completed_sessions : null;
  const size =
    width < 350 ? 130 : width < 380 || (width >= 760 && width < 850) ? 158 : width >= 940 ? 212 : 176;
  const actions = [
    [
      t('Repas'),
      t('Ajouter un repas'),
      'restaurant',
      'energy',
      () => router.navigate({ pathname: '/nutrition', params: { addRequest: Date.now() } }),
    ],
    [
      t('Séance'),
      t('Démarrer une séance'),
      'barbell',
      'fitness',
      () => router.navigate('/fitness/seance', { withAnchor: true }),
    ],
    [
      t('Eau'),
      t('Ajouter de l’eau'),
      'water',
      'water',
      () => router.navigate({ pathname: '/progression', params: { section: 'water' } }),
    ],
    [t('Objectifs'), t('Modifier mes objectifs'), 'flag', 'goals', () => router.navigate('/objectifs')],
  ];
  return (
    <Screen refreshing={loading} onRefresh={refresh}>
      <View style={{ gap: 2 }}>
        <View style={[row, { gap: 7 }]}>
          <View
            style={{
              width: 7,
              height: 7,
              borderRadius: 5,
              backgroundColor: theme.fitness,
              boxShadow: '0 0 9px ' + theme.fitness + '77',
            }}
          />
          <T kind="eyebrow" color="muted">
            {dayLabel(todayUTC())}
          </T>
        </View>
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
        <ErrorState message={t(uiError(error || errors[0]?.reason))} retry={refresh} />
      ) : (
        <>
          <Columns>
            <Card
              gradient={theme.dark ? ['#222532', '#171C2F', '#241C41'] : theme.hero}
              style={{ padding: width < 380 ? 12 : 16, justifyContent: 'space-between', flexGrow: 1 }}
            >
              <View style={row}>
                <Icon name="pulse" color="fitness" />
                <T kind="section" style={{ flex: 1 }}>
                  {t('Performance')}
                </T>
                <T kind="label" color="primary">
                  {t('Aujourd’hui')}
                </T>
              </View>
              <View style={[row, { gap: width < 380 ? 10 : 16, justifyContent: 'space-evenly' }]}>
                <Touch
                  accessibilityLabel={t('Anneau suivant') + ' · ' + focus.label}
                  onPress={() => select((selected + 1) % rings.length)}
                >
                  <CircularProgress size={size} rings={rings}>
                    <Counter value={focus.value} style={{ fontSize: size < 170 ? 20 : 25 }} />
                    <T kind="small" color="muted">
                      {t(focus.unit || 'Séances')}
                    </T>
                    <T kind="label" color={focus.color}>
                      {ratio == null ? '—' : number(ratio * 100, 0) + ' %'}
                    </T>
                  </CircularProgress>
                </Touch>
                <View style={{ flex: 1, gap: 8 }}>
                  {rings.map((item, i) => (
                    <Touch
                      key={item.color}
                      accessibilityState={{ selected: i === selected }}
                      onPress={() => select(i)}
                      style={{ gap: 2, minHeight: 44 }}
                    >
                      <View style={[row, { gap: 5 }]}>
                        <View
                          style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: theme[item.color] }}
                        />
                        <T
                          kind="small"
                          style={{ flexShrink: 1 }}
                          color={selected === i ? item.color : 'muted'}
                        >
                          {item.label}
                        </T>
                      </View>
                      <T kind="label" style={{ fontSize: width < 380 ? 13 : 15, lineHeight: 21 }}>
                        {number(item.value, 0)}
                        <T kind="small" color="muted">
                          {item.target > 0 ? ' / ' + number(item.target, 0) : ''} {t(item.unit)}
                        </T>
                      </T>
                    </Touch>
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
                    ? t('Voir mes objectifs')
                    : remaining == null
                      ? workoutTarget === 0
                        ? t('Objectif sportif désactivé')
                        : t('Personnalise tes objectifs')
                      : remaining <= 0
                        ? t('Objectif sportif de la semaine atteint !')
                        : remaining === 1
                          ? t('Encore une séance cette semaine !')
                          : t('Encore {n} séances cette semaine', { n: number(remaining, 0) })}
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
                      backgroundColor: theme.surface,
                      borderWidth: 1,
                      borderColor: theme[accent] + '33',
                    }}
                  >
                    <Icon name={icon} color={accent} size={23} />
                    <T kind="label" style={{ fontSize: 12, textAlign: 'center' }}>
                      {label}
                    </T>
                  </Touch>
                ))}
              </Reveal>
              <Card gradient={theme.hero} style={{ padding: 14 }}>
                <Touch accessibilityLabel={t('Sommeil')} style={row} onPress={() => router.push('/sommeil')}>
                  <View style={{ backgroundColor: theme.primarySoft, borderRadius: 16, padding: 12 }}>
                    <Icon name="moon" color="primary" />
                  </View>
                  <View style={{ flex: 1, gap: 4 }}>
                    <T kind="section">{t('Sommeil')}</T>
                    <T color="muted" kind="small">
                      {sleep?.nights
                        ? t('Moyenne · {n} nuits', { n: number(sleep.nights) })
                        : t('Noter ma nuit')}
                    </T>
                  </View>
                  {!!sleep?.nights && width >= 375 && (
                    <View style={[row, { gap: 3, height: 32, alignItems: 'flex-end' }]}>
                      {Array.from({ length: 7 }, (_, i) => {
                        const v = sleep.entries.find((n) => n.date === shiftDay(localDay(), i - 6));
                        return (
                          <View
                            key={i}
                            style={{
                              width: 4,
                              borderRadius: 3,
                              height: v ? Math.min(32, v.duration_minutes / 18) : 3,
                              backgroundColor: v ? (i === 6 ? theme.water : theme.primary) : theme.track,
                            }}
                          />
                        );
                      })}
                    </View>
                  )}
                  {!!sleep?.nights && (
                    <T kind="section" color="water">
                      {durationLabel(sleep.average_minutes)}
                    </T>
                  )}
                  <Icon name="chevron-forward" size={18} />
                </Touch>
              </Card>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                {[
                  [
                    target && consumed > target ? t('Dépassement') : t('Restantes'),
                    target == null || consumed == null ? null : Math.abs(target - consumed),
                    'kcal',
                    'flame',
                    'energy',
                  ],
                  [t('Protéines'), nutrition?.totals.protein, 'g', 'nutrition', 'primary'],
                  [
                    t('Temps · semaine'),
                    fitness?.total_duration_minutes == null
                      ? null
                      : durationLabel(fitness.total_duration_minutes),
                    '',
                    'timer',
                    'fitness',
                  ],
                  [t('Eau · jour'), water, 'ml', 'water', 'water'],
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
                          {t(unit)}
                        </T>
                      )}
                    </View>
                  </Card>
                ))}
              </View>
            </View>
          </Columns>
          {errors.length > 0 && (
            <ErrorState message={t('Certaines données sont indisponibles.')} retry={refresh} />
          )}
          <Columns>
            {analytics && (
              <Card delay={180}>
                <SectionHeader
                  title={t('Les 7 derniers jours')}
                  action={t('Détails')}
                  onPress={() =>
                    router.navigate({ pathname: '/progression', params: { section: 'analytics' } })
                  }
                />
                <View style={row}>
                  <T kind="label" color="energy">
                    {t('━ Calories')}
                  </T>
                  <T kind="label" color="fitness">
                    {t('● Jour de séance')}
                  </T>
                </View>
                <DailyChart days={analytics.daily} color="energy" weekly />
              </Card>
            )}
            <View style={{ gap: 14 }}>
              {nutrition && (
                <Card delay={220}>
                  <SectionHeader
                    title={t('Macronutriments')}
                    detail={t('Énergie issue des macros · aujourd’hui')}
                  />
                  <MacroChart totals={nutrition.totals} />
                </Card>
              )}
              {fitness && (
                <Card delay={245}>
                  <SectionHeader
                    title={t('Dernière séance')}
                    detail={fitness.last_session?.title || t('Aucune séance terminée cette semaine')}
                    action={t('Historique')}
                    onPress={() => router.navigate('/fitness')}
                  />
                </Card>
              )}
            </View>
          </Columns>
          <T kind="small" color="muted">
            {t('Journées en UTC · Semaine du lundi au dimanche')}
          </T>
        </>
      )}
    </Screen>
  );
}
