import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
} from "lucide-react";

const ToastContext = createContext(null);

const MAX_TOASTS = 4;
const DEFAULT_DURATION_MS = 4500;

const TOAST_VARIANTS = {
  info: {
    icon: Info,
    containerClass: "border-info/30 bg-info-soft text-info-ink",
    iconClass: "text-info",
    closeClass: "text-info-ink/80 hover:bg-info/15 hover:text-info-ink",
  },
  success: {
    icon: CheckCircle2,
    containerClass: "border-success/30 bg-success-soft text-success-ink",
    iconClass: "text-success",
    closeClass:
      "text-success-ink/80 hover:bg-success/15 hover:text-success-ink",
  },
  warning: {
    icon: AlertTriangle,
    containerClass: "border-warning/30 bg-warning-soft text-warning-ink",
    iconClass: "text-warning",
    closeClass:
      "text-warning-ink/80 hover:bg-warning/15 hover:text-warning-ink",
  },
  error: {
    icon: AlertCircle,
    containerClass: "border-critical/30 bg-critical-soft text-critical-ink",
    iconClass: "text-critical",
    closeClass:
      "text-critical-ink/80 hover:bg-critical/15 hover:text-critical-ink",
  },
};

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast mesti digunakan di dalam ToastProvider.");
  }
  return context;
}

export default function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());
  const counterRef = useRef(0);

  const dismissToast = useCallback((id) => {
    const existingTimer = timersRef.current.get(id);
    if (existingTimer !== undefined) {
      window.clearTimeout(existingTimer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = "info", durationMs = DEFAULT_DURATION_MS) => {
      const text = String(message || "").trim();
      if (!text) {
        return null;
      }

      const safeType = Object.prototype.hasOwnProperty.call(
        TOAST_VARIANTS,
        type,
      )
        ? type
        : "info";

      counterRef.current += 1;
      const id = `toast-${counterRef.current}`;

      setToasts((prev) => {
        const next = [...prev, { id, message: text, type: safeType }];
        if (next.length <= MAX_TOASTS) {
          return next;
        }
        const overflow = next.slice(0, next.length - MAX_TOASTS);
        for (const item of overflow) {
          const timerId = timersRef.current.get(item.id);
          if (timerId !== undefined) {
            window.clearTimeout(timerId);
            timersRef.current.delete(item.id);
          }
        }
        return next.slice(next.length - MAX_TOASTS);
      });

      const numericDuration = Number(durationMs);
      if (Number.isFinite(numericDuration) && numericDuration > 0) {
        const timerId = window.setTimeout(() => {
          timersRef.current.delete(id);
          setToasts((prev) => prev.filter((item) => item.id !== id));
        }, numericDuration);
        timersRef.current.set(id, timerId);
      }

      return id;
    },
    [],
  );

  useEffect(() => {
    const activeTimers = timersRef.current;
    return () => {
      for (const timerId of activeTimers.values()) {
        window.clearTimeout(timerId);
      }
      activeTimers.clear();
    };
  }, []);

  const contextValue = useMemo(
    () => ({
      showToast,
      dismissToast,
    }),
    [showToast, dismissToast],
  );

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      <div
        role="region"
        aria-label="Notifikasi sistem"
        className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5 sm:right-6 sm:bottom-6"
      >
        {toasts.map((item) => {
          const variant = TOAST_VARIANTS[item.type] || TOAST_VARIANTS.info;
          const IconComponent = variant.icon;
          const isError = item.type === "error";

          return (
            <div
              key={item.id}
              role={isError ? "alert" : "status"}
              aria-live={isError ? "assertive" : "polite"}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-card-primary motion-safe:animate-fade-in-up ${variant.containerClass}`}
            >
              <IconComponent
                className={`mt-0.5 h-5 w-5 shrink-0 ${variant.iconClass}`}
                aria-hidden="true"
              />
              <p className="min-w-0 flex-1 break-words text-sm font-medium leading-snug">
                {item.message}
              </p>
              <button
                type="button"
                onClick={() => dismissToast(item.id)}
                aria-label="Tutup notifikasi"
                className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition ${variant.closeClass}`}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
