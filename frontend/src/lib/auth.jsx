import { createContext, useContext, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { apiGet, getToken, setToken } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();

  // A temporary (admin-generated) password may only open the
  // set-new-password page until the student sets their own password.
  useEffect(() => {
    if (user?.mustChangePassword && location.pathname !== '/set-new-password') {
      navigate('/set-new-password', { replace: true });
    }
  }, [user, location.pathname, navigate]);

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
