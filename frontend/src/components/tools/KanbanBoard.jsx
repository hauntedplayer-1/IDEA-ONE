import { useState, useCallback } from "react";
import { useApi, useMutation } from "../../hooks/useApi";
import { useProductivity } from "../../context/ProductivityContext";
import { kanbanApi } from "../../lib/api";
import { buildKanbanBoardPayload, buildKanbanTaskPayload } from "../../lib/payloads";
import { Spinner, ErrorBanner, EmptyState, Input, Textarea, Select, Btn, Card } from "./ui";

// ─── Column colours ──────────────────────────────────────────
const COL_STYLES = {
  "todo":        { border: "border-blue-500/30",   badge: "bg-blue-500/10 text-blue-400" },
  "in-progress": { border: "border-yellow-500/30", badge: "bg-yellow-500/10 text-yellow-400" },
  "done":        { border: "border-green-500/30",  badge: "bg-green-500/10 text-green-400" },
};

const PRIORITY_COLORS = {
  low:    "bg-gray-500/20 text-gray-400",
  medium: "bg-yellow-500/20 text-yellow-400",
  high:   "bg-red-500/20 text-red-400",
};

// ─── Task Card ───────────────────────────────────────────────
function TaskCard({ task, columnId, board, onUpdated }) {
  const { mutate: deleteTask, loading: deleting } = useMutation(
    () => kanbanApi.deleteTask(board._id, task._id),
    { onSuccess: onUpdated }
  );
  const { mutate: moveTask } = useMutation(
    (newColId) => kanbanApi.updateTask(board._id, task._id, { newColumnId: newColId }),
    { onSuccess: onUpdated }
  );

  const columns = board.columns.filter(c => c.id !== columnId);

  return (
    <div className="group p-3 rounded-lg bg-vibe-bg border border-vibe-border/40 hover:border-vibe-accent/40 transition-all space-y-2">
      <div className="flex items-start justify-between gap-2">
        <p className="text-vibe-text text-sm font-medium leading-snug">{task.title}</p>
        <button
          onClick={() => deleteTask()}
          disabled={deleting}
          className="opacity-0 group-hover:opacity-100 text-vibe-text/40 hover:text-red-400 transition-all text-xs shrink-0"
          title="Delete task"
        >✕</button>
      </div>

      {task.description && (
        <p className="text-vibe-text/60 text-xs leading-relaxed">{task.description}</p>
      )}

      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${PRIORITY_COLORS[task.priority]}`}>
          {task.priority}
        </span>
        {columns.length > 0 && (
          <select
            onChange={(e) => e.target.value && moveTask(e.target.value)}
            defaultValue=""
            className="text-[10px] bg-vibe-surface border border-vibe-border rounded px-1 py-0.5 text-vibe-text/60 focus:outline-none cursor-pointer"
          >
            <option value="" disabled>Move →</option>
            {columns.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        )}
      </div>
    </div>
  );
}

// ─── Add Task Form ───────────────────────────────────────────
function AddTaskForm({ board, columnId, onAdded, onCancel }) {
  const [form, setForm] = useState({ title: "", description: "", priority: "medium" });
  const [localError, setLocalError] = useState("");
  const { mutate, loading, error } = useMutation(
    () => kanbanApi.addTask(board._id, buildKanbanTaskPayload({ ...form, columnId })),
    { onSuccess: () => { onAdded(); setForm({ title: "", description: "", priority: "medium" }); setLocalError(""); } }
  );

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = () => {
    try {
      setLocalError("");
      buildKanbanTaskPayload({ ...form, columnId });
      mutate();
    } catch (err) {
      setLocalError(err.message);
    }
  };

  return (
    <div className="mt-2 space-y-2">
      <Input placeholder="Task title *" value={form.title} onChange={set("title")} />
      <Textarea rows={2} placeholder="Description (optional)" value={form.description} onChange={set("description")} />
      <div className="flex items-center gap-2">
        <Select value={form.priority} onChange={set("priority")}>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </Select>
        <Btn onClick={handleSubmit} disabled={loading || !form.title.trim()}>
          {loading ? "Adding…" : "Add"}
        </Btn>
        <Btn variant="ghost" onClick={onCancel}>Cancel</Btn>
      </div>
      {(localError || error) && <p className="text-red-400 text-xs">{localError || error}</p>}
    </div>
  );
}

// ─── Column ──────────────────────────────────────────────────
function Column({ column, board, onUpdated }) {
  const [adding, setAdding] = useState(false);
  const styles = COL_STYLES[column.id] || { border: "border-vibe-border", badge: "bg-vibe-text/40 text-vibe-text/60" };

  return (
    <div className={`arcade-card flex flex-col rounded-xl border ${styles.border} bg-vibe-surface p-3 min-w-[260px] max-w-[300px] flex-shrink-0`}>
      {/* Column header */}
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-vibe-text font-semibold text-sm">{column.title}</h3>
        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${styles.badge}`}>
          {column.tasks.length}
        </span>
      </div>

      {/* Tasks */}
      <div className="flex flex-col gap-2 flex-1 min-h-[120px]">
        {column.tasks.length === 0 && !adding && (
          <p className="text-vibe-text/40 text-xs text-center py-4">No tasks</p>
        )}
        {column.tasks.map(task => (
          <TaskCard key={task._id} task={task} columnId={column.id} board={board} onUpdated={onUpdated} />
        ))}
      </div>

      {/* Add task */}
      {adding
        ? <AddTaskForm board={board} columnId={column.id} onAdded={onUpdated} onCancel={() => setAdding(false)} />
        : (
          <button
            onClick={() => setAdding(true)}
            className="mt-3 text-xs text-vibe-text/40 hover:text-vibe-accent transition-colors text-left"
          >
            + Add task
          </button>
        )
      }
    </div>
  );
}

