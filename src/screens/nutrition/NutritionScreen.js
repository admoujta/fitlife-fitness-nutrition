import { normalizeDigits } from '../../i18n/format';
import { useLocale } from '../../i18n';
import { MEALS } from './meals';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useFitTheme } from '../../context/ThemeContext';
import { View } from 'react-native';
import FoodResult from '../../components/nutrition/FoodResult';
import MealEntryCard from '../../components/nutrition/MealEntryCard';
import {
  Button,
  Card,
  Chips,
  Columns,
  EmptyState,
  ErrorState,
  Feedback,
  Icon,
  IconButton,
  Input,
  Metric,
  PageIntro,
  Counter,
  Screen,
  SectionHeader,
  Sheet,
  Skeleton,
  SuccessToast,
  T,
  row,
} from '../../components/ui';
import { CircularProgress, MacroChart } from '../../components/charts';
import { useConfirm } from '../../components/ui/Confirm';
import { shiftDay, todayUTC } from '../../constants/format';
import { useMutation, uiError } from '../../hooks/useMutation';
import { getGoals } from '../../services/dashboardService';
import {
  searchFoods,
  getRecentFoods,
  getFavoriteFoods,
  setFoodFavorite,
  getFood,
  getMealEntries,
  getDailySummary,
  createMealEntry,
  updateMealEntry,
  deleteMealEntry,
} from '../../services/nutritionService';
import { isJournalDate, mealTimestampForDay, parsePortion, previewMacros } from './nutritionValues';
import useDashboardLoad from '../dashboard/useDashboardLoad';

