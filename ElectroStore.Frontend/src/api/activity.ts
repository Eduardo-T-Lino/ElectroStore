import { useSyncExternalStore } from 'react';

const listeners = new Set<() => void>();
let pending = 0;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function isLoading() {
  return pending > 0;
}

export function beginLoading() {
  pending++;
  listeners.forEach(listener => listener());
  let finished = false;
  return () => {
    if (finished) return;
    finished = true;
    pending--;
    listeners.forEach(listener => listener());
  };
}

export function useStoreLoading() {
  return useSyncExternalStore(subscribe, isLoading, () => false);
}
