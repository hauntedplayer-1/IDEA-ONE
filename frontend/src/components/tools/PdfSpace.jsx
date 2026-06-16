import { useState, useRef, useEffect, useCallback } from "react";
import ReactMarkdown from "react-markdown";
import { aiApi } from "../../lib/api";

// ─── Constants ────────────────────────────────────────────────
const MAX_FILE_MB   = 15;
const MAX_FILE_BYTES = MAX_FILE_MB * 1024 * 1024;

const ACCEPTED_TYPES = {
  "application/pdf":  { label: "PDF",  icon: "📄" },
  "image/jpeg":       { label: "JPEG", icon: "🖼️" },
  "image/png":        { label: "PNG",  icon: "🖼️" },
  "image/webp":       { label: "WebP", icon: "🖼️" },
  "image/gif":        { label: "GIF",  icon: "🖼️" },
};

const QUICK_ACTIONS = [
  { id: "flashcards", label: "⚡ Flashcards",  description: "Generate spaced-repetition Q&A cards" },
  { id: "roadmap",    label: "🗺️ Roadmap",      description: "Build a structured study path" },
  { id: "summary",    label: "📋 Summary",      description: "Key bullet-point summary" },
  { id: "exam_prep",  label: "🎯 Exam Prep",    description: "Top 10 exam questions + answers" },
];

// ─── Utilities ────────────────────────────────────────────────
function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      // Strip "data:<mime>;base64," prefix — Gemini wants raw base64
      const raw = reader.result.split(",")[1];
      resolve(raw);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// ─── Markdown message renderer ────────────────────────────────
function MsgMarkdown({ content }) {
  return (
    <ReactMarkdown
      components={{
        p:          ({ children }) => <p className="mb-2 last:mb-0 leading-relaxed">{children}</p>,
        h1:         ({ children }) => <h1 className="text-base font-bold text-vibe-text mb-2 mt-3">{children}</h1>,
        h2:         ({ children }) => <h2 className="text-sm font-bold text-vibe-text mb-2 mt-3">{children}</h2>,
        h3:         ({ children }) => <h3 className="text-sm font-semibold text-vibe-text mb-1 mt-2">{children}</h3>,
        ul:         ({ children }) => <ul className="list-disc list-inside space-y-1 mb-2">{children}</ul>,
        ol:         ({ children }) => <ol className="list-decimal list-inside space-y-1 mb-2">{children}</ol>,
        li:         ({ children }) => <li className="text-vibe-text/60 text-sm">{children}</li>,
        strong:     ({ children }) => <strong className="font-semibold text-vibe-text">{children}</strong>,
        em:         ({ children }) => <em className="italic text-vibe-text/60">{children}</em>,
        code:       ({ inline, children }) =>
          inline
            ? <code className="px-1.5 py-0.5 rounded bg-vibe-text/10 text-vibe-accent font-mono text-xs">{children}</code>
            : <code className="block p-3 rounded-lg bg-vibe-bg border border-vibe-border/40 font-mono text-xs text-vibe-accent overflow-x-auto mb-2 whitespace-pre">{children}</code>,
        blockquote: ({ children }) => <blockquote className="border-l-2 border-vibe-accent pl-3 italic text-vibe-text/60 text-sm my-2">{children}</blockquote>,
        hr:         () => <hr className="border-vibe-border/30 my-3" />,
      }}
    >
      {content}
    </ReactMarkdown>
  );
}

