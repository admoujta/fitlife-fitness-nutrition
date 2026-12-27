import React, { useState } from 'react';
import { Image, View } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { isJournalDate } from '../nutrition/nutritionValues';
import { todayUTC } from '../../constants/format';
import { router, useLocalSearchParams } from 'expo-router';
import {
  Button,
  Card,
  Chips,
  Feedback,
  IconButton,
  Input,
  SectionHeader,
  Sheet,
  T,
  row,
} from '../../components/ui';
import { useConfirm } from '../../components/ui/Confirm';
import FeaturePage from '../../components/ui/FeaturePage';
import { Touch } from '../../components/ui/motion';
import { useLocale } from '../../i18n';
import { analyze, logAnalysis, forget, previousAnalyses } from '../../services/intelligenceService';
import { searchFoods } from '../../services/nutritionService';
import { AIStatus, Consent, useSpace } from './Space';
import { DemoPhoto } from './GeminiDemo';
import { selectMeal } from './mealPicker';
import { nutrients, submission, validItem, quantity } from './photo';

const meals = { breakfast: 'Petit-déjeuner', lunch: 'Déjeuner', dinner: 'Dîner', snack: 'Collation' };
const labels = { calories: 'kcal', protein: 'Protéines', carbs: 'Glucides', fat: 'Lipides' };
const confidence = { low: 'Faible', medium: 'Moyenne', high: 'Élevée' };

function origin(item, t) {
  const source = item.source_reference || '';
  if (!item.food || source.startsWith('ai:')) return t('Estimation IA');
  if (source.startsWith('USDA')) return 'USDA';
  return source.startsWith('off:') ? 'Open Food Facts' : t('Saisie manuelle');
}

