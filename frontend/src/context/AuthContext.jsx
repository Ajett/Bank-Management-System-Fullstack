import React, { createContext, useContext, useState } from 'react';
import { authApi } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('ajeetbank_user');
    return saved ? JSON.parse(saved) : null;
  });

  const saveSession = (authData) => {
    localStorage.setItem('ajeetbank_token', authData.token);
    const profile = {
      username: authData.username,
      fullName: authData.fullName,
      role: authData.role,
      customerId: authData.customerId,
      kycStatus: authData.kycStatus,
    };
    localStorage.setItem('ajeetbank_user', JSON.stringify(profile));
    setUser(profile);
    return profile;
  };

  const login = async (username, password) => {
    const data = await authApi.login({ username, password });
    return saveSession(data);
  };

  const register = async (payload) => {
    const data = await authApi.register(payload);
    return saveSession(data);
  };

  const updateKycStatus = (kycStatus) => {
    setUser((prev) => {
      if (!prev || prev.kycStatus === kycStatus) return prev;
      const next = { ...prev, kycStatus };
      localStorage.setItem('ajeetbank_user', JSON.stringify(next));
      return next;
    });
  };

  const logout = () => {
    localStorage.removeItem('ajeetbank_token');
    localStorage.removeItem('ajeetbank_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, updateKycStatus, isAdmin: user?.role === 'ADMIN' }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
