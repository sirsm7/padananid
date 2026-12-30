import { Inbox } from "lucide-react";

const TONE_STYLES = {
  neutral: {
    badge: "border-border-subtle bg-neutral-soft text-neutral-ink",
  },
  indigo: {
    badge: "border-accent-primary/25 bg-card-tint-indigo text-accent-primary",
  },
  info: {
    badge: "border-info/25 bg-info-soft text-info",
  },
  warning: {
    badge: "border-warning/25 bg-warning-soft text-warning",
  },
};

export default function EmptyState({
  icon = Inbox,
  title = "Tiada data untuk dipaparkan",
  description = "",
  action = null,
  tone = "neutral",
  compact = false,
}) {
  const ResolvedIcon = icon || Inbox;
  const activeTone = Object.prototype.hasOwnProperty.call(TONE_STYLES, tone)
    ? TONE_STYLES[tone]
    : TONE_STYLES.neutral;

  const spacingClass = compact ? "px-4 py-6" : "px-6 py-12";
  const iconBoxClass = compact
    ? "h-10 w-10 rounded-xl"
    : "h-12 w-12 rounded-2xl";
  const iconSizeClass = compact ? "h-5 w-5" : "h-6 w-6";
  const titleClass = compact ? "mt-3 text-sm" : "mt-3.5 text-base";
  const descriptionClass = compact
    ? "mt-1 max-w-xs text-xs leading-relaxed text-ink-muted"
    : "mt-1.5 max-w-md text-sm leading-relaxed text-ink-muted";
  const actionClass = compact
    ? "mt-3.5 flex flex-wrap items-center justify-center gap-2"
    : "mt-5 flex flex-wrap items-center justify-center gap-2.5";

  return (
    <div
      className={`flex flex-col items-center justify-center text-center motion-safe:animate-fade-in ${spacingClass}`}
    >
      <div
        className={`flex items-center justify-center border ${iconBoxClass} ${activeTone.badge}`}
      >
        <ResolvedIcon className={iconSizeClass} aria-hidden="true" />
      </div>
      <p
        className={`font-display font-semibold tracking-tight text-ink ${titleClass}`}
      >
        {title}
      </p>
      {description ? <p className={descriptionClass}>{description}</p> : null}
      {action ? <div className={actionClass}>{action}</div> : null}
    </div>
  );
}
