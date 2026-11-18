import { useEffect, useRef, useState } from 'react';
import { useApi, useMutation } from '../../hooks/useApi';
import { useProductivity } from '../../context/ProductivityContext';
import { kanbanApi } from '../../lib/api';
import { buildKanbanBoardPayload, buildKanbanTaskPayload } from '../../lib/payloads';
import Icon from '../layout/Icon';
import { Spinner, ErrorBanner, EmptyState, Field, Input, Textarea, Select, Btn, Card } from './ui';

const DRAG_TYPE = 'application/x-idea-one-task';
const TONES = { todo: 'coffee', 'in-progress': 'terra', done: 'sage', low: 'sage', medium: 'coffee', high: 'terra' };

function TaskCard({ task, columnId, board, onUpdated, drag }) {
  const { mutate: remove, loading: deleting, error: deleteError } = useMutation(
    () => kanbanApi.deleteTask(board._id, task._id), { onSuccess: onUpdated }
  );
  const { mutate: move, loading: moving, error: moveError } = useMutation(
    (newColumnId) => kanbanApi.updateTask(board._id, task._id, { newColumnId }), { onSuccess: onUpdated }
  );
  const { mutate: changePriority, loading: changingPriority, error: priorityError } = useMutation(
    (priority) => kanbanApi.updateTask(board._id, task._id, { priority }), { onSuccess: onUpdated }
  );
  const busy = deleting || moving || changingPriority || drag.busy;
  const destinations = board.columns.filter(({ id }) => id !== columnId);

  return (
    <article className="task-card interactive-card">
      <div className="flex items-start justify-between gap-2">
        <button className="small-action task-drag-handle" aria-label={`Drag ${task.title} to another column`} disabled={busy} draggable={!busy}
          onDragStart={event=>{event.dataTransfer.effectAllowed='move';event.dataTransfer.setData(DRAG_TYPE,JSON.stringify({boardId:board._id,taskId:task._id,columnId}));}}
          onDragEnd={drag.clear}
          onPointerDown={event=>{if(event.pointerType==='mouse')return;event.currentTarget.setPointerCapture(event.pointerId);drag.begin({boardId:board._id,taskId:task._id,columnId});}}
          onPointerMove={event=>{if(event.pointerType!=='mouse')drag.point(event.clientX,event.clientY);}}
          onPointerUp={event=>{if(event.pointerType!=='mouse')drag.finish();}}
          onPointerCancel={drag.clear}>✥</button>
        <h4>{task.title}</h4>
        <button type="button" className="small-action danger-action" disabled={busy}
          aria-label={`Delete ${task.title}`} onClick={remove}><Icon name="close" size={15} /></button>
      </div>
      {task.description && <p>{task.description}</p>}
      <div className="task-controls">
        <span className={`pill tone-${TONES[task.priority] ?? 'coffee'}`}>{task.priority} priority</span>
        <Select aria-label={`Change ${task.title} priority`} value={task.priority || 'medium'} disabled={busy}
          onChange={(event) => changePriority(event.target.value)}>
          <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
        </Select>
        {destinations.length > 0 && (
          <Select aria-label={`Move ${task.title} to another column`} value="" disabled={busy}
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

function Column({ column, board, onUpdated, drag }) {
  const [adding, setAdding] = useState(false);
  const addButton = useRef(null);
  const close = () => {
    setAdding(false);
    requestAnimationFrame(() => addButton.current?.focus());
  };

  return (
    <Card className={`board-column enter-item ${drag.target===column.id ? 'is-drop-target' : ''}`} data-kanban-column={column.id} data-board-id={board._id}
      onDragOver={event=>{if(event.dataTransfer.types.includes(DRAG_TYPE) && !drag.busy){event.preventDefault();event.dataTransfer.dropEffect='move';drag.highlight(column.id);}}}
      onDrop={event=>{event.preventDefault();if(drag.busy)return;try{drag.drop(JSON.parse(event.dataTransfer.getData(DRAG_TYPE)),column.id);}catch{drag.clear();}}}>
      <div className="column-heading">
        <h3>{column.title}</h3>
        <span className={`pill tone-${TONES[column.id] ?? 'coffee'}`} aria-label={`${column.tasks.length} tasks`}>{column.tasks.length}</span>
      </div>
      <div className="task-stack">
        {column.tasks.length === 0 && !adding && <p className="slot-empty">No tasks in this column yet.</p>}
        {column.tasks.map((task) => <TaskCard key={task._id} task={task} columnId={column.id} board={board} onUpdated={onUpdated} drag={drag} />)}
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
  const touchDrag = useRef(null);
  const touchPoint = useRef(null);
  const scrollFrame = useRef(null);
  const dropTarget = useRef(null);
  const [hoverColumn, setHoverColumn] = useState(null);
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

  const {mutate: dropTask,loading: dropping,error: dropError} = useMutation(
    ({taskId,columnId})=>kanbanApi.updateTask(activeBoardId,taskId,{newColumnId:columnId}),{onSuccess:handleTaskChange}
  );
  const highlight = id => {dropTarget.current=id;setHoverColumn(id);};
  const clearDrag = () => {touchDrag.current=null;touchPoint.current=null;cancelAnimationFrame(scrollFrame.current);scrollFrame.current=null;highlight(null);};
  useEffect(()=>()=>{touchDrag.current=null;touchPoint.current=null;cancelAnimationFrame(scrollFrame.current);scrollFrame.current=null;},[activeBoardId]);
  const trackTouch = () => {
    if(!touchDrag.current || !touchPoint.current)return;
    const {x,y}=touchPoint.current;
    const edge=64;
    const amount=y<edge ? -Math.ceil((edge-y)/5) : y>window.innerHeight-edge ? Math.ceil((y-window.innerHeight+edge)/5) : 0;
    if(amount)window.scrollBy(0,Math.max(-18,Math.min(18,amount)));
    const column=document.elementFromPoint(x,y)?.closest('[data-kanban-column]');
    highlight(column?.dataset.boardId===activeBoardId ? column.dataset.kanbanColumn : null);
    scrollFrame.current=requestAnimationFrame(trackTouch);
  };
  const drop = (payload, target) => {
    if(!dropping && payload.boardId===activeBoardId && payload.columnId!==target && activeBoard?.columns.some(column=>column.id===target) && activeBoard?.columns.find(column=>column.id===payload.columnId)?.tasks.some(task=>task._id===payload.taskId)) dropTask({taskId:payload.taskId,columnId:target});
    clearDrag();
  };
  const drag={busy:dropping || boardLoading,target:hoverColumn,highlight,clear:clearDrag,drop,
    begin:payload=>{clearDrag();touchDrag.current=payload;},
    point:(x,y)=>{if(!touchDrag.current)return;touchPoint.current={x,y};if(!scrollFrame.current)trackTouch();const column=document.elementFromPoint(x,y)?.closest('[data-kanban-column]');highlight(column?.dataset.boardId===activeBoardId ? column.dataset.kanbanColumn : null);},
    finish:()=>{if(touchDrag.current && dropTarget.current)drop(touchDrag.current,dropTarget.current);else clearDrag();}
  };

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
      {dropError && <p className="error-text" role="alert">{dropError}</p>}
      {dropping && <p role="status">Moving task…</p>}
      {!activeBoardId && (
        <EmptyState icon="kanban" title={boards?.length ? 'Choose a board' : 'Make a place for your tasks'}
          subtitle="Give your assignments a simple path from to-do to done."
          action={<Btn variant="ghost" onClick={() => titleInput.current?.focus()}>Name a new board</Btn>} />
      )}
      {activeBoardId && boardError && <ErrorBanner message={boardError} onRetry={refetchBoard} />}
      {activeBoardId && !boardError && activeBoard?._id !== activeBoardId && <Spinner />}
      {activeBoardId && !boardError && activeBoard?._id === activeBoardId && (
        <div className="board-grid" aria-busy={boardLoading}>
          {activeBoard.columns.map((column) => <Column key={`${activeBoardId}-${column.id}`} column={{ ...column, tasks: priorityFilter === 'all' ? column.tasks : column.tasks.filter((task) => task.priority === priorityFilter) }} board={activeBoard} onUpdated={handleTaskChange} drag={drag} />)}
        </div>
      )}
    </div>
  );
}
