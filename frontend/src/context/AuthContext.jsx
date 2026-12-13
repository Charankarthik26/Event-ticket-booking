/* eslint-disable react-refresh/only-export-components */

import { createContext, useContext, useEffect, useState } from 'react';

import { api } from '../services/api';

const AuthContext = createContext(null);

const SESSION_KEY = 'event-booking-session';

function readSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession);

  function logout() {
    localStorage.removeItem(SESSION_KEY);
    setSession(null);
  }

  useEffect(() => {
    window.addEventListener('session-expired', logout);

    return () => {
      window.removeEventListener('session-expired', logout);
    };
  }, []);

  async function login(credentials) {
    const data = await api('/auth/login', {
      method: 'POST',
      body: credentials,
    });

    localStorage.setItem(SESSION_KEY, JSON.stringify(data));

    setSession(data);

    return data.user;
  }

  async function register(details) {
    return api('/auth/register', {
      method: 'POST',
      body: details,
    });
  }

  return (
    <AuthContext.Provider
      value={{
        user: session?.user || null,
        token: session?.token || null,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
