import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api';

const Ctx = createContext();
export const useAuth = () => useContext(Ctx);

function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null');
  } catch {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredUser);
  const [ready, setReady] = useState(false);
  const [sessionError, setSessionError] = useState('');

  useEffect(() => {
    const expire = () => {
      setUser(null);
      setSessionError('Your session expired. Please sign in again.');
    };
    window.addEventListener('auth:expired', expire);
    const token = localStorage.getItem('token');
    if (!token) {
      setReady(true);
      return () => window.removeEventListener('auth:expired', expire);
    }
    api.get('/auth/me')
      .then(({ data }) => {
        if (data.user) {
          localStorage.setItem('user', JSON.stringify(data.user));
          setUser(data.user);
          setSessionError('');
        }
      })
      .catch((error) => {
        if ([401, 404].includes(error.response?.status)) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          setUser(null);
        } else {
          setSessionError(error.response?.data?.message || 'Unable to verify your session. Some account details may be out of date.');
        }
      })
      .finally(() => setReady(true));
    return () => window.removeEventListener('auth:expired', expire);
  }, []);

  const submit = async (mode, body) => {
    const { data } = await api.post(`/auth/${mode}`, body);
    if (!data.token || !data.user) {
      throw new Error('The server returned an incomplete authentication response.');
    }
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    setUser(data.user);
    setSessionError('');
    setReady(true);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setSessionError('');
  };

  return <Ctx.Provider value={{ user, ready, sessionError, submit, logout }}>{children}</Ctx.Provider>;
}
