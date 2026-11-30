import { useCallback, useState } from "react";

// In-memory for this browser tab only: lets a screen keep its work while the
// user visits other sections. Written only from handlers and effects.
const store = new Map<string, unknown>();

export function useKeptState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => (store.has(key) ? (store.get(key) as T) : initial));
  const set = useCallback(
    (next: T | ((current: T) => T)) => {
      const current = store.has(key) ? (store.get(key) as T) : initial;
      const resolved = typeof next === "function" ? (next as (c: T) => T)(current) : next;
      store.set(key, resolved);
      setValue(resolved);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  );
  return [value, set] as const;
}
