import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';

export default function GoalsScreen() {
  const [calories, setCalories] = useState('');
  const [workouts, setWorkouts] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSave = () => {
    setError('');
    setMessage('');

    const calorieGoal = Number(calories);
    const workoutGoal = Number(workouts);

    if (
      !calories.trim() ||
      !workouts.trim() ||
      !Number.isInteger(calorieGoal) ||
      !Number.isInteger(workoutGoal) ||
      calorieGoal <= 0 ||
      workoutGoal <= 0
    ) {
      setError('Entre des objectifs valides.');
      return;
    }

    setMessage(
      'Objectifs validés ! La sauvegarde dans Django sera ajoutée ensuite.'
    );
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Mes objectifs 🎯</Text>

      <Text style={styles.subtitle}>
        Définis tes objectifs pour améliorer ta progression.
      </Text>

      <View style={styles.card}>
        <Text style={styles.label}>
          Objectif calorique quotidien
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Exemple : 2000"
          keyboardType="numeric"
          value={calories}
          onChangeText={setCalories}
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
          value={workouts}
          onChangeText={setWorkouts}
        />

        <Text style={styles.unit}>
          séances par semaine
        </Text>
      </View>

      <TouchableOpacity
        style={styles.button}
        onPress={handleSave}
      >
        <Text style={styles.buttonText}>
          Valider mes objectifs
        </Text>
      </TouchableOpacity>

      {error ? (
        <Text style={styles.error}>{error}</Text>
      ) : null}

      {message ? (
        <Text style={styles.success}>{message}</Text>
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