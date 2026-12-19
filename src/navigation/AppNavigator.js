import { ConfirmProvider } from '../components/ui/Confirm';
import React, { useState } from 'react';
import { SmartHeader, CustomTabBar, AppearanceFade } from './Chrome';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';

import { ThemeProvider, useFitTheme } from '../context/ThemeContext';
import { Button, Sheet } from '../components/ui';
import NutritionScreen from '../screens/nutrition/NutritionScreen';
import WorkoutsNavigator from './WorkoutsNavigator';
import HomeScreen from '../screens/dashboard/HomeScreen';
import ProgressScreen from '../screens/dashboard/ProgressScreen';
import GoalsScreen from '../screens/dashboard/GoalsScreen';

const Tab = createBottomTabNavigator();

function Navigation({ openProfile }) {
  const { theme, preference, selectTheme, reducedMotion } = useFitTheme();
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  return (
    <>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      <Tab.Navigator
        initialRouteName="Accueil"
        tabBar={(props) => <CustomTabBar {...props} />}
        screenOptions={{
          sceneStyle: { backgroundColor: theme.background },
          animation: reducedMotion ? 'none' : 'fade',
          header: () => <SmartHeader onAppearance={() => setAppearanceOpen(true)} onProfile={openProfile} />,
        }}
      >
        <Tab.Screen name="Accueil" component={HomeScreen} />
        <Tab.Screen name="Entraînements" component={WorkoutsNavigator} />
        <Tab.Screen name="Nutrition" component={NutritionScreen} />
        <Tab.Screen name="Progression" component={ProgressScreen} />
        <Tab.Screen name="Objectifs" component={GoalsScreen} />
      </Tab.Navigator>
      <AppearanceFade />
      <Sheet visible={appearanceOpen} title="Apparence" onClose={() => setAppearanceOpen(false)}>
        {[
          ['light', 'Clair', 'sunny-outline'],
          ['dark', 'Sombre', 'moon-outline'],
          ['system', 'Automatique', 'contrast-outline'],
        ].map(([value, label, icon]) => (
          <Button
            key={value}
            label={label}
            icon={preference === value ? 'checkmark' : icon}
            secondary={preference !== value}
            onPress={() => {
              selectTheme(value);
              setAppearanceOpen(false);
            }}
          />
        ))}
      </Sheet>
    </>
  );
}

export default function AppNavigator({ navigation }) {
  return (
    <ThemeProvider>
      <ConfirmProvider>
        <Navigation openProfile={() => navigation.navigate('Profile')} />
      </ConfirmProvider>
    </ThemeProvider>
  );
}
