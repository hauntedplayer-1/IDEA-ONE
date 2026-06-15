import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { metricsApi } from '../lib/api';
import { DEFAULT_METRICS, readLocalMetrics, writeLocalMetrics } from './productivityStorage';

const ProductivityContext = createContext(null);

function mergeMetrics(base, patch) {
  const next = { ...base, ...patch };
  next.totalCompleted = (next.kanbanCompleted ?? 0) + (next.eisenhowerCompleted ?? 0);
  return next;
}

export function ProductivityProvider({ children }) {
  const [metrics, setMetrics] = useState(() => readLocalMetrics());
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [offline, setOffline] = useState(false);
  const metricsRef = useRef(metrics);

  useEffect(() => {
    metricsRef.current = metrics;
    writeLocalMetrics(metrics);
  }, [metrics]);

  const applyServerData = useCallback((data) => {
    if (!data) return;
    setMetrics((prev) => mergeMetrics(prev, {
      focusMinutes: data.focusMinutes ?? prev.focusMinutes,
      sessionsCount: data.sessionsCount ?? prev.sessionsCount,
      kanbanCompleted: data.kanbanCompleted ?? prev.kanbanCompleted,
      eisenhowerCompleted: data.eisenhowerCompleted ?? prev.eisenhowerCompleted,
      tasksCreated: data.tasksCreated ?? prev.tasksCreated,
      diaryWordCount: data.diaryWordCount ?? prev.diaryWordCount,
      streakDays: data.streakDays ?? prev.streakDays,
    }));
  }, []);

  const refreshMetrics = useCallback(async () => {
    setSyncing(true);
    try {
      const response = await metricsApi.getLive();
      const payload = response.data?.data ?? response.data;
      setOffline(Boolean(response.data?.offline));
      applyServerData(payload);
      return payload;
    } catch {
      setOffline(true);
      return null;
    } finally {
      setSyncing(false);
    }
  }, [applyServerData]);

  const syncMetrics = useCallback(async (patch = {}) => {
    setSyncing(true);
    try {
      const response = await metricsApi.sync(patch);
      const payload = response.data?.data ?? response.data;
      setOffline(Boolean(response.data?.offline));

      if (payload && !response.data?.offline) {
        applyServerData(payload);
      } else if (patch.focusMinutes || patch.sessionsCount) {
        setMetrics((prev) => mergeMetrics(prev, {
          focusMinutes: prev.focusMinutes + (Number(patch.focusMinutes) || 0),
          sessionsCount: prev.sessionsCount + (Number(patch.sessionsCount) || 0),
        }));
      }

      return payload;
    } catch {
      setOffline(true);

      if (patch.focusMinutes || patch.sessionsCount) {
        setMetrics((prev) => mergeMetrics(prev, {
          focusMinutes: prev.focusMinutes + (Number(patch.focusMinutes) || 0),
          sessionsCount: prev.sessionsCount + (Number(patch.sessionsCount) || 0),
        }));
      }

      return null;
    } finally {
      setSyncing(false);
    }
  }, [applyServerData]);

  const recordFocusSession = useCallback(async (minutes) => {
    const duration = Math.max(1, Math.round(minutes));
    setMetrics((prev) => mergeMetrics(prev, {
      focusMinutes: prev.focusMinutes + duration,
      sessionsCount: prev.sessionsCount + 1,
    }));
    await syncMetrics({ focusMinutes: duration, sessionsCount: 1 });
  }, [syncMetrics]);

  const refreshTaskCounts = useCallback(async () => {
    await syncMetrics({ refreshTaskCounts: true });
    await refreshMetrics();
  }, [syncMetrics, refreshMetrics]);

  useEffect(() => {
    let active = true;

    (async () => {
      setLoading(true);
      await refreshMetrics();
      if (active) setLoading(false);
    })();

    return () => { active = false; };
  }, [refreshMetrics]);

  const value = useMemo(() => ({
    metrics,
    loading,
    syncing,
    offline,
    refreshMetrics,
    syncMetrics,
    recordFocusSession,
    refreshTaskCounts,
  }), [
    metrics,
    loading,
    syncing,
    offline,
    refreshMetrics,
    syncMetrics,
    recordFocusSession,
    refreshTaskCounts,
  ]);

  return (
    <ProductivityContext.Provider value={value}>
      {children}
    </ProductivityContext.Provider>
  );
}

export function useProductivity() {
  const context = useContext(ProductivityContext);
  if (!context) {
    throw new Error('useProductivity must be used within a ProductivityProvider');
  }
  return context;
}

export { DEFAULT_METRICS };
