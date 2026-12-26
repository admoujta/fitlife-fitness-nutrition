import React, { useRef, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import {
  Button,
  Card,
  Chips,
  Feedback,
  IconButton,
  Input,
  PageIntro,
  Screen,
  Sheet,
  T,
  row,
} from '../../components/ui';
import { Touch } from '../../components/ui/motion';
import { useFitTheme } from '../../context/ThemeContext';
import { useLocale } from '../../i18n';
import { useConfirm } from '../../components/ui/Confirm';
import { ProgramList, Schedule } from './Programs';
import { DemoCoach } from './GeminiDemo';
import { askCoach, demoCoach, newThread, getMessages, forget } from '../../services/intelligenceService';
import { AIStatus, Consent, useSpace } from './Space';

const suggestions = [
  'Comment évoluent mes séances ?',
  'Comment récupérer après le sport ?',
  'Comment garder une habitude régulière ?',
];

export default function CoachScreen() {
  const { t, lang, locale, number } = useLocale();
  const { theme } = useFitTheme();
  const space = useSpace(false);
  const { busy, data, refresh, run, ready } = space;
  const confirm = useConfirm();
  const [active, setThread] = useState(null);
  const [messages, setMessages] = useState([]);
  const [more, setMore] = useState(false);
  const [text, write] = useState('');
  const [approvedProvider, approve] = useState(null);
  const consent = !!data?.configured && approvedProvider === data.provider;
  const allow = (value) => approve(value ? data?.provider : null);
  const [share, personalize] = useState(false);
  const [history, showHistory] = useState(false);
  const [planner, plan] = useState(false);
  const [days, setDays] = useState(3);
  const [preferences, prepare] = useState(null);
  const [gear, equip] = useState('Sans matériel');
  const scroll = useRef(null);

  function open(thread = null) {
    showHistory(false);
    run(async () => {
      const rows = thread ? await getMessages(thread.id) : [];
      setThread(thread);
      setMessages(rows);
      setMore(rows.length === 100);
      allow(false);
      personalize(false);
      prepare(null);
      write('');
    });
  }

  function send(prompt, approved) {
    if (!ready || busy) return;
    if (data.demo ? !approved || !data.prompts[prompt] : !consent || !text.trim()) return;
    run(async () => {
      const thread =
        active || (await newThread(t('Conversation du {date}', { date: new Date().toLocaleString(locale) })));
      setThread(thread);
      try {
        const rows = data.demo
          ? await demoCoach(thread.id, prompt, lang, approved)
          : await askCoach(
              thread.id,
              text.trim(),
              lang,
              share,
              consent,
              data.google_paid,
              preferences,
              data.local_inference,
            );
        setMessages(rows);
        setMore(rows.length === 100);
        prepare(null);
        write('');
        personalize(false);
        allow(false);
        requestAnimationFrame(() => scroll.current?.scrollToEnd({ animated: false }));
      } finally {
        refresh();
      }
    });
  }

  return (
    <Screen compact scrollRef={scroll} refreshing={space.loading} onRefresh={refresh}>
      <PageIntro
        title="FitLife AI"
        action={
          <View style={row}>
            <IconButton
              disabled={busy}
              icon="time-outline"
              label={t('Conversations')}
              onPress={() => showHistory(true)}
            />
            <IconButton
              disabled={busy || !active}
              icon="create-outline"
              label={t('Nouvelle conversation')}
              onPress={() => open()}
            />
          </View>
        }
      />
      {!!data?.programs?.length && <ProgramList space={space} />}
      {!active ? (
        <AIStatus space={space} />
      ) : (
        <>
          <T color="muted" kind="label">
            {active.title}
          </T>
          {more && (
            <Button
              label={t('Voir plus')}
              secondary
              busy={busy}
              onPress={() =>
                run(async () => {
                  const rows = await getMessages(active.id, messages[0].id);
                  setMessages([...rows, ...messages]);
                  setMore(rows.length === 100);
                })
              }
            />
          )}
          {messages.map((message) => {
            const mine = message.role === 'user';
            return (
              <View
                key={message.id}
                style={{
                  gap: 6,
                  alignSelf: mine ? 'flex-end' : 'flex-start',
                  maxWidth: '94%',
                  backgroundColor: mine ? theme.primarySoft : theme.surface,
                  borderRadius: 22,
                  padding: 16,
                }}
              >
                <T kind="eyebrow" color={mine ? 'primary' : 'water'}>
                  {mine ? t('Moi') : 'FitLife AI'}
                </T>
                <T selectable>{message.content}</T>
                {!!message.sessions?.length &&
                  ['openai', 'gemini_paid', 'ollama'].includes(message.recipient) &&
                  data && <Schedule message={message} space={space} />}
                {message === messages.at(-1) &&
                  ready &&
                  ((data?.google_paid && message.recipient === 'gemini_paid') ||
                    (data?.local_inference && message.recipient === 'ollama')) &&
                  message.suggestions?.map((item) => (
                    <Button
                      key={item}
                      secondary
                      label={item}
                      disabled={busy}
                      onPress={() => {
                        prepare(null);
                        write(item);
                        allow(false);
                      }}
                    />
                  ))}
              </View>
            );
          })}
          {!ready && <AIStatus space={space} />}
        </>
      )}
      {data?.demo ? (
        <DemoCoach key={lang + (active?.id ?? '')} space={space} send={send} />
      ) : (
        data && (
          <>
            {!messages.length && (
              <View style={{ gap: 8 }}>
                <Button
                  label={t('Construire mon programme')}
                  disabled={busy}
                  onPress={() => plan(true)}
                  icon="barbell"
                  secondary
                  accent="fitness"
                />
                {suggestions.map((s) => (
                  <Touch
                    key={s}
                    disabled={busy}
                    onPress={() => {
                      prepare(null);
                      write(t(s));
                      allow(false);
                    }}
                    style={{
                      paddingVertical: 10,
                      paddingHorizontal: 14,
                      borderRadius: 14,
                      borderWidth: 1,
                      borderColor: theme.border,
                    }}
                  >
                    <T kind="label">{t(s)}</T>
                  </Touch>
                ))}
              </View>
            )}
            <Card>
              <Input
                accessibilityLabel={t('Message')}
                multiline
                placeholder={t('Écris au coach…')}
                maxLength={1000}
                editable={!busy}
                value={text}
                onChangeText={(value) => {
                  write(value);
                  prepare(null);
                  if (data.google_paid || data.local_inference) allow(false);
                }}
              />
              {data.configured && (
                <>
                  <Consent
                    value={share}
                    disabled={busy}
                    change={(value) => {
                      personalize(value);
                      if (data.google_paid || data.local_inference) allow(false);
                    }}
                    label={t(
                      'Partager mon niveau, mes objectifs et mon activité sportive pour cette réponse',
                    )}
                  />
                  <Consent
                    value={consent}
                    disabled={busy}
                    change={allow}
                    label={
                      data.local_inference
                        ? t(
                            'J’autorise Ollama sur le serveur FitLife à traiter ce message et les six derniers messages autorisés.',
                          )
                        : data.google_paid
                          ? t(
                              'Je suis majeur et j’autorise Google Gemini à traiter ce message et les six derniers messages autorisés.',
                            )
                          : t(
                              'Autoriser OpenAI à traiter mes messages et les six derniers échanges de cette conversation',
                            )
                    }
                  />
                  <T kind="small" color="muted">
                    {data.local_inference
                      ? t(
                          'Calcul local sur le serveur FitLife. Historique enregistré dans FitLife. Aucun avis médical.',
                        )
                      : data.google_paid
                        ? t(
                            'Historique enregistré dans FitLife. Google peut conserver les demandes pour prévenir les abus. Évite les données sensibles. Aucun avis médical.',
                          )
                        : t(
                            'Historique enregistré dans FitLife. OpenAI peut conserver les données jusqu’à 30 jours, sauf exception. Évite les données sensibles. Aucun diagnostic médical.',
                          )}
                  </T>
                </>
              )}

              <Button
                busy={busy}
                disabled={!ready || !text.trim() || !consent}
                icon="send"
                label={t('Envoyer')}
                onPress={() => send()}
              />
            </Card>
          </>
        )
      )}
      <Feedback message={space.issue} error />
      <Button
        secondary
        label={t('Ouvrir mes séances')}
        icon="barbell-outline"
        onPress={() => router.navigate('/fitness')}
      />
      <Sheet
        visible={planner && !data?.demo}
        title={t('Construire mon programme')}
        onClose={() => plan(false)}
      >
        <T kind="label">{t('Séances par semaine')}</T>
        <Chips
          values={[1, 2, 3, 4].map((value) => ({ value, label: number(value) }))}
          value={days}
          onChange={setDays}
        />
        <Chips
          values={['Sans matériel', 'Haltères', 'Salle de sport'].map((value) => ({
            value,
            label: t(value),
          }))}
          value={gear}
          onChange={equip}
        />
        <Button
          label={t('Préparer la question')}
          onPress={() => {
            write(
              t('Propose un programme de {n} séances par semaine. Matériel choisi · {gear}.', {
                n: number(days),
                gear: t(gear),
              }),
            );
            prepare({
              days,
              equipment: { 'Sans matériel': 'bodyweight', Haltères: 'dumbbells', 'Salle de sport': 'gym' }[
                gear
              ],
            });
            allow(false);
            plan(false);
          }}
        />
      </Sheet>
      <Sheet visible={history} title={t('Conversations')} onClose={() => showHistory(false)}>
        {!data?.history.length && <T color="muted">{t('Aucune conversation enregistrée.')}</T>}
        {data?.history.map((thread) => (
          <View key={thread.id} style={row}>
            <Touch style={{ flex: 1 }} onPress={() => open(thread)}>
              <T kind="label">{thread.title}</T>
              <T kind="small" color="muted">
                {new Date(thread.updated_at).toLocaleDateString(locale)}
              </T>
            </Touch>
            <IconButton
              icon="trash-outline"
              label={t('Supprimer')}
              onPress={() => {
                showHistory(false);
                confirm(
                  t('Supprimer la conversation ?'),
                  thread.title,
                  t('Supprimer'),
                  () =>
                    run(async () => {
                      await forget(thread.id, false);
                      if (active?.id === thread.id) {
                        setThread(null);
                        setMessages([]);
                        allow(false);
                        personalize(false);
                        prepare(null);
                        write('');
                      }
                      refresh();
                    }),
                  true,
                );
              }}
            />
          </View>
        ))}
      </Sheet>
    </Screen>
  );
}
