import { useId, useMemo } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSearch,
  Globe2,
  SearchX,
  Table2,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";
import EmptyState from "./EmptyState.jsx";
import Skeleton from "./Skeleton.jsx";

const DEFAULT_PREVIEW_LIMIT = 100;

function toSafeCount(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return 0;
  }
  return Math.max(0, Math.trunc(numeric));
}

function safeDisplay(value) {
  if (value === null || value === undefined) {
    return "-";
  }
  const text = String(value).trim();
  return text ? text : "-";
}

function buildOriginMeta(row) {
  const parts = [];
  const year = safeDisplay(row?.tahunTingkatan);
  const className = safeDisplay(row?.namaKelas);
  if (year !== "-") {
    parts.push(year);
  }
  if (className !== "-") {
    parts.push(className);
  }
  return parts.join(" · ");
}

function buildSchoolMeta(row) {
  const parts = [];
  const ou = safeDisplay(row?.ou);
  const category = safeDisplay(row?.kategori);
  if (ou !== "-") {
    parts.push(`OU: ${ou}`);
  }
  if (category !== "-") {
    parts.push(category);
  }
  return parts.join(" · ");
}

function getStatusMeta(row) {
  const statusText = safeDisplay(row?.status);
  const dbName = safeDisplay(row?.dbName);

  if (row?.statusFlag === true) {
    if (statusText.includes("GLOBAL")) {
      return {
        label: statusText,
        icon: Globe2,
        badgeClass: "border-info/30 bg-info-soft text-info-ink",
        iconClass: "text-info",
        dbNameClass: "font-medium text-ink",
      };
    }

    return {
      label: statusText,
      icon: CheckCircle2,
      badgeClass: "border-success/30 bg-success-soft text-success-ink",
      iconClass: "text-success",
      dbNameClass: "font-medium text-ink",
    };
  }

  if (dbName === "DUPLIKASI REKOD" || statusText.includes("DUPLICATE")) {
    return {
      label: statusText,
      icon: AlertTriangle,
      badgeClass: "border-warning/30 bg-warning-soft text-warning-ink",
      iconClass: "text-warning",
      dbNameClass: "font-semibold text-warning-ink",
    };
  }

  return {
    label: statusText,
    icon: UserX,
    badgeClass: "border-critical/30 bg-critical-soft text-critical-ink",
    iconClass: "text-critical",
    dbNameClass: "font-semibold text-critical-ink",
  };
}

function computeSummary(stats) {
  if (!stats || typeof stats !== "object") {
    return null;
  }

  const total = toSafeCount(stats.total);
  const successPhase1 = toSafeCount(stats.successPhase1);
  const successPhase2 = toSafeCount(stats.successPhase2);
  const duplicatePhase1 = toSafeCount(stats.duplicatePhase1);
  const duplicatePhase2 = toSafeCount(stats.duplicatePhase2);
  const success = toSafeCount(stats.success);
  const failed = toSafeCount(stats.failed);
  const totalDuplicates = duplicatePhase1 + duplicatePhase2;
  const notFound = Math.max(0, total - success - totalDuplicates);
  const successRate =
    total > 0 ? `${((success / total) * 100).toFixed(1)}%` : "0.0%";

  return {
    total,
    success,
    failed,
    successPhase1,
    successPhase2,
    duplicatePhase1,
    duplicatePhase2,
    totalDuplicates,
    notFound,
    successRate,
  };
}

