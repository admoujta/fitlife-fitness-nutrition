import { useLocale } from '../../i18n';
import { useFitTheme } from '../../context/ThemeContext';
import { Reveal } from '../../components/ui/motion';
import { Celebration } from '../../components/ui/Success';
import React, { useCallback, useRef, useState } from 'react';
import { View } from 'react-native';
import { getGoals, saveGoals } from '../../services/dashboardService';
import { getDailySummary } from '../../services/nutritionService';
import { getWorkoutSummary } from '../../services/workoutService';
import {
  getAnalytics,
  getWeightEntries,
  getTrackingTargets,
  saveTrackingTargets,
} from '../../services/trackingService';
import {
  Button,
  Card,
  Columns,
  ErrorState,
  Feedback,
  Icon,
  IconButton,
  Input,
  PageIntro,
  ProgressBar,
  Screen,
  SectionHeader,
  Skeleton,
  SuccessToast,
  T,
  row,
} from '../../components/ui';
import { goalRangeMessage, parseGoalFields } from './dashboardValues';
import { useMutation } from '../../hooks/useMutation';
import useDashboardLoad from './useDashboardLoad';

function GoalCounter({
  title,
  icon,
  value,
  setValue,
  step,
  min,
  max,
  unit,
  disabled,
  current,
  accent,
  optional = false,
  initial,
}) {
  const { t, number } = useLocale();
  const { theme } = useFitTheme();
  const [editing, edit] = useState(value === '');
  const weight = unit === 'kg';
  const target = Number(value.replace(',', '.'));
  const change = (increment) =>
    setValue(String(Number(Math.min(max, Math.max(min, (target || 0) + increment)).toFixed(2))));
  const reached =
    target > 0 && current != null && (weight ? Number(current) === target : Number(current) >= target);
  const progress = weight
    ? initial != null && Number(initial) !== target
      ? (current - initial) / (target - initial)
      : reached
        ? 1
        : 0
    : current / target;
  return (
    <Card style={{ gap: 14, flexGrow: 1 }}>
      <View style={[row, { gap: 10 }]}>
        <View style={{ padding: 10, borderRadius: 15, backgroundColor: theme[accent] + '1C' }}>
          <Icon name={icon} color={accent} />
        </View>
        <View style={{ flex: 1 }}>
          <T kind="label" color="muted">
            {title}
          </T>
          <T kind="metric">
            {value === '' || !Number.isFinite(target) ? '—' : number(target, 2)}{' '}
            <T kind="label" color="muted">
              {t(unit)}
            </T>
          </T>
        </View>
        <IconButton
          icon={editing ? 'chevron-up' : 'pencil-outline'}
          label={editing ? t('Réduire ') + title : t('Modifier ') + title}
          color="goals"
          onPress={() => edit(!editing)}
        />
      </View>
      {editing && (
        <>
          <View style={row}>
            <IconButton
              color="goals"
              icon="remove"
              label={t('Diminuer ') + title}
              onPress={() => change(-step)}
              disabled={disabled}
            />
            <Input
              accessibilityLabel={title}
              placeholder={optional ? t('Facultatif') : t(unit)}
              value={value}
              onChangeText={setValue}
              keyboardType={weight ? 'decimal-pad' : 'number-pad'}
              editable={!disabled}
              style={{ flex: 1 }}
            />
            <IconButton
              color="goals"
              icon="add"
              label={t('Augmenter ') + title}
              onPress={() => change(step)}
              disabled={disabled}
            />
          </View>
          <T color="muted" kind="small">
            {number(min)} {t('à')} {number(max)} {t(unit)}
            {optional ? t(' · Vide pour désactiver') : ''}
          </T>
        </>
      )}
      {target > 0 && current != null && (
        <>
          <ProgressBar value={progress} color={accent} />
          <View style={row}>
            <T kind="label" color="muted" style={{ flex: 1 }}>
              {number(current, weight ? 2 : 0)} / {number(target, 2)} {t(unit)}
            </T>
            <T kind="label" color={accent}>
              {reached
                ? t('✓ Atteint')
                : weight
                  ? number(Math.abs(current - target), 2) + t(' kg d’écart')
                  : number(100 * progress, 0) + ' %'}
            </T>
          </View>
        </>
      )}
      {unit === 'séances' && value === '0' && (
        <T color="muted" kind="small">
          {t('Objectif sportif désactivé.')}
        </T>
      )}
      {weight && current == null && (
        <T color="muted" kind="small">
          {t('Ajoute une mesure dans Progression.')}
        </T>
      )}
    </Card>
  );
}

