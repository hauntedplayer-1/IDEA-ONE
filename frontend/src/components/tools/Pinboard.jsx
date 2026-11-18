import { Select } from './ui';
import { useEffect, useRef, useState } from 'react';
import { useApi } from '../../hooks/useApi';
import { artifactApi } from '../../lib/api';
import usePendingChanges from '../../hooks/usePendingChanges';
import DraftRecovery from './DraftRecovery';
import useArtifactWriter from '../../hooks/useArtifactWriter';

export default function Pinboard() {
  const writeArtifact = useArtifactWriter();
  const drag = useRef(null);
  const pan = useRef(null);
  const skipPlacement = useRef(false);
  const [camera, setCamera] = useState({x:0,y:0});
  const timers = useRef(new Map());
  const [newText, setNewText] = useState('');
  const [composing, setComposing] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [status, setStatus] = useState('');
  const [failedNote, setFailedNote] = useState(null);
  const inertia = useRef(null);
  const stopDrift=()=>{if(inertia.current!==null)cancelAnimationFrame(inertia.current);inertia.current=null;};
  useEffect(()=>()=>{if(inertia.current!==null)cancelAnimationFrame(inertia.current);},[]);
  const drift=(vx,vy)=>{if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
    let previous=null;let elapsed=0;
    const step=time=>{const dt=previous===null?16:Math.min(32,time-previous);previous=time;elapsed+=dt;const decay=Math.exp(-dt/180);vx*=decay;vy*=decay;
      setCamera(pos=>({x:pos.x+vx*dt,y:pos.y+vy*dt}));
      if(elapsed<650&&Math.hypot(vx,vy)>.015)inertia.current=requestAnimationFrame(step);else inertia.current=null;};
    inertia.current=requestAnimationFrame(step);
  };
  const [reloads, setReloads] = useState({});
  const [dirtyNotes, setDirtyNotes] = useState({});
  usePendingChanges(Object.keys(dirtyNotes).length>0 || (composing && Boolean(newText.trim())));
  useEffect(() => { const pending = timers.current; return () => pending.forEach(clearTimeout); }, []);
  const viewport = useRef(null);
  const noteDrafts = useRef(new Map());
  const removingIds = useRef(new Set());
  const [removing, setRemoving] = useState({});
  const [zoom, setZoom] = useState(1);
  const [positions, setPositions] = useState({});
  const [refresh, setRefresh] = useState(0);
  const { data, loading, error, refetch } = useApi(() => artifactApi.list('pinboard'), [refresh]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const positionPatch = (id) => { const pos = positions[id]; return pos ? { x: pos.x, y: pos.y, z: pos.z } : {}; };
  const save = async (item, content, retry = false) => {
    if(removingIds.current.has(item._id))return null;
    clearTimeout(timers.current.get(item._id));
    setSaveError(''); setStatus('Saving…');
    const next = { ...(noteDrafts.current.get(item._id) || item.content), ...content };
    noteDrafts.current.set(item._id, next);
    setDirtyNotes(current=>({...current,[item._id]:item}));
    try {
      const result = await writeArtifact(item, { content: next }, { retry });
      setRefresh((version) => version + 1);
      setStatus('Saved');
      if(JSON.stringify(noteDrafts.current.get(item._id))===JSON.stringify(next))setDirtyNotes(current=>{const copy={...current};delete copy[item._id];return copy;});
      setFailedNote(current=>current?._id===item._id?null:current);return result;
    } catch (err) { setSaveError(err.message); setStatus('Not saved'); setFailedNote(item); return null; }
  };
  const add = async (x = 35, y = 35) => {
    if (!newText.trim()) return;
    setSaving(true);
    try {
      await artifactApi.create({ kind: 'pinboard', title: 'Note', content: { text: newText.trim(), x, y, width: 210, height: 200, color: '#171717', z: Date.now() } });
      setNewText(''); setComposing(false); setPlacing(false); setRefresh(v => v + 1); setStatus('Saved');
    } catch (err) { setSaveError(err.message); } finally { setSaving(false); }
  };
  const remove = async (id) => {
    if(removingIds.current.has(id))return;
    removingIds.current.add(id);setRemoving(current=>({...current,[id]:true}));clearTimeout(timers.current.get(id));
    try {
      await writeArtifact.flush(id);await artifactApi.remove(id);
      setDirtyNotes(current=>{const copy={...current};delete copy[id];return copy;});noteDrafts.current.delete(id);setFailedNote(current=>current?._id===id?null:current);setSaveError('');await refetch();
    } catch(err){setSaveError(err.message);}
    finally {removingIds.current.delete(id);setRemoving(current=>{const copy={...current};delete copy[id];return copy;});}
  };
  const notes=[...(data || []),...Object.values(dirtyNotes).filter(note=>!data?.some(item=>item._id===note._id))];
  const layers=Object.fromEntries([...notes].sort((a,b)=>(positions[a._id]?.z ?? a.content.z ?? 0)-(positions[b._id]?.z ?? b.content.z ?? 0)).map((note,index)=>[note._id,index+1]));
  useEffect(()=>{
    const el=viewport.current;if(!el)return;
    const wheel=event=>{stopDrift();event.preventDefault();const scale=event.deltaMode===1?16:event.deltaMode===2?el.clientHeight:1;
      if(event.ctrlKey){const rect=el.getBoundingClientRect(),x=event.clientX-rect.left,y=event.clientY-rect.top;const next=Math.min(1.5,Math.max(.1,zoom*Math.exp(-event.deltaY*.01)));setCamera(pos=>({x:x-(x-pos.x)*next/zoom,y:y-(y-pos.y)*next/zoom}));setZoom(next);}
      else setCamera(pos=>({x:pos.x-event.deltaX*scale,y:pos.y-event.deltaY*scale}));};
    el.addEventListener('wheel',wheel,{passive:false});return()=>el.removeEventListener('wheel',wheel);
  },[loading,zoom]);
  if (loading && !data) return <p>Loading pinboard…</p>;
  return <section className="pinboard">
    <header><h2>Pinboard</h2><span className="canvas-hint">Drag empty space or use two fingers to pan</span><button className="btn btn-ghost" onClick={() => {
      stopDrift();const left=Math.min(0,...notes.map(note=>positions[note._id]?.x??note.content.x));
      const top=Math.min(0,...notes.map(note=>positions[note._id]?.y??note.content.y));
      const right=Math.max(left+500,...notes.map(note=>(positions[note._id]?.x??note.content.x)+280));
      const bottom=Math.max(top+400,...notes.map(note=>(positions[note._id]?.y??note.content.y)+220));
      const next=Math.min(1.5,Math.max(.1,Math.min((viewport.current.clientWidth-60)/(right-left),(viewport.current.clientHeight-60)/(bottom-top))));
      setZoom(next);setCamera({x:30-left*next,y:30-top*next});
    }}>Fit notes</button><label>Zoom <input type="range" min="0.1" max="1.5" step="0.1" value={zoom} onChange={event=>setZoom(Number(event.target.value))}/></label><button className="btn btn-primary" disabled={saving} onClick={()=>{setComposing(true);setPlacing(false);}}>Add note</button></header>
    {composing && <form className="paper-card note-composer" onSubmit={event => { event.preventDefault(); setPlacing(true); }}>
      <label>New note<textarea autoFocus value={newText} maxLength={10000} onChange={event => setNewText(event.target.value)} /></label>
      <button className="btn btn-primary" disabled={!newText.trim() || saving} type="submit">Choose position</button>
      <button className="btn btn-ghost" disabled={!newText.trim() || saving} type="button" onClick={() => add((35-camera.x)/zoom, (35-camera.y)/zoom)}>Pin in view</button>
      <button className="btn btn-ghost" type="button" onClick={() => { setComposing(false); setPlacing(false); }}>Cancel</button>
      {placing && <p role="status">Click an empty spot on the board to pin your note.</p>}
    </form>}
    <span role="status" className="metric-detail">{status}</span>
    {failedNote && <button className="btn btn-ghost" onClick={() => save(failedNote, noteDrafts.current.get(failedNote._id), true)}>Retry note save</button>}
    {failedNote && <DraftRecovery artifact={failedNote} getContent={()=>noteDrafts.current.get(failedNote._id) || failedNote.content} onReload={async()=>{
      const items=await refetch();const saved=items?.find(item=>item._id===failedNote._id);
      if(!saved){setSaveError('This note could not be loaded. Download your edits before leaving.');return;}
      try{writeArtifact.reset(saved);noteDrafts.current.set(saved._id,saved.content);setPositions(current=>({...current,[saved._id]:{x:saved.content.x,y:saved.content.y,z:saved.content.z}}));setDirtyNotes(current=>{const copy={...current};delete copy[saved._id];return copy;});setReloads(current=>({...current,[saved._id]:(current[saved._id] || 0)+1}));setFailedNote(null);setSaveError('');setStatus('Loaded saved version');setRefresh(v=>v+1);}catch(err){setSaveError(err.message);}
    }} />}
    {(error || saveError) && <p className="error-text" role="alert">{error || saveError}</p>}
    <div ref={viewport} className="pinboard-surface" tabIndex={0} aria-label="Pinboard canvas" style={{touchAction:'none',cursor:placing?'crosshair':'grab',backgroundPosition:`${camera.x}px ${camera.y}px`,backgroundSize:`${20*zoom}px ${20*zoom}px`}}
      onKeyDown={event=>{if(event.target!==event.currentTarget)return;const delta={ArrowLeft:[80,0],ArrowRight:[-80,0],ArrowUp:[0,80],ArrowDown:[0,-80]}[event.key];if(delta){event.preventDefault();setCamera(pos=>({x:pos.x+delta[0],y:pos.y+delta[1]}));}}}
      onPointerDown={event=>{
        if(placing || event.button!==0 || event.target.closest('article')) return;
        stopDrift();skipPlacement.current=false;event.currentTarget.setPointerCapture(event.pointerId);
        pan.current={x:event.clientX,y:event.clientY,left:camera.x,top:camera.y,pointerId:event.pointerId,moved:false,lastX:event.clientX,lastY:event.clientY,time:event.timeStamp,vx:0,vy:0};
      }}
      onPointerMove={event=>{
        const start=pan.current;if(!start || start.pointerId!==event.pointerId)return;
        const dx=event.clientX-start.x;const dy=event.clientY-start.y;
        if(Math.abs(dx)+Math.abs(dy)>5)start.moved=true;
        const dt=Math.max(8,event.timeStamp-start.time);start.vx=Math.max(-2,Math.min(2,(event.clientX-start.lastX)/dt));start.vy=Math.max(-2,Math.min(2,(event.clientY-start.lastY)/dt));start.lastX=event.clientX;start.lastY=event.clientY;start.time=event.timeStamp;
        setCamera({x:start.left+dx,y:start.top+dy});
      }}
      onPointerUp={event=>{const start=pan.current;if(start && start.pointerId===event.pointerId){setCamera({x:start.left+event.clientX-start.x,y:start.top+event.clientY-start.y});skipPlacement.current=start.moved;if(start.moved&&event.timeStamp-start.time<100)drift(start.vx,start.vy);}pan.current=null;}}
      onPointerCancel={()=>{const start=pan.current;if(start)setCamera({x:start.left,y:start.top});pan.current=null;skipPlacement.current=true;}}
      onClick={event => {
      if(skipPlacement.current){skipPlacement.current=false;return;}
      if (!placing || saving || event.target.closest('article')) return;
      const rect = event.currentTarget.getBoundingClientRect();
      add((event.clientX-rect.left-camera.x)/zoom,(event.clientY-rect.top-camera.y)/zoom);
    }}><div className="pinboard-world" style={{transform:`translate(${camera.x}px, ${camera.y}px) scale(${zoom})`,transformOrigin:'0 0',position:'absolute',inset:0}} >{notes.map((note) => <article key={note._id} inert={Boolean(removing[note._id])} aria-busy={Boolean(removing[note._id])} onPointerDown={() => { stopDrift(); const z = Date.now(); setPositions(current => ({ ...current, [note._id]: { ...(current[note._id] || note.content), z } })); save(note, { z }); }} style={{ left: positions[note._id]?.x ?? note.content.x, top: positions[note._id]?.y ?? note.content.y, background: ['#171717','#20252b','#151b25'].includes(note.content.color)?note.content.color:'#171717', width: 280, minHeight: 220, zIndex: layers[note._id] }}>
      <button style={{ touchAction: 'none' }} aria-label="Drag note" onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { id:note._id, pointerId:event.pointerId, x: event.clientX, y: event.clientY, start: positions[note._id] || noteDrafts.current.get(note._id) || note.content };
        setPositions((current) => ({ ...current, [note._id]: { ...(current[note._id] || note.content), z: Date.now() } }));
      }} onPointerMove={(event) => {
        if (drag.current?.id!==note._id || drag.current.pointerId!==event.pointerId) return;
        const start = drag.current;
        setPositions((current) => ({ ...current, [note._id]: { ...current[note._id], x: start.start.x + (event.clientX - start.x) / zoom, y: start.start.y + (event.clientY - start.y) / zoom } }));
      }} onPointerCancel={() => {
        const start=drag.current;drag.current=null;
        if(start?.id===note._id)setPositions(current=>({...current,[note._id]:{...current[note._id],x:start.start.x,y:start.start.y}}));
      }} onPointerUp={event => {
        const start=drag.current;if(start?.id!==note._id || start.pointerId!==event.pointerId)return;drag.current=null;
        const next={...positionPatch(note._id),x:start.start.x+(event.clientX-start.x)/zoom,y:start.start.y+(event.clientY-start.y)/zoom};
        setPositions(current=>({...current,[note._id]:{...current[note._id],...next}}));save(note,next);
      }} onKeyDown={(event) => {
        const delta = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[event.key];
        if (!delta) return; event.preventDefault(); const pos = positions[note._id] || note.content;
        const next = { ...pos, x: pos.x + delta[0], y: pos.y + delta[1] };
        setPositions((current) => ({ ...current, [note._id]: next })); save(note, { x: next.x, y: next.y, z: next.z });
      }}>●</button>
      <button aria-label="Remove note" onClick={() => remove(note._id)}>×</button>
      <textarea key={reloads[note._id] || 0} style={{ gridColumn: '1 / -1' }} aria-label="Note" defaultValue={note.content.text} onChange={event => {
        const next = { ...(noteDrafts.current.get(note._id) || note.content), ...positionPatch(note._id), text: event.target.value };
        noteDrafts.current.set(note._id, next);setDirtyNotes(current=>({...current,[note._id]:note})); setStatus('Unsaved changes'); clearTimeout(timers.current.get(note._id));
        timers.current.set(note._id, setTimeout(() => save(note, next), 700));
      }} onBlur={event => { clearTimeout(timers.current.get(note._id)); save(note, { ...positionPatch(note._id), text: event.target.value }); }} />
      <Select aria-label="Paper color" value={['#171717','#20252b','#151b25'].includes(note.content.color)?note.content.color:'#171717'} onChange={(event) => save(note, { ...positionPatch(note._id), color: event.target.value })}>
        <option value="#171717">Graphite</option><option value="#20252b">Slate</option><option value="#151b25">Midnight</option>
      </Select>

    </article>)}</div></div>
  </section>;
}