export default function ResultsTable({
  results = [],
  stats = null,
  loading = false,
  onDownloadCsv = null,
  showKpi = true,
  previewLimit = DEFAULT_PREVIEW_LIMIT,
  className = "",
}) {
  const headingId = useId();
  const safeResults = Array.isArray(results) ? results : [];
  const safeLimit = Number.isFinite(Number(previewLimit))
    ? Math.max(1, Math.trunc(Number(previewLimit)))
    : DEFAULT_PREVIEW_LIMIT;

  const previewRows = useMemo(
    () => safeResults.slice(0, safeLimit),
    [safeResults, safeLimit],
  );
  const summary = useMemo(() => computeSummary(stats), [stats]);

  const hasRun = summary !== null;
  const hasDownload =
    typeof onDownloadCsv === "function" && safeResults.length > 0 && !loading;
  const isTruncated = safeResults.length > safeLimit;

  const kpiCards = [
    {
      key: "total",
      label: "Jumlah Semakan",
      value: summary ? summary.total.toLocaleString("ms-MY") : "—",
      detail: summary
        ? `${summary.success.toLocaleString("ms-MY")} berjaya · ${summary.failed.toLocaleString("ms-MY")} gagal`
        : "Menunggu sesi padanan",
      icon: Users,
      cardClass: "border-accent-primary/25 bg-card-tint-indigo",
      iconBoxClass:
        "border-accent-primary/25 bg-surface-elevated text-accent-primary",
      valueClass: "text-ink",
      detailClass: "text-ink-muted",
    },
    {
      key: "success",
      label: "Berjaya Padanan",
      value: summary ? summary.success.toLocaleString("ms-MY") : "—",
      detail: summary
        ? `${summary.successPhase1.toLocaleString("ms-MY")} sekolah · ${summary.successPhase2.toLocaleString("ms-MY")} global (${summary.successRate})`
        : "Padanan sekolah dan global",
      icon: UserCheck,
      cardClass: "border-success/25 bg-card-tint-emerald",
      iconBoxClass: "border-success/25 bg-surface-elevated text-success",
      valueClass: "text-success-ink",
      detailClass: "text-success-ink/90",
    },
    {
      key: "duplicate",
      label: "Duplikasi Rekod",
      value: summary ? summary.totalDuplicates.toLocaleString("ms-MY") : "—",
      detail: summary
        ? `${summary.duplicatePhase1.toLocaleString("ms-MY")} Fasa 1 · ${summary.duplicatePhase2.toLocaleString("ms-MY")} Fasa 2`
        : "Perlu pengesahan manual",
      icon: AlertTriangle,
      cardClass: "border-warning/25 bg-card-tint-amber",
      iconBoxClass: "border-warning/25 bg-surface-elevated text-warning",
      valueClass: "text-warning-ink",
      detailClass: "text-warning-ink/90",
    },
    {
      key: "not-found",
      label: "Tiada Data",
      value: summary ? summary.notFound.toLocaleString("ms-MY") : "—",
      detail: summary
        ? "Tiada di OU JPN Melaka"
        : "Jumlah tiada rekod dijumpai",
      icon: UserX,
      cardClass: "border-critical/25 bg-card-tint-rose",
      iconBoxClass: "border-critical/25 bg-surface-elevated text-critical",
      valueClass: "text-critical-ink",
      detailClass: "text-critical-ink/90",
    },
  ];

  return (
    <section
      aria-labelledby={headingId}
      className={`space-y-4 ${className}`.trim()}
    >
      {showKpi ? (
        loading ? (
          <Skeleton
            variant="kpi-grid"
            cards={4}
            label="Sedang mengira ringkasan statistik padanan..."
          />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {kpiCards.map((card) => {
              const IconComponent = card.icon;
              return (
                <article
                  key={card.key}
                  className={`rounded-2xl border p-4 shadow-card-primary transition-colors motion-safe:animate-fade-in ${card.cardClass}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                      {card.label}
                    </p>
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${card.iconBoxClass}`}
                    >
                      <IconComponent className="h-4 w-4" aria-hidden="true" />
                    </div>
                  </div>
                  <p
                    className={`mt-3 font-display text-2xl font-bold tracking-tight tabular-nums sm:text-3xl ${card.valueClass}`}
                  >
                    {card.value}
                  </p>
                  <p
                    className={`mt-1.5 text-xs leading-snug tabular-nums ${card.detailClass}`}
                  >
                    {card.detail}
                  </p>
                </article>
              );
            })}
          </div>
        )
      ) : null}

      {loading ? (
        <Skeleton
          variant="table"
          rows={6}
          columns={6}
          label="Sedang memuatkan jadual pratonton hasil padanan..."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border-subtle bg-surface-elevated shadow-card-primary">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle bg-surface-structural px-4 py-3.5 sm:px-5">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-accent-primary/25 bg-card-tint-indigo text-accent-primary">
                <Table2 className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2
                  id={headingId}
                  className="truncate font-display text-sm font-semibold text-ink sm:text-base"
                >
                  Pratonton Hasil Padanan
                </h2>
                <p
                  role="status"
                  aria-live="polite"
                  className="text-xs tabular-nums text-ink-muted"
                >
                  {safeResults.length > 0
                    ? isTruncated
                      ? `Memaparkan ${safeLimit.toLocaleString("ms-MY")} rekod pertama daripada ${safeResults.length.toLocaleString("ms-MY")} hasil`
                      : `Memaparkan kesemua ${safeResults.length.toLocaleString("ms-MY")} hasil padanan`
                    : hasRun
                      ? "Tiada rekod hasil untuk dipaparkan"
                      : `Pratonton sehingga ${safeLimit.toLocaleString("ms-MY")} baris pertama`}
                </p>
              </div>
            </div>

            {hasDownload ? (
              <button
                type="button"
                onClick={onDownloadCsv}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-hero-end px-3.5 py-2 text-xs font-semibold text-ink-on-accent transition hover:opacity-90 sm:text-sm"
              >
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                Muat Turun CSV
              </button>
            ) : null}
          </div>

          {safeResults.length === 0 ? (
            <EmptyState
              icon={hasRun ? SearchX : FileSearch}
              title={
                hasRun
                  ? "Tiada data padanan dijumpai"
                  : "Belum ada hasil padanan"
              }
              description={
                hasRun
                  ? "Semak semula fail MOEIS yang dimuat naik atau pastikan lajur NAMA mengandungi rekod sah."
                  : "Pilih sekolah sasaran, muat naik fail MOEIS (.csv, .xlsx atau .xls), kemudian tekan butang Mulakan Padanan."
              }
              tone={hasRun ? "warning" : "indigo"}
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-border-subtle text-left">
                  <thead className="bg-surface-structural/70">
                    <tr>
                      <th
                        scope="col"
                        className="whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wide text-ink-muted"
                      >
                        Bil.
                      </th>
                      <th
                        scope="col"
                        className="whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wide text-ink-muted"
                      >
                        Nama MOEIS (Asal)
                      </th>
                      <th
                        scope="col"
                        className="whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wide text-ink-muted"
                      >
                        Nama DELIMa
                      </th>
                      <th
                        scope="col"
                        className="whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wide text-ink-muted"
                      >
                        Emel DELIMa
                      </th>
                      <th
                        scope="col"
                        className="whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wide text-ink-muted"
                      >
                        Nama Sekolah
                      </th>
                      <th
                        scope="col"
                        className="whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wide text-ink-muted"
                      >
                        Status Padanan
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {previewRows.map((row, index) => {
                      const statusMeta = getStatusMeta(row);
                      const StatusIcon = statusMeta.icon;
                      const originalName = safeDisplay(row?.originalName);
                      const dbName = safeDisplay(row?.dbName);
                      const email = safeDisplay(row?.email);
                      const schoolName = safeDisplay(row?.namaSekolah);
                      const originMeta = buildOriginMeta(row);
                      const schoolMeta = buildSchoolMeta(row);

                      return (
                        <tr
                          key={`result-row-${index}-${originalName}`}
                          className="align-top transition-colors hover:bg-surface-canvas/60"
                        >
                          <td className="whitespace-nowrap px-4 py-3.5 text-xs font-medium tabular-nums text-ink-muted sm:text-sm">
                            {index + 1}
                          </td>
                          <td className="min-w-44 max-w-xs px-4 py-3.5 text-sm">
                            <p className="break-words font-medium text-ink">
                              {originalName}
                            </p>
                            {originMeta ? (
                              <p className="mt-0.5 text-xs text-ink-muted">
                                {originMeta}
                              </p>
                            ) : null}
                          </td>
                          <td className="min-w-44 max-w-xs px-4 py-3.5 text-sm">
                            <p
                              className={`break-words ${statusMeta.dbNameClass}`}
                            >
                              {dbName}
                            </p>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5 text-xs sm:text-sm">
                            {email === "-" ? (
                              <span className="text-ink-muted">-</span>
                            ) : (
                              <span className="font-mono text-ink">
                                {email}
                              </span>
                            )}
                          </td>
                          <td className="min-w-44 max-w-xs px-4 py-3.5 text-sm">
                            <p className="break-words text-ink-muted">
                              {schoolName}
                            </p>
                            {schoolMeta ? (
                              <p className="mt-0.5 font-mono text-xs text-ink-muted">
                                {schoolMeta}
                              </p>
                            ) : null}
                          </td>
                          <td className="min-w-52 max-w-xs px-4 py-3.5 text-xs">
                            <span
                              className={`inline-flex items-start gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-semibold leading-snug ${statusMeta.badgeClass}`}
                            >
                              <StatusIcon
                                className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${statusMeta.iconClass}`}
                                aria-hidden="true"
                              />
                              <span className="break-words">
                                {statusMeta.label}
                              </span>
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {isTruncated ? (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-accent-primary/20 bg-card-tint-indigo px-4 py-3 text-xs font-medium text-ink sm:px-5 sm:text-sm">
                  <p className="tabular-nums">
                    Menunjukkan {safeLimit.toLocaleString("ms-MY")} rekod
                    pertama daripada{" "}
                    {safeResults.length.toLocaleString("ms-MY")} hasil. Sila
                    muat turun CSV untuk melihat rekod penuh.
                  </p>
                </div>
              ) : null}
            </>
          )}
        </div>
      )}
    </section>
  );
}
