const STORAGE_KEY = 'idea-one-productivity';

export const DEFAULT_METRICS = {
  focusMinutes: 0,
  sessionsCount: 0,
  kanbanCompleted: 0,
  eisenhowerCompleted: 0,
  totalCompleted: 0,
  tasksCreated: 0,
  diaryWordCount: 0,
  streakDays: 0,
};

export function readLocalMetrics(userId) {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY}:${userId}`);
    return raw ? { ...DEFAULT_METRICS, ...JSON.parse(raw) } : { ...DEFAULT_METRICS };
  } catch {
    return { ...DEFAULT_METRICS };
  }
}

export function writeLocalMetrics(userId, metrics) {
  try {
    localStorage.setItem(`${STORAGE_KEY}:${userId}`, JSON.stringify(metrics));
  } catch {
    // Ignore quota / private-mode failures.
  }
}

export { STORAGE_KEY };
