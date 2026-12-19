import React from 'react';
import { Pressable, Text } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

// Écrans existants
import NutritionScreen from '../screens/nutrition/NutritionScreen';
import WorkoutsNavigator from './WorkoutsNavigator';

// Module 4 — Dashboard & Progress
import HomeScreen from '../screens/dashboard/HomeScreen';
import ProgressScreen from '../screens/dashboard/ProgressScreen';
import GoalsScreen from '../screens/dashboard/GoalsScreen';

const Tab = createBottomTabNavigator();

export default function AppNavigator({ onLogout }) {
  return (
    <Tab.Navigator
      initialRouteName="Accueil"
      screenOptions={{
        tabBarActiveTintColor: '#147D59',
        tabBarInactiveTintColor: '#64748B',

        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: '#E2EBE5',
          height: 65,
          paddingBottom: 8,
          paddingTop: 8,
        },

        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },

        headerStyle: {
          backgroundColor: '#FFFFFF',
        },

        headerTintColor: '#12372B',
        headerTitleAlign: 'center',
        headerRight: () => (
          <Pressable accessibilityRole="button" onPress={onLogout} style={{ paddingHorizontal: 12, paddingVertical: 10 }}>
            <Text style={{ color: '#147D59', fontWeight: '600' }}>Déconnexion</Text>
          </Pressable>
        ),
      }}
    >
      {/* MODULE 4 — DASHBOARD */}
      <Tab.Screen
        name="Accueil"
        component={HomeScreen}
        options={{
          title: 'Accueil',
        }}
      />

      {/* MODULE 2 — FITNESS */}
      <Tab.Screen
        name="Entraînements"
        component={WorkoutsNavigator}
        options={{
          title: 'Entraînements',
        }}
      />

      {/* MODULE 3 — NUTRITION */}
      <Tab.Screen
        name="Nutrition"
        component={NutritionScreen}
        options={{
          title: 'Nutrition',
        }}
      />

      {/* MODULE 4 — PROGRESSION */}
      <Tab.Screen
        name="Progression"
        component={ProgressScreen}
        options={{
          title: 'Progression',
        }}
      />

      {/* MODULE 4 — OBJECTIFS */}
      <Tab.Screen
        name="Objectifs"
        component={GoalsScreen}
        options={{
          title: 'Mes objectifs',
        }}
      />
    </Tab.Navigator>
  );
}
