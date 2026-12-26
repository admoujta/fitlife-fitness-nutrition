import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Button, Card, Input, Sheet, T, Feedback } from '../../components/ui';
import { useConfirm } from '../../components/ui/Confirm';
import { useLocale } from '../../i18n';
import { normalizeDigits } from '../../i18n/format';
import { shiftDay, todayUTC } from '../../constants/format';
import { removeProgram, scheduleProgram, startPlanned } from '../../services/intelligenceService';

export function Schedule({ message, space }) {
  const { t } = useLocale();
  const [dates, edit] = useState(null);
  if (space.data.programs.some((p) => p.message === message.id)) {
    return (
      <T kind="label" color="fitness">
        {t('Programme planifié')}
      </T>
    );
  }
  return (
    <>
      <Button
        secondary
        icon="calendar-outline"
        disabled={space.busy}
        label={t('Planifier ces séances')}
        onPress={() => edit(message.sessions.map((_, i) => shiftDay(todayUTC(), i * 2)))}
      />
      <Sheet visible={!!dates} onClose={() => edit(null)} title={t('Planifier ces séances')}>
        <T color="muted">{t('Dates UTC croissantes sur les 365 prochains jours · AAAA-MM-JJ')}</T>
        {dates?.map((date, i) => (
          <Input
            key={i}
            label={message.sessions[i].split('\n')[0]}
            value={date}
            maxLength={10}
            editable={!space.busy}
            onChangeText={(text) =>
              edit(dates.map((v, index) => (index === i ? normalizeDigits(text) : v)))
            }
          />
        ))}
        <Feedback error message={space.issue} />
        <Button
          busy={space.busy}
          label={t('Confirmer et enregistrer')}
          onPress={() =>
            space.run(async () => {
              await scheduleProgram(message.id, dates);
              edit(null);
              space.refresh();
            })
          }
        />
      </Sheet>
    </>
  );
}

export function ProgramList({ space }) {
  const { t, dayLabel } = useLocale();
  const [visible, show] = useState(false);
  const confirm = useConfirm();
  function launch(item) {
    show(false);
    const go = () =>
      space.run(async () => {
        const session = item.workout
          ? { id: item.workout, status: item.status }
          : await startPlanned(item.id);
        router.push({
          pathname: session.status === 'completed' ? '/fitness/detail' : '/fitness/seance',
          params: { sessionId: session.id },
        });
      });
    if (item.workout) go();
    else confirm(t('Démarrer la séance ?'), item.instructions, t('Démarrer'), go);
  }
  return (
    <>
      <Button icon="calendar" secondary label={t('Mes programmes')} onPress={() => show(true)} />
      <Sheet visible={visible} title={t('Mes programmes')} onClose={() => show(false)}>
        {space.data.programs.map((plan) => (
          <Card key={plan.id}>
            {plan.sessions.map((item) => (
              <View key={item.id} style={{ gap: 8 }}>
                <T kind="label" color="fitness">
                  {dayLabel(item.date)} · {item.date}
                </T>
                <T>{item.instructions}</T>
                <Button
                  secondary
                  label={t(item.workout ? 'Ouvrir la séance' : 'Démarrer')}
                  disabled={space.busy}
                  onPress={() => launch(item)}
                />
              </View>
            ))}
            <Button
              label={t('Supprimer le programme')}
              destructive
              onPress={() => {
                show(false);
                confirm(
                  t('Supprimer le programme'),
                  t('Les séances déjà démarrées seront conservées.'),
                  t('Supprimer'),
                  () =>
                    space.run(async () => {
                      await removeProgram(plan.id);
                      space.refresh();
                    }),
                  true,
                );
              }}
            />
          </Card>
        ))}
      </Sheet>
    </>
  );
}
