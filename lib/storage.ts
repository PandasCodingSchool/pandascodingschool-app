"use client";

import { useCallback, useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
// Keeps the editor usable when localStorage is unavailable (private mode, quota)
const memory = new Map<string, string | null>();

function read(key: string): string | null {
  if (memory.has(key)) return memory.get(key) ?? null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStored(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
    memory.delete(key);
  } catch {
    memory.set(key, value);
  }
  listeners.forEach((listener) => listener());
}

export const readStored = read;

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** A string persisted in localStorage. It is null on the server and when unset. */
export function useStoredString(key: string) {
  const value = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => null
  );
  const setValue = useCallback(
    (next: string | null) => writeStored(key, next),
    [key]
  );
  return [value, setValue] as const;
}
