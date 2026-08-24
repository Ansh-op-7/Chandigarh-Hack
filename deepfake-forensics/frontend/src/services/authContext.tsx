import React, { createContext, useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { demoService } from './api';

// Create internal axios setup or fetch default API client
const api = axios.create({
  baseURL: '/api',
});

export interface User {
  id: number;
  username: string;
  full_name: string;
  role: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  loading: boolean;
  error: string | null;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Configure global authorization headers for axios instance
  const configureAxiosToken = (jwtToken: string | null) => {
    if (jwtToken) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${jwtToken}`;
      // Also apply to our modular API calls
      // (Since services/api.ts imports axios globally, configuring default header sets it for everyone!)
    } else {
      delete axios.defaults.headers.common['Authorization'];
    }
  };

  useEffect(() => {
    const initializeAuth = async () => {
      const storedToken = localStorage.getItem('sentry_token');
      const storedUser = localStorage.getItem('sentry_user');
      
      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
        configureAxiosToken(storedToken);
      }
      setLoading(false);
    };
    initializeAuth();
  }, []);

  const login = async (username: string, password: string): Promise<boolean> => {
    try {
      setError(null);
      const res = await axios.post('/api/auth/login', { username, password });
      const { access_token, user: userData } = res.data;
      
      localStorage.setItem('sentry_token', access_token);
      localStorage.setItem('sentry_user', JSON.stringify(userData));
      
      setToken(access_token);
      setUser(userData);
      configureAxiosToken(access_token);
      return true;
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.detail || 'Authentication failed. Please verify credentials.');
      return false;
    }
  };

  const logout = () => {
    localStorage.removeItem('sentry_token');
    localStorage.removeItem('sentry_user');
    setToken(null);
    setUser(null);
    configureAxiosToken(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, loading, error }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be consumed inside an AuthProvider');
  }
  return context;
};
