import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('sastaSafarToken'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('sastaSafarToken')));
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshUnreadCount = useCallback(async (activeToken) => {
    const tk = activeToken || localStorage.getItem('sastaSafarToken');
    if (!tk) {
      setUnreadCount(0);
      return;
    }
    try {
      const { data } = await api.get('/notifications');
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // Ignore notification fetch errors silently
    }
  }, []);

  const loadUser = useCallback(async () => {
    const storedToken = localStorage.getItem('sastaSafarToken');
    if (!storedToken) {
      setUser(null);
      setLoading(false);
      setUnreadCount(0);
      return;
    }

    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      setToken(storedToken);
      await refreshUnreadCount(storedToken);
    } catch {
      localStorage.removeItem('sastaSafarToken');
      setToken(null);
      setUser(null);
      setUnreadCount(0);
    } finally {
      setLoading(false);
    }
  }, [refreshUnreadCount]);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = async (identifier, password) => {
    const { data } = await api.post('/auth/login', { identifier, password });
    localStorage.setItem('sastaSafarToken', data.token);
    setToken(data.token);
    setUser(data.user);
    await refreshUnreadCount(data.token);
    return data;
  };

  const register = async (formData) => {
    const { data } = await api.post('/auth/register', formData);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('sastaSafarToken');
    setToken(null);
    setUser(null);
    setUnreadCount(0);
  };

  const updateUserState = (updatedUser) => {
    setUser(updatedUser);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        unreadCount,
        login,
        register,
        logout,
        loadUser,
        updateUserState,
        refreshUnreadCount
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
