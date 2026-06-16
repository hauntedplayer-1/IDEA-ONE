import { useState } from "react";
import { useApi, useMutation } from "../../hooks/useApi";
import { timeblockApi } from "../../lib/api";
import { buildTimeBlockPayload } from "../../lib/payloads";
import { Spinner, ErrorBanner, EmptyState, Input, Textarea, Select, Btn, Card } from "./ui";

// ─── Helpers ─────────────────────────────────────────────────
const toDateString = (d) => d.toISOString().split("T")[0];

const CATEGORY_STYLES = {
  study:    { block: "arcade-timeline-block arcade-timeline-block--study", text: "text-vibe-neon-pink" },
  break:    { block: "arcade-timeline-block arcade-timeline-block--break", text: "text-vibe-neon-green" },
  exercise: { block: "arcade-timeline-block", text: "text-vibe-neon-cyan" },
  meal:     { block: "arcade-timeline-block", text: "text-orange-400" },
  social:   { block: "arcade-timeline-block", text: "text-vibe-neon-pink/80" },
  other:    { block: "arcade-timeline-block", text: "text-vibe-text/60" },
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
  const style  = CATEGORY_STYLES[block.category] || CATEGORY_STYLES.other;

  return (
    <div
      className={`absolute left-16 right-2 rounded-lg border border-vibe-border-solid px-2 py-1 text-xs ${style.block} ${style.text} ${block.completed ? "opacity-50" : ""} transition-opacity`}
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
    category: "study", color: "#ff66aa",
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
    <Btn onClick={() => setOpen(true)}>+ Add Time Block</Btn>
  );

  return (
    <Card className="p-4 space-y-3">
      <h4 className="text-vibe-text font-semibold text-sm">New Time Block</h4>
      <Input placeholder="Title *" value={form.title} onChange={set("title")} />
      <Textarea rows={2} placeholder="Description / notes (optional)" value={form.description} onChange={set("description")} />
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-[10px] text-vibe-neon-cyan/70">Start</label>
          <Input type="time" value={form.startTime} onChange={set("startTime")} />
        </div>
        <div>
          <label className="text-[10px] text-vibe-neon-cyan/70">End</label>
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
      <div className="flex flex-wrap items-center gap-4">
        <label className="text-vibe-neon-cyan/70 text-sm font-medium">Date</label>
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
        <div className="arcade-card relative overflow-x-hidden rounded-xl border border-vibe-border-solid bg-vibe-surface" style={{ height: `${totalHoursPx}px` }}>
          {/* Hour grid */}
          {HOURS.map(h => (
            <div
              key={h}
              className="arcade-timeline-hour absolute left-0 right-0 flex items-start border-t"
              style={{ top: `${(h - 6) * MIN_H}px` }}
            >
              <span className="w-14 pr-2 text-right text-[10px] -translate-y-2">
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
