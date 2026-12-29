
"use client";

import { useState, useEffect, useCallback } from 'react';
import { useAuth, useFirestore } from '@/firebase';
import { initiateAnonymousSignIn } from '@/firebase/non-blocking-login';
import { signOut } from 'firebase/auth';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';

const AUTH_KEY = 'mwr_vault_authenticated';
const ADMIN_KEY = 'mwr_vault_admin_mode';

/**
 * Administrative Password
 * Exclusive key for the Admin Gateway. 
 * Escaped backslash ensures the literal '\' character is matched correctly.
 */
const ADMIN_PASSWORD = "[}|{}[\\]abcd13254";

/**
 * Permanent Vault Access PIN (Bypasses temporary pass check)
 */
const PERMANENT_VAULT_PIN = "24689731";

// Module-level flag to detect fresh page load/reload. 
// This variable is reset to true whenever the browser tab is reloaded or initially opened.
let isInitialLoad = true;

export function useVaultAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const auth = useAuth();
  const db = useFirestore();

  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_KEY);
    localStorage.removeItem(ADMIN_KEY);
    setIsAuthenticated(false);
    setIsAdmin(false);
    if (auth) {
      signOut(auth);
    }
    window.location.href = '/';
  }, [auth]);

  const checkAuth = useCallback(async () => {
    const localAuth = localStorage.getItem(AUTH_KEY);
    const localAdmin = localStorage.getItem(ADMIN_KEY) === 'true';
    const isAuthed = localAuth === 'true';
    
    setIsAuthenticated(isAuthed);
    setIsAdmin(localAdmin);
    
    // Auto-sign in if we are "authenticated" in the vault UI but not in the SDK
    if (isAuthed && auth && !auth.currentUser) {
      initiateAnonymousSignIn(auth);
    }

    return isAuthed;
  }, [auth]);

  useEffect(() => {
    // SECURITY FEATURE: Clear local credentials on reload.
    // We maintain the SDK session (no signOut) to prevent listener invalidation,
    // but clearing localStorage ensures the user must enter the PIN/Password again.
    if (isInitialLoad) {
      localStorage.removeItem(AUTH_KEY);
      localStorage.removeItem(ADMIN_KEY);
      isInitialLoad = false;
      setIsAuthenticated(false);
      setIsAdmin(false);
    } else {
      checkAuth();
    }

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === AUTH_KEY || e.key === ADMIN_KEY) {
        checkAuth();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [checkAuth, auth]);

  const loginWithPin = async (pin: string) => {
    if (!db || !auth) return false;

    // Check for permanent bypass pin first
    if (pin === PERMANENT_VAULT_PIN) {
      localStorage.setItem(AUTH_KEY, 'true');
      setIsAuthenticated(true);
      initiateAnonymousSignIn(auth);
      return true;
    }

    try {
      const passesRef = collection(db, 'temporary_passes');
      const q = query(
        passesRef, 
        where('passCode', '==', pin), 
        where('isActive', '==', true),
        limit(1)
      );
      
      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        const passDoc = querySnapshot.docs[0];
        const passData = passDoc.data();
        
        const expiresAt = new Date(passData.expiresAt);
        if (expiresAt < new Date()) {
          return false;
        }

        localStorage.setItem(AUTH_KEY, 'true');
        setIsAuthenticated(true);
        initiateAnonymousSignIn(auth);
        return true;
      }
    } catch (error) {
      console.error("Vault Auth Error:", error);
    }
    return false;
  };

  const loginAdminWithPassword = async (password: string) => {
    if (!auth) return false;
    
    // Exact match for the administrative password
    if (password === ADMIN_PASSWORD) {
      localStorage.setItem(AUTH_KEY, 'true');
      localStorage.setItem(ADMIN_KEY, 'true');
      setIsAuthenticated(true);
      setIsAdmin(true);
      
      // Ensure we have a Firebase session for database rules
      if (!auth.currentUser) {
        initiateAnonymousSignIn(auth);
      }
      return true;
    }
    
    return false;
  };

  return { isAuthenticated, isAdmin, loginWithPin, loginAdminWithPassword, logout };
}