const categories = [
  ['Tous', null],
  [
    'Fruits',
    /^(pomme crue|banane|orange|poire|fraise|myrtille|raisin|pastèque|avocat|dattes|figues|mangue|pêche|kiwi|citron)/i,
  ],
  [
    'Légumes',
    /^(tomate|concombre|carotte|brocoli|épinards|laitue|oignon|poivron|courgette|aubergine|chou|champignons)/i,
  ],
  [
    'Féculents',
    /^(riz|pâtes|couscous|avoine|pain|quinoa|boulgour|patate|pomme de terre|lentilles|pois|haricots)/i,
  ],
  ['Viandes et poissons', /^(blanc de|bœuf|saumon|thon|sardines)/i],
  ['Œufs et laitages', /^(œuf|lait |yaourt|cheddar|mozzarella|babeurre)/i],
  ['Boissons', /^(eau|café|thé|jus)/i],
];
export default function NutritionScreen() {
  const { t, number, dayLabel, foodLabel, lang } = useLocale();
  const params = useLocalSearchParams();
  const { theme } = useFitTheme();
  const confirmAction = useConfirm();
  const [date, setDate] = useState(todayUTC);
  const [visible, setVisible] = useState(false);
  const [editing, setEditing] = useState(null);
  const [food, setFood] = useState(null);
  const [category, setCategory] = useState(0);
  const [limit, setLimit] = useState(12);
  const [search, setSearch] = useState('');
  const remoteSearch = lang === 'ar' ? '' : search;
  const [grams, setGrams] = useState('100');
  const [mealDate, setMealDate] = useState(date);
  const [mealType, setMealType] = useState('breakfast');
  const [catalogue, setCatalogue] = useState(null);
  const [recent, setRecent] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [browseMode, setBrowseMode] = useState('all');
  const [searchRevision, setSearchRevision] = useState(0);
  const editRequest = useRef(null);
  const action = useMutation();
  const setActionError = action.setError;
  const [success, setSuccess] = useState('');

  const load = useCallback(
    async (signal) => {
      const [entries, nutrition, goals] = await Promise.allSettled([
        getMealEntries(date, signal),
        getDailySummary(date, signal),
        getGoals(signal),
      ]);
      return { date, entries, nutrition, goals };
    },
    [date],
  );
  const { data, loading: fetching, error, refresh } = useDashboardLoad(load, { meals: true });
  // The heading can change one frame before the next journal request starts.
  const loading = fetching || (data != null && data.date !== date);
  const entries = data?.entries.status === 'fulfilled' ? data.entries.value : null;
  const summary = data?.nutrition.status === 'fulfilled' ? data.nutrition.value : null;
  const goal = data?.goals.status === 'fulfilled' ? data.goals.value : null;
  const portion = parsePortion(grams);
  const preview = food && portion ? previewMacros(food, portion) : null;

  const startMeal = useCallback(
    (type = 'breakfast', day = date) => {
      editRequest.current?.abort();
      setEditing(null);
      setFood(null);
      setSearch('');
      setGrams('100');
      setBrowseMode('all');
      setCategory(0);
      setLimit(12);
      setSuccess('');
      setMealDate(day);
      setMealType(type);
      setActionError('');
      setVisible(true);
    },
    [date, setActionError],
  );

  useEffect(() => {
    if (params.addRequest) {
      const timer = setTimeout(() => {
        startMeal(['lunch', 'dinner'].includes(params.addRequest) ? params.addRequest : 'breakfast', todayUTC());
        router.setParams({ addRequest: undefined });
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [params.addRequest, startMeal]);

  useEffect(() => {
    if (!visible || food || browseMode !== 'all') return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const result = await searchFoods(remoteSearch, controller.signal);
        if (!controller.signal.aborted)
          setCatalogue({ search: remoteSearch, revision: searchRevision, items: result });
      } catch (e) {
        if (!controller.signal.aborted)
          setCatalogue({
            search: remoteSearch,
            revision: searchRevision,
            error: uiError(e, 'Catalogue indisponible.'),
          });
      }
    }, 180);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [visible, food, remoteSearch, searchRevision, browseMode]);

  useEffect(() => {
    if (!visible) return;
    const controller = new AbortController();
    getRecentFoods(controller.signal)
      .then((items) => {
        if (!controller.signal.aborted) setRecent(items);
      })
      .catch(() => {
        if (!controller.signal.aborted) setRecent([]);
      });
    getFavoriteFoods(controller.signal)
      .then((items) => {
        if (!controller.signal.aborted) setFavorites(items);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFavorites([]);
      });
    return () => controller.abort();
  }, [visible]);
  useEffect(() => () => editRequest.current?.abort(), []);

  function close() {
    if (action.busy) return;
    editRequest.current?.abort();
    setVisible(false);
  }

  function edit(entry) {
    editRequest.current?.abort();
    const controller = new AbortController();
    editRequest.current = controller;
    setSuccess('');
    setCategory(0);
    setBrowseMode('all');
    setEditing(entry);
    setFood(null);
    setSearch(foodLabel(entry));
    setGrams(String(entry.quantity_grams));
    setMealDate(entry.consumed_at.slice(0, 10));
    setMealType(entry.meal_type);
    action.setError('');
    setVisible(true);
    getFood(entry.food, controller.signal)
      .then((selected) => {
        if (!controller.signal.aborted) setFood(selected);
      })
      .catch((e) => {
        if (!controller.signal.aborted) action.setError(uiError(e, 'Aliment indisponible.'));
      });
  }

  function chooseFood(selected) {
    editRequest.current?.abort();
    setFood(selected);
    action.setError('');
  }

  function toggleFavorite() {
    const exists = favorites.some((item) => item.id === food.id);
    action.run(async () => {
      await setFoodFavorite(food.id, !exists);
      setFavorites((current) =>
        exists ? current.filter((item) => item.id !== food.id) : [...current, food],
      );
    }, 'Impossible de modifier le favori.');
  }

  function save() {
    if (!food || !portion || !isJournalDate(mealDate) || mealDate > todayUTC()) {
      action.setError('Choisis un aliment, une quantité de 0,01 à 100 000 g et une date valide.');
      return;
    }
    action.run(async () => {
      const payload = {
        food: food.id,
        meal_type: mealType,
        quantity_grams: portion.decimal,
        consumed_at: mealTimestampForDay(mealDate, editing?.consumed_at),
      };
      if (editing) await updateMealEntry(editing.id, payload);
      else await createMealEntry(payload);
      setVisible(false);
      setSuccess(editing ? 'Repas modifié.' : 'Repas enregistré.');
      if (mealDate !== date) setDate(mealDate);
    });
  }

  function remove(entry) {
    confirmAction(
      t('Supprimer cet aliment ?'),
      t('Il sera retiré du journal alimentaire.'),
      t('Supprimer'),
      () =>
        action.run(async () => {
          await deleteMealEntry(entry.id);
          setSuccess('Repas supprimé.');
        }),
      true,
    );
  }

  function changeDate(offset) {
    setDate(shiftDay(date, offset));
    setSuccess('');
  }

  const activeCatalogue =
    catalogue?.search === remoteSearch && catalogue.revision === searchRevision ? catalogue : null;
  const source =
    browseMode === 'all' ? activeCatalogue?.items || [] : browseMode === 'recent' ? recent : favorites;
  // The API searches the French and English names. Match local Arabic labels too.
  const query = search.trim().toLowerCase();
  const matches =
    browseMode === 'all' && lang !== 'ar'
      ? source
      : source.filter((item) =>
          [foodLabel(item), item.display_name_fr, item.name].join(' ').toLowerCase().includes(query),
        );
  const suggested = category
    ? matches.filter((item) => categories[category][1].test(item.display_name_fr || item.name))
    : matches;
  const calories = summary?.totals.calories;
  const target = goal?.daily_calorie_target;

  return (
    <>
      <Screen refreshing={loading} onRefresh={refresh}>
        <PageIntro icon="restaurant" accent="energy" title={t('Nutrition')} />
        <View style={[row, { gap: 10 }]}>
          <Button
            style={{ flex: 1 }}
            label={t('Scanner')}
            icon="scan-outline"
            secondary
            disabled={action.busy}
            onPress={() => router.push({ pathname: '/scanner', params: { day: date } })}
          />
          <Button
            style={{ flex: 1.45 }}
            label={t('Analyser une photo')}
            icon="camera"
            onPress={() => router.push({ pathname: '/vision', params: { date } })}
          />
        </View>
        <View>
          <View style={row}>
            <IconButton
              icon="chevron-back"
              label={t('Jour précédent')}
              onPress={() => changeDate(-1)}
              disabled={action.busy}
            />
            <View style={{ flex: 1, alignItems: 'center' }}>
              <T kind="label">{dayLabel(date)}</T>
              {date === todayUTC() && (
                <T kind="small" color="muted">
                  {t('Aujourd’hui · UTC')}
                </T>
              )}
            </View>
            <IconButton
              icon="chevron-forward"
              label={t('Jour suivant')}
              onPress={() => changeDate(1)}
              disabled={date >= todayUTC() || action.busy}
            />
          </View>
          {date !== todayUTC() && (
            <Button
              label={t('Revenir à aujourd’hui')}
              secondary
              disabled={action.busy}
              onPress={() => setDate(todayUTC())}
            />
          )}
        </View>
        {loading ? (
          <Skeleton height={200} />
        ) : (
          <>
            <Columns>
              <Card gradient={[theme.energy + '24', theme.surface, theme.goals + '10']}>
                <SectionHeader title={t('Résumé calorique')} />
                {summary ? (
                  <View style={row}>
                    <CircularProgress color="energy" size={132} value={calories} target={target}>
                      <Counter value={calories} />
                      <T color="energy" kind="label">
                        {t('kcal')}
                      </T>
                    </CircularProgress>
                    <View style={{ flex: 1, gap: 12 }}>
                      <Metric label={t('Objectif')} value={number(target, 0)} unit={t('kcal')} />
                      <Metric
                        label={target && calories > target ? t('Dépassement') : t('Restantes')}
                        value={target ? number(Math.abs(target - calories), 0) : null}
                        unit={t('kcal')}
                      />
                    </View>
                  </View>
                ) : (
                  <ErrorState message={t('Résumé indisponible.')} retry={refresh} />
                )}
                {summary?.entries_count === 0 && (
                  <T color="muted" kind="small">
                    {t('Aucun repas enregistré ce jour.')}
                  </T>
                )}
                {data?.goals.status === 'rejected' && (
                  <T color="muted" kind="small">
                    {t('Objectif indisponible.')}
                  </T>
                )}
              </Card>
              <Card>
                <SectionHeader
                  title={t('Macronutriments')}
                  detail={t('Grammes et part énergétique des macros')}
                />
                {summary ? (
                  <MacroChart totals={summary.totals} />
                ) : (
                  <ErrorState message={t('Données indisponibles.')} retry={refresh} />
                )}
              </Card>
            </Columns>
            <Button
              label={t('Ajouter un aliment')}
              accent="energy"
              icon="add-outline"
              onPress={() => startMeal()}
              disabled={action.busy}
            />
            <SuccessToast message={t(success)} clear={setSuccess} />
            <Feedback message={!visible ? t(action.error) : ''} error />
            {error || !entries ? (
              <ErrorState message={t('Journal indisponible.')} retry={refresh} />
            ) : (
              <>
                <SectionHeader
                  title={t('Mes repas')}
                  detail={t('Aliments enregistrés · {n}', { n: number(entries.length) })}
                />
                {MEALS.map((meal) => {
                  const items = entries.filter((entry) => entry.meal_type === meal.value);
                  const total = items.reduce((sum, entry) => sum + entry.calories, 0);
                  return (
                    <Card key={meal.value}>
                      <View style={row}>
                        <Icon name={meal.icon} color="energy" />
                        <View style={{ flex: 1 }}>
                          <T kind="section">{t(meal.label)}</T>
                          <T color="muted" kind="small">
                            {items.length ? [number(total), t('kcal')].join(' ') : t('Aucun aliment')}
                          </T>
                        </View>
                        <IconButton
                          icon="add-outline"
                          label={t('Ajouter à {meal}', { meal: t(meal.label) })}
                          onPress={() => startMeal(meal.value)}
                          disabled={action.busy}
                        />
                      </View>
                      {items.map((entry) => (
                        <MealEntryCard
                          key={entry.id}
                          entry={entry}
                          onEdit={edit}
                          onDelete={remove}
                          disabled={action.busy}
                        />
                      ))}
                    </Card>
                  );
                })}
              </>
            )}
          </>
        )}
      </Screen>
      <Sheet
        title={editing ? t('Modifier le repas') : t('Ajouter un aliment')}
        visible={visible}
        onClose={close}
      >
        {food ? (
          <Card tone="surfaceAlt">
            <View style={row}>
              <View style={{ flex: 1 }}>
                <T kind="section">{foodLabel(food)}</T>
              </View>
              <IconButton
                icon={favorites.some((item) => item.id === food.id) ? 'heart' : 'heart-outline'}
                label={t('Modifier le favori')}
                onPress={toggleFavorite}
                disabled={action.busy}
              />
            </View>
            <Button
              label={t('Changer d’aliment')}
              secondary
              onPress={() => {
                setFood(null);
                setSearch('');
              }}
              disabled={action.busy}
            />
            <T color="muted" kind="small">
              {number(food.calories_per_100g)} {t('kcal/100 g')}{' '}
              {food.source_reference?.startsWith('ai:') ? t('Estimation IA') : food.source_reference}
            </T>
          </Card>
        ) : (
          <>
            <Input
              label={t('Rechercher un aliment')}
              placeholder={t('Pomme, couscous, poulet…')}
              value={search}
              onChangeText={setSearch}
              editable={!action.busy}
            />
            <Chips
              values={[
                { value: 'all', label: t('Catalogue') },
                { value: 'recent', label: t('Récents') },
                { value: 'favorites', label: t('Favoris') },
              ]}
              value={browseMode}
              onChange={setBrowseMode}
            />
            <Chips
              horizontal
              accent="energy"
              values={categories.map(([label], value) => ({ label: t(label), value }))}
              value={category}
              onChange={(value) => {
                setCategory(value);
                setLimit(12);
              }}
            />
            {browseMode === 'all' && activeCatalogue?.error && (
              <ErrorState
                message={t(activeCatalogue.error)}
                retry={() => setSearchRevision((value) => value + 1)}
              />
            )}
            {browseMode === 'all' && !activeCatalogue && <Skeleton height={72} />}
            {(browseMode !== 'all' || activeCatalogue?.items) && !suggested.length && (
              <EmptyState
                title={t('Aucun aliment trouvé')}
                message={t('Essaie un autre mot-clé.')}
                icon="search-outline"
              />
            )}
            {suggested.slice(0, limit).map((item) => (
              <FoodResult key={item.id} food={item} onSelect={chooseFood} disabled={action.busy} />
            ))}
            {suggested.length > limit && (
              <Button secondary label={t('Voir plus')} onPress={() => setLimit(limit + 12)} />
            )}
          </>
        )}
        {food && (
          <>
            <Input
              label={t('Quantité en grammes')}
              value={grams}
              onChangeText={setGrams}
              keyboardType="decimal-pad"
              editable={!action.busy}
            />
            <Chips
              accent="energy"
              values={['50', '100', '150', '200'].map((value) => ({
                value,
                label: number(value) + ' ' + t('g'),
              }))}
              value={grams}
              onChange={setGrams}
            />
            <Input
              label={t('Date (AAAA-MM-JJ)')}
              value={mealDate}
              onChangeText={(value) => setMealDate(normalizeDigits(value))}
              editable={!action.busy}
            />
            <T kind="label">{t('Type de repas')}</T>
            <Chips
              values={MEALS.map((item) => ({ ...item, label: t(item.label) }))}
              value={mealType}
              onChange={setMealType}
            />
            {preview && (
              <Card tone="surfaceAlt">
                <T kind="section">
                  {number(preview.kcal)} {t('kcal')}
                </T>
                <MacroChart
                  totals={{
                    protein: Number(preview.protein),
                    carbs: Number(preview.carbs),
                    fat: Number(preview.fat),
                  }}
                />
              </Card>
            )}
          </>
        )}
        <Feedback message={t(action.error)} error />
        {food && (
          <Button
            accent="energy"
            label={editing ? t('Enregistrer la modification') : t('Enregistrer le repas')}
            onPress={save}
            busy={action.busy}
            icon="checkmark-outline"
          />
        )}
      </Sheet>
    </>
  );
}
