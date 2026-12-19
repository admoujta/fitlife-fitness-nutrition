import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useFitTheme } from '../context/ThemeContext';
import WorkoutsScreen from '../screens/workouts/WorkoutsScreen';
import ExerciseCatalogScreen from '../screens/workouts/ExerciseCatalogScreen';
import CreateWorkoutScreen from '../screens/workouts/CreateWorkoutScreen';
import WorkoutDetailsScreen from '../screens/workouts/WorkoutDetailsScreen';

const Stack = createNativeStackNavigator();

export default function WorkoutsNavigator() {
  const { theme, reducedMotion } = useFitTheme();
  return (
    <Stack.Navigator
      screenOptions={{
        headerTitleAlign: 'center',
        headerTintColor: theme.primary,
        headerStyle: { backgroundColor: theme.surface },
        headerTitleStyle: { color: theme.text },
        contentStyle: { backgroundColor: theme.background },
        animation: reducedMotion ? 'none' : 'default',
      }}
    >
      <Stack.Screen name="Mes entraînements" component={WorkoutsScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Exercices" component={ExerciseCatalogScreen} />
      <Stack.Screen name="Nouvelle séance" component={CreateWorkoutScreen} />
      <Stack.Screen name="Détail" component={WorkoutDetailsScreen} />
    </Stack.Navigator>
  );
}
