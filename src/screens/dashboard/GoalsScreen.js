import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';

import { getGoals, saveGoals } from '../../services/dashboardService';
import { dashboardErrorMessage, goalRangeMessage, parseGoalFields } from './dashboardValues';
import useDashboardLoad from './useDashboardLoad';

export default function GoalsScreen() {
  const [calories, setCalories] = useState('');
  const [workouts, setWorkouts] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const pendingSave = useRef(null);
  const currentRead = useRef(null);

  const loadGoals = useCallback(async signal => {
    currentRead.current = signal;
    setError('');
    setMessage('');

    // Read after any save already sent before leaving the screen.
    await pendingSave.current?.catch(() => {});
    if (signal.aborted) return null;

    const goal = await getGoals(signal);
    if (!signal.aborted) {
      setCalories(goal ? String(goal.daily_calorie_target) : '');
      setWorkouts(goal ? String(goal.weekly_workout_target) : '');
    }
    return goal;
  }, []);

  const { loading, error: loadError, refresh } = useDashboardLoad(loadGoals);
  const disabled = loading || Boolean(loadError) || saving;

  function clearFeedback() {
    setError('');
    setMessage('');
  }

  async function handleSave() {
    const signal = currentRead.current;
    if (disabled || pendingSave.current || !signal || signal.aborted) return;
    clearFeedback();

    const payload = parseGoalFields(calories, workouts);
    if (!payload) {
      setError(goalRangeMessage);
      return;
    }

    setSaving(true);
    const request = saveGoals(payload);
    pendingSave.current = request;

    try {
      const goal = await request;
      if (!signal.aborted) {
        setCalories(String(goal.daily_calorie_target));
        setWorkouts(String(goal.weekly_workout_target));
        setMessage('Objectifs enregistrés !');
      }
    } catch (err) {
      if (!signal.aborted) {
        const fallback = err?.status === 400
          ? goalRangeMessage
          : 'Impossible d’enregistrer tes objectifs. Réessaie.';
        setError(dashboardErrorMessage(err, fallback));
      }
    } finally {
      pendingSave.current = null;
      setSaving(false);
    }
  }

  return (
    <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Mes objectifs 🎯</Text>

      <Text style={styles.subtitle}>
        Définis tes objectifs pour améliorer ta progression.
      </Text>

      {loading && <ActivityIndicator size="large" color="#147D59" />}
      {loadError && (
        <>
          <Text style={styles.error}>
            {dashboardErrorMessage(loadError, 'Impossible de charger tes objectifs.')}
          </Text>
          <TouchableOpacity accessibilityRole="button" onPress={refresh}>
            <Text style={styles.retry}>Réessayer</Text>
          </TouchableOpacity>
        </>
      )}

      <View style={styles.card}>
        <Text style={styles.label}>
          Objectif calorique quotidien
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Exemple : 2000"
          keyboardType="numeric"
          accessibilityLabel="Objectif calorique quotidien"
          editable={!disabled}
          value={loading || loadError ? '' : calories}
          onChangeText={value => {
            setCalories(value);
            clearFeedback();
          }}
        />

        <Text style={styles.unit}>kcal par jour</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>
          Objectif sportif hebdomadaire
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Exemple : 3"
          keyboardType="numeric"
          accessibilityLabel="Objectif sportif hebdomadaire"
          editable={!disabled}
          value={loading || loadError ? '' : workouts}
          onChangeText={value => {
            setWorkouts(value);
            clearFeedback();
          }}
        />

        <Text style={styles.unit}>
          séances par semaine
        </Text>
      </View>

      <TouchableOpacity
        accessibilityRole="button"
        accessibilityState={{ disabled, busy: saving }}
        style={[styles.button, disabled && styles.disabled]}
        disabled={disabled}
        onPress={handleSave}
      >
        <Text style={styles.buttonText}>
          {saving ? 'Enregistrement…' : 'Valider mes objectifs'}
        </Text>
      </TouchableOpacity>

      {error ? (
        <Text style={styles.error} accessibilityRole="alert">{error}</Text>
      ) : null}

      {message ? (
        <Text style={styles.success} accessibilityLiveRegion="polite">{message}</Text>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F7F4',
    padding: 20,
  },

  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#12372B',
    marginBottom: 10,
  },

  subtitle: {
    fontSize: 15,
    color: '#64748B',
    marginBottom: 25,
  },

  card: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 15,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E2EBE5',
  },

  label: {
    fontSize: 17,
    fontWeight: '600',
    color: '#12372B',
    marginBottom: 12,
  },

  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
    color: '#172B25',
  },

  unit: {
    color: '#64748B',
    marginTop: 10,
    fontSize: 13,
  },

  button: {
    backgroundColor: '#147D59',
    padding: 17,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
  },

  disabled: {
    opacity: 0.6,
  },

  retry: {
    color: '#147D59',
    fontWeight: '600',
    textAlign: 'center',
    marginVertical: 12,
  },

  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },

  error: {
    color: '#B42318',
    textAlign: 'center',
    marginTop: 15,
  },

  success: {
    color: '#147D59',
    textAlign: 'center',
    marginTop: 15,
  },
});
