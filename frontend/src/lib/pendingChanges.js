const editors=new Set();
export const registerPendingEditor=id=>{editors.add(id);return ()=>editors.delete(id);};
export const hasPendingChanges=()=>editors.size>0;
export const confirmLeavingEdits=()=>!hasPendingChanges() || window.confirm('You have unsaved edits. Wait for saving to finish or download your edits before leaving. Leave anyway? Unsaved edits may be lost.');
