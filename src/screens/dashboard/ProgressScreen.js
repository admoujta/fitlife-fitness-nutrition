import React from 'react';
import {
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  Pressable,
  RefreshControl,
  StyleSheet,
} from 'react-native';

import { getDailySummary } from '../../services/nutritionService';
import { caloriesFromSummary, dashboardErrorMessage, utcWeek } from './dashboardValues';
import useDashboardLoad from './useDashboardLoad';

async function loadProgress(signal) {
  return Promise.all(utcWeek().map(async date => {
    const summary = await getDailySummary(date, signal);
    return { date, calories: caloriesFromSummary(summary) };
  }));
}

export default function ProgressScreen() {
  const { data: days, loading, error, refresh } = useDashboardLoad(loadProgress);
  const maxCalories = Math.max(1, ...(days ?? []).map(day => day.calories ?? 0));

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} />}
    >
      <Text style={styles.title}>
        Ma progression
      </Text>

      <Text style={styles.subtitle}>
        Évolution des calories sur les 7 derniers jours
      </Text>

      {loading ? (
        <ActivityIndicator size="large" color="#147D59" />
      ) : error ? (
        <>
          <Text style={styles.error}>{dashboardErrorMessage(error, 'Impossible de charger la progression.')}</Text>
          <Pressable accessibilityRole="button" onPress={refresh}>
            <Text style={styles.action}>Réessayer</Text>
          </Pressable>
        </>
      ) : (
        <View style={styles.card}>
          <Text style={styles.heading}>
            Calories consommées
          </Text>

          {days.every(day => day.calories === null) && (
            <Text style={styles.empty}>
              Aucun repas enregistré sur ces sept jours.
            </Text>
          )}

          <View style={styles.chart}>
            {days.map(day => {
              const height = ((day.calories ?? 0) / maxCalories) * 150;

              return (
                <View key={day.date} style={styles.column}>
                  <Text style={styles.value}>
                    {day.calories === null ? '–' : Math.round(day.calories)}
                  </Text>

                  <View
                    style={[
                      styles.bar,
                      { height },
                    ]}
                  />

                  <Text style={styles.date}>
                    {day.date.slice(5)}
                  </Text>
                </View>
              );
            })}
          </View>
          {days.some(day => day.calories === null) && days.some(day => day.calories !== null) && (
            <Text style={styles.empty}>– Jour sans repas enregistré</Text>
          )}
        </View>
      )}

      <Text style={styles.fitness}>
        Les statistiques sportives seront disponibles après l’intégration du module Fitness.
      </Text>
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
    marginBottom: 24,
  },

  card: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
  },

  heading: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#12372B',
    marginBottom: 20,
  },

  chart: {
    height: 210,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
  },

  column: {
    flex: 1,
    alignItems: 'center',
  },

  bar: {
    width: 24,
    backgroundColor: '#147D59',
    borderRadius: 5,
  },

  value: {
    fontSize: 11,
    color: '#12372B',
    marginBottom: 8,
  },

  date: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 8,
  },

  action: {
    color: '#147D59',
    fontWeight: '600',
    marginTop: 12,
  },

  fitness: {
    color: '#64748B',
    marginTop: 24,
    marginBottom: 20,
  },

  error: {
    color: '#B42318',
  },

  empty: {
    color: '#64748B',
    marginBottom: 16,
  },
});
