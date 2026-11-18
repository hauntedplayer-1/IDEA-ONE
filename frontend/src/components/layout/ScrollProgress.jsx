import { measureScroll, isReadingScroller } from '../../lib/scrollProgress.mjs';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import NumberFlow from '@number-flow/react';
// Adapted from supplied Skiper89: native scrolling with container-aware progress.
export default function ScrollProgress(){
 const [state,setState]=useState({percent:0,overflow:false});const bounds=useRef(null);
 useEffect(() => {
   let target = document.scrollingElement;
   let frame = 0;
   const observed = new Set();
   const update = () => {
     frame = 0;
     if (!target?.isConnected) target = document.scrollingElement;
     if (!target) return;
     const next = measureScroll(target, target === document.scrollingElement ? innerHeight : target.clientHeight);
     setState(old => old.percent === next.percent && old.overflow === next.overflow ? old : next);
   };
   const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
   const resize = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
   const observe = element => { if (!observed.has(element)) { observed.add(element); resize?.observe(element); } };
   observe(document.body);
   const scroll = event => {
     const candidate = event.target === document ? document.scrollingElement : event.target;
     if (!(candidate instanceof Element) || !isReadingScroller(candidate)) return;
     target = candidate;
     observe(candidate);
     schedule();
   };
   const mutation = new MutationObserver(() => {
     for (const item of observed) if (!item.isConnected) { resize?.unobserve(item); observed.delete(item); }
     schedule();
   });
   // Content changes, including a new section replacing the current reading pane.
   const workspace = document.getElementById('workspace');
   if (workspace) mutation.observe(workspace, {childList:true, subtree:true});
   document.addEventListener('scroll', scroll, true);
   window.addEventListener('resize', schedule);
   update();
   return () => { cancelAnimationFrame(frame); mutation.disconnect(); resize?.disconnect(); document.removeEventListener('scroll', scroll, true); window.removeEventListener('resize', schedule); };
 }, []);
 return <div ref={bounds} className="progress-bounds">{state.overflow&&<motion.div drag dragConstraints={bounds} dragMomentum={false} className="scroll-progress" tabIndex={0} role="meter" aria-label="Scroll progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={state.percent}><span><NumberFlow value={state.percent} suffix="%"/></span><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="18"/><circle cx="24" cy="24" r="18" pathLength="100" strokeDasharray="100" strokeDashoffset={100-state.percent}/></svg></motion.div>}</div>;
}
