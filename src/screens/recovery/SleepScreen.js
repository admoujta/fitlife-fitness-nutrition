import React, { useCallback, useState } from 'react';
import { View, Pressable } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Button,
  Card,
  Chips,
  ErrorState,
  Feedback,
  IconButton,
  Input,
  SectionHeader,
  Sheet,
  Skeleton,
  SuccessToast,
  T,
  row,
} from '../../components/ui';
import { Touch, useTween } from '../../components/ui/motion';
import FeaturePage from '../../components/ui/FeaturePage';
import { useConfirm } from '../../components/ui/Confirm';
import { shiftDay } from '../../constants/format';
import { useFitTheme } from '../../context/ThemeContext';
import { normalizeDigits } from '../../i18n/format';
import { useLocale } from '../../i18n';
import { useMutation, uiError } from '../../hooks/useMutation';
import { getSleep, removeSleep, saveSleep } from '../../services/recoveryService';
import useDashboardLoad from '../dashboard/useDashboardLoad';
import { localDay, sleepMinutes, sleepPayload } from './sleep';

function SleepChart({ data, days, end, open }) {
  const { t, number, locale, dayLabel, durationLabel } = useLocale();
  const { theme } = useFitTheme();
  const tween = useTween(1);
  const [choice, select] = useState(null);
  const selected = choice || data.entries[0].date;
  const entry = data.entries.find((item) => item.date === selected);
  const max = Math.max(...data.entries.map((item) => item.duration_minutes));
  const dates = Array.from({ length: days }, (_, i) => shiftDay(end, i + 1 - days));
  const byDay = new Map(data.entries.map((e) => [e.date, e]));
  const [width, resize] = useState(300);
  const short = (date) =>
    new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(
      new Date(date),
    );
  return (
    <>
      <View style={row}>
        <View style={{ flex: 1 }}>
          <T kind="small" color="muted">
            {dayLabel(selected)}
          </T>
          <T kind="title" color="water">
            {durationLabel(entry?.duration_minutes)}
          </T>
        </View>
        <IconButton
          icon={entry ? 'pencil' : 'add'}
          label={entry ? t('Modifier') : t('Ajouter')}
          onPress={() => open(entry || { date: selected })}
        />
      </View>
      <Pressable
        accessibilityRole="adjustable"
        accessibilityLabel={t('Durée déclarée')}
        accessibilityValue={{
          min: 1,
          max: days,
          now: dates.indexOf(selected) + 1,
          text: dayLabel(selected) + ' ' + durationLabel(entry?.duration_minutes),
        }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) =>
          select(
            dates[
              Math.max(
                0,
                Math.min(
                  days - 1,
                  dates.indexOf(selected) + (e.nativeEvent.actionName === 'increment' ? 1 : -1),
                ),
              )
            ],
          )
        }
        onLayout={(e) => resize(e.nativeEvent.layout.width)}
        onPress={(e) =>
          select(
            dates[
              Math.max(
                0,
                Math.min(
                  days - 1,
                  Math.floor(((e.nativeEvent.locationX ?? e.nativeEvent.offsetX ?? 0) * days) / width),
                ),
              )
            ],
          )
        }
        style={{
          height: 116,
          direction: 'ltr',
          flexDirection: 'row',
          alignItems: 'flex-end',
          gap: days === 7 ? 10 : days === 30 ? 3 : 1,
        }}
      >
        {dates.map((date) => {
          const minutes = byDay.get(date)?.duration_minutes;
          return (
            <View
              pointerEvents="none"
              key={date}
              style={{
                flex: 1,
                height: minutes ? Math.max(4, (116 * tween * minutes) / max) : 3,
                borderRadius: 8,
                overflow: 'hidden',
                backgroundColor: date === selected ? theme.water : theme.track,
              }}
            >
              {minutes && date !== selected ? (
                <LinearGradient colors={[theme.primary, theme.primary + '66']} style={{ flex: 1 }} />
              ) : null}
            </View>
          );
        })}
      </Pressable>
      <View style={[row, { direction: 'ltr', justifyContent: 'space-between' }]}>
        {[dates[0], dates.at(-1)].map((date) => (
          <T key={date} color="muted" kind="small">
            {short(date)}
          </T>
        ))}
      </View>
      <T color="muted" kind="small">
        {t('Qualité moyenne')} {number(data.average_quality)}/5 · {t('Réveils')} {number(data.awakenings)}
      </T>
    </>
  );
}

