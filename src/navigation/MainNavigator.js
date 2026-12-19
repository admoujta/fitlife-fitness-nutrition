
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import AppNavigator from './AppNavigator';
import ProfileScreen from '../screens/profile/ProfileScreen';

const Stack = createNativeStackNavigator();

export default function MainNavigator() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="MainTabs"
        component={AppNavigator}
        options={{
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          title: 'Mon profil',
          headerStyle: {
            backgroundColor: '#FFFFFF',
          },
          headerTintColor: '#12372B',
          headerTitleAlign: 'center',
        }}
      />
    </Stack.Navigator>
  );
}