export default function VisionScreen() {
  const { t, lang, locale, number, foodLabel } = useLocale();
  const { date } = useLocalSearchParams();
  const day = typeof date === 'string' && isJournalDate(date) && date <= todayUTC() ? date : todayUTC();
  const space = useSpace(true);
  const { run, busy, warn, ready, refresh, data } = space;
  const confirm = useConfirm();
  const [photo, preview] = useState(null);
  const [approvedProvider, approve] = useState(null);
  const consent = !!data?.configured && approvedProvider === data.provider;
  const allow = (value) => approve(value ? data?.provider : null);
  const [current, review] = useState(null);
  const [meal, setMeal] = useState('lunch');
  const [index, replace] = useState(null);
  const [choices, results] = useState([]);
  const [query, search] = useState('');
  const [history, show] = useState(false);
  const [older, append] = useState([]);
  const [exhausted, end] = useState(false);
  const analyses = [...(data?.history || []), ...older];
  const logged = !!current?.confirmed_at;
  const items = current?.items || [];
  const ok = items.length > 0 && items.every(validItem);
  function change(i, fields) {
    review({ ...current, items: items.map((v, k) => (k === i ? { ...v, ...fields } : v)) });
  }
  function open(record) {
    review(record);
    preview(null);
    allow(false);
    show(false);
    warn('');
  }
  function pick(camera) {
    run(async () => {
      try {
        const image = await selectMeal(camera);
        if (image) {
          open(null);
          preview({ image, id: randomUUID() });
        }
      } catch (e) {
        warn(
          t(
            e.message === 'permission'
              ? 'Caméra non autorisée. Utilise la galerie ou vérifie tes réglages.'
              : 'Photo illisible ou trop grande. Choisis un JPEG ou PNG de moins de 20 Mo.',
          ),
        );
      }
    });
  }
  function send() {
    if (!consent || !ready || !photo) return;
    run(async (track) => {
      try {
        open(
          await analyze(photo.image, lang, consent, data.google_paid, data.local_inference, photo.id, track),
        );
      } catch (error) {
        if (error.code === 'job_failed') preview({ ...photo, id: randomUUID() });
        throw error;
      }
    }, true);
  }
  function choose(food) {
    const updated = {
      food: food.id,
      grams: items[index].grams,
      name: foodLabel(food),
      source_reference: food.source_reference,
    };
    for (const key of nutrients) updated[key] = food[key + '_per_100g'];
    review({ ...current, items: items.map((v, k) => (k === index ? updated : v)) });
    replace(null);
  }
  function add() {
    if (!ok || logged) return;
    confirm(t('Ajouter au journal ?'), t('Date du repas · {date} UTC', { date: day }), t('Confirmer'), () =>
      run(async () => {
        try {
          open(await logAnalysis(current.id, meal, items.map(submission), day));
        } catch (error) {
          // A dropped confirmation response can leave the local preview editable.
          if (error.status !== 409 || error.data?.code !== 'already_confirmed') throw error;
          const history = await previousAnalyses(current.id + 1);
          const saved = history.find((entry) => entry.id === current.id);
          if (!saved?.confirmed_at) throw error;
          open(saved);
        }
        refresh();
      }),
    );
  }

  return (
    <FeaturePage title="Nutrition Vision" back="/nutrition">
      <SectionHeader
        title={t('Photo du repas')}
        action={busy ? undefined : t('Historique')}
        onPress={() => {
          append([]);
          end(false);
          show(true);
        }}
      />
      {current && data?.configured && !space.loading && !space.error && (
        <T kind="small" color="muted">
          {t(data.remaining === 1 ? '{n} demande restante' : '{n} demandes restantes', {
            n: number(data.remaining),
          })}
        </T>
      )}
      {current && !!space.error && <AIStatus space={space} photos />}
      {!current && <AIStatus space={space} photos />}
      {!current && data?.demo && <DemoPhoto key={lang} space={space} open={open} />}
      {!current && data?.configured && !data.demo && !photo && (
        <>
          <T color="muted">{t('Cadre uniquement ton repas. Aperçu local avant tout envoi.')}</T>
          <Button label={t('Prendre une photo')} icon="camera" disabled={busy} onPress={() => pick(true)} />
          <Button
            label={t('Choisir dans la galerie')}
            secondary
            icon="images"
            disabled={busy}
            onPress={() => pick(false)}
          />
        </>
      )}
      {photo && data && !data.demo && (
        <Card>
          <Image
            accessibilityLabel={t('Aperçu local')}
            source={{ uri: 'data:image/jpeg;base64,' + photo.image }}
            resizeMode="contain"
            style={{ width: '100%', height: 225, borderRadius: 18 }}
          />
          {data.configured && (
            <>
              <Consent
                value={consent}
                change={allow}
                disabled={busy}
                label={
                  data.private_mac
                    ? t('J’autorise le Mac privé de FitLife à analyser cette photo.')
                    : data.local_inference
                      ? t('J’autorise Ollama sur le serveur FitLife à analyser cette photo.')
                      : data.google_paid
                        ? t('Je suis majeur et j’autorise Google Gemini à analyser cette photo.')
                        : t('J’autorise l’envoi de cette photo à FitLife et OpenAI pour analyse.')
                }
              />
              <T kind="small" color="muted">
                {data.private_mac
                  ? t(
                      'FitLife et le Mac de l’opérateur voient la photo. Transit chiffré temporaire, résultat enregistré.',
                    )
                  : data.local_inference
                    ? t('La photo est traitée sur le serveur FitLife. Seul le résultat est enregistré.')
                    : data.google_paid
                      ? t(
                          'FitLife conserve le résultat sans la photo. Google traite la demande et peut la conserver pour prévenir les abus.',
                        )
                      : t(
                          'FitLife garde les résultats sans la photo. OpenAI peut conserver la demande jusqu’à 30 jours, sauf exception.',
                        )}
              </T>
            </>
          )}
          {!!space.stage && <T accessibilityLiveRegion="polite">{space.stage}</T>}
          <Button
            label={t('Analyser')}
            icon="sparkles"
            busy={busy}
            disabled={!consent || !ready}
            onPress={send}
          />
          <Button secondary label={t('Retirer la photo')} disabled={busy} onPress={() => open(null)} />
        </Card>
      )}
      {current && (
        <>
          <T color="muted">
            {t(
              'Les portions et les nutriments estimés peuvent être inexacts. Vérifie chaque aliment avec son étiquette.',
            )}
          </T>
          {items.map((item, i) => (
            <Card key={i}>
              <View style={row}>
                <T kind="eyebrow" color="water" style={{ flex: 1 }}>
                  {origin(item, t)}{' '}
                  {item.confidence ? ' · ' + t('Confiance') + ' ' + t(confidence[item.confidence]) : ''}
                </T>
                {!logged && items.length > 1 && (
                  <IconButton
                    icon="close"
                    label={t('Retirer')}
                    disabled={busy}
                    onPress={() => review({ ...current, items: items.filter((v, k) => k !== i) })}
                  />
                )}
              </View>
              {item.food || logged ? (
                <T kind="section">{item.name}</T>
              ) : (
                <Input
                  label={t('Aliment')}
                  value={item.name}
                  editable={!busy}
                  maxLength={80}
                  onChangeText={(name) => change(i, { name })}
                />
              )}
              <Input
                editable={!logged && !busy}
                label={t('Portion (g)')}
                value={String(item.grams)}
                keyboardType="decimal-pad"
                onChangeText={(grams) => change(i, { grams })}
              />
              <T kind="label" color="muted">
                {t('Valeurs pour 100 g')}
              </T>
              <View style={[row, { flexWrap: 'wrap' }]}>
                {nutrients.map((key) => (
                  <Input
                    key={key}
                    style={{ flexBasis: '44%', flexGrow: 1 }}
                    label={t(labels[key])}
                    value={String(item[key])}
                    keyboardType="decimal-pad"
                    editable={!item.food && !logged && !busy}
                    onChangeText={(value) => change(i, { [key]: value })}
                  />
                ))}
              </View>
              {!logged && (
                <Button
                  secondary
                  label={t('Remplacer par un aliment du catalogue')}
                  disabled={busy}
                  icon="search"
                  onPress={() => {
                    search('');
                    results([]);
                    replace(i);
                  }}
                />
              )}
            </Card>
          ))}
          {ok ? (
            <T kind="title">
              ≈{' '}
              {number(
                items.reduce((a, b) => a + (quantity(b.grams) * quantity(b.calories)) / 100, 0),
                0,
              )}{' '}
              {t('kcal')}
            </T>
          ) : (
            <Feedback error message={t('Vérifie les valeurs saisies.')} />
          )}
          {logged ? (
            <Feedback message={t('Analyse ajoutée au journal.')} />
          ) : (
            <>
              <Chips
                values={Object.entries(meals).map(([value, label]) => ({ value, label: t(label) }))}
                value={meal}
                onChange={setMeal}
              />
              <Button label={t('Ajouter au journal')} busy={busy} disabled={!ok} onPress={add} />
            </>
          )}
          <Button secondary label={t('Nouvelle photo')} onPress={() => open(null)} disabled={busy} />
        </>
      )}
      <Feedback error message={space.issue} />
      <Button
        secondary
        label={t('Scanner un code-barres')}
        icon="barcode"
        disabled={busy}
        onPress={() => router.push('/scanner')}
      />
      <Sheet visible={index !== null} title={t('Catalogue')} onClose={() => replace(null)}>
        <Input label={t('Aliment')} value={query} onChangeText={search} maxLength={80} />
        <Button
          label={t('Rechercher')}
          busy={busy}
          onPress={() =>
            run(async () => {
              const rows =
                lang === 'ar'
                  ? (await searchFoods()).filter(
                      (food) =>
                        foodLabel(food).includes(query.trim()) ||
                        food.name.toLowerCase().includes(query.trim().toLowerCase()),
                    )
                  : await searchFoods(query);
              results(rows.slice(0, 25));
              if (!rows.length) warn(t('Aucun résultat.'));
            })
          }
        />
        <Feedback error message={space.issue} />
        {choices.map((food) => (
          <Touch key={food.id} style={{ gap: 4 }} onPress={() => choose(food)}>
            <T kind="label">{foodLabel(food)}</T>
            <T kind="small" color="muted">
              {origin({ ...food, food: food.id }, t)} · {number(food.calories_per_100g)} {t('kcal')}
            </T>
          </Touch>
        ))}
      </Sheet>
      <Sheet visible={history} title={t('Historique')} onClose={() => show(false)}>
        {!analyses.length && <T>{t('Aucune analyse enregistrée.')}</T>}
        {analyses.map((entry) => (
          <View style={row} key={entry.id}>
            <Touch style={{ flex: 1 }} onPress={() => open(entry)}>
              <T kind="label">{entry.items.map((i) => i.name).join(' · ')}</T>
              <T color="muted" kind="small">
                {new Date(entry.created_at).toLocaleDateString(locale)} ·{' '}
                {t(entry.confirmed_at ? 'Ajoutée' : 'À vérifier')}
              </T>
            </Touch>
            <IconButton
              icon="trash-outline"
              label={t('Supprimer')}
              onPress={() => {
                show(false);
                confirm(
                  t('Supprimer cette analyse ?'),
                  t('Les repas confirmés restent dans le journal.'),
                  t('Supprimer'),
                  () =>
                    run(async () => {
                      await forget(entry.id, true);
                      if (entry.id === current?.id) open(null);
                      refresh();
                    }),
                  true,
                );
              }}
            />
          </View>
        ))}
        {analyses.length >= 50 && !exhausted && (
          <Button
            label={t('Voir plus')}
            secondary
            busy={busy}
            onPress={() =>
              run(async () => {
                const rows = await previousAnalyses(analyses.at(-1).id);
                append([...older, ...rows]);
                end(rows.length < 50);
              })
            }
          />
        )}
        <Feedback error message={space.issue} />
      </Sheet>
    </FeaturePage>
  );
}
