import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';

/** Re-renders when the data behind `query` changes. `undefined` while loading. */
export function useLive<T>(query: () => Promise<T>, deps: unknown[]): T | undefined {
  const [value, setValue] = useState<T>();
  useEffect(() => {
    const sub = liveQuery(query).subscribe({
      next: (v) => setValue(() => v),
      error: (e) => console.error(e),
    });
    return () => sub.unsubscribe();
  }, deps); // the caller lists what `query` reads, like useEffect
  return value;
}
