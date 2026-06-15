function App() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-idea-bg text-idea-text font-sans">
      {/* ── Logo / Title ─────────────────────────── */}
      <div className="flex flex-col items-center gap-4 text-center px-6">
        <div className="w-16 h-16 rounded-2xl bg-idea-accent flex items-center justify-center shadow-lg shadow-idea-accent/30">
          <span className="text-3xl font-bold text-white">I</span>
        </div>

        <h1 className="text-5xl font-bold tracking-tight">
          Idea
          <span className="text-idea-accent">-One</span>
        </h1>

        <p className="text-idea-subtext text-lg max-w-md leading-relaxed">
          Your intelligent study environment — focus tools, AI assistant, and
          deep-work space, all in one place.
        </p>

        {/* ── Status Badge ─────────────────────────── */}
        <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-idea-surface border border-idea-muted text-sm text-idea-subtext">
          <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          Frontend connected · Backend running on{" "}
          <code className="text-idea-accent font-mono">:5000</code>
        </div>
      </div>

      {/* ── Engine Roadmap ───────────────────────────── */}
      <div className="mt-16 grid grid-cols-3 gap-4 px-8 w-full max-w-2xl">
        {[
          { label: "Study Environment", status: "MVP", active: true },
          { label: "Campus Web", status: "Planned", active: false },
          { label: "Unacademy", status: "Planned", active: false },
        ].map(({ label, status, active }) => (
          <div
            key={label}
            className={`rounded-xl p-4 border text-center transition-all ${
              active
                ? "bg-idea-surface border-idea-accent/50 shadow-md shadow-idea-accent/10"
                : "bg-idea-surface/50 border-idea-muted/40 opacity-50"
            }`}
          >
            <p className="text-sm font-semibold text-idea-text">{label}</p>
            <p
              className={`text-xs mt-1 font-medium ${
                active ? "text-idea-accent" : "text-idea-subtext"
              }`}
            >
              {status}
            </p>
          </div>
        ))}
      </div>

      <p className="mt-12 text-idea-muted text-xs">
        Built with MERN · Powered by Antigravity AI
      </p>
    </div>
  );
}

export default App;
