'use client';
    
import { useState, useEffect } from 'react';
import {
  DocumentReference,
  onSnapshot,
  DocumentData,
  FirestoreError,
  DocumentSnapshot,
} from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

/** Utility type to add an 'id' field to a given type T. */
type WithId<T> = T & { id: string };

/**
 * Interface for the return value of the useDoc hook.
 * @template T Type of the document data.
 */
export interface UseDocResult<T> {
  data: WithId<T> | null; // Document data with ID, or null.
  isLoading: boolean;       // True if loading.
  error: FirestoreError | Error | null; // Error object, or null.
}

/**
 * React hook to subscribe to a single Firestore document in real-time.
 * Handles terminal errors to prevent infinite background retries.
 */
export function useDoc<T = any>(
  memoizedDocRef: DocumentReference<DocumentData> | null | undefined,
): UseDocResult<T> {
  type StateDataType = WithId<T> | null;

  const [data, setData] = useState<StateDataType>(null);
  const [isLoading, setIsLoading] = useState<boolean>(!!memoizedDocRef);
  const [error, setError] = useState<FirestoreError | Error | null>(null);

  // Synchronous reset when ref changes
  const [prevRef, setPrevRef] = useState(memoizedDocRef);
  if (memoizedDocRef !== prevRef) {
    setPrevRef(memoizedDocRef);
    setIsLoading(!!memoizedDocRef);
    setData(null);
    setError(null);
  }

  useEffect(() => {
    if (!memoizedDocRef) {
      setData(null);
      setIsLoading(false);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    let isSubscribed = true;
    let unsubscribe: () => void = () => {};

    try {
      unsubscribe = onSnapshot(
        memoizedDocRef,
        (snapshot: DocumentSnapshot<DocumentData>) => {
          if (!isSubscribed) return;
          if (snapshot.exists()) {
            setData({ ...(snapshot.data() as T), id: snapshot.id });
          } else {
            setData(null);
          }
          setError(null);
          setIsLoading(false);
        },
        (err: FirestoreError) => {
          if (!isSubscribed) return;

          // CRITICAL: Stop retrying for terminal failures
          const terminalErrors = ['resource-exhausted', 'permission-denied', 'unauthenticated', 'failed-precondition'];
          if (terminalErrors.includes(err.code)) {
            unsubscribe(); // Stop the background retry loop
          }

          const contextualError = new FirestorePermissionError({
            operation: 'get',
            path: memoizedDocRef.path,
          });

          setError(contextualError);
          setData(null);
          setIsLoading(false);

          // Trigger global error propagation ONLY for permission issues
          if (err.code === 'permission-denied') {
            errorEmitter.emit('permission-error', contextualError);
          }
        }
      );
    } catch (err) {
      console.error('Firestore doc subscription failed:', err);
      setIsLoading(false);
    }

    return () => {
      isSubscribed = false;
      unsubscribe();
    };
  }, [memoizedDocRef]);

  return { data, isLoading, error };
}
