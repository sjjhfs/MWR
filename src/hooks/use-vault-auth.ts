
"use client";

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/firebase';
import { initiateAnonymousSignIn } from '@/firebase/non-blocking-login';
import { signOut } from 'firebase/auth';

const VAULT_PIN = '24689731';
const AUTH_KEY = 'mwr_vault_authenticated';
const LOGIN_TIME_KEY = 'mwr_vault_login_time';
const SESSION_TIMEOUT = 5 * 60 * 1000; // 5 minutes in milliseconds

export function useVaultAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const router = useRouter();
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

  const checkSession = useCallback(() => {
    const localAuth = localStorage.getItem(AUTH_KEY);
    const loginTime = localStorage.getItem(LOGIN_TIME_KEY);
    
    if (localAuth === 'true' && loginTime) {
      const elapsed = Date.now() - parseInt(loginTime, 10);
      if (elapsed >= SESSION_TIMEOUT) {
        logout();
        return false;
      }
      return true;
    }
    
    // If we're not authenticated in storage but state says we are, fix it
    if (localAuth !== 'true' && isAuthenticated === true) {
      setIsAuthenticated(false);
    }
    
    return localAuth === 'true';
  }, [logout, isAuthenticated]);

  useEffect(() => {
    // Initial authentication check
    const isAuthed = checkSession();
    setIsAuthenticated(isAuthed);

    // If we should be authed with Firebase but aren't yet
    if (isAuthed && auth && !auth.currentUser) {
      initiateAnonymousSignIn(auth);
    }

    // Periodic check for session timeout (every 10 seconds)
    const interval = setInterval(() => {
      checkSession();
    }, 10000);

    // Listen for storage changes in other tabs
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === AUTH_KEY || e.key === LOGIN_TIME_KEY) {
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
      clearInterval(interval);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [auth, checkSession]);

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
