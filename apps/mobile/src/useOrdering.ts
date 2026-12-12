import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { initialSession, restoreSession } from './ordering';

const storageKey = 'matcha-club:ordering:v1';
let writes = Promise.resolve();

export function useOrdering() {
  const [session, setSession] = useState(initialSession);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [canPersist, setCanPersist] = useState(false);

  useEffect(() => {
    let active = true;
    writes.then(() => AsyncStorage.getItem(storageKey)).then(raw => {
      if (!active) return;
      setSession(restoreSession(raw));
      setCanPersist(true);
    }).catch(() => {
      if (active) setStorageError(true);
    }).finally(() => {
      if (active) setReady(true);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!ready || !canPersist) return;
    let active = true;
    const snapshot = JSON.stringify(session);
    writes = writes.then(() => AsyncStorage.setItem(storageKey, snapshot)).then(() => {
      if (active) setStorageError(false);
    }).catch(() => {
      if (active) setStorageError(true);
    });
    return () => { active = false; };
  }, [canPersist, ready, session]);

  return { session, setSession, ready, storageError };
}
