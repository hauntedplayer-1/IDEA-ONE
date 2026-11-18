import { useCallback, useRef } from 'react';
import { artifactApi } from '../lib/api';

// Serialize local writes per record. Never retry an external revision conflict
// with a newer revision: that could silently overwrite another editor.
export default function useArtifactWriter() {
  const records = useRef(new Map());
  return useCallback((record, patch, { retry = false } = {}) => {
    let state = records.current.get(record._id);
    if (!state) {
      state = { record, tail: Promise.resolve(), failed: false };
      records.current.set(record._id, state);
    }
    if (retry && state.failed && state.error?.status !== 409) state.failed = false;
    const operation = state.tail.then(async () => {
      if (state.failed) throw new Error('An earlier save failed. Reload before trying again; keep a copy of your edits.');
      try {
        const result = await artifactApi.update(record._id, {
          title: patch.title ?? state.record.title,
          content: patch.content ?? state.record.content,
          revision: state.record.revision,
        });
        state.record = result.data.data;
        return state.record;
      } catch (error) { state.failed = true; state.error = error; throw error; }
    });
    state.tail = operation.catch(() => {});
    return operation;
  }, []);
}
