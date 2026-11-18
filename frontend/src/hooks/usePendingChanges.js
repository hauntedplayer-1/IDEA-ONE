import { useEffect, useId } from 'react';
import { registerPendingEditor } from '../lib/pendingChanges';
export default function usePendingChanges(pending) {
  const id=useId();
  useEffect(()=>{
    if(!pending)return;
    const remove=registerPendingEditor(id);
    const warn=event=>{event.preventDefault();event.returnValue='';};
    window.addEventListener('beforeunload',warn);
    return ()=>{remove();window.removeEventListener('beforeunload',warn);};
  },[pending,id]);
}
