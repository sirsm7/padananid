import { useEffect, useId, useRef } from "react";
import { Terminal, Trash2 } from "lucide-react";

const LOG_TYPE_STYLES = {
  info: {
    label: "INFO",
    textClass: "text-slate-200",
    tagClass: "border-sky-400/30 bg-sky-500/15 text-sky-300",
  },
  success: {
    label: "OK",
    textClass: "text-emerald-300",
    tagClass: "border-emerald-400/30 bg-emerald-500/15 text-emerald-300",
  },
  warning: {
    label: "AMARAN",
    textClass: "text-amber-300",
    tagClass: "border-amber-400/30 bg-amber-500/15 text-amber-300",
  },
  error: {
    label: "RALAT",
    textClass: "text-rose-300",
    tagClass: "border-rose-400/30 bg-rose-500/15 text-rose-300",
  },
};

function resolveLogStyle(type) {
  return Object.prototype.hasOwnProperty.call(LOG_TYPE_STYLES, type)
    ? LOG_TYPE_STYLES[type]
    : LOG_TYPE_STYLES.info;
}

export default function ConsoleLog({
  logs = [],
  onClear = null,
  title = "Konsol Sistem",
  maxHeightClass = "max-h-64",
  className = "",
}) {
  const viewportRef = useRef(null);
  const headingId = useId();

  const safeLogs = Array.isArray(logs)
    ? logs.filter((entry) => entry && typeof entry === "object")
    : [];
  const hasClear = typeof onClear === "function";

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) {
      return;
    }
    viewport.scrollTop = viewport.scrollHeight;
  }, [logs]);

  return (
    <section
      aria-labelledby={headingId}
      className={`overflow-hidden rounded-2xl border border-border-subtle bg-surface-elevated shadow-card-primary ${className}`.trim()}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-surface-structural px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-accent-primary/25 bg-card-tint-indigo text-accent-primary">
            <Terminal className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h2
              id={headingId}
              className="truncate font-display text-sm font-semibold text-ink"
            >
              {title}
            </h2>
            <span className="inline-flex items-center rounded-full border border-border-subtle bg-surface-elevated px-2 py-0.5 text-xs font-medium tabular-nums text-ink-muted">
              {safeLogs.length.toLocaleString("ms-MY")} log
            </span>
          </div>
        </div>

        {hasClear ? (
          <button
            type="button"
            disabled={safeLogs.length === 0}
            onClick={onClear}
            aria-label="Bersihkan log konsol"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-surface-elevated px-2.5 py-1.5 text-xs font-semibold text-ink transition hover:border-critical/40 hover:bg-card-tint-rose hover:text-critical-ink disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Bersihkan
          </button>
        ) : null}
      </div>

      <div
        ref={viewportRef}
        role="log"
        aria-live="polite"
        aria-relevant="additions text"
        aria-label="Rekod log konsol sistem"
        tabIndex={0}
        className={`overflow-y-auto overscroll-contain bg-slate-950 px-4 py-3 font-mono text-xs leading-relaxed ${maxHeightClass}`}
      >
        {safeLogs.length === 0 ? (
          <p className="py-4 text-center text-slate-400">
            Tiada catatan log buat masa ini.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {safeLogs.map((entry, index) => {
              const variant = resolveLogStyle(entry.type);
              const timestamp =
                typeof entry.timestamp === "string" && entry.timestamp.trim()
                  ? entry.timestamp.trim()
                  : "--:--:--";
              const message =
                entry.message !== undefined && entry.message !== null
                  ? String(entry.message)
                  : "";
              const entryKey =
                entry.id !== undefined && entry.id !== null
                  ? String(entry.id)
                  : `log-${index}-${timestamp}`;

              return (
                <li
                  key={entryKey}
                  className="flex items-start gap-2 motion-safe:animate-fade-in"
                >
                  <span className="shrink-0 tabular-nums text-slate-400">
                    [{timestamp}]
                  </span>
                  <span
                    className={`mt-0.5 inline-flex shrink-0 items-center rounded border px-1.5 py-0 font-mono text-[10px] font-semibold leading-4 ${variant.tagClass}`}
                  >
                    {variant.label}
                  </span>
                  <span
                    className={`min-w-0 flex-1 break-words ${variant.textClass}`}
                  >
                    {message}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
