
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import PlaceholderScreen from '../screens/PlaceholderScreen';
import NutritionScreen from '../screens/nutrition/NutritionScreen';

const Tab = createBottomTabNavigator();

export default function AppNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: '#16A34A',
        tabBarInactiveTintColor: '#64748B',
        headerTitleAlign: 'center',
      }}
    >
      <Tab.Screen
        name="Accueil"
        component={PlaceholderScreen}
      />
      <Tab.Screen
        name="Entraînements"
        component={PlaceholderScreen}
      />
      <Tab.Screen
        name="Nutrition"
        component={NutritionScreen}
      />
      <Tab.Screen
        name="Progression"
        component={PlaceholderScreen}
      />
    </Tab.Navigator>
  );
}
