'use client';

import { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading');

  const fetchUser = async () => {
    try {
      const { data } = await axios.get('/api/auth/me');
      setUser(data.user);
      setStatus(data.user ? 'signedIn' : 'signedOut');
    } catch (err) {
      setUser(null);
      setStatus(err.response?.status === 401 ? 'signedOut' : 'unavailable');
    }
  };

  useEffect(() => {
    fetchUser();
  }, []);

  const logout = async () => {
    try {
      await axios.post('/api/auth/logout');
      setUser(null);
      setStatus('signedOut');
      window.location.href = '/'; // Refresh state natively
    } catch (err) {
      console.error('Logout failed', err);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading: status === 'loading', fetchUser, logout, isSignedIn: !!user, isSignedOut: status === 'signedOut' }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
