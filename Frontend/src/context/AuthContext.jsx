import { useState, useCallback, useEffect } from 'react';
import AuthContext from './authContext';
import { getMe } from '../services/authService';

const readJson = (key) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    localStorage.removeItem(key);
    return null;
  }
};

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readJson('rf_user'));
  const [provider, setProvider] = useState(() => readJson('rf_provider'));
  const [customer, setCustomer] = useState(() => readJson('rf_customer'));
  const [driver, setDriver] = useState(() => readJson('rf_driver'));
  const [token, setToken] = useState(() => localStorage.getItem('rf_token'));

  const login = useCallback((userData, jwt, extra = {}) => {
    setUser(userData);
    setToken(jwt);
    localStorage.setItem('rf_token', jwt);
    localStorage.setItem('rf_user', JSON.stringify(userData));

    if (extra.provider !== undefined) {
      setProvider(extra.provider);
      if (extra.provider) localStorage.setItem('rf_provider', JSON.stringify(extra.provider));
      else localStorage.removeItem('rf_provider');
    }
    if (extra.customer !== undefined) {
      setCustomer(extra.customer);
      if (extra.customer) localStorage.setItem('rf_customer', JSON.stringify(extra.customer));
      else localStorage.removeItem('rf_customer');
    }
    if (extra.driver !== undefined) {
      setDriver(extra.driver);
      if (extra.driver) localStorage.setItem('rf_driver', JSON.stringify(extra.driver));
      else localStorage.removeItem('rf_driver');
    }
  }, []);

  const updateAuthState = useCallback(({ user: nextUser, provider: nextProvider, customer: nextCustomer, driver: nextDriver }) => {
    if (nextUser !== undefined) {
      setUser(nextUser);
      if (nextUser) localStorage.setItem('rf_user', JSON.stringify(nextUser));
      else localStorage.removeItem('rf_user');
    }
    if (nextProvider !== undefined) {
      setProvider(nextProvider);
      if (nextProvider) localStorage.setItem('rf_provider', JSON.stringify(nextProvider));
      else localStorage.removeItem('rf_provider');
    }
    if (nextCustomer !== undefined) {
      setCustomer(nextCustomer);
      if (nextCustomer) localStorage.setItem('rf_customer', JSON.stringify(nextCustomer));
      else localStorage.removeItem('rf_customer');
    }
    if (nextDriver !== undefined) {
      setDriver(nextDriver);
      if (nextDriver) localStorage.setItem('rf_driver', JSON.stringify(nextDriver));
      else localStorage.removeItem('rf_driver');
    }
  }, []);

  const refreshMe = useCallback(async () => {
    if (!localStorage.getItem('rf_token')) return null;
    try {
      const { data } = await getMe();
      updateAuthState({
        user: data.user,
        provider: data.provider || null,
        customer: data.customer || null,
        driver: data.driver || null,
      });
      return data;
    } catch {
      return null;
    }
  }, [updateAuthState]);

  const logout = useCallback(() => {
    setUser(null);
    setProvider(null);
    setCustomer(null);
    setDriver(null);
    setToken(null);
    localStorage.removeItem('rf_token');
    localStorage.removeItem('rf_user');
    localStorage.removeItem('rf_provider');
    localStorage.removeItem('rf_customer');
    localStorage.removeItem('rf_driver');
  }, []);

  useEffect(() => {
    window.addEventListener('rf:unauthorized', logout);
    return () => window.removeEventListener('rf:unauthorized', logout);
  }, [logout]);

  return (
    <AuthContext.Provider
      value={{
        user,
        provider,
        customer,
        driver,
        token,
        login,
        logout,
        refreshMe,
        updateAuthState,
        isAuthenticated: !!token && !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
