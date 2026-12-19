
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

import {
  api,
  login,
  clearSession,
  onSessionExpired,
} from '../services/api';

const AuthContext = createContext(null);

function isAuthenticationError(error) {
  return (
    error.code === 'session_expired' ||
    error.status === 401 ||
    error.response?.status === 401
  );
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading');

  // Fetch the currently authenticated user
  const fetchCurrentUser = useCallback(async () => {
    const { data } = await api.get('auth/me/');

    setUser(data);
    setStatus('authenticated');

    return data;
  }, []);

  // Check the existing session when the app starts
  const checkSession = useCallback(async () => {
    setStatus('loading');

    try {
      await fetchCurrentUser();
    } catch (error) {
      setUser(null);

      if (isAuthenticationError(error)) {
        setStatus('unauthenticated');
      } else {
        setStatus('error');
      }
    }
  }, [fetchCurrentUser]);

  useEffect(() => {
    const unsubscribe = onSessionExpired(() => {
        setUser(null);
        setStatus('unauthenticated');
    });

    Promise.resolve().then(checkSession);

    return unsubscribe;
    }, [checkSession]);

  // Sign in
  const signIn = useCallback(async (credentials) => {
    setStatus('loading');

    try {
      await login(credentials);
    } catch (error) {
      setUser(null);
      setStatus('unauthenticated');
      throw error;
    }

    try {
      await fetchCurrentUser();
    } catch (error) {
      setUser(null);

      if (isAuthenticationError(error)) {
        setStatus('unauthenticated');
      } else {
        setStatus('error');
      }

      throw error;
    }
  }, [fetchCurrentUser]);

  // Sign out
  const signOut = useCallback(async () => {
    try {
      await clearSession();
    } finally {
      setUser(null);
      setStatus('unauthenticated');
    }
  }, []);

  const value = {
    user,
    status,
    isLoading: status === 'loading',
    isAuthenticated: status === 'authenticated',
    signIn,
    signOut,
    checkSession,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used inside an AuthProvider'
    );
  }

  return context;
}
