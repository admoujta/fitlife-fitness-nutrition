import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';

import { getDailySummary } from '../../services/nutritionService';

export default function ProgressScreen() {
  const [days, setDays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function loadProgress() {
      try {
        const today = new Date();
        const dates = [];

        for (let i = 6; i >= 0; i--) {
          const date = new Date(Date.UTC(
            today.getUTCFullYear(),
            today.getUTCMonth(),
            today.getUTCDate() - i
          ));

          dates.push(date.toISOString().slice(0, 10));
        }

        const results = await Promise.all(
          dates.map(date =>
            getDailySummary(date, controller.signal)
          )
        );

        if (controller.signal.aborted) return;

        const progress = results.map((result, index) => ({
          date: dates[index],
          calories: Number(result.totals.calories),
        }));

        setDays(progress);
      } catch (err) {
        if (controller.signal.aborted) return;

        if (err?.status === 401 || err?.code === 'session_expired') {
          setError('Connecte-toi pour consulter ta progression.');
        } else {
          setError('Impossible de charger la progression.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadProgress();

    return () => controller.abort();
  }, []);

  const maxCalories = Math.max(
    1,
    ...days.map(day => day.calories)
  );

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>
        Ma progression
      </Text>

      <Text style={styles.subtitle}>
        Évolution des calories sur les 7 derniers jours
      </Text>

      {loading ? (
        <ActivityIndicator size="large" color="#147D59" />
      ) : error ? (
        <Text style={styles.error}>{error}</Text>
      ) : (
        <View style={styles.card}>
          <Text style={styles.heading}>
            Calories consommées
          </Text>

          {days.every(day => day.calories === 0) && (
            <Text style={styles.empty}>
              Aucun repas enregistré cette semaine.
            </Text>
          )}

          <View style={styles.chart}>
            {days.map(day => {
              const height =
                (day.calories / maxCalories) * 150;

              return (
                <View key={day.date} style={styles.column}>
                  <Text style={styles.value}>
                    {Math.round(day.calories)}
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
        </View>
      )}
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

  error: {
    color: '#B42318',
  },

  empty: {
    color: '#64748B',
    marginBottom: 16,
  },
});