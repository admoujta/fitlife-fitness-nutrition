import React, { useRef, useState } from 'react';
import { randomUUID } from 'expo-crypto';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Button, Chips, Feedback, IconButton, PageIntro, Sheet, T, row } from '../../components/ui';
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
  const { t, lang, locale, number, rtl } = useLocale();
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
  const { top, left, right } = useSafeAreaInsets();
  const scroll = useRef(null);
  const follow = useRef(true);
  const contentHeight = useRef(0);
  const previousOffset = useRef(0);
  const attempt = useRef(null);
  const [pending, setPending] = useState('');
  const [height, setHeight] = useState(44);

  function toBottom() {
    // The first pending message lives in the footer of an empty FlatList.
    // FlatList.scrollToEnd skips this case and estimates variable row heights.
    scroll.current?.scrollToOffset({ offset: contentHeight.current, animated: false });
  }

  function followLatest() {
    if (!pending && !messages.length) return;
    requestAnimationFrame(() => {
      if (follow.current) toBottom();
    });
  }

  function open(thread = null) {
    showHistory(false);
    run(async () => {
      const rows = thread ? await getMessages(thread.id) : [];
      attempt.current = null;
      follow.current = true;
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
    run(async (track) => {
      const content = data.demo ? data.prompts[prompt][lang] : text.trim();
      const signature = JSON.stringify([content, lang, data.provider, share, preferences]);
      if (attempt.current?.signature !== signature) attempt.current = { signature, id: randomUUID() };
      const { id } = attempt.current;
      follow.current = true;
      setPending(content);
      try {
        const thread =
          active ||
          (await newThread(t('Conversation du {date}', { date: new Date().toLocaleString(locale) }), id));
        setThread(thread);
        const rows = data.demo
          ? await demoCoach(thread.id, prompt, lang, approved, id)
          : await askCoach(
              thread.id,
              text.trim(),
              lang,
              share,
              consent,
              data.google_paid,
              preferences,
              data.local_inference,
              id,
              track,
            );
        // Keep pages loaded above the server's most recent 100 messages.
        setMessages((previous) => [...previous.filter((entry) => entry.id < rows[0]?.id), ...rows]);
        if (!messages.length) setMore(rows.length === 100);
        attempt.current = null;
        prepare(null);
        write('');
        personalize(false);
        allow(false);
      } catch (error) {
        if (error.code === 'job_failed') attempt.current = null;
        throw error;
      } finally {
        setPending('');
      }
    }, true);
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={top + 60}
      style={{
        flex: 1,
        minHeight: 0,
        width: '100%',
        maxWidth: 820,
        alignSelf: 'center',
        paddingLeft: left,
        paddingRight: right,
        backgroundColor: theme.background,
      }}
    >
      <FlatList
        ref={scroll}
        style={{ flex: 1, minHeight: 0 }}
        contentContainerStyle={{ padding: 14, gap: 12 }}
        data={messages}
        keyExtractor={(item) => String(item.id)}
        initialNumToRender={12}
        maxToRenderPerBatch={16}
        windowSize={7}
        maintainVisibleContentPosition={{ minIndexForVisible: 1 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        refreshing={space.loading}
        onRefresh={busy ? undefined : refresh}
        onScroll={({ nativeEvent: { contentOffset, layoutMeasurement, contentSize } }) => {
          const atEnd = contentSize.height - layoutMeasurement.height - contentOffset.y < 80;
          // Newly measured rows can increase the total while jumping to a long thread.
          if (atEnd || contentOffset.y < previousOffset.current) follow.current = atEnd;
          previousOffset.current = contentOffset.y;
        }}
        scrollEventThrottle={32}
        onContentSizeChange={(_, nextHeight) => {
          contentHeight.current = nextHeight;
          followLatest();
        }}
        onLayout={followLatest}
        ListHeaderComponent={
          <View style={{ gap: 12 }}>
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
            <Button
              secondary
              label={t('Ouvrir mes séances')}
              icon="barbell-outline"
              onPress={() => router.navigate('/fitness')}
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
                        follow.current = false;
                        const rows = await getMessages(active.id, messages[0].id);
                        setMessages([...rows, ...messages]);
                        setMore(rows.length === 100);
                      })
                    }
                  />
                )}

                {!ready && !space.loading && <AIStatus space={space} />}
              </>
            )}
          </View>
        }
        renderItem={({ item: message }) => {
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
                ['openai', 'gemini_paid', 'ollama', 'private_mac'].includes(message.recipient) &&
                data && <Schedule message={message} space={space} />}
              {message === messages.at(-1) &&
                ready &&
                !pending &&
                ((data?.private_mac && message.recipient === 'private_mac') ||
                  (data?.google_paid && message.recipient === 'gemini_paid') ||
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
        }}
        ListFooterComponent={
          <View style={{ gap: 12 }}>
            {!!pending && (
              <>
                <View
                  style={{
                    padding: 14,
                    borderRadius: 20,
                    backgroundColor: theme.primarySoft,
                    alignSelf: 'flex-end',
                    maxWidth: '94%',
                  }}
                >
                  <T kind="eyebrow" color="primary">
                    {t('Moi')}
                  </T>
                  <T selectable>{pending}</T>
                </View>
                <View style={row} accessibilityLiveRegion="polite">
                  <ActivityIndicator color={theme.primary} />
                  <T color="muted">{space.stage || t('Réponse en cours…')}</T>
                </View>
              </>
            )}
            {data?.demo ? (
              <DemoCoach key={lang + (active?.id ?? '')} space={space} send={send} />
            ) : (
              data && (
                <>
                  {!messages.length && !pending && (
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
                </>
              )
            )}
            {data?.configured && !data.demo && !pending && (
              <View style={{ gap: 8 }}>
                <Consent
                  value={share}
                  disabled={busy}
                  change={(value) => {
                    personalize(value);
                    if (data.private_mac || data.google_paid || data.local_inference) allow(false);
                  }}
                  label={t('Partager mon niveau, mes objectifs et mon activité sportive pour cette réponse')}
                />
                <Consent
                  value={consent}
                  disabled={busy}
                  change={allow}
                  label={
                    data.private_mac
                      ? t(
                          'J’autorise le Mac privé de FitLife à traiter ce message et jusqu’à six messages précédents autorisés.',
                        )
                      : data.local_inference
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
                {(!messages.length || !!text) && (
                  <T kind="small" color="muted">
                    {data.private_mac
                      ? t(
                          'FitLife et le Mac de l’opérateur traitent la demande. Historique enregistré. Aucun avis médical.',
                        )
                      : data.local_inference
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
                )}
              </View>
            )}
            <Feedback message={space.issue} error />
          </View>
        }
      />
      {data && !data.demo && (
        <View
          style={{
            gap: 4,
            backgroundColor: theme.surface,
            borderTopWidth: 1,
            borderTopColor: theme.border,
            padding: 10,
          }}
        >
          {!!active && ready && (
            <T kind="small" color="muted">
              {t(data.remaining === 1 ? '{n} demande restante' : '{n} demandes restantes', {
                n: number(data.remaining),
              })}
            </T>
          )}
          <View style={[row, { gap: 8, alignItems: 'flex-end' }]}>
            <TextInput
              accessibilityLabel={t('Message')}
              multiline
              placeholder={t('Écris au coach…')}
              placeholderTextColor={theme.muted}
              maxLength={1000}
              editable={!busy}
              value={pending ? '' : text}
              onContentSizeChange={({ nativeEvent }) =>
                setHeight(Math.min(104, Math.max(44, Math.ceil(nativeEvent.contentSize.height))))
              }
              style={{
                flex: 1,
                minWidth: 0,
                height: text && !pending ? height : 44,
                fontSize: 16,
                lineHeight: 22,
                paddingHorizontal: 14,
                paddingVertical: 10,
                borderRadius: 20,
                color: theme.text,
                backgroundColor: theme.background,
                textAlign: rtl ? 'right' : 'left',
              }}
              onFocus={() => {
                if (!messages.length) toBottom();
              }}
              onChangeText={(value) => {
                write(value);
                prepare(null);
                if (data.private_mac || data.google_paid || data.local_inference) allow(false);
              }}
            />
            <IconButton
              label={t('Envoyer')}
              icon="arrow-up"
              color={theme.dark ? '#10101A' : '#FFFFFF'}
              style={{ backgroundColor: theme.primary }}
              disabled={busy || !ready || !text.trim() || !consent}
              onPress={() => send()}
            />
          </View>
          {!!space.issue && consent && !!text.trim() && (
            <Button secondary label={t('Réessayer')} disabled={busy || !ready} onPress={() => send()} />
          )}
        </View>
      )}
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
              t(
                days === 1
                  ? 'Propose un programme d’une séance par semaine. Matériel choisi · {gear}.'
                  : 'Propose un programme de {n} séances par semaine. Matériel choisi · {gear}.',
                {
                  n: number(days),
                  gear: t(gear),
                },
              ),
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
                        attempt.current = null;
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
    </KeyboardAvoidingView>
  );
}