// ─── Chat bubble ──────────────────────────────────────────────
function ChatBubble({ msg }) {
  const isUser = msg.role === "user";
  const isSystem = msg.role === "system";

  if (isSystem) {
    return (
      <div className="flex justify-center my-2">
        <span className="text-[10px] text-vibe-text/40 px-3 py-1 rounded-full bg-vibe-surface border border-vibe-border/30">
          {msg.text}
        </span>
      </div>
    );
  }

  return (
    <div className={`flex gap-3 ${isUser ? "flex-row-reverse" : "flex-row"}`}>
      {/* Avatar */}
      <div className={`shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold shadow-sm ${
        isUser
          ? "bg-vibe-accent text-white"
          : "bg-gradient-to-br from-violet-600 to-indigo-600 text-white"
      }`}>
        {isUser ? "U" : "✦"}
      </div>

      {/* Bubble */}
      <div className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm shadow-sm ${
        isUser
          ? "bg-vibe-accent/15 border border-vibe-accent/25 text-vibe-text rounded-tr-sm"
          : "bg-vibe-surface border border-vibe-border/40 text-vibe-text/60 rounded-tl-sm"
      }`}>
        {isUser
          ? <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>
          : <MsgMarkdown content={msg.text} />
        }
        {msg.hasFile && (
          <div className="mt-2 flex items-center gap-1.5 text-[10px] text-vibe-text/40 border-t border-vibe-border/20 pt-2">
            <span>📎</span>
            <span>Document attached</span>
          </div>
        )}
        <p className="text-[9px] text-vibe-text/40 mt-1.5 text-right">
          {new Date(msg.ts).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
        </p>
      </div>
    </div>
  );
}

// ─── Typing indicator ─────────────────────────────────────────
function TypingIndicator() {
  return (
    <div className="flex gap-3 items-end">
      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center text-white text-sm font-bold shrink-0">
        ✦
      </div>
      <div className="bg-vibe-surface border border-vibe-border/40 rounded-2xl rounded-tl-sm px-4 py-3">
        <div className="flex gap-1 items-center h-4">
          {[0, 1, 2].map(i => (
            <span
              key={i}
              className="w-1.5 h-1.5 rounded-full bg-vibe-accent"
              style={{ animation: `bounce 1.2s ${i * 0.2}s infinite` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Drop-zone / File viewer panel ───────────────────────────
function DocumentPanel({ file, fileUrl, fileMeta, onFileLoad, onClear }) {
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef(null);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) onFileLoad(dropped);
  }, [onFileLoad]);

  const handlePick = (e) => {
    const picked = e.target.files[0];
    if (picked) onFileLoad(picked);
    e.target.value = "";
  };

  if (!file) {
    // ── Drop zone ──────────────────────────────────────────
    return (
      <div
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className="flex-1 flex flex-col items-center justify-center gap-5 p-8 cursor-pointer"
        onClick={() => fileInputRef.current?.click()}
      >
        <input ref={fileInputRef} type="file" accept=".pdf,image/*" className="hidden" onChange={handlePick} />

        {/* Drop zone ring */}
        <div className={`relative w-40 h-40 rounded-3xl border-2 border-dashed flex flex-col items-center justify-center transition-all duration-300 ${
          dragging
            ? "border-vibe-accent bg-vibe-accent/10 scale-105 shadow-lg shadow-vibe-accent/20"
            : "border-vibe-border hover:border-vibe-accent/60 hover:bg-vibe-surface"
        }`}>
          <span className="text-5xl mb-2 transition-transform duration-300" style={{ transform: dragging ? "scale(1.2)" : "scale(1)" }}>
            {dragging ? "✨" : "📂"}
          </span>
          <span className="text-xs font-medium text-vibe-text/60 text-center px-3">
            {dragging ? "Release to load!" : "Drop file here"}
          </span>
        </div>

        <div className="text-center space-y-1.5">
          <p className="text-vibe-text font-semibold text-sm">Load a Document</p>
          <p className="text-vibe-text/40 text-xs max-w-[220px] leading-relaxed">
            Upload a PDF textbook, lecture slide, or image. ARIA will read it and help you study.
          </p>
          <p className="text-vibe-text/40 text-[10px]">PDF · PNG · JPEG · WebP · GIF · max {MAX_FILE_MB}MB</p>
        </div>

        <button
          className="px-5 py-2 rounded-xl bg-vibe-accent text-white text-sm font-semibold hover:bg-vibe-accent/80 transition-colors shadow-md shadow-vibe-accent/25"
          onClick={e => { e.stopPropagation(); fileInputRef.current?.click(); }}
        >
          Choose File
        </button>
      </div>
    );
  }

  // ── File loaded — show viewer ──────────────────────────────
  const isImage = file.type.startsWith("image/");

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* File header bar */}
      <div className="flex items-center gap-3 px-4 py-2.5 border-b border-vibe-border/30 bg-vibe-surface/60 shrink-0">
        <span className="text-lg">{ACCEPTED_TYPES[file.type]?.icon || "📎"}</span>
        <div className="flex-1 min-w-0">
          <p className="text-vibe-text text-sm font-semibold truncate">{file.name}</p>
          <p className="text-vibe-text/40 text-[10px]">
            {ACCEPTED_TYPES[file.type]?.label} · {formatBytes(file.size)}
            {fileMeta?.loading && " · Reading for AI…"}
            {fileMeta?.ready  && " · ✅ Ready for AI"}
            {fileMeta?.error  && ` · ⚠️ ${fileMeta.error}`}
          </p>
        </div>
        <button
          onClick={onClear}
          className="shrink-0 text-vibe-text/40 hover:text-red-400 text-xs transition-colors px-2 py-1 rounded hover:bg-red-400/10"
        >
          ✕ Remove
        </button>
      </div>

      {/* Viewer */}
      <div className="flex-1 overflow-auto bg-vibe-bg/60">
        {isImage
          ? (
            <div className="flex items-center justify-center p-4 min-h-full">
              <img
                src={fileUrl}
                alt={file.name}
                className="max-w-full max-h-full object-contain rounded-lg shadow-md"
              />
            </div>
          )
          : (
            <iframe
              src={fileUrl}
              title={file.name}
              className="w-full h-full border-0"
              style={{ minHeight: "100%" }}
            />
          )
        }
      </div>
    </div>
  );
}

// ─── Chat panel ───────────────────────────────────────────────
function ChatPanel({ fileData, fileName, apiReady }) {
  const [messages, setMessages]   = useState([]);
  const [input, setInput]         = useState("");
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState(null);
  const [attachFile, setAttachFile] = useState(true);  // send file with next msg
  const bottomRef = useRef(null);
  const inputRef  = useRef(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // When a new file is loaded, add a system note
  useEffect(() => {
    if (fileName) {
      setMessages(prev => [
        ...prev,
        { role: "system", text: `📎 "${fileName}" loaded — ask me anything about it!`, ts: Date.now() },
      ]);
      setAttachFile(true);
    }
  }, [fileName]);

  const sendMessage = useCallback(async (text, action = null, context = null) => {
    const userText = text || input.trim();
    if (!userText) return;
    setError(null);
    setInput("");

    const filePayload = (fileData && attachFile) ? fileData : null;

    // Add user message to UI
    const userMsg = { role: "user", text: userText, hasFile: !!filePayload, ts: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);
    setAttachFile(false);  // only send file once per upload

    try {
      let reply;
      if (action) {
        const res = await aiApi.quickAction(action, context || userText, filePayload);
        reply = res.data.reply;
      } else {
        // Build history from existing messages (excluding system notes)
        const history = messages
          .filter(m => m.role === "user" || m.role === "model")
          .map(m => ({ role: m.role, text: m.text }));

        const res = await aiApi.chat(userText, history, filePayload);
        reply = res.data.reply;
      }

      setMessages(prev => [...prev, { role: "model", text: reply, ts: Date.now() }]);
    } catch (err) {
      setError(err.message);
      setMessages(prev => [
        ...prev,
        { role: "system", text: `⚠️ Error: ${err.message}`, ts: Date.now() },
      ]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }, [input, messages, fileData, attachFile]);

  const handleQuickAction = (action) => {
    const context = messages
      .filter(m => m.role !== "system")
      .map(m => m.text)
      .join("\n");
    sendMessage(`Run: ${action}`, action, context || "the loaded document");
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Chat header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-vibe-border/30 bg-vibe-surface/40 backdrop-blur shrink-0">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-md shadow-violet-500/30">
          <span className="text-white font-bold text-sm">✦</span>
        </div>
        <div className="flex-1">
          <p className="text-vibe-text font-bold text-sm">ARIA</p>
          <p className="text-[10px] text-vibe-text/40">Academic Study Coach · Gemini 2.5 Flash</p>
        </div>
        {!apiReady && (
          <span className="text-[9px] px-2 py-0.5 rounded-full bg-yellow-500/15 text-yellow-400 border border-yellow-500/30">
            API key needed
          </span>
        )}
        {apiReady && (
          <span className="text-[9px] px-2 py-0.5 rounded-full bg-green-500/15 text-green-400 border border-green-500/30 flex items-center gap-1">
            <span className="w-1 h-1 rounded-full bg-green-400 animate-pulse" />
            Ready
          </span>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full gap-5 text-center py-8">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-600/20 to-indigo-600/20 border border-violet-500/20 flex items-center justify-center">
              <span className="text-3xl">✦</span>
            </div>
            <div>
              <p className="text-vibe-text font-bold mb-1">Hello, I'm ARIA!</p>
              <p className="text-vibe-text/60 text-xs max-w-[240px] leading-relaxed">
                Upload a document on the left, then ask me to explain it, generate flashcards, build a study roadmap, or prepare you for your exam.
              </p>
            </div>
            {!apiReady && (
              <div className="text-xs text-yellow-400 bg-yellow-500/10 border border-yellow-500/20 rounded-lg px-4 py-3 max-w-[260px]">
                ⚠️ Add your <strong>GEMINI_API_KEY</strong> to <code className="text-yellow-300">backend/.env</code> to activate ARIA.
                <br /><a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="underline mt-1 inline-block">Get a free key →</a>
              </div>
            )}
          </div>
        )}

        {messages.map((msg, i) => <ChatBubble key={i} msg={msg} />)}
        {loading && <TypingIndicator />}
        <div ref={bottomRef} />
      </div>

      {/* Quick actions */}
      <div className="px-4 pt-2 pb-1 flex gap-1.5 flex-wrap shrink-0 border-t border-vibe-border/20">
        {QUICK_ACTIONS.map(qa => (
          <button
            key={qa.id}
            onClick={() => handleQuickAction(qa.id)}
            disabled={loading}
            title={qa.description}
            className="text-[10px] px-2.5 py-1 rounded-full border border-vibe-border text-vibe-text/40 hover:border-vibe-accent hover:text-vibe-accent transition-all disabled:opacity-30 disabled:cursor-not-allowed"
          >
            {qa.label}
          </button>
        ))}
      </div>

      {/* Input bar */}
      <div className="px-4 pb-4 pt-2 shrink-0">
        {fileData && (
          <div className="flex items-center gap-2 mb-1.5">
            <label className="flex items-center gap-1.5 text-[10px] text-vibe-text/40 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={attachFile}
                onChange={e => setAttachFile(e.target.checked)}
                className="accent-vibe-accent w-3 h-3"
              />
              Attach document to next message
            </label>
          </div>
        )}

        <div className="flex gap-2 items-end">
          <textarea
            ref={inputRef}
            rows={2}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={loading}
            placeholder={fileData
              ? "Ask about the document… (Enter to send, Shift+Enter for newline)"
              : "Ask me anything about your studies…"
            }
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-vibe-bg border border-vibe-border text-vibe-text text-sm placeholder:text-vibe-text/40 focus:outline-none focus:border-vibe-accent transition-colors resize-none leading-relaxed disabled:opacity-50"
          />
          <button
            onClick={() => sendMessage()}
            disabled={loading || !input.trim()}
            className="shrink-0 w-10 h-10 rounded-xl bg-vibe-accent text-white flex items-center justify-center hover:bg-vibe-accent/80 transition-all shadow-md shadow-vibe-accent/30 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {loading ? (
              <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
              </svg>
            )}
          </button>
        </div>
        {error && <p className="text-red-400 text-[10px] mt-1.5">⚠️ {error}</p>}
      </div>
    </div>
  );
}

// ─── Main PdfSpace Component ──────────────────────────────────
export default function PdfSpace() {
  const [file, setFile]         = useState(null);
  const [fileUrl, setFileUrl]   = useState(null);
  const [fileData, setFileData] = useState(null);   // { mimeType, data } for Gemini
  const [fileMeta, setFileMeta] = useState(null);   // { loading, ready, error }
  const [apiReady, setApiReady] = useState(false);
  const [fileName, setFileName] = useState(null);   // triggers chat system note

  // Check API key status on mount
  useEffect(() => {
    aiApi.status()
      .then(res => setApiReady(res.data?.configured === true))
      .catch(() => setApiReady(false));
  }, []);

  const handleFileLoad = useCallback(async (f) => {
    // Validate type
    if (!ACCEPTED_TYPES[f.type]) {
      alert(`Unsupported file type: ${f.type}\nSupported: PDF, PNG, JPEG, WebP, GIF`);
      return;
    }
    // Validate size
    if (f.size > MAX_FILE_BYTES) {
      alert(`File too large (${formatBytes(f.size)}).\nMaximum: ${MAX_FILE_MB} MB`);
      return;
    }

    // Clean up previous object URL
    if (fileUrl) URL.revokeObjectURL(fileUrl);

    const objectUrl = URL.createObjectURL(f);
    setFile(f);
    setFileUrl(objectUrl);
    setFileMeta({ loading: true, ready: false, error: null });
    setFileName(null);  // reset before setting to re-trigger useEffect in chat

    try {
      // Convert to base64 for Gemini (runs in background while user views)
      const base64 = await fileToBase64(f);
      setFileData({ mimeType: f.type, data: base64 });
      setFileMeta({ loading: false, ready: true, error: null });
      setFileName(f.name);  // triggers system message in chat
    } catch {
      setFileMeta({ loading: false, ready: false, error: "Failed to read file" });
    }
  }, [fileUrl]);

  const handleClear = useCallback(() => {
    if (fileUrl) URL.revokeObjectURL(fileUrl);
    setFile(null);
    setFileUrl(null);
    setFileData(null);
    setFileMeta(null);
    setFileName(null);
  }, [fileUrl]);

  return (
    <>
      {/* Inline keyframe for typing dots */}
      <style>{`
        @keyframes bounce {
          0%, 80%, 100% { transform: translateY(0); opacity: 0.4; }
          40%            { transform: translateY(-5px); opacity: 1; }
        }
      `}</style>

      <div
        className="flex gap-0 rounded-2xl overflow-hidden border border-vibe-border/40 shadow-xl"
        style={{ height: "calc(100vh - 130px)", minHeight: "500px" }}
      >
        {/* ── Left: Document Viewer ─────────────────────────── */}
        <div className="flex flex-col w-[52%] border-r border-vibe-border/30 bg-vibe-surface/30 overflow-hidden">
          {/* Panel header */}
          <div className="flex items-center gap-2 px-4 py-2.5 border-b border-vibe-border/30 bg-vibe-surface/60 shrink-0">
            <span className="text-base">📄</span>
            <span className="text-vibe-text font-semibold text-sm">Document Space</span>
            {file && (
              <span className="ml-auto text-[10px] px-2 py-0.5 rounded-full bg-vibe-accent/10 text-vibe-accent border border-vibe-accent/20">
                {ACCEPTED_TYPES[file.type]?.label}
              </span>
            )}
          </div>

          <DocumentPanel
            file={file}
            fileUrl={fileUrl}
            fileMeta={fileMeta}
            onFileLoad={handleFileLoad}
            onClear={handleClear}
          />
        </div>

        {/* ── Right: AI Chat ────────────────────────────────── */}
        <div className="flex flex-col w-[48%] bg-vibe-bg/50 overflow-hidden">
          <ChatPanel
            fileData={fileData}
            fileName={fileName}
            apiReady={apiReady}
          />
        </div>
      </div>
    </>
  );
}
