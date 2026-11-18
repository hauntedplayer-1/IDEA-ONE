import { useState, useEffect, useCallback, useRef } from "react";

/**
 * useApi — generic async data-fetching hook with loading, error,
 * and manual refetch support.
 *
 * @param {Function} apiFn  — A function that returns a Promise (axios call)
 * @param {any[]}    deps   — Re-fetch when these values change
 * @param {object}   opts   — { immediate: bool, onSuccess, onError }
 *
 * Returns { data, loading, error, refetch, reset }
 *
 * Design decisions:
 *  - Uses a mounted ref to prevent setState on unmounted components.
 *  - The `execute` function is stable (wrapped in useCallback) so it's
 *    safe to pass as a prop or include in dependency arrays.
 *  - When the API server is unreachable the hook sets error gracefully
 *    instead of crashing — components can display an offline banner.
 */
export function useApi(apiFn, deps = [], opts = {}) {
  const { immediate = true, onSuccess, onError } = opts;
  const [state, setState] = useState({ data: null, loading: immediate, error: null });
  const mounted = useRef(true);
  const requestId = useRef(0);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; requestId.current += 1; };
  }, []);

  const execute = useCallback(async (...args) => {
    if (!mounted.current) return null;
    const currentRequest = ++requestId.current;
    if (mounted.current) setState(s => ({ ...s, loading: true, error: null }));
    try {
      const response = await apiFn(...args);
      const data = response.data?.data ?? response.data;
      if (mounted.current && currentRequest === requestId.current) setState({ data, loading: false, error: null });
      if (mounted.current && currentRequest === requestId.current) onSuccess?.(data);
      return data;
    } catch (err) {
      const error = err.message || "Request failed";
      if (mounted.current && currentRequest === requestId.current) setState(s => ({ ...s, loading: false, error }));
      if (mounted.current && currentRequest === requestId.current) onError?.(error);
      return null;
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps, react-hooks/use-memo
  }, deps);

  useEffect(() => {
    if (immediate) execute();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [execute]);

  const reset = useCallback(() => {
    requestId.current += 1;
    setState({ data: null, loading: false, error: null });
  }, []);

  return { ...state, refetch: execute, reset };
}

/**
 * useMutation — hook for write operations (POST / PATCH / DELETE).
 * Does not auto-execute on mount.
 *
 * Returns { mutate, loading, error, reset }
 */
export function useMutation(apiFn, opts = {}) {
  const { onSuccess, onError } = opts;
  const [state, setState] = useState({ loading: false, error: null });
  const mounted = useRef(true);
  const apiRef = useRef(apiFn);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    apiRef.current = apiFn;
  }, [apiFn]);

  const mutate = useCallback(async (...args) => {
    if (!mounted.current) return null;
    if (mounted.current) setState({ loading: true, error: null });
    try {
      const response = await apiRef.current(...args);
      const data = response.data?.data ?? response.data;
      if (mounted.current) setState({ loading: false, error: null });
      if (mounted.current) onSuccess?.(data);
      return data;
    } catch (err) {
      const error = err.message || "Mutation failed";
      if (mounted.current) setState({ loading: false, error });
      if (mounted.current) onError?.(error);
      return null;
    }
  }, [onSuccess, onError]);

  const reset = useCallback(() => setState({ loading: false, error: null }), []);

  return { mutate, ...state, reset };
}
