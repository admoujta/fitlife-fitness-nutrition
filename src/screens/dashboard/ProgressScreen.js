import { useLocale } from '../../i18n';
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
import { WaterPanel, WeightPanel } from '../progress/TrackingPanels';
import useDashboardLoad from './useDashboardLoad';

function AnalyticsPanel({ period }) {
  const { t, number, durationLabel } = useLocale();
  const [metric, setMetric] = useState('water_ml');
  function compare(current, previous, unit, singular = unit) {
    if (current == null || previous == null) return t('Comparaison indisponible');
    const diff = current - previous;
    return t('{delta} {unit} par rapport à la période précédente', {
      delta: (diff > 0 ? '+' : '') + number(diff, 1),
      unit: Math.abs(diff) === 1 ? singular : unit,
    });
  }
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
  const { data, loading, error, refresh } = useDashboardLoad(load, { meals: true });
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
    return <ErrorState message={t('Impossible de récupérer les statistiques.')} retry={refresh} />;
  const { totals, previous, daily } = analytics;
  const current = daily.at(-1)?.calories;
  const measures = [
    ['water_ml', 'average_water_ml', 'Eau par jour', 'ml'],
    ['sleep_minutes', 'average_sleep_minutes', 'Sommeil', 'min'],
    ['weight_kg', 'average_weight_kg', 'Poids moyen', 'kg'],
  ];
  const [, average, label, unit] = measures.find(([key]) => key === metric);
  return (
    <>
      <Columns>
        <Card tone="primarySoft">
          <View style={row}>
            <Metric label={t('Calories moyennes')} value={totals.average_calories} unit={t('kcal/j')} />
            <Metric
              label={t('Jours renseignés')}
              value={totals.recorded_days}
              unit={'/ ' + number(period)}
            />
          </View>
          <T kind="small" color="muted">
            {compare(totals.average_calories, previous.average_calories, t('kcal/j'))}
          </T>
        </Card>
        <Card>
          <View style={row}>
            <Metric label={t('Séances terminées')} value={totals.completed_sessions} />
            <Metric label={t('Durée totale')} value={durationLabel(totals.total_duration_minutes)} />
          </View>
          <T kind="small" color="muted">
            {compare(totals.completed_sessions, previous.completed_sessions, t('séances'), t('séance'))}
          </T>
        </Card>
      </Columns>
      <Columns>
        <Card>
          <SectionHeader
            title={t('Évolution des calories')}
            detail={t('Journées UTC · moyenne calculée sur les jours renseignés')}
          />
          {totals.recorded_days ? <DailyChart days={daily} /> : <T color="muted">{t('Sans repas')}</T>}
          <T kind="label" color="muted">
            {number(totals.total_calories, 0)} {t('kcal enregistrées sur la période.')}
          </T>
        </Card>
        <Card>
          <SectionHeader title={t('Activité sportive')} detail={t('Séances terminées par jour')} />
          {totals.completed_sessions ? (
            <>
              <DailyChart days={daily} field="workouts" color="fitness" />
              <View style={row}>
                <Metric label={t('Séries')} value={totals.sets} />
                <Metric label={t('Répétitions')} value={totals.reps} />
              </View>
              <View style={row}>
                <Metric label={t('Volume')} value={number(totals.volume_kg, 2)} unit={t('kg')} />
                <Metric label={t('Temps cumulé')} value={number(totals.set_seconds)} unit={t('s')} />
              </View>
            </>
          ) : (
            <T color="muted">{t('Aucune performance enregistrée')}</T>
          )}
        </Card>
      </Columns>
      <Columns>
        <Card>
          <SectionHeader
            title={t('Jours actifs')}
            detail={t('Une nuance par type de suivi · repas, séance, eau')}
          />
          <ActivityHeatmap days={daily} />
        </Card>
        <Card>
          <SectionHeader
            title={t('Macronutriments')}
            detail={t('Grammes et part énergétique sur la période')}
          />
          <MacroChart totals={totals} />
        </Card>
      </Columns>
      <Card>
        <SectionHeader
          title={t('Moyennes des jours renseignés')}
          detail={totals.start + ' – ' + totals.end}
        />
        <Chips
          values={measures.map(([value, , name]) => ({ value, label: t(name) }))}
          value={metric}
          onChange={setMetric}
        />
        {totals[average] == null ? (
          <T color="muted">{t('Aucune saisie sur cette période.')}</T>
        ) : (
          <>
            <Metric label={t(label)} value={number(totals[average], 2)} unit={t(unit)} />
            <T kind="small" color="muted">
              {compare(totals[average], previous[average], t(unit))}
            </T>
            <DailyChart key={metric} days={daily} field={metric} color="water" />
          </>
        )}
      </Card>
      <Card>
        <SectionHeader title={t('Progression vers tes objectifs')} />
        {goal ? (
          <>
            <T kind="label">
              {t('Calories aujourd’hui ·')} {number(current, 0)} / {number(goal.daily_calorie_target, 0)}{' '}
              {t('kcal')}
            </T>
            {current != null && <ProgressBar value={current / goal.daily_calorie_target} />}
            <T kind="label">
              {t('Séances de la semaine ·')} {number(weekly?.completed_sessions, 0)} /{' '}
              {goal.weekly_workout_target ? number(goal.weekly_workout_target, 0) : t('désactivé')}
            </T>
            {goal.weekly_workout_target > 0 && weekly && (
              <ProgressBar value={weekly.completed_sessions / goal.weekly_workout_target} />
            )}
          </>
        ) : (
          <T color="muted">{t('Aucun objectif disponible. Définis-le dans l’onglet Objectifs.')}</T>
        )}
        <T kind="small" color="muted">
          {t('Les objectifs sportifs sont comparés à la semaine ISO courante.')}
        </T>
      </Card>
      {data.goals.status === 'rejected' || data.weekly.status === 'rejected' ? (
        <ErrorState message={t('Certaines données d’objectifs sont indisponibles.')} retry={refresh} />
      ) : null}
    </>
  );
}

export default function ProgressScreen() {
  const { t, number } = useLocale();
  const params = useLocalSearchParams();
  const section = params.section || 'analytics';
  const [period, setPeriod] = useState(7);
  return (
    <Screen compact={section !== 'analytics'}>
      <PageIntro icon="analytics" accent="water" title={t('Ma progression')} />
      <Chips
        values={[
          { value: 'analytics', label: t('Statistiques') },
          { value: 'water', label: t('Hydratation') },
          { value: 'weight', label: t('Poids') },
        ]}
        value={section}
        onChange={(value) => router.setParams({ section: value })}
      />
      {section === 'analytics' ? (
        <>
          <Chips
            values={[7, 30, 90].map((value) => ({ value, label: t('{n} jours', { n: number(value) }) }))}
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
