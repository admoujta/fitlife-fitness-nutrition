
import React, { useState } from 'react';

import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';

import { publicApi } from '../../services/api';

export default function RegisterScreen({ navigation }) {
  const [form, setForm] = useState({
    username: '',
    email: '',
    first_name: '',
    last_name: '',
    password: '',
    password_confirm: '',
  });

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const updateField = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setErrorMessage('');
    setSuccessMessage('');
  };

  const handleRegister = async () => {
    setErrorMessage('');
    setSuccessMessage('');

    const requiredFields = [
      'username',
      'email',
      'password',
      'password_confirm',
    ];

    const missingField = requiredFields.some(
      (field) => !form[field].trim()
    );

    if (missingField) {
      setErrorMessage(
        'Veuillez remplir tous les champs obligatoires.'
      );
      return;
    }

    if (form.password !== form.password_confirm) {
      setErrorMessage(
        'Les mots de passe ne correspondent pas.'
      );
      return;
    }

    try {
      setLoading(true);

      await publicApi.post('auth/register/', form);

      setSuccessMessage(
        'Votre compte a été créé avec succès ! Vous pouvez maintenant vous connecter.'
      );
    } catch (error) {
      const data = error.data || error.response?.data;

      const fieldLabels = {
        username: "Nom d'utilisateur",
        email: 'Email',
        password: 'Mot de passe',
        password_confirm: 'Confirmation du mot de passe',
        first_name: 'Prénom',
        last_name: 'Nom',
      };

      let message = 'Une erreur est survenue. Veuillez réessayer.';

      if (data && typeof data === 'object') {
        const errors = Object.entries(data).map(
          ([field, details]) => {
            const label = fieldLabels[field] || field;

            const description = Array.isArray(details)
              ? details.join('\n')
              : String(details);

            return `${label} : ${description}`;
          }
        );

        if (errors.length > 0) {
          message = errors.join('\n\n');
        }
      } else if (error.message) {
        message = error.message;
      }

      setErrorMessage(message);
    } finally {
      setLoading(false);
    }
  };

  const fields = [
    {
      key: 'username',
      label: "Nom d'utilisateur",
      placeholder: 'Votre nom utilisateur',
    },
    {
      key: 'email',
      label: 'Email',
      placeholder: 'exemple@email.com',
      keyboardType: 'email-address',
    },
    {
      key: 'first_name',
      label: 'Prénom',
      placeholder: 'Votre prénom',
    },
    {
      key: 'last_name',
      label: 'Nom',
      placeholder: 'Votre nom',
    },
    {
      key: 'password',
      label: 'Mot de passe',
      placeholder: 'Votre mot de passe',
      secureTextEntry: true,
    },
    {
      key: 'password_confirm',
      label: 'Confirmer le mot de passe',
      placeholder: 'Confirmez votre mot de passe',
      secureTextEntry: true,
    },
  ];

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={styles.logo}>FitLife</Text>

          <Text style={styles.title}>Créer un compte</Text>

          <Text style={styles.subtitle}>
            Rejoignez FitLife et commencez votre parcours fitness.
          </Text>
        </View>

        <View style={styles.form}>
          {errorMessage ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>
                {errorMessage}
              </Text>
            </View>
          ) : null}

          {successMessage ? (
            <View style={styles.successBox}>
              <Text style={styles.successText}>
                {successMessage}
              </Text>

              <Pressable
                style={styles.loginButton}
                onPress={() => navigation.navigate('Login')}
              >
                <Text style={styles.buttonText}>
                  Se connecter
                </Text>
              </Pressable>
            </View>
          ) : null}

          {!successMessage && (
            <>
              {fields.map((field) => (
                <View key={field.key}>
                  <Text style={styles.label}>
                    {field.label}
                  </Text>

                  <TextInput
                    style={styles.input}
                    placeholder={field.placeholder}
                    value={form[field.key]}
                    onChangeText={(value) =>
                      updateField(field.key, value)
                    }
                    secureTextEntry={
                      field.secureTextEntry || false
                    }
                    keyboardType={
                      field.keyboardType || 'default'
                    }
                    autoCapitalize={
                      field.key === 'email' ||
                      field.key === 'username'
                        ? 'none'
                        : 'words'
                    }
                    autoCorrect={false}
                  />
                </View>
              ))}

              <Pressable
                style={[
                  styles.button,
                  loading && styles.buttonDisabled,
                ]}
                onPress={handleRegister}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.buttonText}>
                    Créer mon compte
                  </Text>
                )}
              </Pressable>
            </>
          )}

          <View style={styles.loginContainer}>
            <Text style={styles.loginText}>
              Vous avez déjà un compte ?
            </Text>

            <Pressable
              onPress={() => navigation.navigate('Login')}
            >
              <Text style={styles.loginLink}>
                Se connecter
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F8F6',
  },

  content: {
    flexGrow: 1,
    padding: 24,
  },

  header: {
    alignItems: 'center',
    marginBottom: 30,
    marginTop: 20,
  },

  logo: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#147D59',
    marginBottom: 15,
  },

  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#12372B',
    marginBottom: 10,
  },

  subtitle: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 21,
  },

  form: {
    width: '100%',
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
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    marginBottom: 16,
  },

  button: {
    backgroundColor: '#147D59',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },

  buttonDisabled: {
    opacity: 0.7,
  },

  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },

  errorBox: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: 10,
    padding: 14,
    marginBottom: 20,
  },

  errorText: {
    color: '#B91C1C',
    fontSize: 14,
    lineHeight: 22,
  },

  successBox: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#86EFAC',
    borderRadius: 10,
    padding: 16,
    marginBottom: 20,
  },

  successText: {
    color: '#166534',
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
  },

  loginButton: {
    backgroundColor: '#147D59',
    padding: 14,
    borderRadius: 10,
    marginTop: 15,
  },

  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 5,
    marginTop: 22,
    marginBottom: 20,
  },

  loginText: {
    color: '#64748B',
    fontSize: 14,
  },

  loginLink: {
    color: '#147D59',
    fontSize: 14,
    fontWeight: 'bold',
  },
});
