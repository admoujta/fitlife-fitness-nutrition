import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import FoodResult from '../../components/nutrition/FoodResult';
import MealEntryCard from '../../components/nutrition/MealEntryCard';
import { confirmAction } from '../../utils/confirmAction';
import {
  searchFoods, getFood, getMealEntries, getDailySummary,
  createMealEntry, updateMealEntry, deleteMealEntry,
} from '../../services/nutritionService';
import {
  isJournalDate, mealTimestampForDay, nutritionErrorMessage, parsePortion, previewMacros,
} from './nutritionValues';

const TYPES = ['breakfast', 'lunch', 'dinner', 'snack'];

export default function NutritionScreen() {
  const [request, setRequest] = useState(() => ({ date: new Date().toISOString().slice(0, 10) }));
  const [journal, setJournal] = useState(null);
  const [catalogue, setCatalogue] = useState(null);
  const [catalogueRevision, setCatalogueRevision] = useState(0);
  const [search, setSearch] = useState('');
  const [food, setFood] = useState(null);
  const [grams, setGrams] = useState('100');
  const [mealType, setMealType] = useState('breakfast');
  const [editingEntry, setEditingEntry] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const editRequest = useRef(null);
  const writePending = useRef(false);
  const { date } = request;
  const editingId = editingEntry?.id;
  const validDate = isJournalDate(date);
  const activeJournal = journal?.request === request ? journal : null;
  const activeCatalogue = catalogue?.search === search && catalogue.revision === catalogueRevision ? catalogue : null;
  const entries = activeJournal?.entries ?? [];
  const summary = activeJournal?.summary;
  const loading = validDate && !activeJournal;
  const portion = parsePortion(grams);
  const preview = food && portion ? previewMacros(food, portion) : null;

  useEffect(() => {
    if (!isJournalDate(request.date)) return undefined;
    const controller = new AbortController();
    const { signal } = controller;
    Promise.all([getMealEntries(request.date, signal), getDailySummary(request.date, signal)])
      .then(([entries, summary]) => {
        if (!signal.aborted) setJournal({ request, entries, summary });
      })
      .catch((error) => {
        if (signal.aborted) return;
        controller.abort();
        setJournal({ request, error: nutritionErrorMessage(error, 'Could not load the journal.') });
      });
    return () => controller.abort();
  }, [request]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const timer = setTimeout(async () => {
      try {
        const foods = await searchFoods(search, signal);
        if (!signal.aborted) setCatalogue({ search, revision: catalogueRevision, foods });
      } catch (error) {
        if (!signal.aborted) {
          setCatalogue({ search, revision: catalogueRevision, error: nutritionErrorMessage(error, 'Could not load the catalogue.') });
        }
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, catalogueRevision]);

  useEffect(() => () => editRequest.current?.abort(), []);

  function refresh() {
    setRequest((current) => ({ date: current.date }));
  }

  function chooseFood(value) {
    editRequest.current?.abort();
    setFood(value);
  }

  function resetForm() {
    chooseFood(null);
    setGrams('100');
    setMealType('breakfast');
    setEditingEntry(null);
    setSearch('');
    setFormError('');
  }

  function changeDate(value) {
    if (value === date) return;
    setRequest({ date: value });
  }

  async function mutate(write, fallback) {
    if (writePending.current) return;
    writePending.current = true;
    setSaving(true);
    setFormError('');
    try {
      await write();
      refresh();
    } catch (error) {
      setFormError(nutritionErrorMessage(error, fallback));
    } finally {
      writePending.current = false;
      setSaving(false);
    }
  }

  async function save() {
    if (!food?.id) {
      setFormError('Choose a food from the catalogue.');
      return;
    }
    if (!portion) {
      setFormError('Enter 0.01 to 100000 grams, with up to two decimal places.');
      return;
    }
    if (!validDate) {
      setFormError('Enter a valid date in YYYY-MM-DD format.');
      return;
    }

    await mutate(async () => {
      const payload = { food: food.id, meal_type: mealType, quantity_grams: portion.decimal };
      if (editingEntry) {
        const originalTimestamp = editingEntry.consumed_at;
        if (date !== originalTimestamp.slice(0, 10)) {
          payload.consumed_at = mealTimestampForDay(date, originalTimestamp);
        }
        await updateMealEntry(editingEntry.id, payload);
      } else {
        await createMealEntry({ ...payload, consumed_at: mealTimestampForDay(date) });
      }
      resetForm();
    }, 'Could not save the meal.');
  }

  async function edit(entry) {
    if (writePending.current) return;
    chooseFood(null);
    const controller = new AbortController();
    editRequest.current = controller;
    setEditingEntry(entry);
    setGrams(String(entry.quantity_grams));
    setMealType(entry.meal_type);
    setSearch(entry.food_name);
    setFormError('');
    try {
      const selected = await getFood(entry.food, controller.signal);
      if (!controller.signal.aborted) setFood(selected);
    } catch (error) {
      if (!controller.signal.aborted) {
        setFormError(nutritionErrorMessage(error, 'Could not load this food.'));
      }
    }
  }

  function remove(entry) {
    if (writePending.current) return;
    confirmAction('Delete meal', `Delete ${entry.food_name}?`, 'Delete', () => mutate(async () => {
      await deleteMealEntry(entry.id);
      if (editingId === entry.id) resetForm();
    }, 'Could not delete this meal.'), true, 'Cancel');
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Nutrition & Calories</Text>
      <Text style={styles.muted}>Daily food journal</Text>
      <View style={styles.panel}>
        <Text style={styles.label}>Date in UTC (YYYY-MM-DD)</Text>
        <TextInput style={styles.input} accessibilityLabel="Date in UTC" value={date} onChangeText={changeDate} editable={!saving} placeholder="YYYY-MM-DD" />
        {summary && <View style={styles.summary}>
          <Text style={styles.kcal}>{summary.totals.calories} kcal</Text>
          <Text style={styles.macro}>Protein {summary.totals.protein} g</Text>
          <Text style={styles.macro}>Carbs {summary.totals.carbs} g</Text>
          <Text style={styles.macro}>Fat {summary.totals.fat} g</Text>
        </View>}
      </View>
      <View style={styles.panel}>
        <Text style={styles.heading}>{editingId ? 'Edit meal' : 'Add meal'}</Text>
        <TextInput
          style={styles.input}
          value={search}
          onChangeText={(value) => { setSearch(value); chooseFood(null); }}
          editable={!saving}
          placeholder="Search foods..."
        />
        {activeCatalogue?.error && <Text style={styles.error}>{activeCatalogue.error}</Text>}
        {activeCatalogue?.foods?.length === 0 && <Text style={styles.empty}>No foods found.</Text>}
        {activeCatalogue?.foods?.slice(0, 8).map(item => (
          <FoodResult key={item.id} food={item} onSelect={chooseFood} disabled={saving} />
        ))}
        {food && <Text style={styles.selected}>Selected: {food.name}</Text>}
        <Text style={styles.label}>Portion in grams</Text>
        <TextInput style={styles.input} accessibilityLabel="Portion in grams" value={grams} onChangeText={setGrams} editable={!saving} keyboardType="decimal-pad" />
        <Text style={styles.label}>Meal type</Text>
        <View style={styles.types}>{TYPES.map(type =>
          <Pressable key={type} disabled={saving} onPress={() => setMealType(type)} style={[styles.chip, mealType === type && styles.active]}>
            <Text style={[styles.chipText, mealType === type && styles.activeText]}>{type}</Text>
          </Pressable>
        )}</View>
        {preview && <Text style={styles.preview}>Preview: {preview.kcal} kcal · P {preview.protein} g · C {preview.carbs} g · F {preview.fat} g</Text>}
        <Pressable style={styles.button} onPress={save} disabled={saving}>
          <Text style={styles.buttonText}>{saving ? 'Saving...' : editingId ? 'Update meal' : 'Add meal'}</Text>
        </Pressable>
        {editingId && <Pressable disabled={saving} onPress={resetForm}><Text style={styles.cancel}>Cancel edit</Text></Pressable>}
      </View>
      <View style={styles.panel}>
        <Text style={styles.heading}>Your meals</Text>
        {loading && <ActivityIndicator size="large" color="#147D59" />}
        {!validDate && <Text style={styles.error}>Enter a valid date in YYYY-MM-DD format.</Text>}
        {activeJournal?.error && <Text style={styles.error}>{activeJournal.error}</Text>}
        {activeJournal?.entries?.length === 0 && (
          <Text style={styles.empty}>No meals recorded for this day.</Text>
        )}
        {entries.map(entry => (
          <MealEntryCard key={entry.id} entry={entry} onEdit={edit} onDelete={remove} disabled={saving} />
        ))}
      </View>
      {!!formError && <Text style={styles.error}>{formError}</Text>}
      <Pressable onPress={() => { refresh(); setCatalogueRevision(value => value + 1); }} disabled={!validDate || saving}>
        <Text style={styles.refresh}>Refresh</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F2F7F4' },
  content: { padding: 16, paddingBottom: 35 },
  title: { color: '#12372B', fontSize: 25, fontWeight: '800', marginTop: 8 },
  muted: { color: '#64748B', marginBottom: 14, marginTop: 4 },
  panel: { backgroundColor: '#FFFFFF', borderRadius: 14, padding: 14, marginBottom: 13, borderWidth: 1, borderColor: '#E2EBE5' },
  heading: { color: '#12372B', fontWeight: '800', fontSize: 18, marginBottom: 10 },
  label: { color: '#475569', marginTop: 8, marginBottom: 5, fontWeight: '600' },
  input: { backgroundColor: '#F8FAF9', borderWidth: 1, borderColor: '#D8E2DC', borderRadius: 9, padding: 11, color: '#172B25', marginBottom: 7 },
  summary: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, marginTop: 12 },
  kcal: { color: '#147D59', fontWeight: '800', fontSize: 20 },
  macro: { color: '#475569', fontSize: 12 },
  types: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginVertical: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 10, borderRadius: 18, backgroundColor: '#EDF2EF' },
  active: { backgroundColor: '#147D59' },
  chipText: { color: '#475569', textTransform: 'capitalize', fontSize: 12 },
  activeText: { color: '#FFFFFF', fontWeight: '700' },
  selected: { color: '#147D59', fontWeight: '700', marginVertical: 6 },
  preview: { color: '#475569', fontSize: 12, marginVertical: 8 },
  button: { backgroundColor: '#147D59', borderRadius: 10, padding: 13, alignItems: 'center', marginTop: 8 },
  buttonText: { color: '#FFFFFF', fontWeight: '800' },
  cancel: { color: '#64748B', textAlign: 'center', padding: 10 },
  empty: { color: '#64748B', textAlign: 'center', padding: 16 },
  error: { color: '#B42318', backgroundColor: '#FEE4E2', borderRadius: 9, padding: 11, marginBottom: 10 },
  refresh: { color: '#147D59', textAlign: 'center', fontWeight: '700', padding: 12 },
});
