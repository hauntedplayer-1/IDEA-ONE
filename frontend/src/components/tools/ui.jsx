// ─── Shared micro-components used across all tool panels ─────

/** Full-panel loading spinner */
export function Spinner({ size = "md" }) {
  const sz = { sm: "w-5 h-5", md: "w-8 h-8", lg: "w-12 h-12" }[size];
  return (
    <div className="flex items-center justify-center py-12">
      <div className={`${sz} rounded-full border-2 border-idea-muted border-t-idea-accent animate-spin`} />
    </div>
  );
}

/** Offline / error banner */
export function ErrorBanner({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center gap-3 py-10 text-center">
      <div className="w-12 h-12 rounded-full bg-red-500/10 flex items-center justify-center text-2xl">⚠️</div>
      <p className="text-red-400 text-sm max-w-xs">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="px-4 py-1.5 rounded-lg text-xs font-medium bg-idea-surface border border-idea-muted text-idea-subtext hover:border-idea-accent hover:text-idea-accent transition-colors"
        >
          Retry
        </button>
      )}
      <p className="text-idea-muted text-xs">Make sure the backend server is running on :5000</p>
    </div>
  );
}

/** Empty-state placeholder */
export function EmptyState({ icon, title, subtitle }) {
  return (
    <div className="flex flex-col items-center gap-2 py-10 text-center opacity-60">
      <span className="text-4xl">{icon}</span>
      <p className="text-idea-text font-medium">{title}</p>
      {subtitle && <p className="text-idea-subtext text-sm">{subtitle}</p>}
    </div>
  );
}

/** Generic text input */
export function Input({ className = "", ...props }) {
  return (
    <input
      className={`w-full px-3 py-2 rounded-lg bg-idea-bg border border-idea-muted text-idea-text text-sm placeholder:text-idea-muted focus:outline-none focus:border-idea-accent transition-colors ${className}`}
      {...props}
    />
  );
}

/** Generic textarea */
export function Textarea({ className = "", ...props }) {
  return (
    <textarea
      className={`w-full px-3 py-2 rounded-lg bg-idea-bg border border-idea-muted text-idea-text text-sm placeholder:text-idea-muted focus:outline-none focus:border-idea-accent transition-colors resize-none ${className}`}
      {...props}
    />
  );
}

/** Generic select */
export function Select({ className = "", children, ...props }) {
  return (
    <select
      className={`px-3 py-2 rounded-lg bg-idea-bg border border-idea-muted text-idea-text text-sm focus:outline-none focus:border-idea-accent transition-colors ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}

/** Primary action button */
export function Btn({ variant = "primary", className = "", children, ...props }) {
  const base = "px-4 py-2 rounded-lg text-sm font-medium transition-all focus:outline-none disabled:opacity-40";
  const variants = {
    primary: "bg-idea-accent text-white hover:bg-idea-accent/80 shadow-sm shadow-idea-accent/20",
    ghost:   "bg-transparent border border-idea-muted text-idea-subtext hover:border-idea-accent hover:text-idea-accent",
    danger:  "bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20",
  };
  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}

/** Section card wrapper */
export function Card({ className = "", children }) {
  return (
    <div className={`rounded-xl bg-idea-surface border border-idea-muted/50 ${className}`}>
      {children}
    </div>
  );
}
