import { useState } from "react";
import { useApi, useMutation } from "../../hooks/useApi";
import { timeblockApi } from "../../lib/api";
import { buildTimeBlockPayload } from "../../lib/payloads";
import { Spinner, ErrorBanner, EmptyState, Input, Textarea, Select, Btn, Card } from "./ui";

// ─── Helpers ─────────────────────────────────────────────────
const toDateString = (d) => d.toISOString().split("T")[0];

const CATEGORY_COLORS = {
  study:    "bg-idea-accent/20 border-idea-accent/40 text-idea-accent",
  break:    "bg-green-500/20 border-green-500/40 text-green-400",
  exercise: "bg-orange-500/20 border-orange-500/40 text-orange-400",
  meal:     "bg-yellow-500/20 border-yellow-500/40 text-yellow-400",
  social:   "bg-pink-500/20 border-pink-500/40 text-pink-400",
  other:    "bg-idea-muted/30 border-idea-muted text-idea-subtext",
};

// ─── Time to vertical position (pixels per minute, 60px/hour) ─
const MIN_H = 60;  // pixels per hour
const timeToY = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  return (h * 60 + m) * (MIN_H / 60);
};
const blockHeight = (start, end) => {
  const diff = timeToY(end) - timeToY(start);
  return Math.max(diff, 30);
};

// ─── Hour labels (6 AM – 11 PM) ──────────────────────────────
const HOURS = Array.from({ length: 18 }, (_, i) => i + 6);

// ─── Block card ───────────────────────────────────────────────
function BlockCard({ block, onDelete, onToggle }) {
  const y      = timeToY(block.startTime) - timeToY("06:00");
  const height = blockHeight(block.startTime, block.endTime);
  const style  = CATEGORY_COLORS[block.category] || CATEGORY_COLORS.other;

  return (
    <div
      className={`absolute left-16 right-2 rounded-lg border px-2 py-1 text-xs ${style} ${block.completed ? "opacity-50" : ""} transition-opacity`}
      style={{ top: `${y}px`, height: `${height}px`, overflow: "hidden" }}
    >
      <div className="flex items-center justify-between gap-1">
        <span className="font-semibold truncate">{block.title}</span>
        <div className="flex items-center gap-1 shrink-0">
          <button onClick={onToggle} title="Toggle done" className="hover:scale-110 transition-transform">
            {block.completed ? "✅" : "⬜"}
          </button>
          <button onClick={onDelete} title="Delete" className="opacity-50 hover:opacity-100 hover:text-red-400">✕</button>
        </div>
      </div>
      <p className="opacity-70 mt-0.5">{block.startTime} – {block.endTime}</p>
    </div>
  );
}

// ─── Add Block Form ───────────────────────────────────────────
function AddBlockForm({ date, onAdded }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: "", description: "", startTime: "09:00", endTime: "10:00",
    category: "study", color: "#7c6af7",
  });
  const [localError, setLocalError] = useState("");
  const { mutate, loading, error } = useMutation(
    () => timeblockApi.createBlock(buildTimeBlockPayload({ ...form, date })),
    { onSuccess: (d) => { onAdded(d); setOpen(false); setLocalError(""); } }
  );

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = () => {
    try {
      setLocalError("");
      buildTimeBlockPayload({ ...form, date });
      mutate();
    } catch (err) {
      setLocalError(err.message);
    }
  };

  if (!open) return (
    <Btn onClick={() => setOpen(true)} className="w-full">+ Add Time Block</Btn>
  );

  return (
    <Card className="p-4 space-y-3">
      <h4 className="text-idea-text font-semibold text-sm">New Time Block</h4>
      <Input placeholder="Title *" value={form.title} onChange={set("title")} />
      <Textarea rows={2} placeholder="Description / notes (optional)" value={form.description} onChange={set("description")} />
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-[10px] text-idea-subtext">Start</label>
          <Input type="time" value={form.startTime} onChange={set("startTime")} />
        </div>
        <div>
          <label className="text-[10px] text-idea-subtext">End</label>
          <Input type="time" value={form.endTime} onChange={set("endTime")} />
        </div>
      </div>
      <Select value={form.category} onChange={set("category")}>
        {["study","break","exercise","meal","social","other"].map(c => (
          <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
        ))}
      </Select>
      {(localError || error) && <p className="text-red-400 text-xs">{localError || error}</p>}
      <div className="flex gap-2">
        <Btn onClick={handleSubmit} disabled={loading || !form.title.trim()}>
          {loading ? "Saving…" : "Save Block"}
        </Btn>
        <Btn variant="ghost" onClick={() => setOpen(false)}>Cancel</Btn>
      </div>
    </Card>
  );
}

// ─── Main TimeBlocker Component ───────────────────────────────
export default function TimeBlocker() {
  const [selectedDate, setSelectedDate] = useState(toDateString(new Date()));

  const { data: blocks, loading, error, refetch } = useApi(
    () => timeblockApi.getBlocks(selectedDate),
    [selectedDate]
  );

  const { mutate: deleteBlock } = useMutation(
    (id) => timeblockApi.deleteBlock(id),
    { onSuccess: () => refetch() }
  );

  const { mutate: toggleBlock } = useMutation(
    (id) => timeblockApi.toggleBlock(id),
    { onSuccess: () => refetch() }
  );

  if (error) return <ErrorBanner message={error} onRetry={refetch} />;

  const totalHoursPx = HOURS.length * MIN_H;

  return (
    <div className="space-y-4">
      {/* Date picker */}
      <div className="flex items-center gap-4">
        <label className="text-idea-subtext text-sm">Date</label>
        <Input
          type="date"
          value={selectedDate}
          onChange={e => setSelectedDate(e.target.value)}
          className="w-44"
        />
        <AddBlockForm date={selectedDate} onAdded={() => refetch()} />
      </div>

      {loading && <Spinner />}

      {!loading && (
        <div className="relative overflow-x-hidden" style={{ height: `${totalHoursPx}px` }}>
          {/* Hour grid */}
          {HOURS.map(h => (
            <div
              key={h}
              className="absolute left-0 right-0 border-t border-idea-muted/20 flex items-start"
              style={{ top: `${(h - 6) * MIN_H}px` }}
            >
              <span className="text-[10px] text-idea-muted w-14 text-right pr-2 -translate-y-2">
                {h.toString().padStart(2,"0")}:00
              </span>
            </div>
          ))}

          {/* Blocks */}
          {(blocks || []).length === 0 && (
            <div className="absolute left-16 right-2 top-20">
              <EmptyState icon="🕐" title="No blocks for this day" subtitle="Add a time block to get started" />
            </div>
          )}
          {(blocks || []).map(b => (
            <BlockCard
              key={b._id}
              block={b}
              onDelete={() => deleteBlock(b._id)}
              onToggle={() => toggleBlock(b._id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
