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

/* Internal implementation of Query for path extraction:
  https://github.com/firebase/firebase-js-sdk/blob/c5f08a9bc5da0d2b0207802c972d53724ccef055/packages/firestore/src/lite-api/reference.ts#L143
*/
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
 * Handles nullable references/queries.
 */
export function useCollection<T = any>(
    memoizedTargetRefOrQuery: ((CollectionReference<DocumentData> | Query<DocumentData>) & {__memo?: boolean})  | null | undefined,
): UseCollectionResult<T> {
  type ResultItemType = WithId<T>;
  type StateDataType = ResultItemType[] | null;

  const [data, setData] = useState<StateDataType>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<FirestoreError | Error | null>(null);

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
          
          // Stop retrying if quota is exhausted to prevent infinite loops that eat more quota
          if (err.code === 'resource-exhausted') {
            console.warn('Firestore Quota Exceeded. Real-time updates paused.');
            setError(err);
            setIsLoading(false);
            unsubscribe();
            return;
          }

          // Handle path extraction for error reporting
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

          const contextualError = new FirestorePermissionError({
            operation: 'list',
            path: path,
          });

          // Only set the local error state to avoid showing the hard error boundary 
          // during transient permission sync or quota issues.
          setError(contextualError);
          setData(null);
          setIsLoading(false);

          // We only emit for real permission errors that aren't quota related
          if (err.code !== 'resource-exhausted' && err.code !== 'permission-denied') {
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