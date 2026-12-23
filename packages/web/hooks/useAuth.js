'use client';

// packages/web/hooks/useAuth.js
// Hook de autenticação para gerenciar estado do usuário

import { useState, useEffect, createContext, useContext } from 'react';
import { login as apiLogin, logout as apiLogout, getStoredUser, getToken } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Verifica se há usuário armazenado
    const storedUser = getStoredUser();
    const token = getToken();
    
    if (storedUser && token) {
      setUser(storedUser);
    }
    
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    const result = await apiLogin(email, password);
    setUser(result.user);
    return result;
  };

  const logout = () => {
    apiLogout();
    setUser(null);
  };

  const updateUser = (userData) => {
    setUser(userData);
    if (typeof window !== 'undefined') {
      localStorage.setItem('vdesk_user', JSON.stringify(userData));
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider');
  }
  
  return context;
}

// Hook para verificar role atual
export function useRole() {
  const { user } = useAuth();
  
  const hasRole = (roles) => {
    if (!user) return false;
    if (typeof roles === 'string') {
      return user.role === roles;
    }
    return roles.includes(user.role);
  };

  const isSuperAdmin = () => hasRole('super_admin');
  const isGestor = () => hasRole(['super_admin', 'gestor']);
  const isSupervisor = () => hasRole(['super_admin', 'gestor', 'supervisor']);
  const isAtendente = () => hasRole(['super_admin', 'gestor', 'supervisor', 'atendente']);

  return {
    role: user?.role,
    hasRole,
    isSuperAdmin,
    isGestor,
    isSupervisor,
    isAtendente,
  };
}

// Hook para tenant atual
export function useTenant() {
  const { user } = useAuth();
  
  return {
    tenantId: user?.tenantId,
    isSuperAdmin: !user?.tenantId, // Super admin não tem tenant específico
  };
}