import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, loadSession, setSession, setUnauthorizedHandler } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  const logout = useCallback(async () => {
    await setSession(null);
    setUser(null);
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
      try {
        const { token } = await loadSession();
        if (token) await refreshProfile();
      } catch {
        await setSession(null);
      } finally {
        setReady(true);
      }
    })();
  }, [refreshProfile]);

  const login = useCallback(async (email, password) => {
    const res = await api('/employee/login', { method: 'POST', body: { email: email.trim().toLowerCase(), password } });
    await setSession(res.token);
    setUser(res.employee);
    return res.employee;
  }, []);

  const value = useMemo(() => ({ user, ready, login, logout, refreshProfile }), [user, ready, login, logout, refreshProfile]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
