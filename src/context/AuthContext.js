import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { lockEnabled } from '../services/tokenStore';
import { expired, idleLimit, verify } from './biometrics';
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
  const touch = useCallback(() => {
    last.current = Date.now();
  }, []);

  useEffect(() => {
    if (state.status !== 'member' || !protectedSession) return;
    let timer;
    function monitor() {
      clearTimeout(timer);
      const now = Date.now();
      if (expired(last.current, now)) {
        setState((current) => (current.status === 'member' ? { ...current, status: 'locked' } : current));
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
  }, [state.status, protectedSession]);

  async function unlock() {
    if (checking.current) return;
    checking.current = true;
    const attempt = revision.current;
    try {
      if ((await verify()) && revision.current === attempt) {
        touch();
        setState((current) => (current.status === 'locked' ? { ...current, status: 'member' } : current));
      }
    } catch {
      // Stay locked. The password flow remains available.
    } finally {
      checking.current = false;
    }
  }

  async function toggleProtection() {
    const attempt = revision.current;
    if (!(await verify()) || revision.current !== attempt) return false;
    await setProtection(!protectedSession);
    if (revision.current !== attempt) return false;
    touch();
    setProtected(!protectedSession);
    return true;
  }

  // Only the current attempt may publish an identity, including after logout.
  const checkSession = useCallback(async () => {
    const attempt = ++revision.current;
    setState((current) => (current.status === 'guest' ? current : { ...guest, status: 'loading' }));
    try {
      const enabled = await lockEnabled();
      if (attempt !== revision.current) return;
      const present = await hasSession();
      if (attempt !== revision.current) return;
      const user = present ? await getAccount() : null;
      if (attempt !== revision.current) return;
      last.current = Date.now();
      setProtected(enabled);
      setState(user ? { user, status: 'member', message: '' } : guest);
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
