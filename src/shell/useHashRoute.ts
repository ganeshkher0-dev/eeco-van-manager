import { useEffect, useState } from 'react';
import { DEFAULT_ROUTE, parseHash, RoutePath } from './router';

/** Subscribe to hashchange and always expose a known route. */
export function useHashRoute(): RoutePath {
  const [path, setPath] = useState<RoutePath>(() => parseHash(window.location.hash));

  useEffect(() => {
    const onChange = () => setPath(parseHash(window.location.hash));
    window.addEventListener('hashchange', onChange);
    // Canonicalize empty/unknown hashes to the default route once on mount.
    if (parseHash(window.location.hash) === DEFAULT_ROUTE && window.location.hash !== `#${DEFAULT_ROUTE}`) {
      window.location.replace(`#${DEFAULT_ROUTE}`);
    }
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  return path;
}
