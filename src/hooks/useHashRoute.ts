import { useCallback, useEffect, useState } from 'react';
import { isChapterId, type RouteId } from '../config/curriculum';

export interface ParsedHashRoute {
  rawHash: string;
  routeId: RouteId;
  anchorId: string | null;
}

export function parseHash(hash: string): ParsedHashRoute {
  const clean = hash.replace(/^#/, '').trim();
  if (!clean || clean === 'overview') {
    return { rawHash: '#overview', routeId: 'overview', anchorId: null };
  }

  const chapterPrefix = clean.split('-')[0];
  if (isChapterId(chapterPrefix)) {
    const anchorId = clean === chapterPrefix ? null : clean;
    return { rawHash: `#${clean}`, routeId: chapterPrefix, anchorId };
  }

  return { rawHash: '#overview', routeId: 'overview', anchorId: null };
}

export function useHashRoute() {
  const [route, setRoute] = useState<ParsedHashRoute>(() => parseHash(window.location.hash));

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHash(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((targetHash: string) => {
    const normalized = targetHash.startsWith('#') ? targetHash : `#${targetHash}`;
    if (window.location.hash === normalized) {
      setRoute(parseHash(normalized));
    } else {
      window.location.hash = normalized;
    }
  }, []);

  return { ...route, navigate };
}
