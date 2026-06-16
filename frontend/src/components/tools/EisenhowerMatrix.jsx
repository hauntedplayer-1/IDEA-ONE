import { useState } from "react";
import { useApi, useMutation } from "../../hooks/useApi";
import { useProductivity } from "../../context/ProductivityContext";
import { eisenhowerApi } from "../../lib/api";
import { buildEisenhowerTaskPayload } from "../../lib/payloads";
import { Spinner, ErrorBanner, EmptyState, Input, Textarea, Btn, Card } from "./ui";

// ─── Quadrant metadata ────────────────────────────────────────
const QUADRANTS = [
  {
    id: "q1", label: "Do First",
    sub: "Urgent + Important",
    border: "border-red-500/40",
    badge: "bg-red-500/15 text-red-400",
    icon: "🔥",
  },
  {
    id: "q2", label: "Schedule",
    sub: "Not Urgent + Important",
    border: "border-blue-500/40",
    badge: "bg-blue-500/15 text-blue-400",
    icon: "📅",
  },
  {
    id: "q3", label: "Delegate",
    sub: "Urgent + Not Important",
    border: "border-yellow-500/40",
    badge: "bg-yellow-500/15 text-yellow-400",
    icon: "🤝",
  },
  {
    id: "q4", label: "Eliminate",
    sub: "Not Urgent + Not Important",
    border: "border-vibe-border",
    badge: "bg-vibe-text/10 text-vibe-text/40",
    icon: "🗑️",
  },
];

// ─── Single task row ──────────────────────────────────────────
function TaskRow({ task, onToggle, onDelete }) {
  return (
    <div className={`group flex items-start gap-2 p-2 rounded-lg transition-all hover:bg-vibe-bg ${task.completed ? "opacity-50" : ""}`}>
      <button
        onClick={onToggle}
        className="mt-0.5 shrink-0 w-4 h-4 rounded border border-vibe-border flex items-center justify-center hover:border-vibe-accent transition-colors"
      >
        {task.completed && <span className="text-[10px] text-vibe-accent">✓</span>}
      </button>
      <div className="flex-1 min-w-0">
        <p className={`text-sm text-vibe-text leading-snug ${task.completed ? "line-through" : ""}`}>
          {task.title}
        </p>
        {task.description && (
          <p className="text-xs text-vibe-text/60 mt-0.5 truncate">{task.description}</p>
        )}
      </div>
      <button
        onClick={onDelete}
        className="opacity-0 group-hover:opacity-100 text-vibe-text/40 hover:text-red-400 text-xs transition-all shrink-0"
      >✕</button>
    </div>
  );
}

// ─── Add Task form (inline per quadrant) ─────────────────────
function AddTaskForm({ quadrantId, onAdded }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: "", description: "" });
  const [localError, setLocalError] = useState("");

  const { mutate, loading, error } = useMutation(
    (payload) => eisenhowerApi.createTask(payload),
    { onSuccess: (d) => { onAdded(d); setOpen(false); setForm({ title: "", description: "" }); setLocalError(""); } }
  );

  const handleSubmit = () => {
    try {
      setLocalError("");
      const payload = buildEisenhowerTaskPayload({ ...form, quadrant: quadrantId });
      mutate(payload);
    } catch (err) {
      setLocalError(err.message);
    }
  };

  if (!open) return (
    <button
      onClick={() => setOpen(true)}
      className="text-xs text-vibe-text/40 hover:text-vibe-accent transition-colors mt-1"
    >
      + Add task
    </button>
  );

  return (
    <div className="mt-2 space-y-1.5">
      <Input
        name="title"
        placeholder="Task title *"
        value={form.title}
        onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
        onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
      />
      <Textarea
        name="description"
        rows={1}
        placeholder="Description / notes (optional)"
        value={form.description}
        onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
      />
      {(localError || error) && <p className="text-red-400 text-[10px]">{localError || error}</p>}
      <div className="flex gap-1">
        <Btn onClick={handleSubmit} disabled={loading || !form.title.trim()}>
          {loading ? "…" : "Add"}
        </Btn>
        <Btn variant="ghost" onClick={() => setOpen(false)}>Cancel</Btn>
      </div>
    </div>
  );
}

// ─── Quadrant cell ────────────────────────────────────────────
function QuadrantCell({ q, tasks, onToggle, onDelete, onAdded }) {
  const qTasks = tasks.filter(t => t.quadrant === q.id);

  return (
    <Card className={`border ${q.border} p-4 flex flex-col min-h-[220px]`}>
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        <span className="text-lg">{q.icon}</span>
        <div>
          <p className={`text-sm font-bold px-2 py-0.5 rounded-full inline-block ${q.badge}`}>{q.label}</p>
          <p className="text-[10px] text-vibe-text/40 mt-0.5">{q.sub}</p>
        </div>
        <span className="ml-auto text-[10px] text-vibe-text/60 font-mono">
          {qTasks.filter(t => !t.completed).length} left
        </span>
      </div>

      {/* Tasks */}
      <div className="flex-1 space-y-0.5">
        {qTasks.length === 0 && (
          <p className="text-vibe-text/40 text-xs text-center py-4">No tasks</p>
        )}
        {qTasks.map(t => (
          <TaskRow
            key={t._id}
            task={t}
            onToggle={() => onToggle(t._id)}
            onDelete={() => onDelete(t._id)}
          />
        ))}
      </div>

      <AddTaskForm quadrantId={q.id} onAdded={onAdded} />
    </Card>
  );
}

// ─── Main EisenhowerMatrix Component ─────────────────────────
export default function EisenhowerMatrix() {
  const { data: tasks, loading, error, refetch } = useApi(eisenhowerApi.getTasks);
  const { refreshTaskCounts } = useProductivity();

  const syncAndRefetch = () => {
    refetch();
    refreshTaskCounts();
  };

  const { mutate: toggleTask } = useMutation(
    (id) => eisenhowerApi.toggleTask(id),
    { onSuccess: syncAndRefetch }
  );
  const { mutate: deleteTask } = useMutation(
    (id) => eisenhowerApi.deleteTask(id),
    { onSuccess: syncAndRefetch }
  );

  if (loading) return <Spinner />;
  if (error)   return <ErrorBanner message={error} onRetry={refetch} />;

  const allTasks = tasks || [];

  return (
    <div className="space-y-4">
      {/* Stats bar */}
      <div className="flex gap-4 text-xs text-vibe-text/60">
        <span>Total: <strong className="text-vibe-text">{allTasks.length}</strong></span>
        <span>Done: <strong className="text-green-400">{allTasks.filter(t => t.completed).length}</strong></span>
        <span>Remaining: <strong className="text-vibe-accent">{allTasks.filter(t => !t.completed).length}</strong></span>
      </div>

      {/* 2×2 grid */}
      <div className="grid grid-cols-2 gap-4">
        {QUADRANTS.map(q => (
          <QuadrantCell
            key={q.id}
            q={q}
            tasks={allTasks}
            onToggle={toggleTask}
            onDelete={deleteTask}
            onAdded={syncAndRefetch}
          />
        ))}
      </div>
    </div>
  );
}
