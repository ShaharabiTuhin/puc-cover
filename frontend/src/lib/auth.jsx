import { createContext, useContext, useEffect, useState } from 'react';
import { apiGet, getToken, setToken } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!getToken()) {
      setLoading(false);
      return;
    }
    apiGet('/api/auth/me')
      .then(setUser)
      .catch(() => setToken(''))
      .finally(() => setLoading(false));
  }, []);

  const loginWith = (token, userData) => {
    setToken(token);
    setUser(userData);
  };

  const logout = () => {
    setToken('');
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, setUser, loading, loginWith, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
