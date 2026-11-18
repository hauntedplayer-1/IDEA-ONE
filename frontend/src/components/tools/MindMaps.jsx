import { Select } from './ui';
import { confirmAction } from '../../lib/confirmAction';
import { useEffect, useRef, useState } from 'react';
import { useApi } from '../../hooks/useApi';
import { artifactApi } from '../../lib/api';
import usePendingChanges from '../../hooks/usePendingChanges';
import DraftRecovery from './DraftRecovery';
import SourceCoverage from './SourceCoverage';
import ArtifactNameForm from './ArtifactNameForm';
import useArtifactWriter from '../../hooks/useArtifactWriter';
import { layoutTree, isDescendant } from '../../lib/mindmap.mjs';

const freshMap = (title) => ({ schemaVersion: 1, nodes: [{ id: crypto.randomUUID(), text: title, notes: '', parent: null, x: 60, y: 60 }] });

export default function MindMaps({ artifactId } = {}) {
  const writeArtifact = useArtifactWriter();
  const viewport = useRef(null);
  const pointer = useRef(null);
  const [camera,setCamera]=useState({x:0,y:0});
  const inertia=useRef(null);
  const stopDrift=()=>{if(inertia.current!==null)cancelAnimationFrame(inertia.current);inertia.current=null;};
  useEffect(()=>()=>{if(inertia.current!==null)cancelAnimationFrame(inertia.current);},[]);
  const drift=(vx,vy)=>{if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;let previous=null,elapsed=0;const step=time=>{const dt=previous===null?16:Math.min(32,time-previous);previous=time;elapsed+=dt;vx*=Math.exp(-dt/180);vy*=Math.exp(-dt/180);setCamera(pos=>({x:pos.x+vx*dt,y:pos.y+vy*dt}));if(elapsed<650&&Math.hypot(vx,vy)>.015)inertia.current=requestAnimationFrame(step);else inertia.current=null;};inertia.current=requestAnimationFrame(step);};
  const editingBefore = useRef(null);
  const histories = useRef(new Map());
  const [zoom, setZoom] = useState(1);
  const [selected, setSelected] = useState(artifactId || '');
  const [nodeId, setNodeId] = useState(null);
  const [draft, setDraft] = useState(null);
  const [status, setStatus] = useState('');
  const [saveError, setSaveError] = useState('');
  const [naming,setNaming]=useState(null);
  const { data: maps, loading, error, refetch } = useApi(() => artifactApi.list('mind-map'), [], {onSuccess:items=>setSelected(previous=>previous || items?.[0]?._id || '')});
  const active = maps?.find(map => map._id === selected) || (draft?.id===selected ? draft.record : null) || (!selected ? maps?.[0] : null);
  const nodes = draft && active && draft.id === active._id ? draft.nodes : active?.content?.nodes || [];
  const pending=Boolean(active) && JSON.stringify(nodes)!==JSON.stringify(active.content.nodes || []);
  usePendingChanges(pending);
  const chosen = nodes.find(node => node.id === nodeId);
  const visible = nodes.filter(node => !nodes.some(parent => parent.collapsed && isDescendant(nodes, node.id, parent.id)));
  const width = Math.max(1000, ...visible.map(node => node.x + 330));
  const height = Math.max(700, ...visible.map(node => node.y + 200));

  const setNodes = (next) => setDraft({ id: active?._id, record:active, nodes: next });
  const history = () => {
    if (!histories.current.has(active._id)) histories.current.set(active._id, { past: [], future: [] });
    return histories.current.get(active._id);
  };
  const persist = async (next, retry = false) => {
    if (!active) return;
    setStatus('Saving…'); setSaveError('');
    try {
      await writeArtifact(active, { content: { ...active.content, schemaVersion: 1, nodes: next } }, { retry });
      await refetch(); setStatus('Saved');
    } catch (err) { setSaveError(err.message); setStatus('Not saved'); }
  };
  const change = (next, before = nodes) => {
    if (JSON.stringify(next) === JSON.stringify(before)) return;
    history().past.push(before); history().future = [];
    setNodes(next); persist(next);
  };
  const editNode = (id, patch) => setNodes(nodes.map(node => node.id === id ? { ...node, ...patch } : node));
  const commitText = () => {
    const previous = editingBefore.current; editingBefore.current=null;
    if (previous && JSON.stringify(previous) !== JSON.stringify(nodes)) { history().past.push(previous); history().future = []; persist(nodes); }
  };
  const add = (sibling = false) => {
    const parent = sibling && chosen?.parent ? nodes.find(node => node.id === chosen.parent) : chosen || nodes.find(node => node.parent == null);
    if (!parent) return;
    const node = { id: crypto.randomUUID(), text: 'New idea', notes: '', parent: parent.id, x: parent.x + 340, y: parent.y + 170 };
    const siblings = nodes.filter(item => item.parent === parent.id);
    if (siblings.length) node.y = Math.max(...siblings.map(item => item.y)) + 170;
    change([...nodes.map(item => item.id === parent.id ? { ...item, collapsed: false } : item), node]);
    setNodeId(node.id);
  };
  const undo = (redo = false) => {
    const stack = history(); const source = redo ? stack.future : stack.past;
    const next = source.pop(); if (!next) return;
    (redo ? stack.past : stack.future).push(nodes); setNodes(next); persist(next);
  };
  const create = async () => {
    if(pending && !await confirmAction('Discard unsaved map edits and create a new map?'))return;
    setNaming('create');
  };
  const fit = () => {
    stopDrift();setCamera({x:20,y:20});
    const right = Math.max(500, ...visible.map(node => node.x + 300));
    const bottom = Math.max(300, ...visible.map(node => node.y + 170));
    setZoom(Math.min(1.5, Math.max(0.1, Math.min(viewport.current.clientWidth / right, viewport.current.clientHeight / bottom))));

  };
  const removeBranch = async () => {
    if (!chosen?.parent || !await confirmAction('Delete this branch and all its children?')) return;
    change(nodes.filter(node => node.id !== chosen.id && !isDescendant(nodes, node.id, chosen.id))); setNodeId(null);
  };

  useEffect(()=>{const el=viewport.current;if(!el)return;const wheel=event=>{event.preventDefault();stopDrift();const scale=event.deltaMode===1?16:event.deltaMode===2?el.clientHeight:1;
    if(event.ctrlKey){const rect=el.getBoundingClientRect(),x=event.clientX-rect.left,y=event.clientY-rect.top;const next=Math.min(1.5,Math.max(.1,zoom*Math.exp(-event.deltaY*.01)));setCamera(pos=>({x:x-(x-pos.x)*next/zoom,y:y-(y-pos.y)*next/zoom}));setZoom(next);}
    else setCamera(pos=>({x:pos.x-event.deltaX*scale,y:pos.y-event.deltaY*scale}));};el.addEventListener('wheel',wheel,{passive:false});return()=>el.removeEventListener('wheel',wheel);},[active?._id,zoom]);
  if (loading && !maps) return <p>Loading maps…</p>;
  return <section className="tool-stack map-workspace">
    {naming && <ArtifactNameForm key={naming} label={naming==='create'?'Name your mind map':'Rename mind map'} initialValue={naming==='rename'?active.title:''} onCancel={()=>setNaming(null)} onSave={async title=>{
      if(naming==='create') {const response=await artifactApi.create({kind:'mind-map',title,content:freshMap(title)});setDraft(null);setSelected(response.data.data._id);setNodeId(null);}
      else await writeArtifact(active,{title});
      await refetch();setNaming(null);setStatus('Saved');
    }} />}
    <div className="tool-toolbar artifact-toolbar" inert={Boolean(naming)}>
      <Select aria-label="Choose a mind map" value={active?._id || ''} onChange={async event => { const nextId=event.target.value; if(pending && !await confirmAction('Discard unsaved map edits and open another map?'))return;setDraft(null);setSelected(nextId); setNodeId(null); setStatus(''); }}>
        <option value="">Choose a map</option>{maps?.map(map => <option key={map._id} value={map._id}>{map.title}</option>)}
      </Select>
      <button className="btn btn-primary" onClick={create}>New map</button>
    {active && <>
        <button className="btn btn-ghost" onClick={() => undo()}>Undo</button><button className="btn btn-ghost" onClick={() => undo(true)}>Redo</button>
        <button className="btn btn-ghost" onClick={() => change(layoutTree(nodes))}>Arrange tree</button>
        <button className="btn btn-ghost" onClick={fit}>Fit map</button>
        <div className="map-actions">
          <button className="btn btn-ghost" onClick={() => setNaming('rename')}>Rename</button>
          <button className="btn btn-ghost" onClick={async () => { if (!await confirmAction('Delete this map?')) return; try { await artifactApi.remove(active._id); setSelected(''); setNodeId(null); await refetch(); } catch (err) { setSaveError(err.message); } }}>Delete map</button>
        </div>
        <label className="canvas-zoom">Zoom <input type="range" min="0.1" max="1.5" step="0.05" value={zoom} onChange={event => setZoom(Number(event.target.value))} /></label>
      </>}
      <span role="status" className="metric-detail">{status}</span>
    </div>
    <SourceCoverage content={active?.content} />
    {(error || saveError) && <div role="alert" className="error-text">{error || saveError}<button className="btn btn-ghost" onClick={() => persist(nodes, true)}>Retry save</button></div>}
    {saveError && <DraftRecovery artifact={active} content={{...active?.content,nodes}} onReload={async()=>{
      const items=await refetch();const saved=items?.find(item=>item._id===active._id);
      if(!saved){setSaveError('The saved map could not be loaded. Your edits are still here.');return;}
      try{writeArtifact.reset(saved);setNodes(saved.content.nodes);histories.current.delete(saved._id);setSaveError('');setStatus('Loaded saved version');}catch(err){setSaveError(err.message);}
    }} />}
    {active && <>
      <div className="map-selection-panel" aria-label="Selected idea controls" inert={Boolean(naming)}>
        <button className="btn btn-ghost" onClick={() => add()}>Add child</button>
        {chosen && <>
          {chosen.parent && <button className="btn btn-ghost" onClick={() => add(true)}>Add sibling</button>}
          <button className="btn btn-ghost" onClick={() => change(nodes.map(node => node.id === chosen.id ? { ...node, collapsed: !node.collapsed } : node))}>{chosen.collapsed ? 'Expand' : 'Collapse'}</button>
          {chosen.parent && <><label>Connect to <Select value={chosen.parent} onChange={event => change(nodes.map(node => node.id === chosen.id ? { ...node, parent: event.target.value } : node))}>{nodes.filter(node => node.id !== chosen.id && !isDescendant(nodes, node.id, chosen.id)).map(node => <option value={node.id} key={node.id}>{node.text.slice(0, 40)}</option>)}</Select></label><button className="btn btn-ghost" onClick={removeBranch}>Delete branch</button></>}
          <label className="map-notes">Notes <textarea value={chosen.notes || ''} aria-label="Supporting notes" onFocus={() => { pointer.current = null; editingBefore.current=nodes; }} onChange={event => editNode(chosen.id, { notes: event.target.value })} onBlur={commitText} /></label>
        </>}
        {!chosen && <span className="metric-detail">Select an idea to edit its branches. Drag the canvas to pan.</span>}
      </div>
      <div ref={viewport} onPointerDownCapture={event=>{if(event.target.closest('article'))stopDrift();}} className="mindmap-canvas" aria-label="Mind map editor" style={{touchAction:'none',backgroundPosition:`${camera.x}px ${camera.y}px`}} inert={Boolean(naming)} onPointerDown={event => {
        if (event.target !== event.currentTarget && !event.target.hasAttribute('data-map-background')) return;
        stopDrift();event.currentTarget.setPointerCapture(event.pointerId); pointer.current = { type: 'pan', x: event.clientX, y: event.clientY, left:camera.x,top:camera.y,lastX:event.clientX,lastY:event.clientY,time:event.timeStamp,vx:0,vy:0 };
      }} onPointerMove={event => {
        const start = pointer.current; if (start?.type !== 'pan') return;
        const dt=Math.max(8,event.timeStamp-start.time);start.vx=Math.max(-2,Math.min(2,(event.clientX-start.lastX)/dt));start.vy=Math.max(-2,Math.min(2,(event.clientY-start.lastY)/dt));start.lastX=event.clientX;start.lastY=event.clientY;start.time=event.timeStamp;setCamera({x:start.left+event.clientX-start.x,y:start.top+event.clientY-start.y});
      }} onPointerUp={event=>{const start=pointer.current;if(start?.type==='pan'){setCamera({x:start.left+event.clientX-start.x,y:start.top+event.clientY-start.y});if(event.timeStamp-start.time<100)drift(start.vx,start.vy);pointer.current=null;}}} onPointerCancel={()=>{const start=pointer.current;if(start?.type==='pan')setCamera({x:start.left,y:start.top});pointer.current=null;}}>
        <div data-map-background style={{ position: 'relative', width: width * zoom, height: height * zoom, transform:`translate(${camera.x}px,${camera.y}px)` }}>
          <div data-map-background style={{ width, height, transform: `scale(${zoom})`, transformOrigin: '0 0' }}>
            <svg className="mindmap-edges" width={width} height={height} aria-hidden="true">{visible.filter(node => node.parent).map(node => {
              const parent = nodes.find(item => item.id === node.parent); if (!parent) return null;
              const x = parent.x + 260; const y = parent.y + 62;
              return <path key={node.id} d={`M${x},${y} C${x + 40},${y} ${node.x - 40},${node.y + 62} ${node.x},${node.y + 62}`} />;
            })}</svg>
            {visible.map(node => <article className={`mindmap-node ${node.id === nodeId ? 'is-selected' : ''}`} key={node.id} style={{ left: node.x, top: node.y }}>
              <button className="node-drag" aria-label={`Move ${node.text}`} style={{ touchAction: 'none' }} onFocus={() => setNodeId(node.id)} onPointerDown={event => { stopDrift();event.stopPropagation(); event.currentTarget.setPointerCapture(event.pointerId); setNodeId(node.id); pointer.current = { type: 'node', x: event.clientX, y: event.clientY, node, before: nodes }; }} onPointerMove={event => {
                const start = pointer.current; if (start?.type !== 'node') return;
                editNode(node.id, { x: Math.max(0, start.node.x + (event.clientX - start.x) / zoom), y: Math.max(0, start.node.y + (event.clientY - start.y) / zoom) });
              }} onPointerUp={event => {
                event.stopPropagation();const start=pointer.current;pointer.current=null;
                if(start?.type==='node')change(nodes.map(item=>item.id===start.node.id?{...item,x:Math.max(0,start.node.x+(event.clientX-start.x)/zoom),y:Math.max(0,start.node.y+(event.clientY-start.y)/zoom)}:item),start.before);
              }} onPointerCancel={() => {
                const start=pointer.current;pointer.current=null;if(start?.type==='node')setNodes(start.before);
              }} onKeyDown={event => {
                const delta = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[event.key];
                if (delta) { event.preventDefault(); change(nodes.map(item => item.id === node.id ? { ...item, x: Math.max(0, item.x + delta[0]), y: Math.max(0, item.y + delta[1]) } : item)); }
              }}>✥ <span>{node.parent ? 'Idea' : 'Central topic'}</span>{node.collapsed && <span> · collapsed</span>}</button>
              <textarea aria-label="Mind map idea" value={node.text} onFocus={() => {setNodeId(node.id);editingBefore.current=nodes;}} onChange={event => editNode(node.id, { text: event.target.value })} onBlur={commitText} onKeyDown={event => {
                if (event.key === 'Tab' && !event.shiftKey) { event.preventDefault(); commitText(); add(); }
                if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); commitText(); add(true); }
              }} />
            </article>)}
          </div>
        </div>
      </div>
    </>}
    {!active && <p>Create a map, or ask Aria to generate one from a topic or PDF.</p>}
  </section>;
}
