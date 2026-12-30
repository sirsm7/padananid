import { useEffect, useId, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Info,
  Loader2,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { TEMPLATE_HEADERS } from "../lib/spreadsheet.js";

const ACCEPTED_FILE_TYPES =
  ".csv,.xlsx,.xls,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

function formatFileSize(bytes) {
  const numeric = Number(bytes);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return "";
  }
  if (numeric < 1024) {
    return `${Math.round(numeric)} B`;
  }
  if (numeric < 1048576) {
    return `${(numeric / 1024).toFixed(1)} KB`;
  }
  return `${(numeric / 1048576).toFixed(2)} MB`;
}

export default function UploadPanel({
  fileInfo = null,
  parsing = false,
  disabled = false,
  errorMessage = "",
  onFileSelect = null,
  onClearFile = null,
  onDownloadCsv = null,
  onDownloadXlsx = null,
  onOpenGuide = null,
  id = "moeis-file-input",
}) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);
  const dragDepthRef = useRef(0);

  const headingId = useId();
  const hintId = useId();

  const isInteractive = !disabled && !parsing;
  const hasFile = Boolean(fileInfo && fileInfo.fileName);
  const safeRowCount = Number.isFinite(Number(fileInfo?.rowCount))
    ? Math.max(0, Math.trunc(Number(fileInfo.rowCount)))
    : 0;
  const estimatedDataRows =
    safeRowCount > 0 ? Math.max(0, safeRowCount - 1) : 0;
  const formattedSize = formatFileSize(fileInfo?.size);
  const fileTypeLabel =
    fileInfo?.fileType === "excel"
      ? "EXCEL"
      : fileInfo?.fileType === "csv"
        ? "CSV"
        : "";
  const cleanError =
    typeof errorMessage === "string" ? errorMessage.trim() : "";

  const hasDownloadCsv = typeof onDownloadCsv === "function";
  const hasDownloadXlsx = typeof onDownloadXlsx === "function";
  const hasGuide = typeof onOpenGuide === "function";

  useEffect(() => {
    if (!isInteractive) {
      dragDepthRef.current = 0;
      setIsDragging(false);
    }
  }, [isInteractive]);

  function resetNativeInput() {
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function handleBrowseClick() {
    if (!isInteractive) {
      return;
    }
    resetNativeInput();
    fileInputRef.current?.click();
  }

  function handleInputChange(event) {
    const file = event.target.files?.[0] || null;
    event.target.value = "";
    if (!file || !isInteractive) {
      return;
    }
    if (typeof onFileSelect === "function") {
      onFileSelect(file);
    }
  }

  function handleClear() {
    resetNativeInput();
    if (typeof onClearFile === "function") {
      onClearFile();
    }
  }

  function handleDragEnter(event) {
    event.preventDefault();
    event.stopPropagation();
    if (!isInteractive) {
      return;
    }
    dragDepthRef.current += 1;
    setIsDragging(true);
  }

  function handleDragOver(event) {
    event.preventDefault();
    event.stopPropagation();
    if (!isInteractive) {
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = "none";
      }
      return;
    }
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = "copy";
    }
    if (!isDragging) {
      setIsDragging(true);
    }
  }

  function handleDragLeave(event) {
    event.preventDefault();
    event.stopPropagation();
    if (!isInteractive) {
      return;
    }
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragging(false);
    }
  }

  function handleDrop(event) {
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragging(false);
    if (!isInteractive) {
      return;
    }
    const file = event.dataTransfer?.files?.[0] || null;
    resetNativeInput();
    if (file && typeof onFileSelect === "function") {
      onFileSelect(file);
    }
  }

  const dropZoneClass = isDragging
    ? "border-accent-primary bg-card-tint-indigo ring-2 ring-accent-primary/25"
    : !isInteractive
      ? "border-border-subtle bg-surface-structural opacity-80"
      : "border-border-strong bg-surface-canvas hover:border-accent-primary/60 hover:bg-card-tint-indigo";

  return (
    <section aria-labelledby={headingId} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          id={headingId}
          htmlFor={id}
          className="font-display text-sm font-semibold text-ink"
        >
          Muat Naik Fail MOEIS
        </label>
        <span className="inline-flex items-center rounded-full border border-border-subtle bg-surface-structural px-2.5 py-0.5 font-mono text-xs font-medium text-ink-muted">
          .CSV · .XLSX · .XLS
        </span>
      </div>

      <input
        ref={fileInputRef}
        id={id}
        type="file"
        accept={ACCEPTED_FILE_TYPES}
        disabled={!isInteractive}
        aria-describedby={hintId}
        onChange={handleInputChange}
        className="sr-only"
      />

      <div
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`rounded-2xl border-2 border-dashed p-5 text-center transition-colors ${dropZoneClass}`}
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-accent-primary/25 bg-surface-elevated text-accent-primary shadow-card-primary">
          {parsing ? (
            <Loader2
              className="h-6 w-6 motion-safe:animate-spin"
              aria-hidden="true"
            />
          ) : (
            <UploadCloud className="h-6 w-6" aria-hidden="true" />
          )}
        </div>

        <p className="mt-3 font-display text-sm font-semibold text-ink">
          {parsing
            ? "Sedang membaca dan menyemak fail..."
            : isDragging
              ? "Lepaskan fail anda di sini"
              : hasFile
                ? "Seret fail baharu untuk menggantikan fail semasa"
                : "Seret dan lepas fail di sini"}
        </p>

        <p id={hintId} className="mt-1 text-xs leading-relaxed text-ink-muted">
          Fail diproses secara lokal dalam pelayar sebelum semakan ID DELIMa
          dijalankan.
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            disabled={!isInteractive}
            onClick={handleBrowseClick}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-hero-mid px-4 py-2 text-xs font-semibold text-ink-on-accent transition hover:bg-hero-start disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
          >
            <FolderOpen className="h-4 w-4" aria-hidden="true" />
            {hasFile ? "Tukar Fail" : "Pilih Fail"}
          </button>
        </div>
      </div>

      {hasFile ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-2xl border border-success/30 bg-card-tint-emerald p-3.5 motion-safe:animate-fade-in"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-2.5">
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0 text-success"
                aria-hidden="true"
              />
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p
                    title={fileInfo.fileName}
                    className="max-w-full truncate text-sm font-semibold text-ink"
                  >
                    {fileInfo.fileName}
                  </p>
                  {fileTypeLabel ? (
                    <span className="inline-flex items-center rounded-full border border-success/30 bg-surface-elevated px-2 py-0.5 font-mono text-xs font-semibold text-success-ink">
                      {fileTypeLabel}
                    </span>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-success-ink">
                  <span className="font-medium tabular-nums">
                    {safeRowCount.toLocaleString("ms-MY")} jumlah baris
                  </span>
                  <span className="tabular-nums">
                    {estimatedDataRows.toLocaleString("ms-MY")} anggaran rekod
                  </span>
                  {fileInfo.sheetName ? (
                    <span className="font-mono">
                      Helaian: {fileInfo.sheetName}
                    </span>
                  ) : null}
                  {formattedSize ? (
                    <span className="font-mono tabular-nums">
                      {formattedSize}
                    </span>
                  ) : null}
                </div>
              </div>
            </div>

            {typeof onClearFile === "function" ? (
              <button
                type="button"
                disabled={!isInteractive}
                onClick={handleClear}
                aria-label="Buang fail yang dipilih"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-success/25 bg-surface-elevated text-success-ink transition hover:border-critical/40 hover:bg-card-tint-rose hover:text-critical-ink disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {cleanError ? (
        <div
          role="alert"
          aria-live="assertive"
          className="flex items-start gap-2.5 rounded-xl border border-critical/30 bg-card-tint-rose px-3.5 py-3 text-xs leading-relaxed text-critical-ink motion-safe:animate-fade-in"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-critical"
            aria-hidden="true"
          />
          <p className="min-w-0 flex-1 break-words">{cleanError}</p>
        </div>
      ) : null}

      <div className="space-y-3 rounded-2xl border border-border-subtle bg-surface-structural p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileSpreadsheet
              className="h-4 w-4 shrink-0 text-accent-secondary"
              aria-hidden="true"
            />
            <h3 className="font-display text-xs font-semibold uppercase tracking-wide text-ink">
              Templat & Struktur Lajur
            </h3>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {TEMPLATE_HEADERS.map((header, index) => (
            <span
              key={header}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-mono text-xs font-medium ${
                index === 0
                  ? "border-accent-primary/30 bg-card-tint-indigo text-accent-primary"
                  : "border-border-subtle bg-surface-elevated text-ink-muted"
              }`}
            >
              <span>{header}</span>
              {index === 0 ? (
                <span className="font-sans text-xs font-semibold">(Wajib)</span>
              ) : null}
            </span>
          ))}
        </div>

        {hasDownloadCsv || hasDownloadXlsx ? (
          <div className="flex flex-wrap gap-2">
            {hasDownloadCsv ? (
              <button
                type="button"
                onClick={onDownloadCsv}
                className="inline-flex min-w-[9.5rem] flex-1 items-center justify-center gap-1.5 rounded-xl border border-border-strong bg-surface-elevated px-3 py-2 text-xs font-semibold text-ink transition hover:border-accent-primary/40 hover:bg-card-tint-indigo"
              >
                <FileText
                  className="h-3.5 w-3.5 shrink-0 text-accent-primary"
                  aria-hidden="true"
                />
                Templat CSV
              </button>
            ) : null}
            {hasDownloadXlsx ? (
              <button
                type="button"
                onClick={onDownloadXlsx}
                className="inline-flex min-w-[9.5rem] flex-1 items-center justify-center gap-1.5 rounded-xl bg-hero-end px-3 py-2 text-xs font-semibold text-ink-on-accent transition hover:opacity-90"
              >
                <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Templat Excel (.xlsx)
              </button>
            ) : null}
          </div>
        ) : null}

        {hasGuide ? (
          <button
            type="button"
            onClick={onOpenGuide}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-primary transition hover:underline"
          >
            <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Lihat panduan lajur & contoh templat
          </button>
        ) : null}
      </div>
    </section>
  );
}
