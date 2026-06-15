import { useState, useEffect, useCallback, useRef } from "react";
import ReactMarkdown from "react-markdown";
import { useApi, useMutation } from "../../hooks/useApi";
import { diaryApi } from "../../lib/api";
import { Spinner, ErrorBanner, EmptyState, Input, Select, Btn, Card } from "./ui";

// ─── Helpers ─────────────────────────────────────────────────
const toDateString = (d) => d.toISOString().split("T")[0];
const formatDate   = (d) =>
  new Date(d).toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" });

const MOODS = ["😊","😐","😔","🤩","😤","😴","🤒"];

// ─── Entry list item ──────────────────────────────────────────
function EntryItem({ entry, selected, onSelect }) {
  return (
    <button
      onClick={() => onSelect(entry)}
      className={`w-full text-left px-3 py-2.5 rounded-lg transition-all ${
        selected ? "bg-idea-accent/10 border border-idea-accent/40" : "hover:bg-idea-bg border border-transparent"
      }`}
    >
      <div className="flex items-center gap-2">
        <span className="text-lg">{entry.mood}</span>
        <div className="flex-1 min-w-0">
          <p className="text-idea-text text-sm font-medium truncate">
            {entry.title || formatDate(entry.date)}
          </p>
          <p className="text-idea-muted text-[10px]">
            {formatDate(entry.date)} · {entry.wordCount} words
          </p>
        </div>
      </div>
    </button>
  );
}

// ─── Markdown renderer ────────────────────────────────────────
function MarkdownPreview({ content }) {
  return (
    <div className="prose prose-sm prose-invert max-w-none text-idea-text
      prose-headings:text-idea-text prose-headings:font-semibold
      prose-p:text-idea-subtext prose-p:leading-relaxed
      prose-strong:text-idea-text prose-code:text-idea-accent
      prose-blockquote:border-idea-accent prose-blockquote:text-idea-subtext
      prose-li:text-idea-subtext">
      <ReactMarkdown>{content || "*Nothing written yet…*"}</ReactMarkdown>
    </div>
  );
}

// ─── Editor pane ─────────────────────────────────────────────
function EditorPane({ date, onSaved }) {
  const [form, setForm] = useState({ title: "", content: "", mood: "😊", tags: "" });
  const [preview, setPreview] = useState(false);
  const [dirty, setDirty] = useState(false);
  const saveTimer = useRef(null);

  // Load existing entry for this date
  const { data: existing, loading } = useApi(
    useCallback(() => diaryApi.getByDate(date), [date]),
    [date]
  );

  useEffect(() => {
    if (existing) {
      setForm({
        title:   existing.title   || "",
        content: existing.content || "",
        mood:    existing.mood    || "😊",
        tags:    (existing.tags || []).join(", "),
      });
    } else {
      setForm({ title: "", content: "", mood: "😊", tags: "" });
    }
    setDirty(false);
  }, [existing]);

  const { mutate: save, loading: saving, error: saveError } = useMutation(
    () => diaryApi.saveByDate(date, {
      ...form,
      tags: form.tags.split(",").map(t => t.trim()).filter(Boolean),
    }),
    { onSuccess: () => { setDirty(false); onSaved(); } }
  );

  // Auto-save 2s after last keystroke
  const handleChange = (field) => (e) => {
    setForm(f => ({ ...f, [field]: e.target.value }));
    setDirty(true);
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(save, 2000);
  };

  if (loading) return <Spinner size="sm" />;

  return (
    <div className="flex flex-col h-full gap-3">
      {/* Top bar */}
      <div className="flex items-center gap-3 flex-wrap">
        <Input
          className="flex-1"
          placeholder="Entry title…"
          value={form.title}
          onChange={handleChange("title")}
        />
        <Select value={form.mood} onChange={handleChange("mood")}>
          {MOODS.map(m => <option key={m} value={m}>{m}</option>)}
        </Select>
        <Btn variant={preview ? "primary" : "ghost"} onClick={() => setPreview(p => !p)}>
          {preview ? "✏️ Edit" : "👁 Preview"}
        </Btn>
        <Btn onClick={save} disabled={saving}>
          {saving ? "Saving…" : dirty ? "💾 Save" : "✅ Saved"}
        </Btn>
      </div>

      {/* Tags */}
      <Input
        placeholder="Tags (comma separated)…"
        value={form.tags}
        onChange={handleChange("tags")}
        className="text-xs"
      />

      {saveError && <p className="text-red-400 text-xs">{saveError}</p>}

      {/* Editor / Preview */}
      <div className="flex-1">
        {preview
          ? (
            <Card className="p-4 h-full overflow-y-auto">
              <MarkdownPreview content={form.content} />
            </Card>
          )
          : (
            <textarea
              className="w-full h-full min-h-[320px] px-4 py-3 rounded-xl bg-idea-surface border border-idea-muted text-idea-text text-sm font-mono leading-relaxed placeholder:text-idea-muted focus:outline-none focus:border-idea-accent transition-colors resize-none"
              placeholder={`# What's on your mind today?\n\nSupports **Markdown** formatting.\n- Lists\n- *Emphasis*\n- \`code\``}
              value={form.content}
              onChange={handleChange("content")}
            />
          )
        }
      </div>

      {/* Word count */}
      <p className="text-idea-muted text-[10px] text-right">
        {form.content.trim().split(/\s+/).filter(Boolean).length} words
      </p>
    </div>
  );
}

// ─── Main DiaryEditor Component ───────────────────────────────
export default function DiaryEditor() {
  const [selectedDate, setSelectedDate] = useState(toDateString(new Date()));

  const { data: response, loading, error, refetch } = useApi(diaryApi.getEntries);
  const entries = response || [];

  if (loading) return <Spinner />;
  if (error)   return <ErrorBanner message={error} onRetry={refetch} />;

  return (
    <div className="grid grid-cols-[220px_1fr] gap-5 h-[600px]">
      {/* Sidebar — entry list */}
      <div className="flex flex-col gap-1 overflow-y-auto border-r border-idea-muted/30 pr-4">
        <div className="mb-3">
          <Input
            type="date"
            value={selectedDate}
            onChange={e => setSelectedDate(e.target.value)}
          />
        </div>

        {entries.length === 0 && (
          <EmptyState icon="📓" title="No entries yet" subtitle="Start writing today!" />
        )}

        {entries.map(e => (
          <EntryItem
            key={e._id}
            entry={e}
            selected={toDateString(new Date(e.date)) === selectedDate}
            onSelect={(entry) => setSelectedDate(toDateString(new Date(entry.date)))}
          />
        ))}
      </div>

      {/* Editor */}
      <div className="overflow-y-auto">
        <p className="text-idea-subtext text-xs mb-3">{formatDate(selectedDate)}</p>
        <EditorPane date={selectedDate} onSaved={refetch} />
      </div>
    </div>
  );
}
