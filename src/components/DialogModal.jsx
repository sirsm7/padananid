import { useEffect, useId, useRef } from "react";
import {
  AlertTriangle,
  Download,
  FileSpreadsheet,
  FileText,
  Info,
  X,
} from "lucide-react";
import { TEMPLATE_HEADERS, TEMPLATE_SAMPLE_ROWS } from "../lib/spreadsheet.js";

const COLUMN_RULES = [
  {
    header: TEMPLATE_HEADERS[0],
    badge: "Wajib",
    badgeClass:
      "border-accent-primary/30 bg-surface-elevated text-accent-primary",
    cardClass: "border-accent-primary/25 bg-card-tint-indigo",
    description: "Nama penuh murid atau guru mengikut rekod MOEIS atau DELIMa.",
  },
  {
    header: TEMPLATE_HEADERS[1],
    badge: "Pilihan",
    badgeClass:
      "border-accent-secondary/30 bg-surface-elevated text-accent-secondary",
    cardClass: "border-accent-secondary/25 bg-card-tint-teal",
    description:
      "Contoh: TAHUN 4 atau TINGKATAN 1. Boleh dibiarkan kosong jika tiada.",
  },
  {
    header: TEMPLATE_HEADERS[2],
    badge: "Pilihan",
    badgeClass: "border-info/30 bg-surface-elevated text-info",
    cardClass: "border-info/25 bg-info-soft",
    description:
      "Contoh: 4 ARIF atau 1 CERDIK. Boleh dibiarkan kosong jika tiada.",
  },
];

