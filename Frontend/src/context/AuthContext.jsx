import { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  // Initialize authentication from localStorage and verify with backend
  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('worknest_token');
      const storedUser = localStorage.getItem('worknest_user');

      if (storedToken) {
        setToken(storedToken);
        api.defaults.headers.common['Authorization'] = `Bearer ${storedToken}`;
        if (storedUser) {
          try {
            setUser(JSON.parse(storedUser));
          } catch (e) {
            console.error('Failed to parse cached user:', e);
          }
        }

        // Verify session with backend
        try {
          const res = await api.get('/auth/me');
          if (res.data?.data?.user) {
            const verifiedUser = res.data.data.user;
            setUser(verifiedUser);
            localStorage.setItem('worknest_user', JSON.stringify(verifiedUser));
          }
        } catch (err) {
          // If token is invalid or expired, clear session
          if (err.response?.status === 401) {
            localStorage.removeItem('worknest_token');
            localStorage.removeItem('worknest_user');
            setToken(null);
            setUser(null);
            delete api.defaults.headers.common['Authorization'];
          }
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async (email, password) => {
    try {
      const res = await api.post('/auth/login', { email, password });
      const { user: loggedInUser, token: authToken } = res.data.data;

      setUser(loggedInUser);
      setToken(authToken);
      localStorage.setItem('worknest_token', authToken);
      localStorage.setItem('worknest_user', JSON.stringify(loggedInUser));
      api.defaults.headers.common['Authorization'] = `Bearer ${authToken}`;

      return { success: true, user: loggedInUser };
    } catch (err) {
      const message =
        err.response?.data?.message || err.message || 'Login failed. Please check your credentials.';
      return { success: false, message };
    }
  };

  const register = async (userData) => {
    try {
      const res = await api.post('/auth/register', userData);
      const { user: registeredUser, token: authToken } = res.data.data;

      setUser(registeredUser);
      setToken(authToken);
      localStorage.setItem('worknest_token', authToken);
      localStorage.setItem('worknest_user', JSON.stringify(registeredUser));
      api.defaults.headers.common['Authorization'] = `Bearer ${authToken}`;

      return { success: true, user: registeredUser };
    } catch (err) {
      const message =
        err.response?.data?.message || err.message || 'Registration failed. Please try again.';
      return { success: false, message };
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('worknest_token');
    localStorage.removeItem('worknest_user');
    delete api.defaults.headers.common['Authorization'];
  };

  const updateUser = (data) => {
    const updated = { ...user, ...data };
    setUser(updated);
    localStorage.setItem('worknest_user', JSON.stringify(updated));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token,
        loading,
        login,
        register,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
