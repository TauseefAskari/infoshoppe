import { useCallback, useEffect, useState } from 'react';

/**
 * Runs an async loader and exposes { status, data, error, reload }.
 * status is 'loading' | 'success' | 'error'. Stale responses are ignored on unmount/reload.
 * `loader` must be a stable reference (module-level function or useCallback).
 */
export function useAsync(loader) {
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    loader()
      .then((data) => active && setState({ status: 'success', data, error: null }))
      .catch((error) => active && setState({ status: 'error', data: null, error }));
    return () => {
      active = false;
    };
  }, [loader, attempt]);

  const reload = useCallback(() => {
    setState({ status: 'loading', data: null, error: null });
    setAttempt((n) => n + 1);
  }, []);

  return { ...state, reload };
}
