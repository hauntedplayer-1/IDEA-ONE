import { useState, Suspense, lazy } from "react";
import { Spinner } from "./components/tools/ui";

// Lazy-load heavy tool components for faster initial render
const KanbanBoard      = lazy(() => import("./components/tools/KanbanBoard"));
const TimeBlocker      = lazy(() => import("./components/tools/TimeBlocker"));
const EisenhowerMatrix = lazy(() => import("./components/tools/EisenhowerMatrix"));
const DiaryEditor      = lazy(() => import("./components/tools/DiaryEditor"));
const PdfSpace         = lazy(() => import("./components/tools/PdfSpace"));

// ─── Tab definitions ─────────────────────────────────────────
const TABS = [
  { id: "kanban",      label: "Kanban",      icon: "🗂️",  component: KanbanBoard },
  { id: "timeblocks",  label: "Timeline",    icon: "⏱️",  component: TimeBlocker },
  { id: "eisenhower",  label: "Eisenhower",  icon: "⚖️",  component: EisenhowerMatrix },
  { id: "diary",       label: "Diary",       icon: "📓",  component: DiaryEditor },
  { id: "pdfspace",    label: "PDF + AI",    icon: "🤖",  component: PdfSpace, fullWidth: true },
];

// ─── Top navigation bar ───────────────────────────────────────
function NavBar({ activeTab, onTabChange }) {
  return (
    <header className="sticky top-0 z-20 border-b border-idea-muted/40 bg-idea-bg/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-6 flex items-center h-14 gap-6">
        {/* Logo */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-7 h-7 rounded-lg bg-idea-accent flex items-center justify-center shadow-sm shadow-idea-accent/40">
            <span className="text-sm font-bold text-white">I</span>
          </div>
          <span className="font-bold text-idea-text tracking-tight">
            Idea<span className="text-idea-accent">-One</span>
          </span>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-idea-surface border border-idea-muted text-idea-muted font-mono">
            Study Env
          </span>
        </div>

        {/* Tabs */}
        <nav className="flex items-center gap-1 ml-4">
          {TABS.map(tab => (
            <button
              key={tab.id}
              id={`tab-${tab.id}`}
              onClick={() => onTabChange(tab.id)}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm transition-all font-medium ${
                activeTab === tab.id
                  ? "bg-idea-accent/15 text-idea-accent"
                  : "text-idea-subtext hover:text-idea-text hover:bg-idea-surface"
              }`}
            >
              <span className="text-base leading-none">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Right side badge */}
        <div className="ml-auto flex items-center gap-1.5 text-[10px] text-idea-muted">
          <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
          API :5000
        </div>
      </div>
    </header>
  );
}

// ─── Tool panel shell ─────────────────────────────────────────
function ToolPanel({ tab }) {
  const Component = tab.component;

  // Full-width tabs (e.g. PDF+AI) get the entire viewport — no header/padding shell
  if (tab.fullWidth) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-4">
        <Suspense fallback={<Spinner />}>
          <Component />
        </Suspense>
      </div>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-6 py-6 space-y-4">
      {/* Panel header */}
      <div className="flex items-center gap-3 mb-6">
        <span className="text-2xl">{tab.icon}</span>
        <div>
          <h1 className="text-xl font-bold text-idea-text">{tab.label}</h1>
          <p className="text-idea-subtext text-xs">{tab.description}</p>
        </div>
      </div>
      <Suspense fallback={<Spinner />}>
        <Component />
      </Suspense>
    </section>
  );
}

// ─── App ──────────────────────────────────────────────────────
export default function App() {
  const [activeTab, setActiveTab] = useState("kanban");
  const currentTab = TABS.find(t => t.id === activeTab);

  return (
    <div className="min-h-screen bg-idea-bg font-sans">
      <NavBar activeTab={activeTab} onTabChange={setActiveTab} />
      <main>
        <ToolPanel key={activeTab} tab={currentTab} />
      </main>
    </div>
  );
}
