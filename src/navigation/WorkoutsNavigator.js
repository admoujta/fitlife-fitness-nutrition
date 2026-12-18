import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import WorkoutsScreen from '../screens/workouts/WorkoutsScreen';
import ExerciseCatalogScreen from '../screens/workouts/ExerciseCatalogScreen';
import CreateWorkoutScreen from '../screens/workouts/CreateWorkoutScreen';
import WorkoutDetailsScreen from '../screens/workouts/WorkoutDetailsScreen';

const Stack = createNativeStackNavigator();

export default function WorkoutsNavigator() {
  return <Stack.Navigator screenOptions={{ headerTitleAlign: 'center', headerTintColor: '#147D59' }}>
    <Stack.Screen name="Mes entraînements" component={WorkoutsScreen} />
    <Stack.Screen name="Exercices" component={ExerciseCatalogScreen} />
    <Stack.Screen name="Nouvelle séance" component={CreateWorkoutScreen} />
    <Stack.Screen name="Détail" component={WorkoutDetailsScreen} />
  </Stack.Navigator>;
}
