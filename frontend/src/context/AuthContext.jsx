// Context lets us share data (like "who is logged in") across many
// components WITHOUT passing it down manually through props at every level.
// This is the exact "prop drilling" problem Context API solves.

import { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/axios';

const AuthContext = createContext();

// This is a custom hook — a shortcut so components can just write
// `const { user } = useAuth()` instead of importing useContext + AuthContext
// every single time.
export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // When the app first loads, check if we already have a token saved
  // from a previous session. If yes, verify it's still valid.
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      api
        .get('/auth/me')
        .then((res) => setUser(res.data))
        .catch(() => {
          // token was invalid or expired
          localStorage.removeItem('token');
          setUser(null);
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  // STEP 1 of login — sends email+password to the backend, which checks
  // them and emails an OTP if correct. No token is issued at this point.
  const requestLoginOtp = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    return res.data; // { message, email }
  };

  // STEP 2 of login — sends the OTP the user typed in. Only on success
  // does the backend actually return a token, which is when we consider
  // the user "logged in".
  const verifyOtp = async (email, otp) => {
    const res = await api.post('/auth/verify-otp', { email, otp });
    localStorage.setItem('token', res.data.token);
    setUser(res.data);
  };

  const resendOtp = async (email) => {
    const res = await api.post('/auth/resend-otp', { email });
    return res.data;
  };

  // STEP 1 of "forgot password" — emails an OTP to the account, same
  // mechanism as login, just a different starting point.
  const requestPasswordResetOtp = async (email) => {
    const res = await api.post('/auth/forgot-password', { email });
    return res.data; // { message, email }
  };

  // STEP 2 of "forgot password" — verifies the OTP and sets a new
  // password in one go. Also logs the user straight in, since verifying
  // the OTP already proves they own the account.
  const resetPassword = async (email, otp, newPassword) => {
    const res = await api.post('/auth/reset-password', { email, otp, newPassword });
    localStorage.setItem('token', res.data.token);
    setUser(res.data);
  };

  // STEP 1 of signup — creates the account and emails an OTP to whatever
  // email was typed in. Just like login, no token comes back yet.
  const requestRegisterOtp = async (name, email, password) => {
    const res = await api.post('/auth/register', { name, email, password });
    return res.data; // { message, email }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        requestLoginOtp,
        requestRegisterOtp,
        verifyOtp,
        resendOtp,
        requestPasswordResetOtp,
        resetPassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
