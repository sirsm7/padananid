const LINE_WIDTH_CLASSES = ["w-full", "w-11/12", "w-4/5", "w-3/4", "w-5/6"];

const CELL_WIDTH_CLASSES = [
  "w-8",
  "w-44",
  "w-40",
  "w-48",
  "w-40",
  "w-32",
  "w-24",
  "w-28",
];

const KPI_CARD_CLASSES = [
  "border-accent-primary/25 bg-card-tint-indigo",
  "border-success/25 bg-card-tint-emerald",
  "border-info/25 bg-card-tint-teal",
  "border-warning/25 bg-card-tint-amber",
];

function clampCount(value, fallback, min, max) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, Math.trunc(numeric)));
}

function getKpiGridClass(cardCount) {
  if (cardCount === 2) {
    return "grid-cols-1 sm:grid-cols-2";
  }
  if (cardCount === 3) {
    return "grid-cols-1 sm:grid-cols-3";
  }
  return "grid-cols-2 lg:grid-cols-4";
}

function buildIndexes(count) {
  return Array.from({ length: count }, (_, index) => index);
}

export default function Skeleton({
  variant = "block",
  lines = 3,
  rows = 6,
  columns = 6,
  cards = 4,
  label = "",
  className = "",
}) {
  const resolvedLabel = typeof label === "string" ? label.trim() : "";

  if (variant === "kpi-grid") {
    const safeCards = clampCount(cards, 4, 2, 4);
    const cardIndexes = buildIndexes(safeCards);
    const srText = resolvedLabel || "Sedang memuatkan ringkasan statistik...";

    return (
      <div
        role="status"
        aria-busy="true"
        aria-live="polite"
        className={`grid gap-3 sm:gap-4 motion-safe:animate-fade-in ${getKpiGridClass(safeCards)} ${className}`.trim()}
      >
        <span className="sr-only">{srText}</span>
        {cardIndexes.map((index) => {
          const tintClass = KPI_CARD_CLASSES[index % KPI_CARD_CLASSES.length];
          return (
            <div
              key={`kpi-skeleton-${index}`}
              aria-hidden="true"
              className={`rounded-2xl border p-4 shadow-card-primary ${tintClass}`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="h-3.5 w-24 rounded-md skeleton-surface motion-safe:animate-shimmer" />
                <div className="h-8 w-8 shrink-0 rounded-xl skeleton-surface motion-safe:animate-shimmer" />
              </div>
              <div className="mt-3 h-7 w-16 rounded-lg skeleton-surface motion-safe:animate-shimmer" />
              <div className="mt-2 h-3 w-28 rounded-md skeleton-surface motion-safe:animate-shimmer" />
            </div>
          );
        })}
      </div>
    );
  }

  if (variant === "table") {
    const safeRows = clampCount(rows, 6, 1, 12);
    const safeColumns = clampCount(columns, 6, 2, 8);
    const rowIndexes = buildIndexes(safeRows);
    const colIndexes = buildIndexes(safeColumns);
    const srText = resolvedLabel || "Sedang memuatkan jadual pratonton...";

    return (
      <div
        role="status"
        aria-busy="true"
        aria-live="polite"
        className={`w-full overflow-hidden rounded-2xl border border-border-subtle bg-surface-elevated shadow-card-primary motion-safe:animate-fade-in ${className}`.trim()}
      >
        <span className="sr-only">{srText}</span>
        <div className="overflow-x-auto">
          <table
            aria-hidden="true"
            className="min-w-full divide-y divide-border-subtle"
          >
            <thead className="bg-surface-structural">
              <tr>
                {colIndexes.map((colIndex) => (
                  <th
                    key={`th-skeleton-${colIndex}`}
                    scope="col"
                    className="px-4 py-3 text-left"
                  >
                    <div
                      className={`h-3.5 rounded-md skeleton-surface motion-safe:animate-shimmer ${
                        colIndex === 0 ? "w-8" : "w-24"
                      }`}
                    />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {rowIndexes.map((rowIndex) => (
                <tr key={`tr-skeleton-${rowIndex}`}>
                  {colIndexes.map((colIndex) => {
                    const widthClass =
                      CELL_WIDTH_CLASSES[colIndex % CELL_WIDTH_CLASSES.length];
                    const isLastColumn = colIndex === safeColumns - 1;
                    return (
                      <td
                        key={`td-skeleton-${rowIndex}-${colIndex}`}
                        className="whitespace-nowrap px-4 py-3.5"
                      >
                        <div
                          className={`${
                            isLastColumn
                              ? "h-6 w-32 rounded-full"
                              : `h-4 rounded-md ${widthClass}`
                          } skeleton-surface motion-safe:animate-shimmer`}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (variant === "lines") {
    const safeLines = clampCount(lines, 3, 1, 10);
    const lineIndexes = buildIndexes(safeLines);
    const srText = resolvedLabel || "Sedang memuatkan kandungan...";

    return (
      <div
        role="status"
        aria-busy="true"
        aria-live="polite"
        className={`space-y-2.5 motion-safe:animate-fade-in ${className}`.trim()}
      >
        <span className="sr-only">{srText}</span>
        {lineIndexes.map((index) => {
          const widthClass =
            LINE_WIDTH_CLASSES[index % LINE_WIDTH_CLASSES.length];
          return (
            <div
              key={`line-skeleton-${index}`}
              aria-hidden="true"
              className={`h-3.5 rounded-md skeleton-surface motion-safe:animate-shimmer ${widthClass}`}
            />
          );
        })}
      </div>
    );
  }

  const blockClass =
    `rounded-lg skeleton-surface motion-safe:animate-shimmer ${className}`.trim();

  if (resolvedLabel) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-live="polite"
        className="min-w-0"
      >
        <span className="sr-only">{resolvedLabel}</span>
        <div aria-hidden="true" className={blockClass} />
      </div>
    );
  }

  return <div aria-hidden="true" className={blockClass} />;
}
