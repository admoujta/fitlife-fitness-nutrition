
import React from 'react';
import {
  createBottomTabNavigator,
} from '@react-navigation/bottom-tabs';

import {
  Pressable,
  Text,
  StyleSheet,
} from 'react-native';

// Existing screens
import PlaceholderScreen from '../screens/PlaceholderScreen';
import NutritionScreen from '../screens/nutrition/NutritionScreen';

// Module 4 — Dashboard & Progress
import HomeScreen from '../screens/dashboard/HomeScreen';
import ProgressScreen from '../screens/dashboard/ProgressScreen';
import GoalsScreen from '../screens/dashboard/GoalsScreen';

const Tab = createBottomTabNavigator();

export default function AppNavigator({ navigation }) {
  const openProfile = () => {
    navigation.navigate('Profile');
  };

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
          <Pressable
            onPress={openProfile}
            style={styles.profileButton}
          >
            <Text style={styles.profileButtonText}>
              Profil
            </Text>
          </Pressable>
        ),
      }}
    >
      <Tab.Screen
        name="Accueil"
        component={HomeScreen}
        options={{
          title: 'Accueil',
        }}
      />

      <Tab.Screen
        name="Entraînements"
        component={PlaceholderScreen}
        options={{
          title: 'Entraînements',
        }}
      />

      <Tab.Screen
        name="Nutrition"
        component={NutritionScreen}
        options={{
          title: 'Nutrition',
        }}
      />

      <Tab.Screen
        name="Progression"
        component={ProgressScreen}
        options={{
          title: 'Progression',
        }}
      />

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

const styles = StyleSheet.create({
  profileButton: {
    marginRight: 15,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#E8F5EF',
    borderRadius: 8,
  },

  profileButtonText: {
    color: '#147D59',
    fontWeight: 'bold',
    fontSize: 14,
  },
});
