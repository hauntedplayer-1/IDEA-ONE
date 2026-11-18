import { useRef, useState } from 'react';
import { useApi } from '../../hooks/useApi';
import { artifactApi } from '../../lib/api';
import useArtifactWriter from '../../hooks/useArtifactWriter';

export default function Pinboard() {
  const writeArtifact = useArtifactWriter();
  const drag = useRef(null);
  const viewport = useRef(null);
  const noteDrafts = useRef(new Map());
  const [zoom, setZoom] = useState(1);
  const [positions, setPositions] = useState({});
  const [refresh, setRefresh] = useState(0);
  const { data, loading, error, refetch } = useApi(() => artifactApi.list('pinboard'), [refresh]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const positionPatch = (id) => { const pos = positions[id]; return pos ? { x: pos.x, y: pos.y, z: pos.z } : {}; };
  const save = async (item, content) => {
    setSaveError('');
    const next = { ...(noteDrafts.current.get(item._id) || item.content), ...content };
    noteDrafts.current.set(item._id, next);
    try {
      const result = await writeArtifact(item, { content: next });
      setRefresh((version) => version + 1);
      return result;
    } catch (err) { setSaveError(err.message); return null; }
  };
  const add = async () => {
    setSaving(true);
    const text = window.prompt('Write your note');
    if (text == null) { setSaving(false); return; }
    try { await artifactApi.create({ kind: 'pinboard', title: 'Note', content: { text, x: 35, y: 35, color: '#f6d66b', z: Date.now() } }); setRefresh((v) => v + 1); }
    catch (err) { setSaveError(err.message); } finally { setSaving(false); }
  };
  const remove = async (id) => { try { await artifactApi.remove(id); refetch(); } catch (err) { setSaveError(err.message); } };
  if (loading && !data) return <p>Loading pinboard…</p>;
  return <section className="pinboard">
    <header><h2>Pinboard</h2><button className="btn btn-ghost" onClick={() => {
      const right = Math.max(500, ...(data || []).map(note => (positions[note._id]?.x ?? note.content.x) + 220));
      const bottom = Math.max(400, ...(data || []).map(note => (positions[note._id]?.y ?? note.content.y) + 240));
      setZoom(Math.min(1.5, Math.max(0.1, Math.min(viewport.current.clientWidth / right, viewport.current.clientHeight / bottom)))); viewport.current.scrollTo(0, 0);
    }}>Fit notes</button><label>Zoom <input type="range" min="0.1" max="1.5" step="0.1" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} /></label><button className="btn btn-primary" disabled={saving} onClick={add}>Add note</button></header>
    {(error || saveError) && <p className="error-text" role="alert">{error || saveError}</p>}
    <div ref={viewport} className="pinboard-surface"><div style={{ width: Math.max(2400, ...(data || []).map(note => (positions[note._id]?.x ?? note.content.x) + 240)) * zoom, height: Math.max(1800, ...(data || []).map(note => (positions[note._id]?.y ?? note.content.y) + 300)) * zoom, position: 'relative' }}><div style={{ transform: `scale(${zoom})`, transformOrigin: '0 0' }}>{data?.map((note) => <article key={note._id} style={{ left: positions[note._id]?.x ?? note.content.x, top: positions[note._id]?.y ?? note.content.y, background: note.content.color, zIndex: positions[note._id]?.z ?? note.content.z ?? 1 }}>
      <button style={{ touchAction: 'none' }} aria-label="Drag note" onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { x: event.clientX, y: event.clientY, start: positions[note._id] || noteDrafts.current.get(note._id) || note.content };
        setPositions((current) => ({ ...current, [note._id]: { ...(current[note._id] || note.content), z: Date.now() } }));
      }} onPointerMove={(event) => {
        if (!drag.current) return;
        const start = drag.current;
        setPositions((current) => ({ ...current, [note._id]: { ...current[note._id], x: Math.max(0, start.start.x + (event.clientX - start.x) / zoom), y: Math.max(0, start.start.y + (event.clientY - start.y) / zoom) } }));
      }} onPointerCancel={() => { drag.current = null; }} onPointerUp={() => { drag.current = null; save(note, { ...positionPatch(note._id) }); }} onKeyDown={(event) => {
        const delta = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[event.key];
        if (!delta) return; event.preventDefault(); const pos = positions[note._id] || note.content;
        const next = { ...pos, x: Math.max(0, pos.x + delta[0]), y: Math.max(0, pos.y + delta[1]) };
        setPositions((current) => ({ ...current, [note._id]: next })); save(note, { x: next.x, y: next.y, z: next.z });
      }}>●</button>
      <button aria-label="Remove note" onClick={() => remove(note._id)}>×</button>
      <textarea style={{ gridColumn: '1 / -1' }} aria-label="Note" defaultValue={note.content.text} onBlur={(event) => save(note, { ...positionPatch(note._id), text: event.target.value })} />
      <select aria-label="Paper color" value={note.content.color} onChange={(event) => save(note, { ...positionPatch(note._id), color: event.target.value })}>
        <option value="#f6d66b">Yellow</option><option value="#c8e0c8">Green</option><option value="#e9b9ce">Pink</option>
      </select>
    </article>)}</div></div></div>
  </section>;
}
