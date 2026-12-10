import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, loadSession, setRememberedEmail, setSession, setUnauthorizedHandler } from './api';
import { registerForPush, unregisterFromPush } from './push';

// Keep the splash up at least this long so the start-up loading screen
// doesn't just flash before the login screen appears.
const MIN_SPLASH_MS = 1200;

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  // Drop the user first so the app always returns to the login screen, even
  // if clearing the stored token fails.
  const logout = useCallback(async () => {
    // Stop this phone's notifications while the session is still valid.
    await Promise.race([unregisterFromPush(), new Promise((r) => setTimeout(r, 2500))]);
    setUser(null);
    try {
      await setSession(null);
    } catch {
      // storage unavailable; the in-memory token is already cleared
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    const me = await api('/employee/me');
    setUser(me);
    return me;
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setSession(null);
      setUser(null);
    });
    (async () => {
      const started = Date.now();
      try {
        const { token } = await loadSession();
        if (token) await refreshProfile();
      } catch {
        await setSession(null);
      } finally {
        const wait = MIN_SPLASH_MS - (Date.now() - started);
        if (wait > 0) await new Promise((r) => setTimeout(r, wait));
        setReady(true);
      }
    })();
  }, [refreshProfile]);

  const login = useCallback(async (email, password, { remember = true } = {}) => {
    // Email (lower-cased) or mobile number (spaces/dashes removed); the server accepts either.
    const t = email.trim();
    const cleanEmail = t.includes('@') ? t.toLowerCase() : t.replace(/[\s()-]/g, '');
    const res = await api('/employee/login', { method: 'POST', body: { email: cleanEmail, password } });
    await setSession(res.token, { remember });
    await setRememberedEmail(remember ? cleanEmail : null);
    setUser(res.employee);
    return res.employee;
  }, []);

  // Register this phone for HR alerts once someone is signed in.
  const userId = user?._id;
  useEffect(() => {
    if (userId) registerForPush();
  }, [userId]);

  const value = useMemo(() => ({ user, ready, login, logout, refreshProfile }), [user, ready, login, logout, refreshProfile]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
