import { useState } from 'react';
import { useApi } from '../../hooks/useApi';
import { artifactApi } from '../../lib/api';

const freshMap = (title) => ({ nodes: [{ id: crypto.randomUUID(), text: title, parent: null, x: 370, y: 90 }] });

export default function MindMaps() {
  const [selected, setSelected] = useState(null);
  const { data: maps, loading, error, refetch } = useApi(() => artifactApi.list('mind-map'));
  const active = maps?.find((map) => map._id === selected) || maps?.[0];
  const content = active?.content || { nodes: [] };
  const save = async (next, title = active?.title || 'Untitled map') => {
    if (active) await artifactApi.update(active._id, { title, content: next, revision: active.revision });
    else await artifactApi.create({ kind: 'mind-map', title, content: next });
    refetch();
  };
  const create = async () => {
    const title = window.prompt('Name your mind map');
    if (title?.trim()) { await artifactApi.create({ kind: 'mind-map', title: title.trim(), content: freshMap(title.trim()) }); refetch(); }
  };
  const addBranch = () => {
    const root = content.nodes.find((node) => node.parent == null);
    if (!root) return save(freshMap('Central idea'));
    save({ ...content, nodes: [...content.nodes, { id: crypto.randomUUID(), text: 'New branch', parent: root.id, x: root.x + 250, y: root.y + 130 * (content.nodes.length) }] });
  };
  if (loading && !maps) return <p>Loading maps…</p>;
  return <section className="tool-stack">
    <div className="tool-toolbar"><select value={active?._id || ''} onChange={(event) => setSelected(event.target.value)}><option value="">Choose a map</option>{maps?.map((map) => <option key={map._id} value={map._id}>{map.title}</option>)}</select><button className="btn btn-primary" onClick={create}>New map</button><button className="btn btn-ghost" onClick={addBranch}>Add branch</button></div>
    {error && <p className="error-text" role="alert">{error}</p>}
    {active && <div className="mindmap-canvas" aria-label="Mind map editor">
      <svg className="mindmap-edges">{content.nodes.filter((node) => node.parent).map((node) => { const parent = content.nodes.find((item) => item.id === node.parent); return parent && <line key={node.id} x1={parent.x + 100} y1={parent.y + 40} x2={node.x} y2={node.y + 40} />; })}</svg>
      {content.nodes.map((node) => <div className="mindmap-node" key={node.id} style={{ left: node.x, top: node.y }}><textarea aria-label="Mind map idea" value={node.text} onChange={(event) => {
        const nodes = content.nodes.map((item) => item.id === node.id ? { ...item, text: event.target.value } : item);
        save({ ...content, nodes });
      }} /><button className="small-action" aria-label="Move node right" onClick={() => save({ ...content, nodes: content.nodes.map((item) => item.id === node.id ? { ...item, x: item.x + 40 } : item) })}>↔</button></div>)}
    </div>}
    {!active && <p>Create a map, or ask Aria to generate one from a topic or PDF.</p>}
  </section>;
}
