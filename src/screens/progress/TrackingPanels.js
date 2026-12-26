import { normalizeDigits } from '../../i18n/format';
import { useLocale } from '../../i18n';
import { useFitTheme } from '../../context/ThemeContext';
import { useTween } from '../../components/ui/motion';
import { fraction } from '../../components/charts/values';
import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import {
  getAnalytics,
  getTrackingTargets,
  getWaterEntries,
  saveWaterEntry,
  deleteWaterEntry,
  getWeightEntries,
  saveWeightEntry,
  deleteWeightEntry,
} from '../../services/trackingService';
import {
  Button,
  Card,
  ErrorState,
  EmptyState,
  Feedback,
  Icon,
  IconButton,
  Input,
  Metric,
  ProgressBar,
  SectionHeader,
  Sheet,
  Skeleton,
  T,
  row,
} from '../../components/ui';
import { DailyChart, WeightChart } from '../../components/charts';
import { shiftDay, todayUTC } from '../../constants/format';
import { isJournalDate } from '../nutrition/nutritionValues';
import { useMutation } from '../../hooks/useMutation';
import { useConfirm } from '../../components/ui/Confirm';
import useDashboardLoad from '../dashboard/useDashboardLoad';

function Glass({ value, target }) {
  const { theme } = useFitTheme();
  const level = useTween(fraction(value, target));
  return (
    <View
      style={{
        width: 54,
        height: 77,
        borderWidth: 2,
        borderRadius: 12,
        borderColor: theme.water,
        overflow: 'hidden',
        justifyContent: 'flex-end',
        backgroundColor: theme.water + '14',
      }}
    >
      <View style={{ height: level * 100 + '%', backgroundColor: theme.water + '99' }} />
      <View style={{ position: 'absolute', top: 21, left: 12 }}>
        <Icon size={26} name="water" color="text" />
      </View>
    </View>
  );
}

