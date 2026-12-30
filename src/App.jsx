import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  Loader2,
  Moon,
  Play,
  RefreshCw,
  ShieldCheck,
  Sun,
  UserCheck,
  UserX,
  Users,
  WifiOff,
} from "lucide-react";
import { loadAppConfig } from "./lib/config.js";
import {
  executePhase1,
  executePhase2,
  sortMatchResults,
} from "./lib/matcher.js";
import {
  downloadTemplateCsv,
  downloadTemplateXlsx,
  exportMatchResultsCsv,
  parseSpreadsheetFile,
} from "./lib/spreadsheet.js";
import {
  checkSupabaseConnection,
  fetchDelimaDataByOU,
  fetchFallbackData,
  fetchSchoolsList,
} from "./lib/supabase.js";
import ConsoleLog from "./components/ConsoleLog.jsx";
import DialogModal from "./components/DialogModal.jsx";
import ResultsTable from "./components/ResultsTable.jsx";
import SchoolCombobox from "./components/SchoolCombobox.jsx";
import Skeleton from "./components/Skeleton.jsx";
import { useToast } from "./components/ToastProvider.jsx";
import UploadPanel from "./components/UploadPanel.jsx";

const THEME_STORAGE_KEY = "padananid-theme";
const MAX_LOG_ENTRIES = 200;
const VISIBILITY_RECHECK_COOLDOWN_MS = 30000;

function formatLogTimestamp() {
  return new Date().toLocaleTimeString("ms-MY", { hour12: false });
}

function getInitialDarkMode() {
  if (typeof document === "undefined") {
    return false;
  }
  return document.documentElement.classList.contains("dark");
}

function getInitialOnlineState() {
  if (typeof navigator === "undefined") {
    return true;
  }
  return navigator.onLine;
}

function toSafeCount(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return 0;
  }
  return Math.max(0, Math.trunc(numeric));
}

