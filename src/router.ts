import { useEffect, useState } from 'react';

// Hash routing (#/library, #/play/<id>): GitHub Pages only ever serves index.html, so reloads and deep links never 404.

function parse(hash: string): string[] {
  return hash
    .replace(/^#\/?/, '')
    .split('/')
    .filter(Boolean)
    .map(decodeURIComponent);
}

export function useRoute(): string[] {
  const [hash, setHash] = useState(() => location.hash);
  useEffect(() => {
    const onChange = () => setHash(location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return parse(hash);
}

/** go('/library') or go('/play', id). Parts are URL-encoded. */
export function go(...parts: string[]): void {
  const path = parts
    .flatMap((p) => p.split('/'))
    .filter(Boolean)
    .map(encodeURIComponent)
    .join('/');
  location.hash = `#/${path}`;
}
