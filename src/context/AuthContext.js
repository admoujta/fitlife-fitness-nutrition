import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { lockEnabled } from '../services/tokenStore';
import { expired, idleLimit, challenge, retryLock } from './biometrics';
import { setProtection, clearSession, hasSession, login, onSessionExpired } from '../services/api';
import { getAccount, updateProfile } from '../services/accountService';
import { authErrorMessage } from '../screens/auth/authMessages';

const AuthContext = createContext(null);
const guest = { status: 'guest', user: null, message: '' };

export function AuthProvider({ children }) {
  const [state, setState] = useState({ ...guest, status: 'loading' });
  const revision = useRef(0);

  const [protectedSession, setProtected] = useState(false);
  const last = useRef(0);
  const checking = useRef(false);
  const lockSession = useCallback(() => {
    setState((current) => (current.status === 'member' ? { ...current, status: 'locked' } : current));
  }, []);
  const resetIdleClock = useCallback(() => {
    last.current = Date.now();
  }, []);
  const touch = useCallback(() => {
    const now = Date.now();
    // The OS can suspend timers. A first tap on resume must not reset an expired lock.
    if (protectedSession && expired(last.current, now)) lockSession();
    else last.current = now;
  }, [protectedSession, lockSession]);

  useEffect(() => {
    if (state.status !== 'member' || !protectedSession) return;
    let timer;
    function monitor() {
      clearTimeout(timer);
      const now = Date.now();
      if (expired(last.current, now)) {
        lockSession();
      } else {
        timer = setTimeout(monitor, idleLimit - (now - last.current));
      }
    }
    monitor();
    const sub = AppState.addEventListener('change', monitor);
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, [state.status, protectedSession, lockSession]);

  async function unlock() {
    if (checking.current) return;
    checking.current = true;
    const attempt = revision.current;
    try {
      if (!state.user) return await checkSession();
      const issue = await challenge().catch(() => retryLock);
      if (revision.current !== attempt) return;
      if (issue) setState((current) => ({ ...current, message: issue }));
      else {
        resetIdleClock();
        setState((current) =>
          current.status === 'locked' ? { ...current, message: '', status: 'member' } : current,
        );
      }
    } catch {
      // Stay locked. The password flow remains available.
    } finally {
      checking.current = false;
    }
  }

  async function toggleProtection() {
    const attempt = revision.current;
    const issue = await challenge(!protectedSession);
    if (issue || revision.current !== attempt) return issue || retryLock;
    await setProtection(!protectedSession);
    if (revision.current !== attempt) return retryLock;
    resetIdleClock();
    setProtected(!protectedSession);
    return '';
  }

  // Only the current attempt may publish an identity, including after logout.
  const checkSession = useCallback(async () => {
    const attempt = ++revision.current;
    setState((current) => (current.status === 'guest' ? current : { ...guest, status: 'loading' }));
    let enabled = false;
    try {
      enabled = await lockEnabled();
      if (attempt !== revision.current) return;
      const present = await hasSession();
      if (attempt !== revision.current) return;
      const user = present ? await getAccount() : null;
      if (attempt !== revision.current) return;
      resetIdleClock();
      setProtected(enabled);
      setState(user ? { user, status: 'member', message: '' } : guest);
    } catch (error) {
      if (attempt !== revision.current) return;
      if (enabled && error.code === 'storage_error') {
        setState({ ...guest, status: 'locked', message: retryLock });
      } else if (error.status === 401) {
        await clearSession().catch(() => {});
        if (attempt === revision.current)
          setState({ ...guest, message: 'Ta session a expiré. Reconnecte-toi.' });
      } else setState({ ...guest, status: 'error', message: authErrorMessage(error) });
    }
  }, [resetIdleClock]);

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
      await clearSession({ revoke: true });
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
    <AuthContext.Provider
      value={{
        ...state,
        touch,
        unlock,
        protectedSession,
        toggleProtection,
        signIn,
        signOut,
        saveProfile,
        checkSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth requires AuthProvider');
  return context;
}