function computeKpiSummary(stats) {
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

function extractErrorMessage(error, fallback) {
  if (error && typeof error.message === "string" && error.message.trim()) {
    return error.message.trim();
  }
  return fallback;
}

export default function App() {
  const { showToast } = useToast();

  const [isDark, setIsDark] = useState(getInitialDarkMode);
  const [isOnline, setIsOnline] = useState(getInitialOnlineState);
  const [dbStatus, setDbStatus] = useState("checking");
  const [activeSchema, setActiveSchema] = useState("");
  const [schools, setSchools] = useState([]);
  const [isLoadingSchools, setIsLoadingSchools] = useState(false);
  const [selectedSchool, setSelectedSchool] = useState(null);

  const [fileInfo, setFileInfo] = useState(null);
  const [uploadedRows, setUploadedRows] = useState(null);
  const [isParsingFile, setIsParsingFile] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState({
    value: 0,
    label: "Sedia untuk memulakan sesi padanan.",
    tone: "idle",
  });
  const [matchResults, setMatchResults] = useState([]);
  const [matchStats, setMatchStats] = useState(null);
  const [lastSchoolCode, setLastSchoolCode] = useState("");

  const [logs, setLogs] = useState([]);
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  const schoolInputRef = useRef(null);
  const logCounterRef = useRef(0);
  const isMountedRef = useRef(true);
  const isInitializingRef = useRef(false);
  const isProcessingRef = useRef(false);
  const dbStatusRef = useRef("checking");
  const schoolsCountRef = useRef(0);
  const lastVisibilityCheckRef = useRef(0);
  const didBootRef = useRef(false);

  const progressLabelId = useId();
  const controlHeadingId = useId();
  const kpiHeadingId = useId();

  useEffect(() => {
    dbStatusRef.current = dbStatus;
  }, [dbStatus]);

  useEffect(() => {
    schoolsCountRef.current = schools.length;
  }, [schools.length]);

  const appendLog = useCallback((message, type = "info") => {
    const cleanText = String(message || "").trim();
    if (!cleanText || !isMountedRef.current) {
      return;
    }

    logCounterRef.current += 1;
    const entry = {
      id: `log-${logCounterRef.current}`,
      timestamp: formatLogTimestamp(),
      message: cleanText,
      type,
    };

    setLogs((prev) => {
      const next = [...prev, entry];
      if (next.length <= MAX_LOG_ENTRIES) {
        return next;
      }
      return next.slice(next.length - MAX_LOG_ENTRIES);
    });
  }, []);

  const updateProgress = useCallback((value, label, tone = "active") => {
    if (!isMountedRef.current) {
      return;
    }
    const clamped = Math.min(100, Math.max(0, Math.round(Number(value) || 0)));
    setProgress({
      value: clamped,
      label: label || "",
      tone,
    });
  }, []);

  const initializeSystem = useCallback(
    async ({ announceStart = true } = {}) => {
      if (isInitializingRef.current) {
        return;
      }

      isInitializingRef.current = true;
      setDbStatus("checking");

      if (announceStart) {
        appendLog("Sistem memulakan proses inisialisasi...", "info");
      }

      try {
        const env = await loadAppConfig();
        if (!isMountedRef.current) {
          return;
        }
        setActiveSchema(env.SUPABASE_SCHEMA);
        if (announceStart) {
          appendLog(
            `Konfigurasi persekitaran dimuatkan (Skema: ${env.SUPABASE_SCHEMA}).`,
            "info",
          );
        }
      } catch (configErr) {
        if (!isMountedRef.current) {
          return;
        }
        const message = extractErrorMessage(
          configErr,
          "Gagal memuatkan konfigurasi persekitaran.",
        );
        setDbStatus("disconnected");
        appendLog(`Ralat Konfigurasi: ${message}`, "error");
        isInitializingRef.current = false;
        return;
      }

      const connection = await checkSupabaseConnection();
      if (!isMountedRef.current) {
        isInitializingRef.current = false;
        return;
      }

      if (!connection.connected) {
        setDbStatus("disconnected");
        if (connection.error) {
          appendLog(`Ralat Sambungan Supabase: ${connection.error}`, "error");
        }
        appendLog(
          "Gagal menyambung ke pangkalan data Supabase. Sila semak konfigurasi.",
          "error",
        );
        isInitializingRef.current = false;
        return;
      }

      setDbStatus("connected");
      appendLog("Pangkalan data Supabase berjaya disambungkan.", "success");

      if (schoolsCountRef.current === 0) {
        setIsLoadingSchools(true);
        appendLog("Memuat turun senarai sekolah...", "info");
        try {
          const schoolRows = await fetchSchoolsList();
          if (!isMountedRef.current) {
            return;
          }
          setSchools(schoolRows);
          appendLog(
            `${schoolRows.length} sekolah sedia untuk dipilih.`,
            "success",
          );
        } catch (err) {
          if (!isMountedRef.current) {
            return;
          }
          const message = extractErrorMessage(
            err,
            "Gagal memuat turun senarai sekolah.",
          );
          appendLog(`Gagal memuat turun senarai sekolah: ${message}`, "error");
          showToast(`Gagal memuat turun senarai sekolah: ${message}`, "error");
        } finally {
          if (isMountedRef.current) {
            setIsLoadingSchools(false);
          }
        }
      }

      isInitializingRef.current = false;
    },
    [appendLog, showToast],
  );

  useEffect(() => {
    isMountedRef.current = true;
    if (!didBootRef.current) {
      didBootRef.current = true;
      initializeSystem({ announceStart: true });
    }
    return () => {
      isMountedRef.current = false;
    };
  }, [initializeSystem]);

  useEffect(() => {
    function handleOnline() {
      setIsOnline(true);
      appendLog("Sambungan internet dipulihkan.", "info");
      if (
        dbStatusRef.current !== "connected" ||
        schoolsCountRef.current === 0
      ) {
        initializeSystem({ announceStart: false });
      }
    }

    function handleOffline() {
      setIsOnline(false);
      appendLog(
        "Sambungan internet terputus. Operasi pangkalan data dijeda sementara.",
        "warning",
      );
    }

    async function handleVisibilityChange() {
      if (document.visibilityState !== "visible") {
        return;
      }
      if (
        !navigator.onLine ||
        isInitializingRef.current ||
        isProcessingRef.current
      ) {
        return;
      }
      if (dbStatusRef.current === "connected" && schoolsCountRef.current > 0) {
        return;
      }
      const now = Date.now();
      if (
        now - lastVisibilityCheckRef.current <
        VISIBILITY_RECHECK_COOLDOWN_MS
      ) {
        return;
      }
      lastVisibilityCheckRef.current = now;
      const result = await checkSupabaseConnection();
      if (!isMountedRef.current) {
        return;
      }
      if (result.connected) {
        initializeSystem({ announceStart: false });
      }
    }

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [appendLog, initializeSystem]);

  const handleToggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const nextDark = !prev;
      document.documentElement.classList.toggle("dark", nextDark);
      try {
        window.localStorage.setItem(
          THEME_STORAGE_KEY,
          nextDark ? "dark" : "light",
        );
      } catch {
        appendLog(
          "Keutamaan tema tidak dapat disimpan dalam storan pelayar.",
          "warning",
        );
      }
      return nextDark;
    });
  }, [appendLog]);

  const handleClearLogs = useCallback(() => {
    logCounterRef.current += 1;
    setLogs([
      {
        id: `log-${logCounterRef.current}`,
        timestamp: formatLogTimestamp(),
        message: "Konsol dibersihkan.",
        type: "info",
      },
    ]);
  }, []);

  const handleFileSelect = useCallback(
    async (file) => {
      if (!file || isProcessingRef.current) {
        return;
      }

      setUploadError("");
      setIsParsingFile(true);

      try {
        const parsed = await parseSpreadsheetFile(file);
        if (!isMountedRef.current) {
          return;
        }
        setUploadedRows(parsed.rows);
        setFileInfo({
          fileName: file.name,
          rowCount: parsed.rows.length,
          fileType: parsed.fileType,
          sheetName: parsed.sheetName,
          size: file.size,
        });
        setMatchResults([]);
        setMatchStats(null);
        setLastSchoolCode("");
        updateProgress(0, "Fail dimuat naik dan sedia diproses.", "idle");

        const formatLabel = parsed.fileType === "csv" ? "CSV" : "Excel";
        appendLog(
          `Fail ${formatLabel} "${file.name}" sedia diproses (${parsed.rows.length} baris).`,
          "info",
        );
      } catch (err) {
        if (!isMountedRef.current) {
          return;
        }
        const message = extractErrorMessage(err, "Gagal membaca fail.");
        setUploadedRows(null);
        setFileInfo(null);
        setUploadError(message);
        appendLog(message, "error");
        showToast(message, "error", 5500);
      } finally {
        if (isMountedRef.current) {
          setIsParsingFile(false);
        }
      }
    },
    [appendLog, showToast, updateProgress],
  );

  const handleClearFile = useCallback(() => {
    setUploadedRows(null);
    setFileInfo(null);
    setUploadError("");
    setMatchResults([]);
    setMatchStats(null);
    setLastSchoolCode("");
    updateProgress(0, "Sedia untuk memulakan sesi padanan.", "idle");
    appendLog("Pilihan fail dikosongkan.", "info");
  }, [appendLog, updateProgress]);

  const handleDownloadTemplateCsv = useCallback(() => {
    try {
      const fileName = downloadTemplateCsv();
      appendLog(`Templat CSV "${fileName}" berjaya dimuat turun.`, "success");
      showToast(`Templat "${fileName}" dimuat turun.`, "success");
    } catch (err) {
      const message = extractErrorMessage(
        err,
        "Gagal menjana templat CSV contoh.",
      );
      appendLog(message, "error");
      showToast(message, "error");
    }
  }, [appendLog, showToast]);

  const handleDownloadTemplateXlsx = useCallback(() => {
    try {
      const fileName = downloadTemplateXlsx();
      appendLog(`Templat Excel "${fileName}" berjaya dimuat turun.`, "success");
      showToast(`Templat "${fileName}" dimuat turun.`, "success");
    } catch (err) {
      const message = extractErrorMessage(
        err,
        "Gagal menjana templat Excel contoh.",
      );
      appendLog(message, "error");
      showToast(message, "error");
    }
  }, [appendLog, showToast]);

  const handleProcess = useCallback(async () => {
    if (isProcessingRef.current || isParsingFile) {
      return;
    }

    if (!fileInfo || !uploadedRows) {
      const warning = "Tiada fail sah dipilih untuk diproses.";
      appendLog(warning, "warning");
      showToast(warning, "warning");
      return;
    }

    const selectedOU = String(selectedSchool?.kod_ou || "").trim();
    const selectedSchoolCode = String(selectedSchool?.kod_sekolah || "")
      .trim()
      .toUpperCase();

    if (!selectedOU || !selectedSchoolCode) {
      const warning =
        "Sila cari dan pilih sekolah dari senarai Dropdown sebelum memulakan padanan.";
      appendLog(warning, "warning");
      showToast(warning, "warning");
      schoolInputRef.current?.focus();
      return;
    }

    if (!isOnline) {
      const warning =
        "Sambungan internet terputus. Sila sambung semula rangkaian sebelum memulakan padanan.";
      appendLog(warning, "warning");
      showToast(warning, "warning");
      return;
    }

    isProcessingRef.current = true;
    setIsProcessing(true);
    setMatchResults([]);
    setMatchStats(null);
    setLastSchoolCode(selectedSchoolCode);

    let hasPartialFallbackWarning = false;

    try {
      appendLog("Memulakan sesi padanan berperingkat...", "info");
      updateProgress(20, "Menarik data sekolah dari Supabase...", "active");

      const primaryData = await fetchDelimaDataByOU(selectedSchoolCode);
      if (!isMountedRef.current) {
        return;
      }

      if (dbStatusRef.current !== "connected") {
        setDbStatus("connected");
      }

      appendLog(
        `Berjaya menarik ${primaryData.length} rekod rujukan khusus untuk sekolah ini.`,
        "success",
      );

      updateProgress(40, "Melaksanakan Padanan Peringkat 1...", "active");
      const phase1Data = executePhase1(uploadedRows, primaryData);
      appendLog(
        `Fasa 1 Selesai. ${phase1Data.stats.successPhase1} padanan tepat, ${phase1Data.stats.duplicatePhase1 || 0} duplikasi. ${phase1Data.stats.failedPhase1} rekod akan dicari di peringkat global.`,
        "info",
      );

      let finalData = {
        results: phase1Data.matchedResults,
        stats: phase1Data.stats,
      };

      if (phase1Data.unmatchedRows.length > 0) {
        let fallbackRows = [];

        if (phase1Data.unmatchedNames.length > 0) {
          updateProgress(
            60,
            "Melaksanakan carian spesifik (Wildcard) untuk rekod yang gagal...",
            "active",
          );
          appendLog(
            `Menghantar ${phase1Data.unmatchedNames.length} nama untuk Fallback (Mengecualikan sekolah ${selectedSchoolCode})...`,
            "info",
          );

          const fallbackResult = await fetchFallbackData(
            phase1Data.unmatchedNames,
            selectedSchoolCode,
          );
          if (!isMountedRef.current) {
            return;
          }

          fallbackRows = fallbackResult.rows;

          if (fallbackResult.failedChunks > 0) {
            hasPartialFallbackWarning = true;
            const partialMessage = `Carian global separa gagal (${fallbackResult.failedChunks}/${fallbackResult.totalChunks} kumpulan). ${fallbackRows.length} rekod berjaya diperoleh daripada kumpulan lain.`;
            appendLog(partialMessage, "warning");
            showToast(partialMessage, "warning", 7000);
          } else {
            appendLog(
              `Berjaya menjumpai ${fallbackRows.length} kemungkinan padanan dari carian global.`,
              "success",
            );
          }
        } else {
          appendLog(
            `${phase1Data.unmatchedRows.length} rekod tiada nama normalisasi sah untuk carian global; dilabel terus sebagai TIADA DATA.`,
            "warning",
          );
        }

        updateProgress(80, "Melaksanakan Padanan Peringkat 2...", "active");
        finalData = executePhase2(
          phase1Data.unmatchedRows,
          fallbackRows,
          phase1Data.matchedResults,
          phase1Data.stats,
        );
      }

      const sortedResults = sortMatchResults(finalData.results);

      updateProgress(90, "Mengemas kini antaramuka...", "active");
      setMatchResults(sortedResults);
      setMatchStats(finalData.stats);

      if (hasPartialFallbackWarning) {
        updateProgress(
          100,
          "Proses selesai dengan amaran separa carian global.",
          "warning",
        );
        appendLog(
          `Padanan Selesai (Separa)! Berjaya: ${finalData.stats.success} | Gagal/Duplikasi: ${finalData.stats.failed}`,
          "warning",
        );
      } else {
        updateProgress(100, "Proses selesai sepenuhnya", "success");
        appendLog(
          `Padanan Selesai! Berjaya: ${finalData.stats.success} | Gagal/Duplikasi: ${finalData.stats.failed}`,
          "success",
        );
        showToast(
          `Padanan selesai: ${finalData.stats.success} berjaya, ${finalData.stats.failed} gagal atau duplikasi.`,
          "success",
          5000,
        );
      }
    } catch (error) {
      if (!isMountedRef.current) {
        return;
      }
      const message = extractErrorMessage(
        error,
        "Ralat tidak dijangka berlaku semasa padanan.",
      );
      appendLog(`[RALAT KRITIKAL] Operasi dihentikan: ${message}`, "error");
      updateProgress(0, "Ralat Berlaku", "error");
      showToast(`Operasi dihentikan: ${message}`, "error", 6500);
    } finally {
      isProcessingRef.current = false;
      if (isMountedRef.current) {
        setIsProcessing(false);
      }
    }
  }, [
    appendLog,
    fileInfo,
    isOnline,
    isParsingFile,
    selectedSchool,
    showToast,
    updateProgress,
    uploadedRows,
  ]);

  const handleDownloadResults = useCallback(() => {
    if (!matchResults || matchResults.length === 0) {
      return;
    }

    appendLog("Menjana fail CSV hasil padanan...", "info");
    try {
      const schoolCode = lastSchoolCode || selectedSchool?.kod_sekolah || "";
      const fileName = exportMatchResultsCsv(matchResults, schoolCode);
      appendLog(`Fail "${fileName}" berjaya dimuat turun.`, "success");
      showToast(`Fail "${fileName}" berjaya dimuat turun.`, "success");
    } catch (err) {
      const message = extractErrorMessage(
        err,
        "Gagal menjana fail CSV hasil padanan.",
      );
      appendLog(message, "error");
      showToast(message, "error");
    }
  }, [appendLog, lastSchoolCode, matchResults, selectedSchool, showToast]);

  const kpiSummary = useMemo(() => computeKpiSummary(matchStats), [matchStats]);

  const kpiCards = [
    {
      key: "total",
      label: "Jumlah Semakan",
      value: kpiSummary ? kpiSummary.total.toLocaleString("ms-MY") : "—",
      detail: kpiSummary
        ? `${kpiSummary.success.toLocaleString("ms-MY")} berjaya · ${kpiSummary.failed.toLocaleString("ms-MY")} gagal`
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
      value: kpiSummary ? kpiSummary.success.toLocaleString("ms-MY") : "—",
      detail: kpiSummary
        ? `${kpiSummary.successPhase1.toLocaleString("ms-MY")} sekolah · ${kpiSummary.successPhase2.toLocaleString("ms-MY")} global (${kpiSummary.successRate})`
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
      value: kpiSummary
        ? kpiSummary.totalDuplicates.toLocaleString("ms-MY")
        : "—",
      detail: kpiSummary
        ? `${kpiSummary.duplicatePhase1.toLocaleString("ms-MY")} Fasa 1 · ${kpiSummary.duplicatePhase2.toLocaleString("ms-MY")} Fasa 2`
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
      value: kpiSummary ? kpiSummary.notFound.toLocaleString("ms-MY") : "—",
      detail: kpiSummary
        ? "Tiada di OU JPN Melaka"
        : "Jumlah tiada rekod dijumpai",
      icon: UserX,
      cardClass: "border-critical/25 bg-card-tint-rose",
      iconBoxClass: "border-critical/25 bg-surface-elevated text-critical",
      valueClass: "text-critical-ink",
      detailClass: "text-critical-ink/90",
    },
  ];

  const dbBadgeMeta = !isOnline
    ? {
        label: "Rangkaian: Luar Talian",
        className: "border-amber-200/40 bg-amber-950/55 text-amber-100",
        dotClass: "bg-amber-300",
        icon: WifiOff,
      }
    : dbStatus === "connected"
      ? {
          label: "Supabase: Bersambung (Aktif)",
          className: "border-emerald-200/40 bg-emerald-950/55 text-emerald-100",
          dotClass: "bg-emerald-300",
          icon: CheckCircle2,
        }
      : dbStatus === "checking"
        ? {
            label: "Supabase: Menyemak...",
            className: "border-sky-200/40 bg-sky-950/50 text-sky-100",
            dotClass: "bg-sky-300 motion-safe:animate-pulse-soft",
            icon: Loader2,
          }
        : {
            label: "Supabase: Terputus Hubungan",
            className: "border-rose-200/45 bg-rose-950/60 text-rose-100",
            dotClass: "bg-rose-300",
            icon: WifiOff,
          };

  const DbBadgeIcon = dbBadgeMeta.icon;
  const canRetryDb = isOnline && dbStatus === "disconnected" && !isProcessing;

  const progressCardClass =
    progress.tone === "success"
      ? "border-success/30 bg-card-tint-emerald"
      : progress.tone === "warning"
        ? "border-warning/30 bg-card-tint-amber"
        : progress.tone === "error"
          ? "border-critical/30 bg-card-tint-rose"
          : progress.tone === "active"
            ? "border-accent-primary/30 bg-card-tint-indigo"
            : "border-border-subtle bg-surface-elevated";

  const stepItems = [
    {
      label: "Pilih Sekolah",
      done: Boolean(selectedSchool?.kod_ou && selectedSchool?.kod_sekolah),
    },
    {
      label: "Muat Naik Fail",
      done: Boolean(fileInfo && uploadedRows),
    },
    {
      label: "Padanan 2-Fasa",
      done: matchStats !== null && !isProcessing,
    },
    {
      label: "Eksport CSV",
      done: matchResults.length > 0 && !isProcessing,
    },
  ];

  const isProcessDisabled = !fileInfo || isProcessing || isParsingFile;
  const isDownloadDisabled = matchResults.length === 0 || isProcessing;

  return (
    <div className="min-h-dvh bg-surface-canvas text-ink">
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
        <header className="relative overflow-hidden rounded-3xl bg-linear-to-br from-hero-start via-hero-mid to-hero-end p-5 text-white shadow-card-accent sm:p-7 motion-safe:animate-fade-in">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide text-white">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Utiliti Awam · Sifar Log Masuk
                </span>
                {activeSchema ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 font-mono text-xs font-medium text-white/95">
                    <Database className="h-3.5 w-3.5" aria-hidden="true" />
                    Skema: {activeSchema}
                  </span>
                ) : null}
              </div>

              <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Sistem Padanan ID DELIMa Melaka
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-indigo-50/95">
                Padankan senarai nama MOEIS (.csv, .xlsx atau .xls) dengan rekod
                ID DELIMa sekolah serta carian global JPN Melaka secara pantas
                dan selamat terus dalam pelayar anda.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0 lg:justify-end">
              <div
                role="status"
                aria-live="polite"
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${dbBadgeMeta.className}`}
              >
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 shrink-0 rounded-full ${dbBadgeMeta.dotClass}`}
                />
                <DbBadgeIcon
                  className={`h-3.5 w-3.5 shrink-0 ${
                    dbStatus === "checking" && isOnline
                      ? "motion-safe:animate-spin"
                      : ""
                  }`}
                  aria-hidden="true"
                />
                <span className="whitespace-nowrap">{dbBadgeMeta.label}</span>
              </div>

              {canRetryDb ? (
                <button
                  type="button"
                  onClick={() => initializeSystem({ announceStart: false })}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/25"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Cuba Semula
                </button>
              ) : null}

              <button
                type="button"
                onClick={handleToggleTheme}
                aria-pressed={isDark}
                aria-label={
                  isDark ? "Tukar kepada mod cerah" : "Tukar kepada mod gelap"
                }
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/25"
              >
                {isDark ? (
                  <>
                    <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Mod Cerah</span>
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Mod Gelap</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </header>

        <main className="space-y-6">
          <div className="grid items-start gap-6 lg:grid-cols-12">
            <section
              aria-labelledby={controlHeadingId}
              className="space-y-6 rounded-3xl border border-border-subtle bg-surface-elevated p-5 shadow-card-primary sm:p-6 lg:col-span-5"
            >
              <div className="space-y-1">
                <h2
                  id={controlHeadingId}
                  className="font-display text-base font-semibold tracking-tight text-ink sm:text-lg"
                >
                  Panel Kawalan Padanan
                </h2>
                <p className="text-xs leading-relaxed text-ink-muted sm:text-sm">
                  Pilih sekolah sasaran dan muat naik fail MOEIS untuk memulakan
                  semakan dua fasa.
                </p>
              </div>

              <SchoolCombobox
                schools={schools}
                selectedSchool={selectedSchool}
                onSelectSchool={setSelectedSchool}
                disabled={isProcessing || schools.length === 0}
                loading={isLoadingSchools}
                inputRef={schoolInputRef}
              />

              <div className="border-t border-border-subtle pt-5">
                <UploadPanel
                  fileInfo={fileInfo}
                  parsing={isParsingFile}
                  disabled={isProcessing}
                  errorMessage={uploadError}
                  onFileSelect={handleFileSelect}
                  onClearFile={handleClearFile}
                  onDownloadCsv={handleDownloadTemplateCsv}
                  onDownloadXlsx={handleDownloadTemplateXlsx}
                  onOpenGuide={() => setIsGuideOpen(true)}
                />
              </div>

              <div className="flex flex-col gap-2.5 border-t border-border-subtle pt-5 sm:flex-row">
                <button
                  type="button"
                  disabled={isProcessDisabled}
                  onClick={handleProcess}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-hero-mid px-4 py-2.5 text-sm font-semibold text-ink-on-accent shadow-card-primary transition hover:bg-hero-start disabled:cursor-not-allowed disabled:opacity-55"
                >
                  {isProcessing ? (
                    <>
                      <Loader2
                        className="h-4 w-4 motion-safe:animate-spin"
                        aria-hidden="true"
                      />
                      Memproses Padanan...
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" aria-hidden="true" />
                      Mulakan Padanan
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={isDownloadDisabled}
                  onClick={handleDownloadResults}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-hero-end px-4 py-2.5 text-sm font-semibold text-ink-on-accent transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Muat Turun CSV
                </button>
              </div>
            </section>

            <div className="space-y-5 lg:col-span-7">
              <section aria-labelledby={kpiHeadingId} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2
                    id={kpiHeadingId}
                    className="font-display text-sm font-semibold uppercase tracking-wide text-ink-muted"
                  >
                    Ringkasan Status Langsung
                  </h2>
                  {lastSchoolCode && matchStats !== null ? (
                    <span className="inline-flex items-center rounded-full border border-border-subtle bg-surface-elevated px-2.5 py-0.5 font-mono text-xs font-medium text-ink-muted">
                      Kod Sesi: {lastSchoolCode}
                    </span>
                  ) : null}
                </div>

                {isProcessing ? (
                  <div className="space-y-3">
                    <Skeleton
                      variant="kpi-grid"
                      cards={2}
                      label="Sedang mengira statistik padanan..."
                    />
                    <Skeleton
                      variant="kpi-grid"
                      cards={2}
                      label="Sedang mengira duplikasi dan tiada data..."
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3 sm:gap-4">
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
                              <IconComponent
                                className="h-4 w-4"
                                aria-hidden="true"
                              />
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
                )}
              </section>

              <section
                aria-label="Kemajuan pemprosesan"
                className={`space-y-3.5 rounded-2xl border p-4 shadow-card-primary transition-colors sm:p-5 ${progressCardClass}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <p
                    id={progressLabelId}
                    role="status"
                    aria-live="polite"
                    className="min-w-0 text-sm font-semibold text-ink"
                  >
                    {progress.label}
                  </p>
                  <span className="shrink-0 font-display text-sm font-bold tabular-nums text-accent-primary">
                    {progress.value}%
                  </span>
                </div>

                <progress
                  className="app-progress"
                  max={100}
                  value={progress.value}
                  aria-labelledby={progressLabelId}
                />

                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  {stepItems.map((step, index) => (
                    <span
                      key={step.label}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                        step.done
                          ? "border-success/30 bg-surface-elevated text-success-ink"
                          : "border-border-subtle bg-surface-structural text-ink-muted"
                      }`}
                    >
                      <span className="font-mono text-xs tabular-nums">
                        {index + 1}.
                      </span>
                      <span>{step.label}</span>
                    </span>
                  ))}
                </div>
              </section>

              <ConsoleLog
                logs={logs}
                onClear={handleClearLogs}
                maxHeightClass="max-h-72 lg:max-h-80"
              />
            </div>
          </div>

          <ResultsTable
            results={matchResults}
            stats={matchStats}
            loading={isProcessing}
            onDownloadCsv={handleDownloadResults}
            showKpi={false}
          />
        </main>

        <footer className="flex flex-col items-center justify-between gap-2 border-t border-border-subtle pt-4 text-center text-xs text-ink-muted sm:flex-row sm:text-left">
          <p>
            Sistem Padanan ID DELIMa Melaka · Pemprosesan fail dilaksanakan
            dalam pelayar anda tanpa simpanan fail MOEIS di pelayan.
          </p>
          <p className="font-mono">Oceanic Indigo Slate · CSP Gred A+</p>
        </footer>
      </div>

      <DialogModal
        open={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
        onDownloadCsv={handleDownloadTemplateCsv}
        onDownloadXlsx={handleDownloadTemplateXlsx}
      />
    </div>
  );
}
