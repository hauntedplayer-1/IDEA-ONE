import { useRef, useState } from 'react';
import { useApi, useMutation } from '../../hooks/useApi';
import { useProductivity } from '../../context/ProductivityContext';
import { eisenhowerApi } from '../../lib/api';
import { buildEisenhowerTaskPayload } from '../../lib/payloads';
import Icon from '../layout/Icon';
import { Spinner, ErrorBanner, Field, Input, Textarea, Select, Btn, Card } from './ui';

const QUADRANTS = [
  { id: 'q1', label: 'Do first', description: 'Urgent and important', tone: 'terra' },
  { id: 'q2', label: 'Schedule', description: 'Important and can wait', tone: 'sage' },
  { id: 'q3', label: 'Delegate', description: 'Urgent with lower importance', tone: 'coffee' },
  { id: 'q4', label: 'Eliminate', description: 'Low urgency and importance', tone: 'coffee' },
];

function TaskRow({ task, onToggle, onDelete, busy }) {
  return (
    <div className="task-card matrix-task interactive-card">
      <button type="button" className="small-action" aria-pressed={task.completed}
        aria-label={`Mark ${task.title} ${task.completed ? 'incomplete' : 'complete'}`} disabled={busy} onClick={onToggle}>
        {task.completed && <Icon name="check" size={15} />}
      </button>
      <div className="min-w-0 flex-1">
        <h4 className={task.completed ? 'line-through' : ''}>{task.title}</h4>
        {task.description && <p>{task.description}</p>}
      </div>
      <button type="button" className="small-action danger-action" aria-label={`Delete ${task.title}`}
        disabled={busy} onClick={onDelete}><Icon name="close" size={15} /></button>
    </div>
  );
}

function AddTaskForm({ quadrant, onAdded, onCancel }) {
  const [form, setForm] = useState({ title: '', description: '', quadrant });
  const { mutate, loading, error } = useMutation(
    () => eisenhowerApi.createTask(buildEisenhowerTaskPayload(form)),
    { onSuccess: onAdded }
  );
  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  return (
    <Card className="form-panel">
      <form className="tool-form" onSubmit={(event) => { event.preventDefault(); if (!loading && form.title.trim()) mutate(); }}>
        <h2>New priority</h2>
        <div className="form-grid">
          <Field label="Task title"><Input autoFocus required value={form.title} onChange={set('title')} /></Field>
          <Field label="Quadrant">
            <Select value={form.quadrant} onChange={set('quadrant')}>
              {QUADRANTS.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
            </Select>
          </Field>
        </div>
        <Field label="Notes (optional)"><Textarea rows={2} value={form.description} onChange={set('description')} /></Field>
        {error && <p className="error-text" role="alert">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <Btn type="submit" disabled={loading || !form.title.trim()}>{loading ? 'Adding…' : 'Save priority'}</Btn>
          <Btn variant="ghost" onClick={onCancel}>Cancel</Btn>
        </div>
      </form>
    </Card>
  );
}

export default function EisenhowerMatrix() {
  const [adding, setAdding] = useState(null);
  const addButton = useRef(null);
  const { data: tasks, loading, error, refetch } = useApi(eisenhowerApi.getTasks);
  const { refreshTaskCounts } = useProductivity();
  const refresh = () => { refetch(); refreshTaskCounts(); };
  const close = () => { setAdding(null); addButton.current?.focus(); };
  const toggle = useMutation(eisenhowerApi.toggleTask, { onSuccess: refresh });
  const remove = useMutation(eisenhowerApi.deleteTask, { onSuccess: refresh });
  const busy = loading || toggle.loading || remove.loading;
  const allTasks = tasks || [];
  const completed = allTasks.filter((task) => task.completed).length;

  if (loading && !tasks) return <Spinner />;
  if (error) return <ErrorBanner message={error} onRetry={refetch} />;

  return (
    <div className="tool-stack">
      <Card className="tool-toolbar">
        <div className="task-counts" aria-label="Task summary">
          <span><strong>{allTasks.length}</strong> total</span>
          <span><strong>{completed}</strong> done</span>
          <span><strong>{allTasks.length - completed}</strong> remaining</span>
        </div>
        <Btn ref={addButton} onClick={() => setAdding('q1')}><Icon name="plus" size={16} /> Add priority</Btn>
      </Card>
      {adding && <AddTaskForm key={adding} quadrant={adding} onCancel={close} onAdded={() => { close(); refresh(); }} />}
      {(toggle.error || remove.error) && <p className="error-text" role="alert">{toggle.error || remove.error}</p>}
      <div className="matrix-grid" aria-busy={busy}>
        {QUADRANTS.map(({ id, label, description, tone }, index) => {
          const items = allTasks.filter((task) => task.quadrant === id);
          return (
            <Card key={id} className="board-column enter-item" style={{ '--entry-delay': `${55 + index * 55}ms` }}>
              <div className="column-heading">
                <div className={`metric-icon tone-${tone}`}>0{index + 1}</div>
                <div className="min-w-0 flex-1"><h3>{label}</h3><p>{description}</p></div>
                <span className={`pill tone-${tone}`}>{items.filter((task) => !task.completed).length} left</span>
              </div>
              <div className="task-stack">
                {items.length === 0 && <p className="slot-empty">Nothing in this quadrant yet.</p>}
                {items.map((task) => <TaskRow key={task._id} task={task} busy={busy}
                  onToggle={() => toggle.mutate(task._id)} onDelete={() => remove.mutate(task._id)} />)}
              </div>
              <Btn variant="ghost" onClick={() => setAdding(id)}><Icon name="plus" size={15} /> Add here</Btn>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
