
import React, {
  useCallback,
  useEffect,
  useState,
} from 'react';

import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';

import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const FITNESS_GOALS = [
  { value: 'weight_loss', label: 'Perte de poids' },
  { value: 'muscle_gain', label: 'Prise de muscle' },
  { value: 'maintenance', label: 'Maintien du poids' },
  { value: 'general_fitness', label: 'Forme générale' },
];

const ACTIVITY_LEVELS = [
  { value: 'beginner', label: 'Débutant' },
  { value: 'intermediate', label: 'Intermédiaire' },
  { value: 'advanced', label: 'Avancé' },
];

export default function ProfileScreen() {
  const { signOut, user } = useAuth();

  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    fitness_goal: 'general_fitness',
    activity_level: 'beginner',
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [showLogoutConfirmation, setShowLogoutConfirmation] =
    useState(false);

  const loadProfile = useCallback(async () => {
    try {
      setError('');

      const { data } = await api.get('profile/');

      setForm({
        first_name: data.first_name || '',
        last_name: data.last_name || '',
        email: data.email || '',
        fitness_goal: data.fitness_goal || 'general_fitness',
        activity_level: data.activity_level || 'beginner',
      });
    } catch (err) {
      setError(
        err.message || 'Impossible de charger le profil.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(loadProfile);
  }, [loadProfile]);

  const updateField = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setMessage('');
    setError('');
  };

  const handleSave = async () => {
    setMessage('');
    setError('');

    if (!form.email.trim()) {
      setError('Veuillez saisir votre email.');
      return;
    }

    try {
      setSaving(true);

      const { data } = await api.patch('profile/', {
        ...form,
        email: form.email.trim(),
      });

      setForm({
        first_name: data.first_name || '',
        last_name: data.last_name || '',
        email: data.email || '',
        fitness_goal: data.fitness_goal,
        activity_level: data.activity_level,
      });

      setMessage('Votre profil a été mis à jour avec succès.');
    } catch (err) {
      const details = err.data || err.response?.data;

      const text =
        details && typeof details === 'object'
          ? Object.entries(details)
              .map(([field, messages]) => {
                const description = Array.isArray(messages)
                  ? messages.join(', ')
                  : String(messages);

                return `${field}: ${description}`;
              })
              .join('\n')
          : err.message || 'Impossible de sauvegarder le profil.';

      setError(text);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      setError('');
      await signOut();
    } catch (err) {
      setError(
        err.message || 'Impossible de se déconnecter.'
      );
      setLoggingOut(false);
      setShowLogoutConfirmation(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#147D59" />
        <Text style={styles.infoText}>
          Chargement du profil...
        </Text>
      </View>
    );
  }

  if (error && !form.email) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error}</Text>

        <Pressable style={styles.button} onPress={loadProfile}>
          <Text style={styles.buttonText}>Réessayer</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <Text style={styles.title}>Mon profil</Text>
        <Text style={styles.subtitle}>
          Gérez vos informations personnelles et vos objectifs.
        </Text>
      </View>

      {message ? (
        <View style={styles.successBox}>
          <Text style={styles.successText}>{message}</Text>
        </View>
      ) : null}

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>
          Informations personnelles
        </Text>

        <Text style={styles.label}>Nom d&apo;utilisateur</Text>
        <TextInput
          style={[styles.input, styles.disabledInput]}
          value={user?.username || ''}
          editable={false}
        />

        <Text style={styles.label}>Prénom</Text>
        <TextInput
          style={styles.input}
          value={form.first_name}
          onChangeText={(value) =>
            updateField('first_name', value)
          }
          placeholder="Votre prénom"
        />

        <Text style={styles.label}>Nom</Text>
        <TextInput
          style={styles.input}
          value={form.last_name}
          onChangeText={(value) =>
            updateField('last_name', value)
          }
          placeholder="Votre nom"
        />

        <Text style={styles.label}>Email</Text>
        <TextInput
          style={styles.input}
          value={form.email}
          onChangeText={(value) =>
            updateField('email', value)
          }
          placeholder="Votre email"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Objectif fitness</Text>

        {FITNESS_GOALS.map((goal) => (
          <Pressable
            key={goal.value}
            style={[
              styles.option,
              form.fitness_goal === goal.value &&
                styles.selectedOption,
            ]}
            onPress={() =>
              updateField('fitness_goal', goal.value)
            }
          >
            <Text
              style={[
                styles.optionText,
                form.fitness_goal === goal.value &&
                  styles.selectedOptionText,
              ]}
            >
              {goal.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Niveau d&apos;activité</Text>

        {ACTIVITY_LEVELS.map((level) => (
          <Pressable
            key={level.value}
            style={[
              styles.option,
              form.activity_level === level.value &&
                styles.selectedOption,
            ]}
            onPress={() =>
              updateField('activity_level', level.value)
            }
          >
            <Text
              style={[
                styles.optionText,
                form.activity_level === level.value &&
                  styles.selectedOptionText,
              ]}
            >
              {level.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <Pressable
        style={[styles.button, saving && styles.disabledButton]}
        onPress={handleSave}
        disabled={saving}
      >
        {saving ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>
            Enregistrer les modifications
          </Text>
        )}
      </Pressable>

      {!showLogoutConfirmation ? (
        <Pressable
          style={styles.logoutButton}
          onPress={() => setShowLogoutConfirmation(true)}
          disabled={loggingOut}
        >
          <Text style={styles.logoutText}>
            Se déconnecter
          </Text>
        </Pressable>
      ) : (
        <View style={styles.confirmBox}>
          <Text style={styles.confirmText}>
            Voulez-vous vraiment vous déconnecter ?
          </Text>

          <View style={styles.confirmActions}>
            <Pressable
              style={styles.cancelButton}
              onPress={() => setShowLogoutConfirmation(false)}
              disabled={loggingOut}
            >
              <Text style={styles.cancelText}>Annuler</Text>
            </Pressable>

            <Pressable
              style={styles.confirmButton}
              onPress={handleLogout}
              disabled={loggingOut}
            >
              {loggingOut ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.confirmButtonText}>
                  Confirmer
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F8F6',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#F5F8F6',
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 27,
    fontWeight: 'bold',
    color: '#12372B',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#64748B',
    lineHeight: 21,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 18,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#E2EBE5',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#12372B',
    marginBottom: 18,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#12372B',
    marginBottom: 7,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2EBE5',
    borderRadius: 10,
    padding: 13,
    fontSize: 15,
    marginBottom: 17,
    color: '#12372B',
  },
  disabledInput: {
    backgroundColor: '#F1F5F3',
    color: '#64748B',
  },
  option: {
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2EBE5',
    marginBottom: 10,
  },
  selectedOption: {
    backgroundColor: '#E8F5EF',
    borderColor: '#147D59',
  },
  optionText: {
    color: '#334155',
    fontSize: 14,
  },
  selectedOptionText: {
    color: '#147D59',
    fontWeight: 'bold',
  },
  button: {
    backgroundColor: '#147D59',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 5,
  },
  disabledButton: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 15,
  },
  logoutButton: {
    borderWidth: 1,
    borderColor: '#DC2626',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 15,
  },
  logoutText: {
    color: '#DC2626',
    fontWeight: 'bold',
    fontSize: 15,
  },
  infoText: {
    marginTop: 12,
    color: '#64748B',
  },
  successBox: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#86EFAC',
    borderRadius: 10,
    padding: 14,
    marginBottom: 18,
  },
  successText: {
    color: '#166534',
    fontSize: 14,
    lineHeight: 21,
  },
  errorBox: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: 10,
    padding: 14,
    marginBottom: 18,
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
  confirmBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DC2626',
    borderRadius: 12,
    padding: 16,
    marginTop: 15,
  },
  confirmText: {
    color: '#12372B',
    fontSize: 14,
    marginBottom: 14,
  },
  confirmActions: {
    flexDirection: 'row',
    gap: 10,
  },
  cancelButton: {
    flex: 1,
    padding: 13,
    borderRadius: 9,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
  },
  cancelText: {
    color: '#334155',
    fontWeight: 'bold',
  },
  confirmButton: {
    flex: 1,
    padding: 13,
    borderRadius: 9,
    backgroundColor: '#DC2626',
    alignItems: 'center',
  },
  confirmButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});
