import { useRef, useState } from 'react';
import { useApi } from '../../hooks/useApi';
import { artifactApi } from '../../lib/api';
import useArtifactWriter from '../../hooks/useArtifactWriter';

const freshMap = (title) => ({ nodes: [{ id: crypto.randomUUID(), text: title, parent: null, x: 370, y: 90 }] });

export default function MindMaps() {
  const writeArtifact = useArtifactWriter();
  const drag = useRef(null);
  const [zoom, setZoom] = useState(1);
  const history = useRef({ past: [], future: [] });
  const [nodeId, setNodeId] = useState(null);
  const [selected, setSelected] = useState('');
  const [draft, setDraft] = useState(null);
  const [saveError, setSaveError] = useState('');
  const { data: maps, loading, error, refetch } = useApi(() => artifactApi.list('mind-map'));
  const active = maps?.find((map) => map._id === selected) || maps?.[0];

  const draftNodes = draft?.id === active?._id ? draft.nodes : active?.content?.nodes || [];
  const setDraftNodes = (next) => setDraft({ id: active?._id, nodes: typeof next === 'function' ? next(draftNodes) : next });

  const save = async (nodes) => {
    if (!active) return;
    setSaveError('');
    if (JSON.stringify(nodes) !== JSON.stringify(active.content.nodes)) { history.current.past.push(active.content.nodes); history.current.future = []; }
    try {
      await writeArtifact(active, { content: { ...active.content, nodes } });
      await refetch();
    } catch (err) { setSaveError(err.message); }
  };

  const create = async () => {
    const title = window.prompt('Name your mind map');
    if (title?.trim()) {
      try {
        const response = await artifactApi.create({ kind: 'mind-map', title: title.trim(), content: freshMap(title.trim()) });
        setSelected(response.data.data._id);
        await refetch();
      } catch (err) { setSaveError(err.message); }
    }
  };

  const addBranch = () => {
    const root = draftNodes.find((node) => node.id === nodeId) || draftNodes.find((node) => node.parent == null);
    const nodes = root
      ? [...draftNodes, { id: crypto.randomUUID(), text: 'New branch', parent: root.id, x: root.x + 250, y: root.y + 130 * draftNodes.length }]
      : freshMap('Central idea').nodes;
    setDraftNodes(nodes);
    save(nodes);
  };

  if (loading && !maps) return <p>Loading maps…</p>;
  return <section className="tool-stack">
    <div className="tool-toolbar">
      <select aria-label="Choose a mind map" value={active?._id || ''} onChange={(event) => setSelected(event.target.value)}>
        <option value="">Choose a map</option>{maps?.map((map) => <option key={map._id} value={map._id}>{map.title}</option>)}
      </select>
      <button className="btn btn-primary" onClick={create}>New map</button>
      {active && <><button className="btn btn-ghost" onClick={addBranch}>Add child</button>
      <button className="btn btn-ghost" onClick={() => { const previous = history.current.past.pop(); if (previous) { const past = [...history.current.past]; history.current.future.push(draftNodes); const future = [...history.current.future]; setDraftNodes(previous); save(previous).then(() => { history.current = { past, future }; }); } }}>Undo</button>
      <button className="btn btn-ghost" onClick={() => { const next = history.current.future.pop(); if (next) { const future = [...history.current.future]; setDraftNodes(next); save(next).then(() => { history.current.future = future; }); } }}>Redo</button>
      <button className="btn btn-ghost" onClick={() => { const nodes = draftNodes.map((node, i) => ({ ...node, x: i === 0 ? 370 : 80 + (i % 4) * 250, y: i === 0 ? 90 : 230 + Math.floor(i / 4) * 150 })); setDraftNodes(nodes); save(nodes); }}>Arrange</button>
      <button className="btn btn-ghost" onClick={async () => { const title = window.prompt('Rename map', active.title); if (title?.trim()) { try { await writeArtifact(active, { title, content: { nodes: draftNodes } }); await refetch(); } catch (err) { setSaveError(err.message); } } }}>Rename</button>
      <button className="btn btn-ghost" onClick={async () => { if (window.confirm('Delete this map?')) { try { await artifactApi.remove(active._id); setSelected(''); await refetch(); } catch (err) { setSaveError(err.message); } } }}>Delete map</button>
      <label>Zoom <input type="range" min="0.3" max="1.5" step="0.1" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} /></label></>}
    </div>
    {(error || saveError) && <p className="error-text" role="alert">{error || saveError}</p>}
    {active && <div className="mindmap-canvas" aria-label="Mind map editor">
      <div style={{ position: 'relative', width: 2000 * zoom, height: 1800 * zoom }}><div style={{ transform: `scale(${zoom})`, transformOrigin: '0 0' }}><svg className="mindmap-edges" aria-hidden="true">
        {draftNodes.filter((node) => node.parent).map((node) => {
          const parent = draftNodes.find((item) => item.id === node.parent);
          return parent && <line key={node.id} x1={parent.x + 100} y1={parent.y + 40} x2={node.x} y2={node.y + 40} />;
        })}
      </svg>
      {draftNodes.map((node) => <div className="mindmap-node" onClick={() => setNodeId(node.id)} key={node.id} style={{ left: node.x, top: node.y }}>
        <textarea aria-label="Mind map idea" value={node.text} onChange={(event) => setDraftNodes((current) => current.map((item) => item.id === node.id ? { ...item, text: event.target.value } : item))}
          onBlur={() => save(draftNodes)} />
        <div><button className="small-action" aria-label="Drag node" style={{ touchAction: 'none' }} onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); drag.current = { x: event.clientX, y: event.clientY, node }; }} onPointerMove={(event) => {
          if (!drag.current) return; const start = drag.current;
          setDraftNodes(draftNodes.map((item) => item.id === node.id ? { ...item, x: Math.max(0, start.node.x + (event.clientX - start.x) / zoom), y: Math.max(0, start.node.y + (event.clientY - start.y) / zoom) } : item));
        }} onPointerUp={() => { drag.current = null; save(draftNodes); }}>✥</button>
        {node.parent && <select aria-label="Parent idea" value={node.parent} onChange={(event) => { const nodes = draftNodes.map(item => item.id === node.id ? { ...item, parent: event.target.value } : item); setDraftNodes(nodes); save(nodes); }}>
          {draftNodes.filter(item => item.id !== node.id).map(item => <option key={item.id} value={item.id}>{item.text.slice(0, 25)}</option>)}
        </select>}
        {node.parent && <button className="small-action" aria-label="Delete branch" onClick={() => {
          if (!window.confirm('Delete this branch and its children?')) return;
          const removed = new Set([node.id]); let changed = true;
          while (changed) { changed = false; draftNodes.forEach((item) => { if (removed.has(item.parent) && !removed.has(item.id)) { removed.add(item.id); changed = true; } }); }
          const nodes = draftNodes.filter((item) => !removed.has(item.id)); setDraftNodes(nodes); save(nodes);
        }}>×</button>}</div>
      </div>)}
    </div></div></div>}
    {!active && <p>Create a map, or ask Aria to generate one from a topic or PDF.</p>}
  </section>;
}