// ─── Main KanbanBoard Component ───────────────────────────────
export default function KanbanBoard() {
  const [activeBoardId, setActiveBoardId] = useState(null);
  const [newBoardTitle, setNewBoardTitle] = useState("");
  const { refreshTaskCounts } = useProductivity();

  // Fetch board list
  const { data: boards, loading, error, refetch: refetchBoards } = useApi(kanbanApi.getBoards);

  // Fetch active board details
  const { data: activeBoard, loading: boardLoading, refetch: refetchBoard } = useApi(
    useCallback(() => kanbanApi.getBoard(activeBoardId), [activeBoardId]),
    [activeBoardId],
    { immediate: !!activeBoardId }
  );

  const { mutate: createBoard, loading: creating } = useMutation(
    () => kanbanApi.createBoard(buildKanbanBoardPayload({ title: newBoardTitle })),
    {
      onSuccess: (data) => {
        setNewBoardTitle("");
        refetchBoards();
        setActiveBoardId(data._id);
      }
    }
  );

  const { mutate: deleteBoard } = useMutation(
    (id) => kanbanApi.deleteBoard(id),
    { onSuccess: () => { setActiveBoardId(null); refetchBoards(); } }
  );

  const handleTaskChange = () => {
    refetchBoard(activeBoardId);
    refreshTaskCounts();
  };

  if (loading) return <Spinner />;
  if (error)   return <ErrorBanner message={error} onRetry={refetchBoards} />;

  return (
    <div className="space-y-4">
      {/* Board selector + create */}
      <div className="flex items-center gap-3 flex-wrap">
        {(boards || []).map(b => (
          <button
            key={b._id}
            onClick={() => setActiveBoardId(b._id)}
            className={`px-4 py-1.5 rounded-full text-sm transition-all border ${
              activeBoardId === b._id
                ? "bg-vibe-accent text-white border-vibe-accent"
                : "bg-vibe-surface border-vibe-border text-vibe-text/60 hover:border-vibe-accent"
            }`}
          >
            {b.title}
          </button>
        ))}

        {/* Create board inline */}
        <div className="flex items-center gap-2 ml-auto">
          <Input
            className="w-40"
            placeholder="New board…"
            value={newBoardTitle}
            onChange={e => setNewBoardTitle(e.target.value)}
            onKeyDown={e => e.key === "Enter" && newBoardTitle.trim() && createBoard()}
          />
          <Btn onClick={createBoard} disabled={creating || !newBoardTitle.trim()}>
            {creating ? "…" : "+ Board"}
          </Btn>
          {activeBoardId && (
            <Btn variant="danger" onClick={() => deleteBoard(activeBoardId)}>🗑</Btn>
          )}
        </div>
      </div>

      {/* Board columns */}
      {!activeBoardId && (
        <EmptyState icon="🗂️" title="No board selected" subtitle="Create a board or pick one above" />
      )}
      {activeBoardId && boardLoading && <Spinner />}
      {activeBoardId && activeBoard && (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {activeBoard.columns.map(col => (
            <Column key={col.id} column={col} board={activeBoard} onUpdated={handleTaskChange} />
          ))}
        </div>
      )}
    </div>
  );
}