function Badges({ earned }) {
  const { t } = useLocale();
  const { theme } = useFitTheme();
  const badges = [
    ['first_workout', t('Première séance'), 'barbell'],
    ['first_meal', t('Premier repas'), 'restaurant'],
    ['weekly_goal', t('Premier objectif sportif atteint'), 'trophy'],
    ['five_workouts', t('5 séances'), 'medal'],
    ['ten_workouts', t('10 séances'), 'ribbon'],
    ['active_week', t('Semaine active'), 'flash'],
  ];
  return (
    <Card>
      <SectionHeader
        title={t('Mes badges')}
        detail={t('Semaine active · trois jours d’entraînement sur les sept derniers jours')}
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 16 }}>
        {badges.map(([key, title, icon], i) => (
          <Reveal
            key={key}
            zoom={earned[key]}
            delay={i * 65}
            style={{ width: '33.33%', alignItems: 'center', gap: 6 }}
          >
            <View
              style={{
                padding: 12,
                borderRadius: 22,
                backgroundColor: earned[key] ? theme.goals + '22' : theme.surfaceAlt,
              }}
            >
              <Icon
                name={earned[key] ? icon : 'lock-closed-outline'}
                size={26}
                color={earned[key] ? 'goals' : 'muted'}
              />
            </View>
            <T kind="small" color={earned[key] ? 'text' : 'muted'} style={{ textAlign: 'center' }}>
              {title}
            </T>
          </Reveal>
        ))}
      </View>
    </Card>
  );
}

