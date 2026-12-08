import { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  const saveSession = (nextUser, authToken) => {
    setUser(nextUser);
    setToken(authToken);
    localStorage.setItem('worknest_token', authToken);
    localStorage.setItem('worknest_user', JSON.stringify(nextUser));
    api.defaults.headers.common['Authorization'] = `Bearer ${authToken}`;
  };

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

        try {
          const res = await api.get('/auth/me');
          if (res.data?.data?.user) {
            const verifiedUser = res.data.data.user;
            setUser(verifiedUser);
            localStorage.setItem('worknest_user', JSON.stringify(verifiedUser));
          }
        } catch (err) {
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
      const data = res.data?.data;
      if (!data?.user || !data?.token) {
        return {
          success: false,
          message: 'Unexpected server response. Please verify VITE_API_URL points to your backend /api.',
        };
      }
      saveSession(data.user, data.token);
      return { success: true, user: data.user };
    } catch (err) {
      const message =
        err.response?.data?.message || err.message || 'Login failed. Please check your credentials.';
      return { success: false, message };
    }
  };

  const register = async (userData) => {
    try {
      const res = await api.post('/auth/register', userData);
      const data = res.data?.data;
      if (!data?.user || !data?.token) {
        return {
          success: false,
          message: 'Unexpected server response. Please verify VITE_API_URL points to your backend /api.',
        };
      }
      saveSession(data.user, data.token);
      return { success: true, user: data.user };
    } catch (err) {
      const message =
        err.response?.data?.message || err.message || 'Registration failed. Please try again.';
      return { success: false, message };
    }
  };

  const sendLoginOtp = async (email) => {
    try {
      const res = await api.post('/auth/send-login-otp', { email });
      return { success: true, message: res.data?.message || 'OTP sent to your email' };
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || err.message || 'Failed to send login OTP',
      };
    }
  };

  const verifyLoginOtp = async (email, otp) => {
    try {
      const res = await api.post('/auth/verify-login-otp', { email, otp });
      const data = res.data?.data;
      if (!data?.user || !data?.token) {
        return {
          success: false,
          message: 'Unexpected server response. Please verify VITE_API_URL points to your backend /api.',
        };
      }
      saveSession(data.user, data.token);
      return { success: true, user: data.user };
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || err.message || 'OTP verification failed',
      };
    }
  };

  const sendForgotPasswordOtp = async (email) => {
    try {
      const res = await api.post('/auth/forgot-password', { email });
      return { success: true, message: res.data?.message || 'Reset OTP sent to your email' };
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || err.message || 'Failed to send reset OTP',
      };
    }
  };

  const resetPasswordWithOtp = async (email, otp, newPassword) => {
    try {
      const res = await api.post('/auth/reset-password', { email, otp, newPassword });
      return { success: true, message: res.data?.message || 'Password updated successfully' };
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || err.message || 'Failed to reset password',
      };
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
        sendLoginOtp,
        verifyLoginOtp,
        sendForgotPasswordOtp,
        resetPasswordWithOtp,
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