export default function SleepScreen() {
  const { t, number, dayLabel, durationLabel } = useLocale();
  const { theme } = useFitTheme();
  const [days, period] = useState(7);
  const [end, until] = useState(localDay);
  const [draft, edit] = useState(null);
  const [toast, notify] = useState('');
  const confirm = useConfirm();
  const action = useMutation();
  const load = useCallback((signal) => getSleep(days, end, signal), [days, end]);
  const { data, loading, error, refresh } = useDashboardLoad(load);
  const today = localDay();
  function open(entry) {
    action.setError('');
    edit({
      date: end,
      bedtime: '',
      wake_time: '',
      quality: null,
      notes: '',
      ...entry,
      awakenings: String(entry?.awakenings ?? 0),
    });
  }
  const field = (key) => ({
    value: draft?.[key],
    onChangeText: (value) =>
      edit((current) => ({
        ...current,
        [key]: ['date', 'bedtime', 'wake_time'].includes(key) ? normalizeDigits(value) : value,
      })),
  });
  const payload = draft && sleepPayload(draft);
  async function save() {
    if (!payload) return;
    const saved = await action.run(async () => {
      try {
        await saveSleep(draft.date, payload, !draft.duration_minutes);
      } catch (error) {
        if (error.status !== 412) throw error;
        edit(null);
        notify(t('Une nuit existe à cette date.'));
        return;
      }
      edit(null);
      notify(t('Nuit enregistrée'));
    });
    if (saved) {
      if (end !== draft.date) until(draft.date);
      else refresh();
    }
  }
  function erase(date) {
    confirm(
      t('Supprimer cette nuit ?'),
      dayLabel(date),
      t('Supprimer'),
      async () => {
        if (await action.run(() => removeSleep(date))) refresh();
      },
      true,
    );
  }
  return (
    <FeaturePage title={t('Sommeil')} back="/accueil" refreshing={loading} onRefresh={refresh}>
      <Card gradient={theme.hero}>
        <SectionHeader
          title={t('Récupération')}
          action={t('Rappel de coucher')}
          onPress={() => router.push('/notifications')}
        />
        <Chips
          value={days}
          onChange={period}
          values={[7, 30, 90].map((value) => ({ value, label: t('{n} jours', { n: number(value) }) }))}
        />
        <View style={row}>
          <IconButton
            icon="chevron-back"
            label={t('Période précédente')}
            onPress={() => until(shiftDay(end, -days))}
          />
          <T kind="label" style={{ flex: 1, textAlign: 'center' }}>
            {t('Jusqu’au {date}', { date: dayLabel(end) })}
          </T>
          <IconButton
            disabled={end >= today}
            icon="chevron-forward"
            label={t('Période suivante')}
            onPress={() => until([today, shiftDay(end, days)].sort()[0])}
          />
        </View>
        {loading ? (
          <Skeleton />
        ) : error ? (
          <ErrorState message={t(uiError(error))} retry={refresh} />
        ) : data?.nights ? (
          <>
            <T kind="eyebrow" color="primary">
              {t('Moyenne · {n} nuits', { n: number(data.nights) })}
            </T>
            <T kind="display">{durationLabel(data.average_minutes)}</T>
            <SleepChart key={end + days} data={data} days={days} end={end} open={open} />
          </>
        ) : (
          <T color="muted">{t('Aucune nuit saisie sur cette période.')}</T>
        )}
        <Button
          label={t('Noter ma nuit')}
          icon="moon"
          onPress={() => open(data?.entries.find((e) => e.date === end))}
        />
      </Card>
      <SuccessToast message={toast} clear={notify} />
      {!draft && <Feedback message={action.error} error />}
      <T color="muted" kind="small">
        {t(
          'Durée entre les heures saisies, sans déduction des réveils. Seules les nuits notées comptent dans la moyenne.',
        )}
      </T>
      <Card>
        <T kind="section">{t('Pour ce soir')}</T>
        <T>{t('Prépare un moment calme avant le coucher et essaie de garder des horaires réguliers.')}</T>
      </Card>
      {data?.entries.map((e) => (
        <View key={e.date} style={[row, { backgroundColor: theme.surface, padding: 12, borderRadius: 16 }]}>
          <Touch
            accessibilityLabel={t('Modifier') + ' ' + dayLabel(e.date)}
            style={{ flex: 1, gap: 4 }}
            onPress={() => open(e)}
          >
            <T kind="label" color="primary">
              {dayLabel(e.date)}
            </T>
            <T kind="section">
              {durationLabel(e.duration_minutes)} · {number(e.quality)}/5
            </T>
            <T color="muted">
              {e.bedtime} – {e.wake_time} · {t('Réveils')} {number(e.awakenings)}
            </T>
            {!!e.notes && <T numberOfLines={3}>{e.notes}</T>}
          </Touch>
          <IconButton
            label={t('Supprimer')}
            icon="trash-outline"
            onPress={() => erase(e.date)}
            disabled={action.busy}
          />
        </View>
      ))}
      <Sheet visible={!!draft} title={t('Noter ma nuit')} onClose={() => !action.busy && edit(null)}>
        {draft && (
          <>
            <Input
              label={t('Date de réveil (AAAA-MM-JJ)')}
              {...field('date')}
              editable={!draft.duration_minutes}
              maxLength={10}
            />
            <View style={row}>
              <Input
                style={{ flex: 1 }}
                label={t('Coucher')}
                placeholder="23:00"
                {...field('bedtime')}
                maxLength={5}
              />
              <Input
                style={{ flex: 1 }}
                label={t('Réveil')}
                placeholder="07:00"
                {...field('wake_time')}
                maxLength={5}
              />
            </View>
            <T kind="section" color="primary">
              {t('Durée déclarée')} · {durationLabel(sleepMinutes(draft.bedtime, draft.wake_time))}
            </T>
            <T kind="label">{t('Qualité · de très mauvaise à excellente')}</T>
            <Chips
              value={draft.quality}
              onChange={(value) => edit({ ...draft, quality: value })}
              values={[1, 2, 3, 4, 5].map((value) => ({ value, label: number(value) }))}
            />
            <Input
              label={t('Réveils nocturnes')}
              keyboardType="number-pad"
              maxLength={3}
              {...field('awakenings')}
            />
            <Input label={t('Notes personnelles')} multiline maxLength={1000} {...field('notes')} />
            {!payload && (
              <T kind="small" color="muted">
                {t('Vérifie la date, les heures au format HH:MM, la qualité et les réveils.')}
              </T>
            )}
            <Feedback message={action.error} error />
            <Button label={t('Enregistrer')} disabled={!payload} busy={action.busy} onPress={save} />
          </>
        )}
      </Sheet>
    </FeaturePage>
  );
}
