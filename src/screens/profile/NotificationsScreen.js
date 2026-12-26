import { useLocale } from '../../i18n';
import React, { useState } from 'react';
import { Linking, Switch, View } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useFitTheme } from '../../context/ThemeContext';
import {
  Button,
  Card,
  ErrorState,
  Icon,
  Input,
  Feedback,
  Sheet,
  Skeleton,
  T,
  row,
} from '../../components/ui';
import FeaturePage from '../../components/ui/FeaturePage';
import { Touch } from '../../components/ui/motion';
import { useMutation } from '../../hooks/useMutation';
import useDashboardLoad from '../dashboard/useDashboardLoad';
import { types, days, defaults } from '../../reminders/plan';
import { supported, syncReminders, testReminder } from '../../reminders/device';
import { getReminders, saveReminder } from '../../services/reminderService';

const denied = 'Notifications indisponibles. Autorise FitLife dans les réglages de ton appareil.';
export default function NotificationsScreen() {
  const { t, locale, rtl, number } = useLocale();
  const dayAbbr = (i) => (rtl ? t(days[i]).replace(/^ال/, '').slice(0, 3) : t(days[i]).slice(0, 3));
  const scheduleLabel = (weekdays) =>
    weekdays.length === 7 ? t('Tous les jours') : weekdays.map((day) => dayAbbr(day - 1)).join(' · ');
  const clock = new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: 'UTC',
  });
  const { user } = useAuth();
  const { theme } = useFitTheme();
  const { data, error, loading, refresh } = useDashboardLoad(getReminders);
  const [draft, edit] = useState(null);
  const [notice, show] = useState('');
  const [blocked, block] = useState(false);
  const { run, error: issue, busy, setError } = useMutation();
  const [hour, minute] = draft?.local_time.split(':') ?? [];
  const valid = draft && /^([01]\d|2[0-3]):[0-5]\d$/.test(draft.local_time) && draft.weekdays.length > 0;
  const enabled = data?.filter((item) => item.enabled).length ?? 0;
  function save() {
    run(async () => {
      const updated = await saveReminder(draft);
      edit(null);
      refresh();
      block(false);
      show('Préférences enregistrées.');
      if (supported) {
        try {
          const result = await syncReminders(user.id, updated, draft.enabled);
          block(!result && updated.some((item) => item.enabled));
        } catch {
          show('Préférences enregistrées. Vérifie la planification sur cet appareil.');
          block(true);
        }
      }
    });
  }
  function test() {
    run(async () => {
      const ok = await testReminder(user.id);
      block(!ok);
      show(ok ? 'Notification de test envoyée.' : '');
    }, 'Impossible de tester les notifications sur cet appareil.');
  }
  function toggle(day) {
    const current = draft.weekdays;
    edit({
      ...draft,
      weekdays: current.includes(day) ? current.filter((value) => value !== day) : [...current, day].sort(),
    });
  }
  return (
    <FeaturePage title={t('Notifications')} back="/profil">
      <Card gradient={theme.hero}>
        <View style={row}>
          <Icon name="notifications" color="primary" size={30} />
          <View style={{ flex: 1 }}>
            <T kind="section">
              {t('Rappels actifs · {n} sur {total}', {
                n: number(enabled),
                total: number(Object.keys(types).length),
              })}
            </T>
            <T kind="small" color="muted">
              {t('Heure locale ·')} {Intl.DateTimeFormat().resolvedOptions().timeZone}
            </T>
          </View>
        </View>
        <T color="muted">
          {supported
            ? t('Les rappels suivent le fuseau horaire de ton appareil.')
            : t(
                'Enregistre tes horaires ici. Ouvre FitLife sur ton téléphone pour recevoir et tester les rappels.',
              )}
        </T>
        {supported && (
          <Button
            label={t('Tester une notification')}
            icon="paper-plane-outline"
            busy={busy}
            onPress={test}
          />
        )}
        {blocked && (
          <>
            <Feedback error message={denied} />
            <Button
              secondary
              label={t('Ouvrir les réglages')}
              onPress={() => run(() => Linking.openSettings())}
            />
          </>
        )}
        <Feedback message={notice} />
        {!draft && <Feedback error message={issue} />}
      </Card>
      {loading ? (
        <Skeleton height={310} />
      ) : error ? (
        <ErrorState message={t('Rappels indisponibles.')} retry={refresh} />
      ) : (
        <Card>
          {Object.entries(types).map(([kind, [label, icon, color]]) => {
            const item = data.find((value) => value.kind === kind) ?? defaults(kind);
            return (
              <Touch
                key={kind}
                style={[row, { paddingVertical: 6 }]}
                accessibilityLabel={t(label)}
                accessibilityHint={t('Modifier le rappel')}
                disabled={busy}
                onPress={() => {
                  edit(item);
                  setError('');
                  show('');
                }}
              >
                <View style={{ padding: 10, borderRadius: 15, backgroundColor: theme[color] + '20' }}>
                  <Icon name={icon} color={color} />
                </View>
                <View style={{ flex: 1 }}>
                  <T kind="body">{t(label)}</T>
                  <T kind="small" color={item.enabled ? 'fitness' : 'muted'}>
                    {item.enabled ? scheduleLabel(item.weekdays) : t('Désactivé')}
                  </T>
                </View>
                <T kind="label" color={item.enabled ? 'primary' : 'muted'}>
                  {clock.format(new Date('2000-01-01T' + item.local_time + ':00Z'))}
                </T>
                <Icon name="chevron-forward" size={16} color="muted" />
              </Touch>
            );
          })}
        </Card>
      )}
      {draft && (
        <Sheet
          visible
          title={t(types[draft.kind][0])}
          onClose={() => {
            if (!busy) edit(null);
          }}
        >
          <View style={[row, { justifyContent: 'space-between' }]}>
            <T>{t('Activer le rappel')}</T>
            <Switch
              accessibilityLabel={t('Activer le rappel')}
              value={draft.enabled}
              trackColor={{ true: theme.primary }}
              onValueChange={(enabled) => edit({ ...draft, enabled })}
            />
          </View>
          <View style={row}>
            <Input
              style={{ flex: 1 }}
              label={t('Heure')}
              keyboardType="number-pad"
              maxLength={2}
              value={hour}
              onChangeText={(value) =>
                edit({ ...draft, local_time: value.replace(/\D/g, '') + ':' + minute })
              }
            />
            <Input
              style={{ flex: 1 }}
              label={t('Minutes')}
              keyboardType="number-pad"
              maxLength={2}
              value={minute}
              onChangeText={(value) => edit({ ...draft, local_time: hour + ':' + value.replace(/\D/g, '') })}
            />
          </View>
          <T kind="label">{t('Jours de rappel')}</T>
          <View style={[row, { gap: 5, flexWrap: 'wrap' }]}>
            {days.map((label, i) => {
              const selected = draft.weekdays.includes(i + 1);
              return (
                <Touch
                  key={label}
                  accessibilityLabel={t(label)}
                  accessibilityState={{ selected }}
                  style={{
                    flexGrow: 1,
                    minWidth: 39,
                    height: 46,
                    borderRadius: 13,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: selected ? theme.primary : theme.surfaceAlt,
                  }}
                  onPress={() => toggle(i + 1)}
                >
                  <T kind="label" color={selected ? (theme.dark ? '#090B14' : '#FFFFFF') : 'muted'}>
                    {dayAbbr(i)}
                  </T>
                </Touch>
              );
            })}
          </View>
          {!valid && (
            <Feedback error message={t('Choisis au moins un jour et une heure entre 00 h 00 et 23 h 59.')} />
          )}
          <Feedback error message={issue} />
          <Button label={t('Enregistrer le rappel')} disabled={!valid} busy={busy} onPress={save} />
        </Sheet>
      )}
    </FeaturePage>
  );
}
