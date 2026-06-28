import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import { User, userService } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (token: string, user: User) => void;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(sessionStorage.getItem('e-office-token'));
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const initializeAuth = async () => {
      const storedToken = sessionStorage.getItem('e-office-token') || localStorage.getItem('e-office-token');
      if (storedToken) {
        try {
          // Normalize to sessionStorage only and clear rogue local storage
          sessionStorage.setItem('e-office-token', storedToken);
          localStorage.removeItem('e-office-token');
          // Get current user details from API
          const userData = await userService.getMe();
          setUser(userData);
          setToken(storedToken);
        } catch (err) {
          console.error('Initial auth failed', err);
          logout();
        }
      }
      setIsLoading(false);
    };

    initializeAuth();
  }, []);

  const login = (newToken: string, newUser: User) => {
    setToken(newToken);
    setUser(newUser);
    sessionStorage.setItem('e-office-token', newToken);
    localStorage.removeItem('e-office-token');
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    sessionStorage.removeItem('e-office-token');
    localStorage.removeItem('e-office-token');
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
