
"use client";

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/firebase';
import { initiateAnonymousSignIn } from '@/firebase/non-blocking-login';
import { signOut } from 'firebase/auth';

const VAULT_PIN = '24689731';
const AUTH_KEY = 'mwr_vault_authenticated';
const LOGIN_TIME_KEY = 'mwr_vault_login_time';

// Module-level variable to track if this is the first evaluation of the script (i.e., a fresh reload)
// This persists through client-side navigation but resets on a browser refresh.
let isInitialReload = true;

export function useVaultAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const auth = useAuth();

  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_KEY);
    localStorage.removeItem(LOGIN_TIME_KEY);
    setIsAuthenticated(false);
    if (auth) {
      signOut(auth);
    }
    // Hard reload to clear all React state and force back to lock screen
    window.location.href = '/';
  }, [auth]);

  const checkAuth = useCallback(() => {
    const localAuth = localStorage.getItem(AUTH_KEY);
    const isAuthed = localAuth === 'true';
    
    setIsAuthenticated(isAuthed);
    
    // If we should be authed with Firebase but aren't yet
    if (isAuthed && auth && !auth.currentUser) {
      initiateAnonymousSignIn(auth);
    }

    return isAuthed;
  }, [auth]);

  useEffect(() => {
    // If this is the very first time this hook's module is loaded (fresh page reload),
    // we clear the storage to force a lock, satisfying the "lock on reload" requirement.
    if (isInitialReload) {
      localStorage.removeItem(AUTH_KEY);
      localStorage.removeItem(LOGIN_TIME_KEY);
      isInitialReload = false;
      setIsAuthenticated(false);
      return;
    }

    // Otherwise, check the existing authentication state from the current SPA session
    checkAuth();

    // Listen for storage changes in other tabs
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === AUTH_KEY) {
        if (!localStorage.getItem(AUTH_KEY)) {
          // If another tab logged out, reload this one
          window.location.reload();
        } else {
          // If another tab logged in, update state
          setIsAuthenticated(true);
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [auth, checkAuth]);

  const login = (pin: string) => {
    if (pin === VAULT_PIN) {
      const now = Date.now().toString();
      localStorage.setItem(AUTH_KEY, 'true');
      localStorage.setItem(LOGIN_TIME_KEY, now);
      setIsAuthenticated(true);
      if (auth) {
        initiateAnonymousSignIn(auth);
      }
      return true;
    }
    return false;
  };

  return { isAuthenticated, login, logout };
}
