import React, { useEffect, useState } from 'react';
import {
  ScrollView,
  Text,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';

import StatCard from '../../components/dashboard/StatCard';
import { getDailySummary } from '../../services/nutritionService';

export default function HomeScreen() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    getDailySummary()
      .then((data) => {
        if (active) {
          setSummary(data);
        }
      })
      .catch((err) => {
        if (!active) return;

        if (err?.status === 401 || err?.code === 'session_expired') {
          setError('Connecte-toi pour voir tes statistiques.');
        } else {
          setError('Impossible de charger les statistiques Nutrition.');
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>FitLife Dashboard</Text>

      <Text style={styles.subtitle}>
        Résumé de ton activité quotidienne
      </Text>

      {loading ? (
        <ActivityIndicator size="large" color="#147D59" />
      ) : error ? (
        <Text style={styles.error}>{error}</Text>
      ) : (
        <>
          <StatCard
            title="Calories consommées"
            value={String(summary?.totals?.calories ?? 0)}
            unit="kcal"
          />

          <StatCard
            title="Protéines"
            value={String(summary?.totals?.protein ?? 0)}
            unit="g"
          />

          <StatCard
            title="Glucides"
            value={String(summary?.totals?.carbs ?? 0)}
            unit="g"
          />

          <StatCard
            title="Lipides"
            value={String(summary?.totals?.fat ?? 0)}
            unit="g"
          />
        </>
      )}

      <Text style={styles.sectionTitle}>
        Activité sportive
      </Text>

      <Text style={styles.info}>
        Les statistiques sportives seront disponibles
       après l’intégration du module Fitness.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#F2F7F4',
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

  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#12372B',
    marginTop: 24,
    marginBottom: 12,
  },

  info: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 20,
  },

  error: {
    color: '#B42318',
    marginBottom: 20,
  },
});