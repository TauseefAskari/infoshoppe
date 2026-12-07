import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthContext } from './authContext';
import { apiGet, apiRequest } from '../services/api';

const TOKEN_KEY = 'info-shoppee-auth-token';
const USER_KEY = 'info-shoppee-auth-user';

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem(USER_KEY)); } catch { return null; }
  });
  const [isLoading, setIsLoading] = useState(Boolean(token));

  useEffect(() => {
    if (!token) return;
    let active = true;
    apiGet('/auth/me', { token }).then(({ data }) => {
      if (!active) return;
      localStorage.setItem(USER_KEY, JSON.stringify(data));
      setUser(data);
    }).catch(() => {
      if (!active) return;
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      setToken(null);
      setUser(null);
    }).finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [token]);

  const login = useCallback(async (email, password) => {
    const { data } = await apiRequest('/auth/login', { method: 'POST', body: { email, password } });
    localStorage.setItem(TOKEN_KEY, data.token);
    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (name, email, password) => {
    const { data } = await apiRequest('/auth/register', { method: 'POST', body: { name, email, password } });
    localStorage.setItem(TOKEN_KEY, data.token);
    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    if (token) await apiRequest('/auth/logout', { method: 'POST', token }).catch(() => {});
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  }, [token]);

  const updateUser = useCallback((nextUser) => {
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    setUser(nextUser);
  }, []);

  const value = useMemo(() => ({
    user, token, isAuthenticated: Boolean(token && user), isLoading, login, register, logout, updateUser,
  }), [user, token, isLoading, login, register, logout, updateUser]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
