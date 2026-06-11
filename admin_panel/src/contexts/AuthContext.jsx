import { createContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem('bn_token'));
  const [isAuthenticated, setIsAuthenticated] = useState(!!token);
  const [adminProfile, setAdminProfile] = useState(null);
  const navigate = useNavigate();

  const fetchProfile = async () => {
    try {
      const res = await fetch('/api/admin/me');
      if (res.ok) {
        const data = await res.json();
        setAdminProfile(data);
      } else if (res.status === 401) {
        logout(); // Token expired or invalid
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (token) {
      localStorage.setItem('bn_token', token);
      setIsAuthenticated(true);
      fetchProfile();
    } else {
      localStorage.removeItem('bn_token');
      setIsAuthenticated(false);
      setAdminProfile(null);
    }
  }, [token]);

  const login = async (email, password) => {
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Login failed');
      }

      setToken(data.token);
      navigate('/dashboard');
      return true;
    } catch (err) {
      console.error(err);
      throw err;
    }
  };

  const logout = async () => {
    if (token) {
      try {
        await fetch('/api/admin/logout', { method: 'POST' });
      } catch (err) {
        console.error(err);
      }
    }
    setToken(null);
    navigate('/login');
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, adminProfile, login, logout, fetchProfile }}>
      {children}
    </AuthContext.Provider>
  );
};