function TemplateGuideContent() {
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3">
        {COLUMN_RULES.map((rule) => (
          <div
            key={rule.header}
            className={`rounded-xl border p-3.5 ${rule.cardClass}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-ink">
                {rule.header}
              </span>
              <span
                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${rule.badgeClass}`}
              >
                {rule.badge}
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              {rule.description}
            </p>
          </div>
        ))}
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-info/25 bg-info-soft px-4 py-3 text-xs leading-relaxed text-info-ink">
        <Info
          className="mt-0.5 h-4 w-4 shrink-0 text-info"
          aria-hidden="true"
        />
        <p>
          Format disokong: <span className="font-mono font-semibold">.CSV</span>
          , <span className="font-mono font-semibold">.XLSX</span>, dan{" "}
          <span className="font-mono font-semibold">.XLS</span>. Pengepala lajur
          tidak peka huruf besar atau kecil. Bagi fail Excel, letakkan senarai
          data pada helaian pertama (
          <span className="font-mono font-semibold">Data_MOEIS</span> dalam
          templat yang dimuat turun).
        </p>
      </div>

      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm font-semibold text-ink">
            Pratonton Baris Contoh Templat
          </h3>
          <span className="inline-flex items-center rounded-full border border-border-subtle bg-surface-structural px-2.5 py-0.5 text-xs font-medium text-ink-muted">
            {TEMPLATE_SAMPLE_ROWS.length} baris rekaan · sifar PII sebenar
          </span>
        </div>

        <div className="overflow-hidden rounded-xl border border-border-subtle bg-surface-elevated">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-border-subtle text-left">
              <thead className="bg-surface-structural">
                <tr>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-3.5 py-2.5 text-xs font-semibold uppercase tracking-wide text-ink-muted"
                  >
                    Bil.
                  </th>
                  {TEMPLATE_HEADERS.map((header) => (
                    <th
                      key={header}
                      scope="col"
                      className="whitespace-nowrap px-3.5 py-2.5 font-mono text-xs font-semibold text-ink"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {TEMPLATE_SAMPLE_ROWS.map((row, rowIndex) => (
                  <tr
                    key={`template-row-${rowIndex}`}
                    className="transition-colors hover:bg-surface-canvas/60"
                  >
                    <td className="whitespace-nowrap px-3.5 py-2.5 text-xs font-medium tabular-nums text-ink-muted">
                      {rowIndex + 1}
                    </td>
                    {row.map((cell, cellIndex) => (
                      <td
                        key={`template-cell-${rowIndex}-${cellIndex}`}
                        className={`whitespace-nowrap px-3.5 py-2.5 text-xs ${
                          cellIndex === 0
                            ? "font-medium text-ink"
                            : "text-ink-muted"
                        }`}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-warning/30 bg-card-tint-amber px-4 py-3 text-xs leading-relaxed text-warning-ink">
        <AlertTriangle
          className="mt-0.5 h-4 w-4 shrink-0 text-warning"
          aria-hidden="true"
        />
        <p>
          <span className="font-semibold">Peringatan privasi:</span> Padam semua
          baris contoh rekaan ini sebelum mengisi data sebenar sekolah anda.
        </p>
      </div>
    </div>
  );
}

export default function DialogModal({
  open = false,
  onClose = null,
  title = "Panduan Lajur & Contoh Templat",
  description = "Pastikan fail CSV atau Excel anda mengandungi lajur mengikut struktur di bawah sebelum memulakan padanan.",
  onDownloadCsv = null,
  onDownloadXlsx = null,
  children = null,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || typeof dialog.showModal !== "function") {
      return;
    }

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
      return;
    }

    if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  function handleCloseRequest() {
    if (typeof onClose === "function") {
      onClose();
    }
  }

  function handleCancel(event) {
    if (typeof onClose === "function") {
      event.preventDefault();
      onClose();
    }
  }

  function handleNativeClose() {
    if (open && typeof onClose === "function") {
      onClose();
    }
  }

  function handleBackdropClick(event) {
    const dialog = dialogRef.current;
    if (!dialog || event.target !== dialog) {
      return;
    }

    const rect = dialog.getBoundingClientRect();
    const isInside =
      event.clientX >= rect.left &&
      event.clientX <= rect.right &&
      event.clientY >= rect.top &&
      event.clientY <= rect.bottom;

    if (!isInside) {
      handleCloseRequest();
    }
  }

  const hasDownloadCsv = typeof onDownloadCsv === "function";
  const hasDownloadXlsx = typeof onDownloadXlsx === "function";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={handleCancel}
      onClose={handleNativeClose}
      onClick={handleBackdropClick}
      className="app-dialog"
    >
      {open ? (
        <div className="flex max-h-[calc(100dvh-2rem)] flex-col overflow-hidden">
          <div className="flex items-start justify-between gap-4 border-b border-border-subtle bg-surface-structural px-5 py-4 sm:px-6">
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-accent-primary/25 bg-card-tint-indigo text-accent-primary">
                <FileSpreadsheet className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2
                  id={titleId}
                  className="font-display text-base font-semibold tracking-tight text-ink sm:text-lg"
                >
                  {title}
                </h2>
                {description ? (
                  <p
                    id={descriptionId}
                    className="mt-1 text-xs leading-relaxed text-ink-muted sm:text-sm"
                  >
                    {description}
                  </p>
                ) : null}
              </div>
            </div>
            <button
              type="button"
              onClick={handleCloseRequest}
              aria-label="Tutup dialog"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border-subtle bg-surface-elevated text-ink-muted transition hover:border-border-strong hover:text-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
            {children ? children : <TemplateGuideContent />}
          </div>

          <div className="flex flex-col-reverse gap-2.5 border-t border-border-subtle bg-surface-structural px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex flex-wrap items-center gap-2">
              {hasDownloadCsv ? (
                <button
                  type="button"
                  onClick={onDownloadCsv}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-border-strong bg-surface-elevated px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-accent-primary/40 hover:bg-card-tint-indigo sm:text-sm"
                >
                  <FileText
                    className="h-4 w-4 text-accent-primary"
                    aria-hidden="true"
                  />
                  Templat CSV
                </button>
              ) : null}
              {hasDownloadXlsx ? (
                <button
                  type="button"
                  onClick={onDownloadXlsx}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-hero-end px-3.5 py-2 text-xs font-semibold text-ink-on-accent transition hover:opacity-90 sm:text-sm"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Templat Excel (.xlsx)
                </button>
              ) : null}
            </div>
            <button
              type="button"
              onClick={handleCloseRequest}
              className="inline-flex items-center justify-center rounded-xl bg-hero-mid px-4 py-2 text-xs font-semibold text-ink-on-accent transition hover:bg-hero-start sm:text-sm"
            >
              Tutup
            </button>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