export default function GoalsScreen() {
  const { t, number } = useLocale();
  const [calories, setCalories] = useState('');
  const [workouts, setWorkouts] = useState('');
  const [water, setWater] = useState('');
  const [weight, setWeight] = useState('');
  const [weeklyBadge, setWeeklyBadge] = useState(false);
  const [saved, setSaved] = useState(null);
  const [message, setMessage] = useState('');
  const [targetMessage, setTargetMessage] = useState('');
  const { run, busy, error, setError } = useMutation();
  const tracking = useMutation();
  const signalRef = useRef(null);
  const pending = useRef(null);

  const load = useCallback(async (signal) => {
    signalRef.current = signal;
    await pending.current?.catch(() => {});
    const [goals, nutrition, fitness, targets, analytics, measures] = await Promise.allSettled([
      getGoals(signal),
      getDailySummary(undefined, signal),
      getWorkoutSummary(signal),
      getTrackingTargets(signal),
      getAnalytics(7, signal),
      getWeightEntries(signal),
    ]);
    if (!signal.aborted) {
      setWeeklyBadge(analytics.status === 'fulfilled' && analytics.value.milestones.weekly_goal);
      if (goals.status === 'fulfilled') {
        setSaved(goals.value);
        setCalories(goals.value ? String(goals.value.daily_calorie_target) : '');
        setWorkouts(goals.value ? String(goals.value.weekly_workout_target) : '');
      }
      if (targets.status === 'fulfilled') {
        setWater(
          targets.value.daily_water_target_ml == null ? '' : String(targets.value.daily_water_target_ml),
        );
        setWeight(targets.value.target_weight_kg == null ? '' : String(targets.value.target_weight_kg));
      }
      setMessage('');
      setTargetMessage('');
    }
    return { goals, nutrition, fitness, targets, analytics, measures };
  }, []);
  const { data, loading, error: loadError, refresh } = useDashboardLoad(load, { meals: true });

  function save() {
    const payload = parseGoalFields(calories, workouts);
    if (!payload) {
      setError(goalRangeMessage);
      return;
    }
    setMessage('');
    return run(async () => {
      const request = saveGoals(payload);
      pending.current = request;
      try {
        const result = await request;
        if (!signalRef.current?.aborted) {
          setSaved(result);
          setWeeklyBadge(false);
          setCalories(String(result.daily_calorie_target));
          setWorkouts(String(result.weekly_workout_target));
          setMessage('Objectifs enregistrés !');
        }
      } finally {
        pending.current = null;
      }
    });
  }

  function saveTargets() {
    const waterValue = water.trim() === '' ? null : Number(water);
    const weightValue = weight.trim() === '' ? null : Number(weight.replace(',', '.'));
    if (
      (weightValue !== null && !/^\d+([.,]\d{1,2})?$/.test(weight.trim())) ||
      (waterValue !== null && (!Number.isInteger(waterValue) || waterValue < 150 || waterValue > 10000)) ||
      (weightValue !== null && (!Number.isFinite(weightValue) || weightValue < 1 || weightValue > 500))
    ) {
      tracking.setError('Eau : 150 à 10 000 ml. Poids : 1 à 500 kg.');
      return;
    }
    setTargetMessage('');
    return tracking.run(async () => {
      const request = saveTrackingTargets({
        daily_water_target_ml: waterValue,
        target_weight_kg: weightValue === null ? null : String(weightValue),
      });
      pending.current = request;
      try {
        const result = await request;
        if (!signalRef.current?.aborted) {
          setWater(result.daily_water_target_ml == null ? '' : String(result.daily_water_target_ml));
          setWeight(result.target_weight_kg == null ? '' : String(result.target_weight_kg));
          setTargetMessage('Objectifs de suivi enregistrés.');
        }
      } finally {
        pending.current = null;
      }
    });
  }

  const disabled = loading || busy || tracking.busy || data?.goals.status !== 'fulfilled';
  const nutrition = data?.nutrition.status === 'fulfilled' ? data.nutrition.value : null;
  const fitness = data?.fitness.status === 'fulfilled' ? data.fitness.value : null;

  const analytics = data?.analytics.status === 'fulfilled' ? data.analytics.value : null;
  const measures = data?.measures.status === 'fulfilled' ? data.measures.value : [];
  const reached =
    saved?.weekly_workout_target > 0 && fitness?.completed_sessions >= saved.weekly_workout_target;
  return (
    <Screen refreshing={loading} onRefresh={refresh}>
      <PageIntro icon="flag" accent="goals" title={t('Mes objectifs')} />
      {loading ? (
        <>
          <Skeleton height={190} />
          <Skeleton height={190} />
        </>
      ) : loadError || data?.goals.status === 'rejected' ? (
        <ErrorState message={t('Impossible de charger tes objectifs.')} retry={refresh} />
      ) : (
        <>
          <Columns>
            <GoalCounter
              accent="energy"
              title={t('Calories par jour')}
              icon="flame-outline"
              value={calories}
              setValue={setCalories}
              step={100}
              min={500}
              max={10000}
              unit="kcal"
              disabled={disabled}
              current={nutrition?.totals?.calories}
            />
            <GoalCounter
              accent="fitness"
              title={t('Séances par semaine')}
              icon="barbell-outline"
              value={workouts}
              setValue={setWorkouts}
              step={1}
              min={0}
              max={21}
              unit="séances"
              disabled={disabled}
              current={fitness?.completed_sessions}
            />
          </Columns>
          <Button
            accent="goals"
            label={t('Valider mes objectifs')}
            icon="checkmark-outline"
            onPress={save}
            busy={busy}
            disabled={disabled}
          />
          <Feedback message={error} error />
          <SuccessToast message={message} clear={setMessage} />
          {message && reached ? <Celebration title={t('Objectif sportif atteint !')} /> : null}
          <T kind="small" color="muted">
            {saved
              ? t('Enregistré · {energy} kcal par jour · séances par semaine {sessions}', {
                  energy: number(saved.daily_calorie_target, 0),
                  sessions: number(saved.weekly_workout_target, 0),
                })
              : t('Aucun objectif enregistré.')}
          </T>
        </>
      )}
      {!loading && data && (
        <>
          <SectionHeader title={t('Suivi facultatif')} />
          {data.targets.status === 'rejected' ? (
            <ErrorState message={t('Objectifs de suivi indisponibles.')} retry={refresh} />
          ) : (
            <>
              <Columns>
                <GoalCounter
                  title={t('Eau par jour')}
                  accent="water"
                  icon="water"
                  value={water}
                  setValue={setWater}
                  step={250}
                  min={150}
                  max={10000}
                  unit="ml"
                  disabled={tracking.busy || busy}
                  current={analytics?.daily.at(-1)?.water_ml}
                  optional
                />
                <GoalCounter
                  title={t('Poids cible')}
                  accent="goals"
                  icon="scale"
                  value={weight}
                  setValue={setWeight}
                  step={0.5}
                  min={1}
                  max={500}
                  unit="kg"
                  disabled={tracking.busy || busy}
                  current={measures[0]?.weight_kg}
                  initial={measures.at(-1)?.weight_kg}
                  optional
                />
              </Columns>
              <Button
                label={t('Enregistrer le suivi')}
                secondary
                accent="goals"
                icon="checkmark-outline"
                onPress={saveTargets}
                busy={tracking.busy}
                disabled={busy}
              />
              <Feedback message={tracking.error} error />
              <SuccessToast message={targetMessage} clear={setTargetMessage} />
            </>
          )}
          {analytics && <Badges earned={{ ...analytics.milestones, weekly_goal: reached || weeklyBadge }} />}
        </>
      )}
    </Screen>
  );
}
