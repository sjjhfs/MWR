
"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/firebase';
import { initiateAnonymousSignIn } from '@/firebase/non-blocking-login';
import { signOut } from 'firebase/auth';

const VAULT_PIN = '24689731';
const AUTH_KEY = 'mwr_vault_authenticated';

export function useVaultAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const router = useRouter();
  const auth = useAuth();

  useEffect(() => {
    const localAuth = localStorage.getItem(AUTH_KEY);
    const isAuthed = localAuth === 'true';
    setIsAuthenticated(isAuthed);

    // If local storage indicates the user is authenticated but the Firebase session 
    // is not yet active (e.g., after a page refresh), initiate anonymous sign-in.
    if (isAuthed && auth && !auth.currentUser) {
      initiateAnonymousSignIn(auth);
    }
  }, [auth]);

  const login = (pin: string) => {
    if (pin === VAULT_PIN) {
      localStorage.setItem(AUTH_KEY, 'true');
      setIsAuthenticated(true);
      if (auth) {
        initiateAnonymousSignIn(auth);
      }
      return true;
    }
    return false;
  };

  const logout = () => {
    localStorage.removeItem(AUTH_KEY);
    setIsAuthenticated(false);
    if (auth) {
      signOut(auth);
    }
    router.push('/');
  };

  return { isAuthenticated, login, logout };
}
