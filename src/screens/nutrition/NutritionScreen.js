import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import FoodResult from '../../components/nutrition/FoodResult';
import MealEntryCard from '../../components/nutrition/MealEntryCard';
import { searchFoods, getFood, getMealEntries, getDailySummary, createMealEntry, updateMealEntry, deleteMealEntry } from '../../services/nutritionService';

const TYPES = ['breakfast', 'lunch', 'dinner', 'snack'];
const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

function isJournalDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export default function NutritionScreen() {
  const [request, setRequest] = useState(() => ({ date: today() }));
  const [journal, setJournal] = useState(null);
  const [foods, setFoods] = useState([]);
  const [search, setSearch] = useState('');
  const [food, setFood] = useState(null);
  const [grams, setGrams] = useState('100');
  const [mealType, setMealType] = useState('breakfast');
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const { date } = request;
  const validDate = isJournalDate(date);
  const activeJournal = journal?.request === request ? journal : null;
  const loading = validDate && !activeJournal;
  const summary = activeJournal?.summary;
  const entries = activeJournal?.entries ?? [];

  useEffect(() => {
    if (!validDate) return undefined;
    const controller = new AbortController();
    const { signal } = controller;

    Promise.all([getMealEntries(date, signal), getDailySummary(date, signal)])
      .then(([entries, summary]) => {
        if (!signal.aborted) setJournal({ request, entries, summary });
      })
      .catch((error) => {
        if (signal.aborted) return;
        controller.abort();
        const message = error?.status === 401
          ? 'Sign in to load the journal.'
          : error?.message || 'Could not load the journal. Check your connection.';
        setJournal({ request, error: message });
      });

    return () => controller.abort();
  }, [date, request, validDate]);

  function refresh() {
    setRequest((current) => ({ date: current.date }));
  }

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const list = await searchFoods(search);
        if (active) setFoods(list);
      } catch {
        if (active) setFoods([]);
      }
    }, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [search]);

  const amount = Number(grams);
  const validAmount = Number.isFinite(amount) && amount > 0 && amount <= 100000;
  const preview = food && validAmount ? {
    kcal: (Number(food.calories_per_100g) * amount / 100).toFixed(2),
    protein: (Number(food.protein_per_100g) * amount / 100).toFixed(2),
    carbs: (Number(food.carbs_per_100g) * amount / 100).toFixed(2),
    fat: (Number(food.fat_per_100g) * amount / 100).toFixed(2),
  } : null;

  function resetForm() {
    setFood(null);
    setGrams('100');
    setMealType('breakfast');
    setEditingId(null);
    setSearch('');
  }

  async function save() {
    if (!food?.id) { setError('Choose a food from the catalogue.'); return; }
    if (!validAmount) { setError('Enter a quantity greater than 0 grams.'); return; }
    if (!validDate) { setError('Enter a valid date in YYYY-MM-DD format.'); return; }
    setSaving(true);
    setError('');
    try {
      const consumedAt = new Date(`${date}T${new Date().toTimeString().slice(0, 8)}`).toISOString();
      const payload = { food: food.id, meal_type: mealType, quantity_grams: amount.toFixed(2), consumed_at: consumedAt };
      if (editingId) await updateMealEntry(editingId, payload);
      else await createMealEntry(payload);
      resetForm();
      refresh();
    } catch (e) {
      setError(e?.message || 'Could not save the meal. Check the values.');
    } finally {
      setSaving(false);
    }
  }

  async function edit(entry) {
    setEditingId(entry.id);
    setGrams(String(entry.quantity_grams));
    setMealType(entry.meal_type);
    setSearch(entry.food_name);
    setError('');
    try {
      setFood(await getFood(entry.food));
    } catch {
      setFood(null);
      setError('Could not load this food. Select it again from the catalogue.');
    }
  }

  function remove(entry) {
    Alert.alert('Delete meal', `Delete ${entry.food_name}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try { await deleteMealEntry(entry.id); refresh(); }
        catch { setError('Could not delete this meal.'); }
      }},
    ]);
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Nutrition & Calories</Text>
      <Text style={styles.muted}>Daily food journal</Text>
      <View style={styles.panel}>
        <Text style={styles.label}>Date (YYYY-MM-DD)</Text>
        <TextInput style={styles.input} value={date} onChangeText={(value) => setRequest((current) => (value === current.date ? current : { date: value }))} placeholder="YYYY-MM-DD" />
        {summary && <View style={styles.summary}>
          <Text style={styles.kcal}>{summary.totals.calories} kcal</Text>
          <Text style={styles.macro}>Protein {summary.totals.protein} g</Text>
          <Text style={styles.macro}>Carbs {summary.totals.carbs} g</Text>
          <Text style={styles.macro}>Fat {summary.totals.fat} g</Text>
        </View>}
      </View>
      <View style={styles.panel}>
        <Text style={styles.heading}>{editingId ? 'Edit meal' : 'Add meal'}</Text>
        <TextInput style={styles.input} value={search} onChangeText={v => { setSearch(v); setFood(null); }} placeholder="Search foods..." />
        {foods.slice(0, 8).map(item => <FoodResult key={item.id} food={item} onSelect={setFood} />)}
        {food && <Text style={styles.selected}>Selected: {food.name}</Text>}
        <Text style={styles.label}>Portion in grams</Text>
        <TextInput style={styles.input} value={grams} onChangeText={setGrams} keyboardType="decimal-pad" />
        <Text style={styles.label}>Meal type</Text>
        <View style={styles.types}>{TYPES.map(type =>
          <Pressable key={type} onPress={() => setMealType(type)} style={[styles.chip, mealType === type && styles.active]}>
            <Text style={[styles.chipText, mealType === type && styles.activeText]}>{type}</Text>
          </Pressable>
        )}</View>
        {preview && <Text style={styles.preview}>Preview: {preview.kcal} kcal · P {preview.protein} g · C {preview.carbs} g · F {preview.fat} g</Text>}
        <Pressable style={styles.button} onPress={save} disabled={saving}>
          <Text style={styles.buttonText}>{saving ? 'Saving...' : editingId ? 'Update meal' : 'Add meal'}</Text>
        </Pressable>
        {editingId && <Pressable onPress={resetForm}><Text style={styles.cancel}>Cancel edit</Text></Pressable>}
      </View>
      <View style={styles.panel}>
        <Text style={styles.heading}>Your meals</Text>
        {loading && <ActivityIndicator size="large" color="#147D59" />}
        {!validDate && <Text style={styles.error}>Enter a valid date in YYYY-MM-DD format.</Text>}
        {!!activeJournal?.error && <Text style={styles.error}>{activeJournal.error}</Text>}
        {activeJournal?.entries?.length === 0 && (
          <Text style={styles.empty}>No meals recorded for this day.</Text>
        )}
        {entries.map(entry => <MealEntryCard key={entry.id} entry={entry} onEdit={edit} onDelete={remove} />)}
      </View>
      {!!error && <Text style={styles.error}>{error}</Text>}
      <Pressable onPress={refresh} disabled={!validDate}><Text style={styles.refresh}>Refresh</Text></Pressable>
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
