import React from 'react';
import {
  ScrollView,
  Text,
  ActivityIndicator,
  Pressable,
  RefreshControl,
  StyleSheet,
} from 'react-native';

import StatCard from '../../components/dashboard/StatCard';
import { getGoals } from '../../services/dashboardService';
import { getDailySummary } from '../../services/nutritionService';
import { caloriesFromSummary, dashboardErrorMessage, isDashboardSessionError } from './dashboardValues';
import useDashboardLoad from './useDashboardLoad';

async function loadHome(signal) {
  const [nutrition, goals] = await Promise.allSettled([
    getDailySummary(undefined, signal),
    getGoals(signal),
  ]);
  const sessionFailure = [nutrition, goals].find(
    result => result.status === 'rejected' && isDashboardSessionError(result.reason),
  );
  if (sessionFailure) throw sessionFailure.reason;

  return { nutrition, goals };
}

export default function HomeScreen({ navigation }) {
  const { data, loading, error, refresh } = useDashboardLoad(loadHome);
  const summary = data?.nutrition.status === 'fulfilled' ? data.nutrition.value : null;
  const consumed = summary ? caloriesFromSummary(summary) : null;
  const goal = data?.goals.status === 'fulfilled' ? data.goals.value : null;
  const calorieTarget = goal?.daily_calorie_target;

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} />}
    >
      <Text style={styles.title}>FitLife Dashboard</Text>

      <Text style={styles.subtitle}>
        Résumé de ton activité quotidienne
      </Text>

      {loading ? (
        <ActivityIndicator size="large" color="#147D59" />
      ) : error ? (
        <Text style={styles.error}>{dashboardErrorMessage(error, 'Impossible de charger le tableau de bord.')}</Text>
      ) : (
        <>
          {data.nutrition.status === 'rejected' ? (
            <Text style={styles.error}>
              {dashboardErrorMessage(data.nutrition.reason, 'Impossible de charger les statistiques Nutrition.')}
            </Text>
          ) : consumed === null ? (
            <Text style={styles.info}>Aucun repas enregistré aujourd’hui.</Text>
          ) : (
            <>
              <StatCard title="Calories consommées" value={String(consumed)} unit="kcal" />
              <StatCard title="Protéines" value={String(summary.totals.protein)} unit="g" />
              <StatCard title="Glucides" value={String(summary.totals.carbs)} unit="g" />
              <StatCard title="Lipides" value={String(summary.totals.fat)} unit="g" />
            </>
          )}

          {data.goals.status === 'rejected' ? (
            <Text style={styles.error}>
              {dashboardErrorMessage(data.goals.reason, 'Impossible de charger tes objectifs.')}
            </Text>
          ) : goal ? (
            <>
              <StatCard title="Objectif calorique quotidien" value={String(calorieTarget)} unit="kcal" />
              {consumed !== null && (
                <Text style={styles.info}>
                  {consumed} kcal consommées sur {calorieTarget} kcal, soit {Math.round(consumed / calorieTarget * 100)} % de ton objectif.
                </Text>
              )}
            </>
          ) : (
            <Pressable accessibilityRole="button" onPress={() => navigation.navigate('Objectifs')}>
              <Text style={styles.action}>Définir mes objectifs</Text>
            </Pressable>
          )}
        </>
      )}

      {!loading && (error || data.nutrition.status === 'rejected' || data.goals.status === 'rejected') && (
        <Pressable accessibilityRole="button" onPress={refresh}>
          <Text style={styles.action}>Réessayer</Text>
        </Pressable>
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

  action: {
    color: '#147D59',
    fontWeight: '600',
    marginBottom: 16,
  },

  error: {
    color: '#B42318',
    marginBottom: 20,
  },
});