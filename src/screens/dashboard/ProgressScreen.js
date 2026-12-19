import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import { getAnalytics } from '../../services/trackingService';
import { getGoals } from '../../services/dashboardService';
import { getWorkoutSummary } from '../../services/workoutService';
import {
  Card,
  Chips,
  Columns,
  ErrorState,
  Metric,
  PageIntro,
  ProgressBar,
  Screen,
  SectionHeader,
  Skeleton,
  T,
  row,
} from '../../components/ui';
import { ActivityHeatmap, MacroChart, DailyChart } from '../../components/charts';
import { durationLabel, number } from '../../constants/format';
import { WaterPanel, WeightPanel } from '../progress/TrackingPanels';
import useDashboardLoad from './useDashboardLoad';

function compare(current, previous, unit) {
  if (current == null || previous == null) return 'Comparaison indisponible';
  const diff = current - previous;
  return `${diff > 0 ? '+' : ''}${number(diff, 1)} ${unit} vs période précédente`;
}

function AnalyticsPanel({ period }) {
  const load = useCallback(
    async (signal) => {
      const [analytics, goals, weekly] = await Promise.allSettled([
        getAnalytics(period, signal),
        getGoals(signal),
        getWorkoutSummary(signal),
      ]);
      return { analytics, goals, weekly };
    },
    [period],
  );
  const { data, loading, error, refresh } = useDashboardLoad(load);
  const analytics = data?.analytics.status === 'fulfilled' ? data.analytics.value : null;
  const goal = data?.goals.status === 'fulfilled' ? data.goals.value : null;
  const weekly = data?.weekly.status === 'fulfilled' ? data.weekly.value : null;
  if (loading)
    return (
      <>
        <Skeleton height={180} />
        <Skeleton height={230} />
      </>
    );
  if (error || !analytics)
    return <ErrorState message="Impossible de récupérer les statistiques." retry={refresh} />;
  const { totals, previous, daily } = analytics;
  const current = daily.at(-1)?.calories;
  return (
    <>
      <Columns>
        <Card tone="primarySoft">
          <View style={row}>
            <Metric label="Calories moyennes" value={totals.average_calories} unit="kcal/j" />
            <Metric label="Jours renseignés" value={totals.recorded_days} unit={`/ ${period}`} />
          </View>
          <T kind="small" color="muted">
            {compare(totals.average_calories, previous.average_calories, 'kcal/j')}
          </T>
        </Card>
        <Card>
          <View style={row}>
            <Metric label="Séances terminées" value={totals.completed_sessions} />
            <Metric label="Durée totale" value={durationLabel(totals.total_duration_minutes)} />
          </View>
          <T kind="small" color="muted">
            {compare(totals.completed_sessions, previous.completed_sessions, 'séances')}
          </T>
        </Card>
      </Columns>
      <Columns>
        <Card>
          <SectionHeader
            title="Évolution des calories"
            detail="Journées UTC · moyenne calculée sur les jours renseignés"
          />
          <DailyChart days={daily} />
          <T kind="label" color="muted">
            {number(totals.total_calories, 0)} kcal enregistrées sur la période.
          </T>
        </Card>
        <Card>
          <SectionHeader title="Activité sportive" detail="Séances terminées par jour" />
          <DailyChart days={daily} field="workouts" color="fitness" />
        </Card>
      </Columns>
      <Columns>
        <Card>
          <SectionHeader title="Jours actifs" detail="Une nuance par type de suivi · repas, séance, eau" />
          <ActivityHeatmap days={daily} />
        </Card>
        <Card>
          <SectionHeader title="Macronutriments" detail="Grammes et part énergétique sur la période" />
          <MacroChart totals={totals} />
        </Card>
      </Columns>
      <Card>
        <SectionHeader title="Progression vers tes objectifs" />
        {goal ? (
          <>
            <T kind="label">
              Calories aujourd’hui · {number(current, 0)} / {goal.daily_calorie_target} kcal
            </T>
            {current != null && <ProgressBar value={current / goal.daily_calorie_target} />}
            <T kind="label">
              Séances de la semaine · {weekly?.completed_sessions ?? '—'} /{' '}
              {goal.weekly_workout_target || 'désactivé'}
            </T>
            {goal.weekly_workout_target > 0 && weekly && (
              <ProgressBar value={weekly.completed_sessions / goal.weekly_workout_target} />
            )}
          </>
        ) : (
          <T color="muted">Aucun objectif disponible. Définis-le dans l’onglet Objectifs.</T>
        )}
        <T kind="small" color="muted">
          Les objectifs sportifs sont comparés à la semaine ISO courante.
        </T>
      </Card>
      {data.goals.status === 'rejected' || data.weekly.status === 'rejected' ? (
        <ErrorState message="Certaines données d’objectifs sont indisponibles." retry={refresh} />
      ) : null}
    </>
  );
}

export default function ProgressScreen() {
  const params = useLocalSearchParams();
  const section = params.section || 'analytics';
  const [period, setPeriod] = useState(7);
  return (
    <Screen compact={section !== 'analytics'}>
      <PageIntro title="Ma progression" />
      <Chips
        values={[
          { value: 'analytics', label: 'Statistiques' },
          { value: 'water', label: 'Hydratation' },
          { value: 'weight', label: 'Poids' },
        ]}
        value={section}
        onChange={(value) => router.setParams({ section: value })}
      />
      {section === 'analytics' ? (
        <>
          <Chips
            values={[7, 30, 90].map((value) => ({ value, label: `${value} jours` }))}
            value={period}
            onChange={setPeriod}
          />
          <AnalyticsPanel key={period} period={period} />
        </>
      ) : section === 'water' ? (
        <WaterPanel />
      ) : (
        <WeightPanel />
      )}
    </Screen>
  );
}
