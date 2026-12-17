import { createContext, useContext, useEffect, useState } from 'react';
import { authAPI } from '../api/endpoints';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSession = async () => {
    const token = localStorage.getItem('findback_access_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await authAPI.me();
      setUser(data);
    } catch {
      localStorage.removeItem('findback_access_token');
      localStorage.removeItem('findback_refresh_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSession();
  }, []);

  const saveTokensAndUser = (tokenPayload) => {
    localStorage.setItem('findback_access_token', tokenPayload.access_token);
    localStorage.setItem('findback_refresh_token', tokenPayload.refresh_token);
    setUser(tokenPayload.user);
  };

  const login = async (credentials) => {
    const { data } = await authAPI.login(credentials);
    saveTokensAndUser(data);
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await authAPI.register(payload);
    saveTokensAndUser(data);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('findback_access_token');
    localStorage.removeItem('findback_refresh_token');
    setUser(null);
  };

  const roleName = user?.role?.name || null;

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        isAuthenticated: Boolean(user),
        roleName,
        isStaff: roleName === 'admin' || roleName === 'moderator',
        isAdmin: roleName === 'admin',
        login,
        register,
        logout,
        reloadUser: loadSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
