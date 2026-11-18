import { lazy, Suspense, useState } from 'react';
const Fluid=lazy(()=>import('./FluidBackground'));
export default function VisualLayer(){const [enabled,setEnabled]=useState(()=>{try{return localStorage.getItem('idea-one-effects')!=='off';}catch{return true;}});return <><button className="effects-toggle" aria-pressed={enabled} onClick={()=>setEnabled(value=>{try{localStorage.setItem('idea-one-effects',value?'off':'on');}catch{/* Storage unavailable */}return !value;})}>Effects {enabled?'on':'off'}</button>{enabled&&<Suspense fallback={null}><Fluid/></Suspense>}</>;}
