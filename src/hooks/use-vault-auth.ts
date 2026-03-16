
"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

const VAULT_PIN = '24689731';
const AUTH_KEY = 'mwr_vault_authenticated';

export function useVaultAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const router = useRouter();

  useEffect(() => {
    const auth = localStorage.getItem(AUTH_KEY);
    setIsAuthenticated(auth === 'true');
  }, []);

  const login = (pin: string) => {
    if (pin === VAULT_PIN) {
      localStorage.setItem(AUTH_KEY, 'true');
      setIsAuthenticated(true);
      return true;
    }
    return false;
  };

  const logout = () => {
    localStorage.removeItem(AUTH_KEY);
    setIsAuthenticated(false);
    router.push('/');
  };

  return { isAuthenticated, login, logout };
}
