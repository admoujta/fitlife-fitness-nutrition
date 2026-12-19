import useReminders from '../reminders/useReminders';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { clearSession, hasSession, login, onSessionExpired } from '../services/api';
import { getAccount, updateProfile } from '../services/accountService';
import { authErrorMessage } from '../screens/auth/authMessages';

const AuthContext = createContext(null);
const guest = { status: 'guest', user: null, message: '' };

export function AuthProvider({ children }) {
  const [state, setState] = useState({ ...guest, status: 'loading' });
  const revision = useRef(0);
  useReminders(state.status, state.user?.id);

  // Only the current attempt may publish an identity, including after logout.
  const checkSession = useCallback(async () => {
    const attempt = ++revision.current;
    setState((current) => (current.status === 'guest' ? current : { ...guest, status: 'loading' }));
    try {
      const present = await hasSession();
      if (attempt !== revision.current) return;
      const user = present ? await getAccount() : null;
      if (attempt === revision.current) setState(user ? { user, status: 'member', message: '' } : guest);
    } catch (error) {
      if (attempt !== revision.current) return;
      if (error.status === 401) {
        await clearSession().catch(() => {});
        if (attempt === revision.current)
          setState({ ...guest, message: 'Ta session a expiré. Reconnecte-toi.' });
      } else setState({ ...guest, status: 'error', message: authErrorMessage(error) });
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onSessionExpired(() => {
      revision.current++;
      setState({ ...guest, message: 'Ta session a expiré. Reconnecte-toi.' });
    });
    let active = true;
    Promise.resolve().then(() => {
      if (active) checkSession();
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [checkSession]);

  async function signIn(credentials) {
    const attempt = ++revision.current;
    await login(credentials);
    if (attempt === revision.current) await checkSession();
  }

  async function signOut() {
    const attempt = ++revision.current;
    try {
      await clearSession();
      if (attempt === revision.current) setState(guest);
    } catch (error) {
      if (attempt === revision.current) setState({ ...guest, message: authErrorMessage(error) });
    }
  }

  async function saveProfile(fields) {
    const attempt = revision.current;
    const profile = await updateProfile(fields);
    if (attempt === revision.current)
      setState((current) => ({ ...current, user: { ...current.user, ...profile } }));
  }

  return (
    <AuthContext.Provider value={{ ...state, signIn, signOut, saveProfile, checkSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth requires AuthProvider');
  return context;
}
