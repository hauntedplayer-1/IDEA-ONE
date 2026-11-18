import { useRef, useState } from 'react';
import { useApi, useMutation } from '../../hooks/useApi';
import { timeblockApi } from '../../lib/api';
import { buildTimeBlockPayload } from '../../lib/payloads';
import usePendingChanges from '../../hooks/usePendingChanges';
import Icon from '../layout/Icon';
import { Spinner, ErrorBanner, EmptyState, Field, Input, Textarea, Select, Btn, Card } from './ui';

const CATEGORIES = ['study', 'break', 'exercise', 'meal', 'social', 'other'];

function BlockForm({ date, block, onAdded, onCancel }) {
  const initial={title:block?.title || '',description:block?.description || '',startTime:block?.startTime || '09:00',endTime:block?.endTime || '10:00',category:block?.category || 'study'};
  const [form, setForm] = useState(initial);
  usePendingChanges(JSON.stringify(form)!==JSON.stringify(initial));
  const { mutate, loading, error } = useMutation(
    () => {
      const payload=buildTimeBlockPayload({...form,date,color:block?.color || '#B98255'});
      return block ? timeblockApi.updateBlock(block._id,payload) : timeblockApi.createBlock(payload);
    },
    { onSuccess: onAdded }
  );
  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  const timeError = form.startTime && form.endTime && form.endTime <= form.startTime;

  return (
    <Card className="form-panel">
      <form className="tool-form" onSubmit={(event) => { event.preventDefault(); if (!loading && !timeError && form.title.trim()) mutate(); }}>
        <h2>{block?'Edit time block':'New time block'}</h2>
        <div className="form-grid">
          <Field label="Block title"><Input autoFocus required value={form.title} onChange={set('title')} /></Field>
          <Field label="Category">
            <Select className="capitalize" value={form.category} onChange={set('category')}>
              {CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}
            </Select>
          </Field>
          <Field label="Start time"><Input required type="time" value={form.startTime} onChange={set('startTime')} /></Field>
          <Field label="End time"><Input required type="time" value={form.endTime} onChange={set('endTime')} /></Field>
        </div>
        <Field label="Notes (optional)"><Textarea rows={2} value={form.description} onChange={set('description')} /></Field>
        {(timeError || error) && <p className="error-text" role="alert">{timeError ? 'Choose an end time after the start time.' : error}</p>}
        <div className="flex flex-wrap gap-2">
          <Btn type="submit" disabled={loading || timeError || !form.title.trim()}>{loading ? 'Saving…' : 'Save block'}</Btn>
          <Btn variant="ghost" onClick={onCancel}>Cancel</Btn>
        </div>
      </form>
    </Card>
  );
}

function BlockCard({ block, onDelete, onToggle, onEdit, busy }) {
  return (
    <li className="timeline-entry">
      <span className="timeline-time"><time>{block.startTime}</time> – <time>{block.endTime}</time></span>
      <Card className="timeline-card interactive-card">
        <div className="min-w-0 flex-1">
          <div className="timeline-labels">
            <span className={`pill capitalize ${block.category === 'break' ? 'tone-sage' : 'tone-coffee'}`}>{block.category}</span>
            {block.completed && <span className="pill tone-sage"><Icon name="check" size={14} /> Complete</span>}
          </div>
          <h3>{block.title}</h3>
          {block.description && <p>{block.description}</p>}
        </div>
        <div className="flex shrink-0 gap-1">
          <button type="button" className="small-action" disabled={busy} aria-label={`Edit ${block.title}`} onClick={onEdit}>Edit</button>
          <button type="button" className="small-action" disabled={busy} aria-pressed={block.completed}
            aria-label={`Mark ${block.title} ${block.completed ? 'incomplete' : 'complete'}`} onClick={onToggle}><Icon name="check" size={16} /></button>
          <button type="button" className="small-action danger-action" disabled={busy}
            aria-label={`Delete ${block.title}`} onClick={onDelete}><Icon name="close" size={16} /></button>
        </div>
      </Card>
    </li>
  );
}

function Schedule({ date, onAdd, onEdit, editing, updateKey }) {
  const { data: blocks, loading, error, refetch } = useApi(() => timeblockApi.getBlocks(date), [date, updateKey]);
  const toggle = useMutation(timeblockApi.toggleBlock, { onSuccess: refetch });
  const remove = useMutation(timeblockApi.deleteBlock, { onSuccess: refetch });
  const busy = editing || loading || toggle.loading || remove.loading;

  if (error) return <ErrorBanner message={error} onRetry={refetch} />;
  if (loading && !blocks) return <Spinner />;
  if (!blocks?.length) {
    return <EmptyState icon="calendar" title="A little room in your day" subtitle="Start with one block for focused work, a break, or a commitment."
      action={<Btn variant="ghost" onClick={onAdd}>Plan your first block</Btn>} />;
  }

  return (
    <div className="tool-stack" aria-busy={busy}>
      {(toggle.error || remove.error) && <p className="error-text" role="alert">{toggle.error || remove.error}</p>}
      <ol className="timeline-list">
        {blocks.map((block) => <BlockCard key={block._id} block={block} busy={busy}
          onEdit={()=>onEdit(block)} onToggle={() => toggle.mutate(block._id)} onDelete={() => remove.mutate(block._id)} />)}
      </ol>
    </div>
  );
}

export default function TimeBlocker() {
  const [date, setDate] = useState(() => new Date().toLocaleDateString('sv-SE'));
  const [editor, setEditor] = useState(null);
  const [updateKey, setUpdateKey] = useState(0);
  const addButton = useRef(null);
  const open = () => setEditor({block:null});
  const close = () => { setEditor(null); addButton.current?.focus(); };

  return (
    <div className="tool-stack">
      <Card className="tool-toolbar">
        <Field label="Schedule date">
          <Input type="date" disabled={Boolean(editor)} value={date} onChange={(event) => { if (event.target.value) setDate(event.target.value); }} />
        </Field>
        <Btn ref={addButton} disabled={Boolean(editor)} onClick={open}><Icon name="plus" size={16} /> Add time block</Btn>
      </Card>
      {editor && <BlockForm key={date+(editor.block?._id || 'new')} date={date} block={editor.block} onCancel={close}
        onAdded={() => { close(); setUpdateKey((version) => version + 1); }} />}
      <Schedule key={date} date={date} onAdd={open} onEdit={block=>setEditor({block})} editing={Boolean(editor)} updateKey={updateKey} />
    </div>
  );
}
