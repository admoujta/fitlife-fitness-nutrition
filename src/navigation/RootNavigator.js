
import React from 'react';

import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';

import { useAuth } from '../context/AuthContext';

import AuthNavigator from './AuthNavigator';
import MainNavigator from './MainNavigator';

export default function RootNavigator() {
  const {
    isLoading,
    isAuthenticated,
    status,
    checkSession,
  } = useAuth();

  // Vérification de la session
  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#147D59" />

        <Text style={styles.loadingText}>
          Chargement...
        </Text>
      </View>
    );
  }

  // Erreur de connexion au serveur
  if (status === 'error') {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorTitle}>
          Impossible de se connecter au serveur
        </Text>

        <Text style={styles.errorText}>
          Vérifiez votre connexion Internet et réessayez.
        </Text>

        <Pressable
          style={styles.button}
          onPress={checkSession}
        >
          <Text style={styles.buttonText}>
            Réessayer
          </Text>
        </Pressable>
      </View>
    );
  }

  // Utilisateur connecté
  if (isAuthenticated) {
    return <MainNavigator />;
  }

  // Utilisateur non connecté
  return <AuthNavigator />;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#F5F8F6',
  },

  loadingText: {
    marginTop: 12,
    color: '#64748B',
  },

  errorTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#12372B',
    textAlign: 'center',
    marginBottom: 12,
  },

  errorText: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 24,
  },

  button: {
    backgroundColor: '#147D59',
    paddingVertical: 14,
    paddingHorizontal: 30,
    borderRadius: 12,
  },

  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});
