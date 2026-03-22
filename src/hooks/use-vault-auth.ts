"use client";

import { useState, useEffect, useCallback } from 'react';
import { useAuth, useFirestore } from '@/firebase';
import { initiateAnonymousSignIn } from '@/firebase/non-blocking-login';
import { signOut, signInWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc, collection, query, where, getDocs, limit } from 'firebase/firestore';

const AUTH_KEY = 'mwr_vault_authenticated';
const ADMIN_KEY = 'mwr_vault_admin_mode';

let isInitialReload = true;

export function useVaultAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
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
    
    if (isAuthed && auth && !auth.currentUser) {
      initiateAnonymousSignIn(auth);
    }

    return isAuthed;
  }, [auth]);

  useEffect(() => {
    if (isInitialReload) {
      localStorage.removeItem(AUTH_KEY);
      localStorage.removeItem(ADMIN_KEY);
      isInitialReload = false;
      setIsAuthenticated(false);
      return;
    }

    checkAuth();

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === AUTH_KEY) {
        if (!localStorage.getItem(AUTH_KEY)) {
          window.location.reload();
        } else {
          setIsAuthenticated(true);
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [auth, checkAuth]);

  const loginWithPin = async (pin: string) => {
    if (!db || !auth) return false;

    try {
      // Query for an active pass with this PIN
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
        
        // Check expiration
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

  const loginAsAdmin = async (email: string, pass: string) => {
    if (!auth || !db) return false;
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, pass);
      const user = userCredential.user;

      // Verify admin role in Firestore
      const adminRef = doc(db, 'roles_admin', user.uid);
      const adminDoc = await getDoc(adminRef);

      if (adminDoc.exists()) {
        localStorage.setItem(AUTH_KEY, 'true');
        localStorage.setItem(ADMIN_KEY, 'true');
        setIsAuthenticated(true);
        setIsAdmin(true);
        return true;
      } else {
        await signOut(auth);
        return false;
      }
    } catch (error) {
      console.error("Admin Login Error:", error);
      return false;
    }
  };

  return { isAuthenticated, isAdmin, loginWithPin, loginAsAdmin, logout };
}