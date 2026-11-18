export function measureScroll(target, viewportHeight) {
  const max = target.scrollHeight - viewportHeight;
  return { percent: max > 0 ? Math.round(Math.min(1, Math.max(0, target.scrollTop / max)) * 100) : 0, overflow: max > 1 };
}
export function isReadingScroller(target) {
  return !target.closest('.mindmap-canvas, .pinboard-surface, textarea, .caret-mirror');
}