export function WaterPanel() {
  const { t, number, dayLabel, locale } = useLocale();
  const confirmAction = useConfirm();
  const [date, setDate] = useState(todayUTC);
  const [editing, setEditing] = useState(null);
  const [amount, setAmount] = useState('');
  const [visible, setVisible] = useState(false);
  const { run, busy, error, setError } = useMutation();
  const load = useCallback(
    async (signal) => {
      const [entries, targets, analytics] = await Promise.allSettled([
        getWaterEntries(date, signal),
        getTrackingTargets(signal),
        getAnalytics(7, signal),
      ]);
      return { entries, targets, analytics };
    },
    [date],
  );
  const { data, loading, error: loadError, refresh } = useDashboardLoad(load);
  const entries = data?.entries.status === 'fulfilled' ? data.entries.value : null;
  const target = data?.targets.status === 'fulfilled' ? data.targets.value.daily_water_target_ml : null;
  const consumed = entries?.reduce((sum, item) => sum + item.amount_ml, 0);

  function open(entry = null) {
    setEditing(entry);
    setAmount(entry ? String(entry.amount_ml) : '');
    setError('');
    setVisible(true);
  }

  function save(value, id) {
    const quantity = Number(value);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 5000) {
      setError('Saisis une quantité de 1 à 5 000 ml.');
      return;
    }
    run(async () => {
      await saveWaterEntry({ date, amount_ml: quantity }, id);
      setVisible(false);
      refresh();
    });
  }

  function remove(entry) {
    confirmAction(
      t('Supprimer cette prise ?'),
      t('La quantité sera retirée du journal.'),
      t('Supprimer'),
      () =>
        run(async () => {
          await deleteWaterEntry(entry.id);
          refresh();
        }),
      true,
    );
  }

  return (
    <>
      <Card>
        <View style={row}>
          <IconButton
            icon="chevron-back"
            label={t('Jour précédent')}
            onPress={() => setDate(shiftDay(date, -1))}
            disabled={busy}
          />
          <T kind="label" style={{ flex: 1, textAlign: 'center' }}>
            {dayLabel(date)}
          </T>
          <IconButton
            icon="chevron-forward"
            label={t('Jour suivant')}
            onPress={() => setDate(shiftDay(date, 1))}
            disabled={date >= todayUTC() || busy}
          />
        </View>
        {loading ? (
          <Skeleton />
        ) : loadError || entries == null ? (
          <ErrorState message={t('Journal d’hydratation indisponible.')} retry={refresh} />
        ) : (
          <>
            <View style={row}>
              <Glass value={consumed} target={target} />
              <Metric label={t('Eau enregistrée')} value={number(consumed, 0)} unit={t('ml')} />
              <Metric label={t('Objectif')} value={number(target, 0)} unit={t('ml')} />
            </View>
            {target > 0 ? (
              <>
                <ProgressBar value={consumed / target} color="water" />
                <T kind="small" color="muted">
                  {number(Math.max(0, target - consumed), 0)} {t('ml avant l’objectif')}
                </T>
              </>
            ) : (
              <T kind="small" color="muted">
                {t('Personnalise ton objectif dans l’onglet Objectifs.')}
              </T>
            )}
            <SectionHeader title={t('Ajouter de l’eau')} />
            <View style={row}>
              {[150, 250, 500].map((value) => (
                <Button
                  key={value}
                  label={'+' + number(value) + ' ' + t('ml')}
                  accent="water"
                  secondary
                  disabled={busy}
                  onPress={() => save(value)}
                  style={{ flex: 1, paddingHorizontal: 6 }}
                />
              ))}
            </View>
            <Button
              accent="water"
              label={t('Quantité personnalisée')}
              icon="add-outline"
              onPress={() => open()}
              disabled={busy}
            />
          </>
        )}
        {!visible && <Feedback message={error} error />}
      </Card>
      {data?.analytics.status === 'fulfilled' && (
        <Card>
          <SectionHeader title={t('Eau · 7 derniers jours')} detail={t('Volume quotidien en ml')} />
          <DailyChart days={data.analytics.value.daily} field="water_ml" color="water" />
        </Card>
      )}
      {entries && (
        <Card>
          <SectionHeader title={t('Prises enregistrées')} />
          {entries.length === 0 ? (
            <EmptyState
              icon="water-outline"
              title={t('Aucune prise')}
              message={t('Ajoute un verre d’eau pour commencer.')}
            />
          ) : (
            entries.map((entry) => (
              <View key={entry.id} style={row}>
                <Icon name="water-outline" color="water" />
                <View style={{ flex: 1 }}>
                  <T kind="section">
                    {number(entry.amount_ml)} {t('ml')}
                  </T>
                  <T kind="small" color="muted">
                    {new Date(entry.created_at).toLocaleTimeString(locale, {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </T>
                </View>
                <IconButton
                  icon="pencil-outline"
                  label={t('Modifier la prise')}
                  onPress={() => open(entry)}
                  disabled={busy}
                />
                <IconButton
                  icon="trash-outline"
                  label={t('Supprimer la prise')}
                  color="error"
                  onPress={() => remove(entry)}
                  disabled={busy}
                />
              </View>
            ))
          )}
        </Card>
      )}
      <Sheet
        title={editing ? t('Modifier la prise') : t('Ajouter de l’eau')}
        visible={visible}
        onClose={() => !busy && setVisible(false)}
      >
        <Input
          label={t('Quantité en ml')}
          value={amount}
          onChangeText={setAmount}
          keyboardType="number-pad"
          editable={!busy}
        />
        <Feedback message={error} error />
        <Button label={t('Enregistrer')} onPress={() => save(amount, editing?.id)} busy={busy} />
      </Sheet>
    </>
  );
}

export function WeightPanel() {
  const { t, number, dayLabel } = useLocale();
  const confirmAction = useConfirm();
  const [date, setDate] = useState(todayUTC);
  const [weight, setWeight] = useState('');
  const [editing, setEditing] = useState(null);
  const [visible, setVisible] = useState(false);
  const { run, busy, error, setError } = useMutation();
  const load = useCallback(async (signal) => {
    const [entries, targets] = await Promise.allSettled([
      getWeightEntries(signal),
      getTrackingTargets(signal),
    ]);
    return { entries, targets };
  }, []);
  const { data, loading, error: loadError, refresh } = useDashboardLoad(load);
  const entries = data?.entries.status === 'fulfilled' ? data.entries.value : null;
  const target = data?.targets.status === 'fulfilled' ? data.targets.value.target_weight_kg : null;
  const variation = entries?.length > 1 ? Number(entries[0].weight_kg) - Number(entries[1].weight_kg) : null;

  function open(entry = null) {
    setEditing(entry);
    setDate(entry?.date || todayUTC());
    setWeight(entry ? String(entry.weight_kg) : '');
    setError('');
    setVisible(true);
  }

  function save() {
    const normalized = weight.trim().replace(',', '.');
    if (
      !/^\d+(\.\d{1,2})?$/.test(normalized) ||
      Number(normalized) < 1 ||
      Number(normalized) > 500 ||
      !isJournalDate(date) ||
      date > todayUTC() ||
      date < shiftDay(todayUTC(), -89)
    ) {
      setError(
        'Choisis une date dans les 90 derniers jours et un poids de 1 à 500 kg (deux décimales maximum).',
      );
      return;
    }
    if (entries?.some((item) => item.date === date && item.id !== editing?.id)) {
      setError('Une mesure existe déjà à cette date. Tu peux la modifier depuis l’historique.');
      return;
    }
    run(async () => {
      await saveWeightEntry({ date, weight_kg: normalized }, editing?.id);
      setVisible(false);
      refresh();
    });
  }

  function remove(entry) {
    confirmAction(
      t('Supprimer la mesure ?'),
      t('Elle sera retirée de ton historique.'),
      t('Supprimer'),
      () =>
        run(async () => {
          await deleteWeightEntry(entry.id);
          refresh();
        }),
      true,
    );
  }

  return (
    <>
      {loading ? (
        <Skeleton height={180} />
      ) : loadError || entries == null ? (
        <ErrorState message={t('Historique du poids indisponible.')} retry={refresh} />
      ) : (
        <Card>
          <SectionHeader title={t('Évolution du poids')} detail={t('90 derniers jours')} />
          <View style={row}>
            <Metric label={t('Dernière mesure')} value={number(entries[0]?.weight_kg, 2)} unit={t('kg')} />
            <Metric
              label={t('Variation')}
              value={variation == null ? null : `${variation > 0 ? '+' : ''}${number(variation, 2)}`}
              unit={t('kg')}
            />
            <Metric label={t('Objectif')} value={number(target, 2)} unit={t('kg')} />
          </View>
          <WeightChart entries={entries} />
          <Button
            label={t('Enregistrer une mesure')}
            icon="add-outline"
            onPress={() => open()}
            disabled={busy}
          />
        </Card>
      )}
      {!visible && <Feedback message={error} error />}
      {entries && (
        <Card>
          <SectionHeader title={t('Historique des mesures')} />
          {!entries.length ? (
            <EmptyState
              icon="scale-outline"
              title={t('Aucune mesure')}
              message={t('Les mesures que tu enregistres apparaîtront ici.')}
            />
          ) : (
            entries.map((entry) => (
              <View key={entry.id} style={row}>
                <View style={{ flex: 1 }}>
                  <T kind="section">
                    {number(entry.weight_kg, 2)} {t('kg')}
                  </T>
                  <T color="muted" kind="small">
                    {dayLabel(entry.date)}
                  </T>
                </View>
                <IconButton
                  icon="pencil-outline"
                  label={t('Modifier la mesure')}
                  disabled={busy}
                  onPress={() => open(entry)}
                />
                <IconButton
                  icon="trash-outline"
                  label={t('Supprimer la mesure')}
                  color="error"
                  disabled={busy}
                  onPress={() => remove(entry)}
                />
              </View>
            ))
          )}
        </Card>
      )}
      <Sheet
        title={editing ? t('Modifier la mesure') : t('Enregistrer le poids')}
        visible={visible}
        onClose={() => !busy && setVisible(false)}
      >
        <Input
          label={t('Date (AAAA-MM-JJ)')}
          value={date}
          onChangeText={(value) => setDate(normalizeDigits(value))}
          editable={!busy}
        />
        <Input
          label={t('Poids (kg)')}
          value={weight}
          onChangeText={setWeight}
          keyboardType="decimal-pad"
          editable={!busy}
        />
        <Feedback message={error} error />
        <Button label={t('Enregistrer')} onPress={save} busy={busy} />
      </Sheet>
    </>
  );
}
