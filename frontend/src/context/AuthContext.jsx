import React, { createContext, useState, useEffect, useContext } from 'react';
import axios from 'axios';

const AuthContext = createContext();

// Create configured Axios instance
export const api = axios.create({
  baseURL: 'http://localhost:5000/api'
});

// Axios interceptor to attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('driverToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('driverToken') || null);
  const [role, setRole] = useState(localStorage.getItem('driverRole') || null);
  const [loading, setLoading] = useState(true);

  // Fetch current user details if token exists
  useEffect(() => {
    const fetchUser = async () => {
      if (token) {
        try {
          const res = await api.get('/auth/me');
          setUser(res.data);
        } catch (err) {
          console.error('Session expired or invalid token', err);
          logout();
        }
      }
      setLoading(false);
    };

    fetchUser();
  }, [token]);

  // Login handler
  const login = async (email, password, loginRole) => {
    try {
      const res = await api.post('/auth/login', { email, password, role: loginRole });
      const { token: userToken, role: userRole, ...userData } = res.data;
      
      localStorage.setItem('driverToken', userToken);
      localStorage.setItem('driverRole', userRole);
      
      setToken(userToken);
      setRole(userRole);
      setUser(userData);
      
      return { success: true };
    } catch (err) {
      return {
        success: false,
        error: err.response?.data?.message || 'Login failed. Please check credentials.'
      };
    }
  };

  // Logout handler
  const logout = () => {
    localStorage.removeItem('driverToken');
    localStorage.removeItem('driverRole');
    setToken(null);
    setRole(null);
    setUser(null);
  };

  // Quick helper to refresh user details
  const refreshUser = async () => {
    if (token) {
      try {
        const res = await api.get('/auth/me');
        setUser(res.data);
      } catch (err) {
        console.error('Failed to refresh user details', err);
      }
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        role,
        loading,
        login,
        logout,
        refreshUser,
        setUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
