import { useState } from 'react';
import { useApi } from '../../hooks/useApi';
import { artifactApi } from '../../lib/api';

export default function Pinboard() {
  const [refresh, setRefresh] = useState(0);
  const { data, loading, error, refetch } = useApi(() => artifactApi.list('pinboard'), [refresh]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const save = async (item, content) => {
    setSaveError('');
    try {
      const result = await artifactApi.update(item._id, { title: item.title, content, revision: item.revision });
      setRefresh((version) => version + 1);
      return result.data.data;
    } catch (err) { setSaveError(err.message); return null; }
  };
  const add = async () => {
    setSaving(true);
    try { await artifactApi.create({ kind: 'pinboard', title: 'Note', content: { text: '', x: 35, y: 35, color: '#f6d66b' } }); setRefresh((v) => v + 1); }
    catch (err) { setSaveError(err.message); } finally { setSaving(false); }
  };
  const remove = async (id) => { try { await artifactApi.remove(id); refetch(); } catch (err) { setSaveError(err.message); } };
  if (loading && !data) return <p>Loading pinboard…</p>;
  return <section className="pinboard">
    <header><h2>Pinboard</h2><button className="btn btn-primary" disabled={saving} onClick={add}>Add note</button></header>
    {(error || saveError) && <p className="error-text" role="alert">{error || saveError}</p>}
    <div className="pinboard-surface">{data?.map((note) => <article key={note._id} style={{ left: note.content.x, top: note.content.y, background: note.content.color }} draggable onDragEnd={async (event) => {
      const rect = event.currentTarget.parentElement.getBoundingClientRect();
      await save(note, { ...note.content, x: Math.max(0, event.clientX - rect.left), y: Math.max(0, event.clientY - rect.top) });
    }}>
      <textarea aria-label="Note" defaultValue={note.content.text} onBlur={(event) => save(note, { ...note.content, text: event.target.value })} />
      <button aria-label="Remove note" onClick={() => remove(note._id)}>×</button>
    </article>)}</div>
  </section>;
}
