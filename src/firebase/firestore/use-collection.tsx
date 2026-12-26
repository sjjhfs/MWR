'use client';

import { useState, useEffect } from 'react';
import {
  Query,
  onSnapshot,
  DocumentData,
  FirestoreError,
  QuerySnapshot,
  CollectionReference,
} from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

/** Utility type to add an 'id' field to a given type T. */
export type WithId<T> = T & { id: string };

/**
 * Interface for the return value of the useCollection hook.
 * @template T Type of the document data.
 */
export interface UseCollectionResult<T> {
  data: WithId<T>[] | null; // Document data with ID, or null.
  isLoading: boolean;       // True if loading.
  error: FirestoreError | Error | null; // Error object, or null.
}

/* Internal implementation of Query for path extraction */
export interface InternalQuery extends Query<DocumentData> {
  _query?: {
    path?: {
      canonicalString(): string;
      toString(): string;
    },
    collectionGroup?: string;
  }
}

/**
 * React hook to subscribe to a Firestore collection or query in real-time.
 * Handles nullable references/queries and prevents infinite retry loops.
 */
export function useCollection<T = any>(
    memoizedTargetRefOrQuery: ((CollectionReference<DocumentData> | Query<DocumentData>) & {__memo?: boolean})  | null | undefined,
): UseCollectionResult<T> {
  type ResultItemType = WithId<T>;
  type StateDataType = ResultItemType[] | null;

  const [data, setData] = useState<StateDataType>(null);
  // Initial state should be loading if we have a valid query/ref to start with
  const [isLoading, setIsLoading] = useState<boolean>(!!memoizedTargetRefOrQuery);
  const [error, setError] = useState<FirestoreError | Error | null>(null);

  // CRITICAL: Synchronous state reset when the query changes.
  // This prevents the "flash of empty state" where the component sees isLoading: false
  // but data: null for one or more render cycles before useEffect runs.
  const [prevQuery, setPrevQuery] = useState(memoizedTargetRefOrQuery);
  if (memoizedTargetRefOrQuery !== prevQuery) {
    setPrevQuery(memoizedTargetRefOrQuery);
    setIsLoading(!!memoizedTargetRefOrQuery);
    setData(null);
    setError(null);
  }

  useEffect(() => {
    if (!memoizedTargetRefOrQuery) {
      setData(null);
      setIsLoading(false);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    let isSubscribed = true;
    let unsubscribe: () => void = () => {};

    // Path extraction for error reporting
    let path: string = '';
    const internal = memoizedTargetRefOrQuery as unknown as InternalQuery;
    if (internal._query?.collectionGroup) {
      path = `[collection-group:${internal._query.collectionGroup}]`;
    } else if (memoizedTargetRefOrQuery.type === 'collection') {
      path = (memoizedTargetRefOrQuery as CollectionReference).path;
    } else if (internal._query?.path) {
      path = internal._query.path.canonicalString();
    } else {
      path = '[unknown-query]';
    }

    try {
      unsubscribe = onSnapshot(
        memoizedTargetRefOrQuery,
        (snapshot: QuerySnapshot<DocumentData>) => {
          if (!isSubscribed) return;
          const results: ResultItemType[] = [];
          for (const doc of snapshot.docs) {
            results.push({ ...(doc.data() as T), id: doc.id });
          }
          setData(results);
          setError(null);
          setIsLoading(false);
        },
        (err: FirestoreError) => {
          if (!isSubscribed) return;
          
          // Set error first so UI can react
          setError(err);
          setData(null);
          setIsLoading(false);

          // CRITICAL: Stop retrying for terminal failures to prevent "maximum backoff delay" warnings
          const terminalErrors = ['resource-exhausted', 'permission-denied', 'unauthenticated', 'failed-precondition'];
          if (terminalErrors.includes(err.code)) {
            unsubscribe(); // Immediately stop the background retry loop
          }

          // Emit for global catch only if it's a real permission denial
          if (err.code === 'permission-denied') {
             const contextualError = new FirestorePermissionError({
              operation: 'list',
              path: path,
            });
             errorEmitter.emit('permission-error', contextualError);
          }
        }
      );
    } catch (err) {
      console.error('Firestore subscription failed:', err);
      setIsLoading(false);
    }

    return () => {
      isSubscribed = false;
      unsubscribe();
    };
  }, [memoizedTargetRefOrQuery]);

  if(memoizedTargetRefOrQuery && !memoizedTargetRefOrQuery.__memo) {
    throw new Error(memoizedTargetRefOrQuery + ' was not properly memoized using useMemoFirebase');
  }
  
  return { data, isLoading, error };
}
