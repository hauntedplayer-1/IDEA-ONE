import { useRef, useState } from 'react';
import { useApi, useMutation } from '../../hooks/useApi';
import { useProductivity } from '../../context/ProductivityContext';
import { kanbanApi } from '../../lib/api';
import { buildKanbanBoardPayload, buildKanbanTaskPayload } from '../../lib/payloads';
import Icon from '../layout/Icon';
import { Spinner, ErrorBanner, EmptyState, Field, Input, Textarea, Select, Btn, Card } from './ui';

const TONES = { todo: 'coffee', 'in-progress': 'terra', done: 'sage', low: 'sage', medium: 'coffee', high: 'terra' };

function TaskCard({ task, columnId, board, onUpdated }) {
  const { mutate: remove, loading: deleting, error: deleteError } = useMutation(
    () => kanbanApi.deleteTask(board._id, task._id), { onSuccess: onUpdated }
  );
  const { mutate: move, loading: moving, error: moveError } = useMutation(
    (newColumnId) => kanbanApi.updateTask(board._id, task._id, { newColumnId }), { onSuccess: onUpdated }
  );
  const { mutate: changePriority, loading: changingPriority, error: priorityError } = useMutation(
    (priority) => kanbanApi.updateTask(board._id, task._id, { priority }), { onSuccess: onUpdated }
  );
  const destinations = board.columns.filter(({ id }) => id !== columnId);

  return (
    <article className="task-card interactive-card">
      <div className="flex items-start justify-between gap-2">
        <h4>{task.title}</h4>
        <button type="button" className="small-action danger-action" disabled={deleting || moving}
          aria-label={`Delete ${task.title}`} onClick={remove}><Icon name="close" size={15} /></button>
      </div>
      {task.description && <p>{task.description}</p>}
      <div className="task-controls">
        <span className={`pill tone-${TONES[task.priority] ?? 'coffee'}`}>{task.priority} priority</span>
        <Select aria-label={`Change ${task.title} priority`} value={task.priority || 'medium'} disabled={changingPriority}
          onChange={(event) => changePriority(event.target.value)}>
          <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
        </Select>
        {destinations.length > 0 && (
          <Select aria-label={`Move ${task.title} to another column`} value="" disabled={moving || deleting}
            onChange={(event) => { if (event.target.value) move(event.target.value); }}>
            <option value="" disabled>Move to…</option>
            {destinations.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
          </Select>
        )}
      </div>
      {(deleteError || moveError || priorityError) && <p className="error-text" role="alert">{deleteError || moveError || priorityError}</p>}
    </article>
  );
}

function AddTaskForm({ board, columnId, onAdded, onCancel }) {
  const [form, setForm] = useState({ title: '', description: '', priority: 'medium' });
  const { mutate, loading, error } = useMutation(
    () => kanbanApi.addTask(board._id, buildKanbanTaskPayload({ ...form, columnId })),
    { onSuccess: onAdded }
  );
  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  return (
    <form className="tool-form" onSubmit={(event) => { event.preventDefault(); if (form.title.trim() && !loading) mutate(); }}>
      <Field label="Task title"><Input required autoFocus value={form.title} onChange={set('title')} /></Field>
      <Field label="Description (optional)"><Textarea rows={2} value={form.description} onChange={set('description')} /></Field>
      <Field label="Priority">
        <Select value={form.priority} onChange={set('priority')}>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </Select>
      </Field>
      {error && <p className="error-text" role="alert">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <Btn type="submit" disabled={loading || !form.title.trim()}>{loading ? 'Adding…' : 'Add task'}</Btn>
        <Btn variant="ghost" onClick={onCancel}>Cancel</Btn>
      </div>
    </form>
  );
}

function Column({ column, board, onUpdated }) {
  const [adding, setAdding] = useState(false);
  const addButton = useRef(null);
  const close = () => {
    setAdding(false);
    requestAnimationFrame(() => addButton.current?.focus());
  };

  return (
    <Card className="board-column enter-item">
      <div className="column-heading">
        <h3>{column.title}</h3>
        <span className={`pill tone-${TONES[column.id] ?? 'coffee'}`} aria-label={`${column.tasks.length} tasks`}>{column.tasks.length}</span>
      </div>
      <div className="task-stack">
        {column.tasks.length === 0 && !adding && <p className="slot-empty">No tasks in this column yet.</p>}
        {column.tasks.map((task) => <TaskCard key={task._id} task={task} columnId={column.id} board={board} onUpdated={onUpdated} />)}
      </div>
      {adding ? (
        <AddTaskForm board={board} columnId={column.id} onCancel={close} onAdded={() => { close(); onUpdated(); }} />
      ) : (
        <Btn ref={addButton} variant="ghost" onClick={() => setAdding(true)}><Icon name="plus" size={15} /> Add task</Btn>
      )}
    </Card>
  );
}

export default function KanbanBoard() {
  const [activeBoardId, setActiveBoardId] = useState('');
  const [newBoardTitle, setNewBoardTitle] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const titleInput = useRef(null);
  const { refreshTaskCounts } = useProductivity();
  const { data: boards, loading, error, refetch: refetchBoards } = useApi(kanbanApi.getBoards);
  const { data: activeBoard, loading: boardLoading, error: boardError, refetch: refetchBoard } = useApi(
    () => kanbanApi.getBoard(activeBoardId), [activeBoardId], { immediate: Boolean(activeBoardId) }
  );

  const { mutate: createBoard, loading: creating, error: createError } = useMutation(
    () => kanbanApi.createBoard(buildKanbanBoardPayload({ title: newBoardTitle })),
    { onSuccess: (board) => { setNewBoardTitle(''); refetchBoards(); setActiveBoardId(board._id); } }
  );
  const { mutate: deleteBoard, loading: deleting, error: deleteError } = useMutation(
    (id) => kanbanApi.deleteBoard(id),
    { onSuccess: () => { setActiveBoardId(''); refetchBoards(); refreshTaskCounts(); } }
  );

  const handleTaskChange = () => { refetchBoard(); refreshTaskCounts(); };

  if (loading && !boards) return <Spinner />;
  if (error) return <ErrorBanner message={error} onRetry={refetchBoards} />;

  return (
    <div className="tool-stack">
      <Card className="tool-toolbar">
        <div className="toolbar-fields">
          <Field label="Priority filter"><Select value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)}>
            <option value="all">All priorities</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
          </Select></Field>
          {(boards?.length > 0 || activeBoardId) && (
            <Field label="Board">
              <Select value={activeBoardId} onChange={(event) => setActiveBoardId(event.target.value)}>
                <option value="">Choose a board</option>
                {boards?.map((board) => <option key={board._id} value={board._id}>{board.title}</option>)}
              </Select>
            </Field>
          )}
          {activeBoardId && <Btn variant="danger" disabled={deleting} onClick={() => deleteBoard(activeBoardId)}>Delete board</Btn>}
        </div>
        <form className="toolbar-fields" onSubmit={(event) => { event.preventDefault(); if (newBoardTitle.trim() && !creating) createBoard(); }}>
          <Field label="New board name">
            <Input ref={titleInput} required value={newBoardTitle} onChange={(event) => setNewBoardTitle(event.target.value)} />
          </Field>
          <Btn type="submit" disabled={creating || !newBoardTitle.trim()}><Icon name="plus" size={16} /> {creating ? 'Creating…' : 'Create board'}</Btn>
        </form>
      </Card>

      {(createError || deleteError) && <p className="error-text" role="alert">{createError || deleteError}</p>}
      {!activeBoardId && (
        <EmptyState icon="kanban" title={boards?.length ? 'Choose a board' : 'Make a place for your tasks'}
          subtitle="Give your assignments a simple path from to-do to done."
          action={<Btn variant="ghost" onClick={() => titleInput.current?.focus()}>Name a new board</Btn>} />
      )}
      {activeBoardId && boardError && <ErrorBanner message={boardError} onRetry={refetchBoard} />}
      {activeBoardId && !boardError && activeBoard?._id !== activeBoardId && <Spinner />}
      {activeBoardId && !boardError && activeBoard?._id === activeBoardId && (
        <div className="board-grid" aria-busy={boardLoading}>
          {activeBoard.columns.map((column) => <Column key={`${activeBoardId}-${column.id}`} column={{ ...column, tasks: priorityFilter === 'all' ? column.tasks : column.tasks.filter((task) => task.priority === priorityFilter) }} board={activeBoard} onUpdated={handleTaskChange} />)}
        </div>
      )}
    </div>
  );
}
