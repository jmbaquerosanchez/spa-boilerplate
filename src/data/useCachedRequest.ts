import { useEffect, useEffectEvent, useState } from 'react';
import { logError } from './logError';
import type { Result } from './result';

/**
 * Some data, from the cache if they are there when the view opens. Otherwise, from the API. A view
 * that changes what it asks for without closing has to be mounted again, with another `key`.
 */
export function useCachedRequest<T>(
  readCached: () => T | undefined,
  request: (signal: AbortSignal) => Promise<T>,
) {
  const [result, setResult] = useState<Result<T>>(() => {
    const data = readCached();
    return data === undefined
      ? { status: 'loading' }
      : { status: 'success', data };
  });
  const { status } = result;
  const startRequest = useEffectEvent(request);

  useEffect(() => {
    if (status !== 'loading') return;
    const controller = new AbortController();
    const { signal } = controller;

    startRequest(signal).then(
      (data) => {
        if (!signal.aborted) setResult({ status: 'success', data });
      },
      (error: unknown) => {
        if (signal.aborted) return;
        logError(error);
        setResult({ status: 'error' });
      },
    );

    return () => {
      controller.abort();
    };
  }, [status]);

  return result;
}
