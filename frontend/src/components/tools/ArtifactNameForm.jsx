import { useState } from 'react';
import usePendingChanges from '../../hooks/usePendingChanges';

export default function ArtifactNameForm({ label, initialValue = '', onSave, onCancel }) {
  const [name,setName]=useState(initialValue);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState('');
  usePendingChanges(name.trim()!==initialValue.trim());
  return <form className="artifact-name-form paper-card" aria-label={label} onSubmit={async event=>{
    event.preventDefault();if(saving || !name.trim())return;
    setSaving(true);setError('');
    try {await onSave(name.trim());}catch(err){setError(err.message);}finally{setSaving(false);}
  }}>
    <label>{label}<input autoFocus required maxLength={160} value={name} disabled={saving} onChange={event=>setName(event.target.value)} /></label>
    <button type="submit" className="btn btn-primary" disabled={saving || !name.trim()}>{saving?'Saving…':'Save name'}</button>
    <button type="button" className="btn btn-ghost" disabled={saving} onClick={onCancel}>Cancel</button>
    {error && <p className="error-text" role="alert">{error}</p>}
  </form>;
}
