import { useEffect, useRef, useState } from 'react';
import { useApi } from '../../hooks/useApi';
import { artifactApi } from '../../lib/api';
import useArtifactWriter from '../../hooks/useArtifactWriter';

export default function Pinboard() {
  const writeArtifact = useArtifactWriter();
  const drag = useRef(null);
  const pan = useRef(null);
  const skipPlacement = useRef(false);
  const [panMode, setPanMode] = useState(false);
  const timers = useRef(new Map());
  const [newText, setNewText] = useState('');
  const [composing, setComposing] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [status, setStatus] = useState('');
  const [failedNote, setFailedNote] = useState(null);
  const [sizes, setSizes] = useState({});
  useEffect(() => { const pending = timers.current; return () => pending.forEach(clearTimeout); }, []);
  const viewport = useRef(null);
  const noteDrafts = useRef(new Map());
  const [zoom, setZoom] = useState(1);
  const [positions, setPositions] = useState({});
  const [refresh, setRefresh] = useState(0);
  const { data, loading, error, refetch } = useApi(() => artifactApi.list('pinboard'), [refresh]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const positionPatch = (id) => { const pos = positions[id]; return pos ? { x: pos.x, y: pos.y, z: pos.z } : {}; };
  const save = async (item, content, retry = false) => {
    clearTimeout(timers.current.get(item._id));
    setSaveError(''); setStatus('Saving…');
    const next = { ...(noteDrafts.current.get(item._id) || item.content), ...content };
    noteDrafts.current.set(item._id, next);
    try {
      const result = await writeArtifact(item, { content: next }, { retry });
      setRefresh((version) => version + 1);
      setStatus('Saved'); setFailedNote(null); return result;
    } catch (err) { setSaveError(err.message); setStatus('Not saved'); setFailedNote(item); return null; }
  };
  const add = async (x = 35, y = 35) => {
    if (!newText.trim()) return;
    setSaving(true);
    try {
      await artifactApi.create({ kind: 'pinboard', title: 'Note', content: { text: newText.trim(), x, y, width: 210, height: 200, color: '#f6d66b', z: Date.now() } });
      setNewText(''); setComposing(false); setPlacing(false); setRefresh(v => v + 1); setStatus('Saved');
    } catch (err) { setSaveError(err.message); } finally { setSaving(false); }
  };
  const remove = async (id) => { clearTimeout(timers.current.get(id)); try { await artifactApi.remove(id); refetch(); } catch (err) { setSaveError(err.message); } };
  if (loading && !data) return <p>Loading pinboard…</p>;
  return <section className="pinboard">
    <header><h2>Pinboard</h2><button className="btn btn-ghost" aria-pressed={panMode} onClick={()=>setPanMode(!panMode)}>{panMode ? 'Pan mode on' : 'Pan board'}</button><button className="btn btn-ghost" onClick={() => {
      const right = Math.max(500, ...(data || []).map(note => (positions[note._id]?.x ?? note.content.x) + (sizes[note._id]?.width || note.content.width || 210) + 30));
      const bottom = Math.max(400, ...(data || []).map(note => (positions[note._id]?.y ?? note.content.y) + (sizes[note._id]?.height || note.content.height || 200) + 40));
      setZoom(Math.min(1.5, Math.max(0.1, Math.min(viewport.current.clientWidth / right, viewport.current.clientHeight / bottom)))); viewport.current.scrollTo(0, 0);
    }}>Fit notes</button><label>Zoom <input type="range" min="0.1" max="1.5" step="0.1" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} /></label><button className="btn btn-primary" disabled={saving} onClick={() => { setComposing(true); setPlacing(false); }}>Add note</button></header>
    {composing && <form className="paper-card note-composer" onSubmit={event => { event.preventDefault(); setPlacing(true); }}>
      <label>New note<textarea autoFocus value={newText} maxLength={10000} onChange={event => setNewText(event.target.value)} /></label>
      <button className="btn btn-primary" disabled={!newText.trim() || saving} type="submit">Choose position</button>
      <button className="btn btn-ghost" disabled={!newText.trim() || saving} type="button" onClick={() => add((viewport.current.scrollLeft + 35) / zoom, (viewport.current.scrollTop + 35) / zoom)}>Pin in view</button>
      <button className="btn btn-ghost" type="button" onClick={() => { setComposing(false); setPlacing(false); }}>Cancel</button>
      {placing && <p role="status">Click an empty spot on the board to pin your note.</p>}
    </form>}
    <span role="status" className="metric-detail">{status}</span>
    {failedNote && <button className="btn btn-ghost" onClick={() => save(failedNote, noteDrafts.current.get(failedNote._id), true)}>Retry note save</button>}
    {(error || saveError) && <p className="error-text" role="alert">{error || saveError}</p>}
    <div ref={viewport} className="pinboard-surface" style={{touchAction:panMode?'none':'auto',cursor:placing?'crosshair':panMode?'grab':'auto'}}
      onPointerDown={event=>{
        if(!panMode || event.button!==0 || event.target.closest('article')) return;
        skipPlacement.current=false;event.currentTarget.setPointerCapture(event.pointerId);
        pan.current={x:event.clientX,y:event.clientY,left:event.currentTarget.scrollLeft,top:event.currentTarget.scrollTop,moved:false};
      }}
      onPointerMove={event=>{
        const start=pan.current;if(!start)return;
        const dx=event.clientX-start.x;const dy=event.clientY-start.y;
        if(Math.abs(dx)+Math.abs(dy)>5)start.moved=true;
        event.currentTarget.scrollLeft=start.left-dx;event.currentTarget.scrollTop=start.top-dy;
      }}
      onPointerUp={()=>{if(pan.current)skipPlacement.current=pan.current.moved;pan.current=null;}}
      onPointerCancel={()=>{pan.current=null;skipPlacement.current=true;}}
      onClick={event => {
      if(skipPlacement.current){skipPlacement.current=false;return;}
      if (!placing || saving || event.target.closest('article')) return;
      const rect = event.currentTarget.getBoundingClientRect();
      add(Math.max(0, (event.clientX - rect.left + event.currentTarget.scrollLeft) / zoom), Math.max(0, (event.clientY - rect.top + event.currentTarget.scrollTop) / zoom));
    }}><div style={{ width: Math.max(2400, ...(data || []).map(note => (positions[note._id]?.x ?? note.content.x) + (sizes[note._id]?.width || note.content.width || 210) + 40)) * zoom, height: Math.max(1800, ...(data || []).map(note => (positions[note._id]?.y ?? note.content.y) + 300)) * zoom, position: 'relative' }}><div style={{ transform: `scale(${zoom})`, transformOrigin: '0 0' }}>{data?.map((note) => <article key={note._id} onPointerDown={() => { const z = Date.now(); setPositions(current => ({ ...current, [note._id]: { ...(current[note._id] || note.content), z } })); save(note, { z }); }} style={{ left: positions[note._id]?.x ?? note.content.x, top: positions[note._id]?.y ?? note.content.y, background: note.content.color, width: sizes[note._id]?.width || note.content.width || 210, minHeight: sizes[note._id]?.height || note.content.height || 200, zIndex: positions[note._id]?.z ?? note.content.z ?? 1 }}>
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
      <textarea style={{ gridColumn: '1 / -1' }} aria-label="Note" defaultValue={note.content.text} onChange={event => {
        const next = { ...(noteDrafts.current.get(note._id) || note.content), ...positionPatch(note._id), text: event.target.value };
        noteDrafts.current.set(note._id, next); setStatus('Unsaved changes'); clearTimeout(timers.current.get(note._id));
        timers.current.set(note._id, setTimeout(() => save(note, next), 700));
      }} onBlur={event => { clearTimeout(timers.current.get(note._id)); save(note, { ...positionPatch(note._id), text: event.target.value }); }} />
      <select aria-label="Paper color" value={note.content.color} onChange={(event) => save(note, { ...positionPatch(note._id), color: event.target.value })}>
        <option value="#f6d66b">Yellow</option><option value="#c8e0c8">Green</option><option value="#e9b9ce">Pink</option>
      </select>
      <label className="note-size">Size <select aria-label="Note size" value={sizes[note._id]?.width || note.content.width || 210} onChange={event => {
        const width = Number(event.target.value); const size = { width, height: width === 210 ? 200 : 270 }; setSizes(current => ({ ...current, [note._id]: size })); save(note, size);
      }}><option value="210">Small</option><option value="300">Large</option></select></label>
    </article>)}</div></div></div>
  </section>;
}
