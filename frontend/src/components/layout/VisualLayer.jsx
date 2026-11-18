import { lazy, Suspense } from 'react';
const Fluid=lazy(()=>import('./FluidBackground'));
export default function VisualLayer(){return <Suspense fallback={null}><Fluid/></Suspense>;}
