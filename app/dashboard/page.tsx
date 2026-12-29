"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useDropzone } from "react-dropzone";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  FileText,
  Upload,
  X,
  CheckCircle2,
  XCircle,
  Loader2,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  Quote,
  GripVertical,
  Eraser,
  Square,
  Layers,
} from "lucide-react";

type ExtractedDatapoint = {
  disclosure: string;
  datapoint_id: string;
  value: string | number;
  unit?: string;
  year?: number;
  page_number?: number;
  evidence?: string;
  confidence?: string;
  fileName?: string;
};

type ApiAnalysisResult = {
  result?: {
    triage?: {
      document_is_relevant?: boolean;
      relevant_disclosures?: string[];
    };
    extraction?: {
      datapoints?: ExtractedDatapoint[];
    };
  };
  reason?: string;
};

type AnalysisStep =
  | "Document omzetten naar markdown..."
  | "Bepalen of het document relevant is..."
  | "Uitlezen mogelijke datapunten..."
  | "Resultaten verwerken...";

type UploadedFile = {
  id: string;
  file: File;
  uploadStatus: "uploading" | "ready";
  uploadProgress: number;
  analysisStatus: "idle" | "analyzing" | "relevant" | "not_relevant" | "error";
  analyzedAt?: number;
  currentStep?: AnalysisStep | string;
  analysisReason?: string;
  relevantDisclosures: string[];
  datapoints: ExtractedDatapoint[];
  expanded: boolean;
  isNew?: boolean;
};

const PREMIUM_EASE = [0.22, 1, 0.36, 1] as const;
const SYNC_SECONDS = 30;
const SYNC_BANNER_DISMISS_MS = 8000;

const VSME_STANDARD_BLOCKS: {
  code: string;
  label: string;
  module: "B" | "C";
}[] = [
  { code: "B1", label: "Basis voor opstelling", module: "B" },
  {
    code: "B2",
    label: "Praktijken, beleid en toekomstige initiatieven",
    module: "B",
  },
  { code: "B3", label: "Energie en broeikasgassen", module: "B" },
  { code: "B4", label: "Verontreiniging", module: "B" },
  { code: "B5", label: "Biodiversiteit", module: "B" },
  { code: "B6", label: "Water", module: "B" },
  { code: "B7", label: "Circulaire economie en afval", module: "B" },
  { code: "B8", label: "Eigen personeel", module: "B" },
  { code: "B9", label: "Gezondheid en veiligheid", module: "B" },
  {
    code: "B10",
    label: "Beloning en collectieve onderhandelingen",
    module: "B",
  },
  { code: "B11", label: "Mensenrechten en anticorruptie", module: "B" },
  { code: "C1", label: "Strategie en bedrijfsmodel", module: "C" },
  { code: "C2", label: "Beschrijving praktijken en beleid", module: "C" },
  { code: "C3", label: "Broeikasgasreductiedoelstellingen", module: "C" },
  { code: "C4", label: "Klimaatrisico's", module: "C" },
  { code: "C5", label: "Aanvullend eigen personeel", module: "C" },
  { code: "C6", label: "Mensenrechtenbeleid en -incidenten", module: "C" },
  { code: "C7", label: "Inkomsten uit controversiële sectoren", module: "C" },
  { code: "C8", label: "Bestuur en toezicht", module: "C" },
  { code: "C9", label: "Genderdiversiteit in bestuur", module: "C" },
];

function formatDatapointLabel(id: string): string {
  return id
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatConfidence(confidence?: string): {
  label: string;
  className: string;
} {
  switch ((confidence ?? "").toLowerCase()) {
    case "high":
      return {
        label: "Hoog",
        className: "bg-emerald-100/80 text-emerald-800",
      };
    case "medium":
      return {
        label: "Gemiddeld",
        className: "bg-amber-100/80 text-amber-800",
      };
    case "low":
      return {
        label: "Laag",
        className: "bg-zinc-100 text-zinc-700",
      };
    default:
      return {
        label: confidence ? confidence : "—",
        className: "bg-zinc-100 text-zinc-500",
      };
  }
}

function splitValueAndUnit(
  value: string | number,
  unit?: string
): { value: string; unit: string } {
  const rawValue = String(value ?? "").trim();
  const explicitUnit = (unit ?? "").trim();

  if (explicitUnit) {
    return { value: rawValue, unit: explicitUnit };
  }

  const trailingMatch = rawValue.match(
    /^(-?\d[\d\s.,]*)\s*([a-zA-Z€$£%°/µμ²³]+(?:\s*\/\s*[a-zA-Z0-9²³]+)*)$/
  );
  if (trailingMatch) {
    return {
      value: trailingMatch[1].trim(),
      unit: trailingMatch[2].trim(),
    };
  }

  const leadingCurrencyMatch = rawValue.match(/^(€|\$|£)\s*(-?\d[\d\s.,]*)$/);
  if (leadingCurrencyMatch) {
    return {
      value: leadingCurrencyMatch[2].trim(),
      unit: leadingCurrencyMatch[1].trim(),
    };
  }

  return { value: rawValue, unit: "—" };
}

function formatDatapointsFound(count: number): string {
  return `${count} ${count === 1 ? "datapunt" : "datapunten"} gevonden`;
}

function confidenceRank(confidence?: string): number {
  switch ((confidence ?? "").toLowerCase()) {
    case "high":
      return 0;
    case "medium":
      return 1;
    case "low":
      return 2;
    default:
      return 3;
  }
}

function sortDatapoints(items: ExtractedDatapoint[]): ExtractedDatapoint[] {
  return [...items].sort((a, b) => {
    const pageA = a.page_number ?? Number.MAX_SAFE_INTEGER;
    const pageB = b.page_number ?? Number.MAX_SAFE_INTEGER;
    if (pageA !== pageB) return pageA - pageB;
    return confidenceRank(a.confidence) - confidenceRank(b.confidence);
  });
}

function isProcessedStatus(status: UploadedFile["analysisStatus"]): boolean {
  return status === "relevant" || status === "not_relevant";
}

function partitionFiles(items: UploadedFile[]) {
  const processed = items
    .filter((f) => isProcessedStatus(f.analysisStatus))
    .sort((a, b) => (a.analyzedAt ?? 0) - (b.analyzedAt ?? 0));
  const pending = items.filter((f) => !isProcessedStatus(f.analysisStatus));
  return { processed, pending };
}

function normalizeApiResponse(raw: ApiAnalysisResult) {
  const triage = raw?.result?.triage;
  const extraction = raw?.result?.extraction;

  const relevantDisclosures = Array.isArray(triage?.relevant_disclosures)
    ? triage.relevant_disclosures
    : [];

  const datapoints = Array.isArray(extraction?.datapoints)
    ? extraction.datapoints
    : [];

  const isRelevant =
    Boolean(triage?.document_is_relevant) &&
    (datapoints.length > 0 || relevantDisclosures.length > 0);

  return {
    isRelevant,
    relevantDisclosures,
    datapoints,
    reason: raw?.reason,
  };
}

export default function Dashboard() {
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [hasStartedAnalysis, setHasStartedAnalysis] = useState(false);
  const [duplicateNotice, setDuplicateNotice] = useState<string | null>(null);
  const [syncCountdown, setSyncCountdown] = useState<number | null>(null);
  const [syncStatus, setSyncStatus] = useState<"idle" | "syncing" | "synced">(
    "idle"
  );
  const [stopNotice, setStopNotice] = useState<string | null>(null);
  const [insertShiftActive, setInsertShiftActive] = useState(false);

  // Lokaal verzamelde Voluntary Standard data (blijft na verwerken van een ronde)
  const [standardData, setStandardData] = useState<
    Record<string, ExtractedDatapoint[]>
  >({});
  const [openModules, setOpenModules] = useState<{ B: boolean; C: boolean }>({
    B: false,
    C: false,
  });
  const [openBlocks, setOpenBlocks] = useState<Record<string, boolean>>({});
  const [lastProcessedAt, setLastProcessedAt] = useState<string | null>(null);

  // State voor stabiel herschikken van de nog te lezen lijst
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const draggedIdRef = useRef<string | null>(null);
  const insertShiftTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const syncBannerTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const analyzedCounterRef = useRef(0);

  const abortControllerRef = useRef<AbortController | null>(null);
  const stopRequestedRef = useRef(false);
  const uploadIntervalsRef = useRef<
    Map<string, ReturnType<typeof setInterval>>
  >(new Map());

  const filesRef = useRef(files);
  filesRef.current = files;

  const syncStatusRef = useRef(syncStatus);
  syncStatusRef.current = syncStatus;

  const clearUploadInterval = useCallback((id: string) => {
    const map = uploadIntervalsRef.current;
    if (!map) return;
    const existing = map.get(id);
    if (existing) {
      clearInterval(existing);
      map.delete(id);
    }
  }, []);

  const clearAllUploadIntervals = useCallback(() => {
    const map = uploadIntervalsRef.current;
    if (!map) return;
    for (const interval of map.values()) {
      clearInterval(interval);
    }
    map.clear();
  }, []);

  useEffect(() => {
    return () => {
      clearAllUploadIntervals();
      abortControllerRef.current?.abort();
      if (insertShiftTimeoutRef.current) {
        clearTimeout(insertShiftTimeoutRef.current);
      }
      if (syncBannerTimeoutRef.current) {
        clearTimeout(syncBannerTimeoutRef.current);
      }
    };
  }, [clearAllUploadIntervals]);

  const simulateUpload = useCallback(
    (id: string) => {
      clearUploadInterval(id);
      let progress = 0;
      const interval = setInterval(() => {
        progress += Math.random() * 30 + 15;
        if (progress >= 100) {
          clearUploadInterval(id);
          setFiles((prev) =>
            prev.map((f) =>
              f.id === id
                ? { ...f, uploadStatus: "ready", uploadProgress: 100 }
                : f
            )
          );
        } else {
          setFiles((prev) =>
            prev.map((f) =>
              f.id === id ? { ...f, uploadProgress: progress } : f
            )
          );
        }
      }, 150);
      uploadIntervalsRef.current?.set(id, interval);
    },
    [clearUploadInterval]
  );

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (isAnalyzing) return;

      const existingKeys = new Set(
        files.map(
          (f) => `${f.file.name}::${f.file.size}::${f.file.lastModified}`
        )
      );

      const uniqueFiles: File[] = [];
      let skippedDuplicates = 0;

      for (const file of acceptedFiles) {
        const key = `${file.name}::${file.size}::${file.lastModified}`;
        if (existingKeys.has(key)) {
          skippedDuplicates += 1;
          continue;
        }
        existingKeys.add(key);
        uniqueFiles.push(file);
      }

      setDuplicateNotice(
        skippedDuplicates > 0
          ? skippedDuplicates === 1
            ? "Dubbel bestand gevonden — upload wordt overgeslagen."
            : `${skippedDuplicates} dubbele bestanden gevonden — uploads worden overgeslagen.`
          : null
      );
      setStopNotice(null);

      if (uniqueFiles.length === 0) return;

      const newFiles: UploadedFile[] = uniqueFiles.map((file) => ({
        id: `${file.name}-${file.lastModified}-${Math.random()
          .toString(36)
          .slice(2)}`,
        file,
        uploadStatus: "uploading",
        uploadProgress: 0,
        analysisStatus: "idle",
        relevantDisclosures: [],
        datapoints: [],
        expanded: false,
        isNew: true,
      }));

      setFiles((prev) => {
        const { processed, pending } = partitionFiles(prev);
        return [...processed, ...newFiles, ...pending];
      });

      setInsertShiftActive(true);
      if (insertShiftTimeoutRef.current) {
        clearTimeout(insertShiftTimeoutRef.current);
      }
      insertShiftTimeoutRef.current = setTimeout(() => {
        setInsertShiftActive(false);
      }, 450);

      if (syncBannerTimeoutRef.current) {
        clearTimeout(syncBannerTimeoutRef.current);
      }
      setSyncCountdown(null);
      setSyncStatus("idle");
      newFiles.forEach((f) => simulateUpload(f.id));
    },
    [files, isAnalyzing, simulateUpload]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "application/pdf": [".pdf"] },
    multiple: true,
    disabled: isAnalyzing,
  });

  const movePendingFileBeforeOrAfter = useCallback(
    (sourceId: string, targetId: string, placeAfter: boolean) => {
      if (sourceId === targetId) return;

      setFiles((prev) => {
        const { processed, pending } = partitionFiles(prev);
        const fromIndex = pending.findIndex((f) => f.id === sourceId);
        const targetIndex = pending.findIndex((f) => f.id === targetId);
        if (fromIndex === -1 || targetIndex === -1) return prev;

        const updatedPending = [...pending];
        const [moved] = updatedPending.splice(fromIndex, 1);

        let insertIndex = updatedPending.findIndex((f) => f.id === targetId);
        if (insertIndex === -1) return prev;
        if (placeAfter) insertIndex += 1;

        if (insertIndex === fromIndex) return prev;

        updatedPending.splice(insertIndex, 0, moved);
        return [...processed, ...updatedPending];
      });
    },
    []
  );

  const removeFile = (id: string) => {
    if (isAnalyzing) return;
    clearUploadInterval(id);
    setFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const clearAll = () => {
    if (isAnalyzing || hasStartedAnalysis) return;
    clearAllUploadIntervals();
    setFiles([]);
    setDuplicateNotice(null);
    setStopNotice(null);
    setSyncCountdown(null);
    setSyncStatus("idle");
  };

  const toggleExpand = (id: string) => {
    setFiles((prev) =>
      prev.map((f) =>
        f.id === id ? { ...f, expanded: !f.expanded, isNew: false } : f
      )
    );
  };

  const toggleModule = (mod: "B" | "C") => {
    setOpenModules((prev) => ({ ...prev, [mod]: !prev[mod] }));
  };

  const toggleBlock = (code: string) => {
    setOpenBlocks((prev) => ({ ...prev, [code]: !prev[code] }));
  };

  const stopAnalysis = useCallback(() => {
    if (!isAnalyzing) return;
    stopRequestedRef.current = true;
    abortControllerRef.current?.abort();
  }, [isAnalyzing]);

  const startAnalysis = async () => {
    const queue = files.filter(
      (f) => f.uploadStatus === "ready" && f.analysisStatus === "idle"
    );
    if (queue.length === 0 || isAnalyzing) return;

    stopRequestedRef.current = false;
    setHasStartedAnalysis(true);
    setIsAnalyzing(true);
    setDuplicateNotice(null);
    setStopNotice(null);
    setSyncCountdown(null);
    setSyncStatus("idle");

    let activeItemId: string | null = null;
    let stepTimers: ReturnType<typeof setTimeout>[] = [];

    const clearActiveTimers = () => {
      stepTimers.forEach(clearTimeout);
      stepTimers = [];
    };

    try {
      for (const item of queue) {
        if (stopRequestedRef.current) break;

        activeItemId = item.id;
        const controller = new AbortController();
        abortControllerRef.current = controller;

        setFiles((prev) =>
          prev.map((f) =>
            f.id === item.id
              ? {
                  ...f,
                  analysisStatus: "analyzing",
                  currentStep: "Document omzetten naar markdown...",
                  expanded: false,
                  isNew: false,
                }
              : f
          )
        );

        stepTimers = [
          setTimeout(() => {
            setFiles((prev) =>
              prev.map((f) =>
                f.id === item.id && f.analysisStatus === "analyzing"
                  ? {
                      ...f,
                      currentStep: "Bepalen of het document relevant is...",
                    }
                  : f
              )
            );
          }, 1800),
        ];

        try {
          const formData = new FormData();
          formData.append("file", item.file);

          const res = await fetch("/api/v1", {
            method: "POST",
            body: formData,
            signal: controller.signal,
          });

          const raw: ApiAnalysisResult = await res.json().catch(() => ({}));

          if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
          }

          clearActiveTimers();
          const normalized = normalizeApiResponse(raw);

          if (normalized.isRelevant) {
            setFiles((prev) =>
              prev.map((f) =>
                f.id === item.id && f.analysisStatus === "analyzing"
                  ? { ...f, currentStep: "Uitlezen mogelijke datapunten..." }
                  : f
              )
            );
            await new Promise((resolve) => setTimeout(resolve, 650));
          }

          analyzedCounterRef.current += 1;
          const analyzedOrder = analyzedCounterRef.current;

          setFiles((prev) => {
            const mapped = prev.map((f) =>
              f.id === item.id
                ? {
                    ...f,
                    analysisStatus: normalized.isRelevant
                      ? ("relevant" as const)
                      : ("not_relevant" as const),
                    analyzedAt: analyzedOrder,
                    currentStep: undefined,
                    analysisReason: normalized.reason,
                    relevantDisclosures: normalized.relevantDisclosures,
                    datapoints: sortDatapoints(normalized.datapoints),
                    expanded: false,
                  }
                : f
            );
            const { processed, pending } = partitionFiles(mapped);
            return [...processed, ...pending];
          });
        } catch (err) {
          const isAbort =
            stopRequestedRef.current ||
            (err instanceof DOMException && err.name === "AbortError") ||
            (err instanceof Error && err.name === "AbortError");

          if (isAbort) {
            setFiles((prev) =>
              prev.map((f) =>
                f.id === item.id && f.analysisStatus === "analyzing"
                  ? {
                      ...f,
                      analysisStatus: "idle",
                      currentStep: undefined,
                    }
                  : f
              )
            );
            break;
          }

          const message =
            err instanceof Error
              ? err.message
              : "Analyse mislukt. Controleer het bestand of de API-verbinding.";
          setFiles((prev) =>
            prev.map((f) =>
              f.id === item.id
                ? {
                    ...f,
                    analysisStatus: "error",
                    currentStep: undefined,
                    analysisReason: message,
                    expanded: false,
                  }
                : f
            )
          );
        } finally {
          clearActiveTimers();
          if (abortControllerRef.current === controller) {
            abortControllerRef.current = null;
          }
          activeItemId = null;
        }
      }
    } finally {
      clearActiveTimers();
      if (activeItemId) {
        const idToReset = activeItemId;
        setFiles((prev) =>
          prev.map((f) =>
            f.id === idToReset && f.analysisStatus === "analyzing"
              ? { ...f, analysisStatus: "idle", currentStep: undefined }
              : f
          )
        );
      }

      const wasStopped = stopRequestedRef.current;
      stopRequestedRef.current = false;
      setIsAnalyzing(false);

      if (wasStopped) {
        setStopNotice(
          "Analyse gepauzeerd. Al verwerkte resultaten blijven bewaard; u kunt weer op Start analyse klikken."
        );
        setSyncCountdown(null);
      } else {
        setSyncCountdown(SYNC_SECONDS);
      }
    }
  };

  // Verwerkt de ronde lokaal: verplaatst gevonden datapunten naar de Voluntary Standard-blokjes
  // en verwijdert de verwerkte documenten uit de lijst.
  const triggerSync = useCallback(() => {
    if (syncStatusRef.current === "syncing") return;

    setSyncCountdown(null);
    setSyncStatus("syncing");

    const currentFiles = filesRef.current;
    const processedDocs = currentFiles.filter((f) =>
      isProcessedStatus(f.analysisStatus)
    );

    if (processedDocs.length > 0) {
      const processedIds = new Set(processedDocs.map((d) => d.id));

      setStandardData((prev) => {
        const next: Record<string, ExtractedDatapoint[]> = { ...prev };
        for (const doc of processedDocs) {
          for (const dp of doc.datapoints) {
            const code = (dp.disclosure || "ONBEKEND").toUpperCase();
            const existing = next[code] ?? [];
            const entry: ExtractedDatapoint = {
              ...dp,
              disclosure: code,
              fileName: doc.file.name,
            };
            const duplicate = existing.some(
              (item) =>
                item.fileName === entry.fileName &&
                item.datapoint_id === entry.datapoint_id &&
                String(item.value) === String(entry.value) &&
                item.year === entry.year &&
                item.page_number === entry.page_number
            );
            if (!duplicate) {
              next[code] = sortDatapoints([...existing, entry]);
            }
          }
        }
        return next;
      });

      setFiles((prev) => prev.filter((f) => !processedIds.has(f.id)));
      setLastProcessedAt(
        new Date().toLocaleTimeString("nl-NL", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    }

    setSyncStatus("synced");
    setHasStartedAnalysis(false);

    if (syncBannerTimeoutRef.current) {
      clearTimeout(syncBannerTimeoutRef.current);
    }
    syncBannerTimeoutRef.current = setTimeout(() => {
      setSyncStatus("idle");
    }, SYNC_BANNER_DISMISS_MS);
  }, []);

  useEffect(() => {
    if (syncCountdown === null || syncStatus !== "idle") return;

    if (syncCountdown <= 0) {
      triggerSync();
      return;
    }

    const timeout = setTimeout(() => {
      setSyncCountdown((prev) =>
        prev === null ? null : Math.max(0, prev - 1)
      );
    }, 1000);

    return () => clearTimeout(timeout);
  }, [syncCountdown, syncStatus, triggerSync]);

  const readyCount = files.filter(
    (f) => f.uploadStatus === "ready" && f.analysisStatus === "idle"
  ).length;

  const { processed: processedFiles, pending: pendingFiles } =
    partitionFiles(files);

  const anyExpanded = files.some((f) => f.expanded);
  const canReorderPending =
    !isAnalyzing && !anyExpanded && pendingFiles.length >= 2;
  const showStartButton = readyCount > 0 || isAnalyzing;
  const showClearAllButton =
    !hasStartedAnalysis && !isAnalyzing && files.length > 0;

  const extraCodes = Object.keys(standardData)
    .filter(
      (code) => !VSME_STANDARD_BLOCKS.some((block) => block.code === code)
    )
    .sort();

  const moduleBBlocks = [
    ...VSME_STANDARD_BLOCKS.filter((b) => b.module === "B"),
    ...extraCodes.map((code) => ({
      code,
      label: "Overig onderdeel",
      module: "B" as const,
    })),
  ];
  const moduleCBlocks = VSME_STANDARD_BLOCKS.filter((b) => b.module === "C");

  const renderFileDatapointsTable = (items: ExtractedDatapoint[]) => (
    <div className="max-h-96 overflow-x-auto overflow-y-auto rounded-xl border border-zinc-200/90 bg-white">
      <table className="w-full border-collapse text-left text-xs">
        <thead className="sticky top-0 z-10 border-b border-zinc-200 bg-zinc-50 text-[11px] font-medium text-zinc-500">
          <tr>
            <th className="px-3 py-2 text-center">Onderdeel</th>
            <th className="px-3 py-2">Gegeven</th>
            <th className="px-3 py-2 text-right">Waarde</th>
            <th className="px-3 py-2">Eenheid</th>
            <th className="px-3 py-2">Jaar</th>
            <th className="px-3 py-2">Paginanr</th>
            <th className="px-3 py-2 text-left">Betrouwbaarheid</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">
          {items.map((dp, idx) => {
            const conf = formatConfidence(dp.confidence);
            const { value: splitValue, unit: splitUnit } = splitValueAndUnit(
              dp.value,
              dp.unit
            );
            return (
              <tr
                key={`${dp.disclosure}-${dp.datapoint_id}-${idx}`}
                className="hover:bg-zinc-50/70"
              >
                <td className="px-3 py-2.5 align-middle whitespace-nowrap">
                  <div className="flex items-center justify-center">
                    <span className="inline-flex size-8 items-center justify-center rounded-lg bg-[#008F51]/10 font-mono text-[11px] font-semibold leading-none text-[#008F51]">
                      {dp.disclosure}
                    </span>
                  </div>
                </td>
                <td className="px-3 py-2.5 align-top">
                  <p className="font-medium text-zinc-900">
                    {formatDatapointLabel(dp.datapoint_id)}
                  </p>
                  {dp.evidence && (
                    <p className="mt-1 flex items-start gap-1.5 text-[11px] leading-relaxed text-zinc-500">
                      <Quote className="mt-0.5 size-3 shrink-0 text-[#008F51]/70" />
                      <span className="italic">{dp.evidence}</span>
                    </p>
                  )}
                </td>
                <td className="px-3 py-2.5 align-top text-right font-semibold whitespace-nowrap tabular-nums text-zinc-950">
                  {splitValue}
                </td>
                <td className="px-3 py-2.5 align-top whitespace-nowrap text-zinc-600">
                  {splitUnit}
                </td>
                <td className="px-3 py-2.5 align-top whitespace-nowrap tabular-nums text-zinc-600">
                  {dp.year ? String(dp.year) : "—"}
                </td>
                <td className="px-3 py-2.5 align-top whitespace-nowrap tabular-nums text-zinc-600">
                  {dp.page_number ? String(dp.page_number) : "—"}
                </td>
                <td className="px-3 py-2.5 align-top text-left whitespace-nowrap">
                  <span
                    className={`rounded px-2 py-0.5 text-[11px] font-medium ${conf.className}`}
                  >
                    {conf.label}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  // Compacte kaart-weergave voor de uitgeklapte Voluntary Standard-blokjes
  const renderStandardDatapointCards = (items: ExtractedDatapoint[]) => (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      {items.map((dp, idx) => {
        const conf = formatConfidence(dp.confidence);
        const { value: splitValue, unit: splitUnit } = splitValueAndUnit(
          dp.value,
          dp.unit
        );
        return (
          <div
            key={`${dp.disclosure}-${dp.datapoint_id}-${idx}`}
            className="rounded-xl border border-zinc-200/90 bg-zinc-50/60 p-3.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-zinc-900">
                  {formatDatapointLabel(dp.datapoint_id)}
                </p>
                {dp.fileName && (
                  <p className="mt-0.5 truncate text-[11px] text-zinc-500">
                    {dp.fileName}
                  </p>
                )}
              </div>
              <span
                className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-medium ${conf.className}`}
              >
                {conf.label}
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-2 border-t border-zinc-200/70 pt-2">
              <div className="flex items-baseline gap-1.5">
                <span className="font-mono text-sm font-bold tabular-nums text-zinc-950">
                  {splitValue}
                </span>
                {splitUnit !== "—" && (
                  <span className="text-[11px] font-medium text-zinc-600">
                    {splitUnit}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 whitespace-nowrap text-[11px] tabular-nums text-zinc-500">
                <span>{dp.year ? String(dp.year) : "—"}</span>
                <span>·</span>
                <span>
                  {dp.page_number ? `pag. ${dp.page_number}` : "pag. —"}
                </span>
              </div>
            </div>

            {dp.evidence && (
              <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-zinc-500">
                <Quote className="mt-0.5 size-3 shrink-0 text-[#008F51]/70" />
                <span className="italic">{dp.evidence}</span>
              </p>
            )}
          </div>
        );
      })}
    </div>
  );

  const renderModuleSection = (
    moduleKey: "B" | "C",
    title: string,
    blocks: { code: string; label: string; module: "B" | "C" }[]
  ) => {
    const isOpen = openModules[moduleKey];
    const totalDatapoints = blocks.reduce(
      (sum, b) => sum + (standardData[b.code]?.length ?? 0),
      0
    );

    return (
      <div className="rounded-2xl border border-zinc-200 bg-white shadow-xs">
        <button
          type="button"
          onClick={() => toggleModule(moduleKey)}
          className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-zinc-50/70"
        >
          <div className="flex items-center gap-3">
            <span className="inline-flex size-9 items-center justify-center rounded-xl bg-[#008F51]/12 font-mono text-sm font-bold text-[#008F51]">
              {moduleKey}
            </span>
            <h3 className="text-sm font-semibold text-zinc-950">{title}</h3>
          </div>

          <div className="flex items-center gap-3">
            {totalDatapoints > 0 && (
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-900">
                {formatDatapointsFound(totalDatapoints)}
              </span>
            )}
            {isOpen ? (
              <ChevronUp className="size-4 text-zinc-500" />
            ) : (
              <ChevronDown className="size-4 text-zinc-500" />
            )}
          </div>
        </button>

        <AnimatePresence initial={false}>
          {isOpen && (
            <motion.div
              key={`module-${moduleKey}`}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.32, ease: PREMIUM_EASE }}
              className="overflow-hidden border-t border-zinc-100"
            >
              <div className="grid grid-cols-1 gap-2.5 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3">
                {blocks.map((block) => {
                  const rows = standardData[block.code] ?? [];
                  const isBlockOpen = Boolean(openBlocks[block.code]);
                  const hasData = rows.length > 0;

                  return (
                    <div
                      key={block.code}
                      className={`overflow-hidden rounded-xl border bg-white transition-colors ${
                        hasData ? "border-emerald-300/90" : "border-zinc-200"
                      } ${isBlockOpen ? "sm:col-span-2 lg:col-span-3" : ""}`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleBlock(block.code)}
                        className="flex w-full items-center justify-between gap-2.5 px-3.5 py-3 text-left transition-colors hover:bg-zinc-50/80"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`inline-flex size-8 shrink-0 items-center justify-center rounded-lg font-mono text-[11px] font-semibold leading-none ${
                              hasData
                                ? "bg-[#008F51]/12 text-[#008F51]"
                                : "bg-zinc-100 text-zinc-500"
                            }`}
                          >
                            {block.code}
                          </span>
                          <span className="truncate text-xs font-medium text-zinc-900">
                            {block.label}
                          </span>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          {hasData && (
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-900">
                              {rows.length}
                            </span>
                          )}
                          {isBlockOpen ? (
                            <ChevronUp className="size-3.5 text-zinc-500" />
                          ) : (
                            <ChevronDown className="size-3.5 text-zinc-500" />
                          )}
                        </div>
                      </button>

                      <AnimatePresence initial={false}>
                        {isBlockOpen && (
                          <motion.div
                            key={`block-${block.code}`}
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.25, ease: PREMIUM_EASE }}
                            className="overflow-hidden border-t border-zinc-100"
                          >
                            <div className="px-3.5 py-3">
                              {hasData ? (
                                renderStandardDatapointCards(rows)
                              ) : (
                                <p className="text-xs text-zinc-500">
                                  Nog geen datapunten gevonden voor {block.code}.
                                </p>
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  const getCardStyle = (status: UploadedFile["analysisStatus"]) => {
    switch (status) {
      case "analyzing":
        return "border-zinc-950 bg-white ring-1 ring-zinc-950/15";
      case "relevant":
        return "border-emerald-400 bg-white";
      case "not_relevant":
        return "border-red-300 bg-white";
      case "error":
        return "border-amber-300 bg-white";
      default:
        return "border-zinc-200 bg-white";
    }
  };

  const renderFileItem = (item: UploadedFile, isProcessedGroup: boolean) => {
    const canDelete = item.analysisStatus === "idle" && !isAnalyzing;
    const hasDetails =
      item.datapoints.length > 0 || Boolean(item.analysisReason);
    const isDraggable = !isProcessedGroup && canReorderPending;
    const isDragging = draggedId === item.id;
    const showUploadBar = item.uploadStatus === "uploading";
    const showStatusRow = item.analysisStatus !== "idle";
    const disclosuresText = item.relevantDisclosures.join(", ");

    const shouldAnimateLayout =
      !anyExpanded &&
      (draggedId !== null || (!isProcessedGroup && insertShiftActive));

    return (
      <motion.li
        layout={shouldAnimateLayout ? "position" : false}
        key={item.id}
        initial={item.isNew ? { opacity: 0, y: -8 } : false}
        animate={{ opacity: 1, y: 0 }}
        draggable={isDraggable}
        onDragStart={(e) => {
          if (!isDraggable) return;
          draggedIdRef.current = item.id;
          setDraggedId(item.id);
          const dragEvent = e as unknown as React.DragEvent;
          dragEvent.dataTransfer.effectAllowed = "move";
          dragEvent.dataTransfer.setData("text/plain", item.id);
        }}
        onDragOver={(e) => {
          if (!isDraggable) return;
          e.preventDefault();
          const dragEvent = e as unknown as React.DragEvent;
          dragEvent.dataTransfer.dropEffect = "move";

          const sourceId = draggedIdRef.current;
          if (!sourceId || sourceId === item.id) return;

          const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
          const placeAfter = dragEvent.clientY > rect.top + rect.height / 2;

          movePendingFileBeforeOrAfter(sourceId, item.id, placeAfter);
        }}
        onDrop={(e) => {
          e.preventDefault();
          draggedIdRef.current = null;
          setDraggedId(null);
        }}
        onDragEnd={() => {
          draggedIdRef.current = null;
          setDraggedId(null);
        }}
        transition={{
          layout: { duration: 0.24, ease: PREMIUM_EASE },
          default: { duration: 0.35, ease: PREMIUM_EASE },
        }}
        className={`overflow-hidden rounded-2xl border shadow-xs transition-[border-color,background-color,box-shadow,opacity] duration-150 ${getCardStyle(
          item.analysisStatus
        )} ${
          isDragging
            ? "z-10 border-[#008F51] opacity-70 shadow-md ring-2 ring-[#008F51]/30"
            : ""
        }`}
      >
        <div className="flex min-h-16 items-center gap-3 px-4 py-3.5 sm:px-5">
          {isDraggable && (
            <div
              aria-label={`${item.file.name} verslepen`}
              title="Sleep om volgorde te wijzigen"
              className="flex size-8 shrink-0 cursor-grab items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-black/5 hover:text-zinc-700 active:cursor-grabbing"
            >
              <GripVertical className="size-4" />
            </div>
          )}

          <div
            className={`flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors duration-300 ${
              item.analysisStatus === "relevant"
                ? "bg-emerald-100 text-emerald-700"
                : item.analysisStatus === "not_relevant"
                ? "bg-red-100 text-red-700"
                : item.analysisStatus === "analyzing"
                ? "bg-orange-100 text-orange-700"
                : item.analysisStatus === "error"
                ? "bg-amber-100 text-amber-700"
                : "bg-zinc-100 text-zinc-600"
            }`}
          >
            <FileText className="size-4" />
          </div>

          <div className="flex min-w-0 flex-1 flex-col justify-center text-left">
            <p
              title={item.file.name}
              className="truncate text-sm font-semibold leading-snug text-zinc-900"
            >
              {item.file.name}
            </p>

            {showStatusRow && (
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                {item.analysisStatus === "analyzing" && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-3 py-0.5 text-xs font-semibold text-orange-900">
                    <Loader2 className="size-3.5 animate-spin" />
                    {item.currentStep ?? "Stap bezig..."}
                  </span>
                )}
                {item.analysisStatus === "relevant" && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-semibold text-emerald-900">
                    <CheckCircle2 className="size-3.5" />
                    {formatDatapointsFound(item.datapoints.length)}
                  </span>
                )}
                {item.analysisStatus === "not_relevant" && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-0.5 text-xs font-semibold text-red-900">
                    <XCircle className="size-3.5" />
                    Niet relevant
                  </span>
                )}
                {item.analysisStatus === "error" && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-0.5 text-xs font-semibold text-amber-900">
                    <AlertCircle className="size-3.5" />
                    Fout
                  </span>
                )}
              </div>
            )}

            <AnimatePresence initial={false}>
              {showUploadBar && (
                <motion.div
                  key="upload-bar"
                  initial={{ opacity: 0, height: 0, marginTop: 0 }}
                  animate={{ opacity: 1, height: 18, marginTop: 8 }}
                  exit={{ opacity: 0, height: 0, marginTop: 0 }}
                  transition={{ duration: 0.45, ease: PREMIUM_EASE }}
                  className="flex items-center gap-2.5 overflow-hidden"
                >
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-100">
                    <div
                      className="h-full rounded-full bg-[#008F51] transition-all duration-300"
                      style={{ width: `${item.uploadProgress}%` }}
                    />
                  </div>
                  <span className="shrink-0 text-[11px] text-zinc-500">
                    {Math.round(item.uploadProgress)}%
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            {item.relevantDisclosures.length > 0 && (
              <div
                title={`Disclosures: ${disclosuresText}`}
                className="hidden max-w-xs flex-wrap items-center justify-end gap-x-1 gap-y-0.5 text-right text-xs leading-snug text-emerald-800 sm:flex md:max-w-md"
              >
                <span className="font-medium">Disclosures:</span>
                <span className="wrap-break-word">{disclosuresText}</span>
              </div>
            )}

            {hasDetails && (
              <button
                type="button"
                onClick={() => toggleExpand(item.id)}
                aria-label="Details tonen of verbergen"
                className="flex size-9 items-center justify-center rounded-lg text-zinc-600 transition-colors hover:bg-black/5 hover:text-zinc-900"
              >
                {item.expanded ? (
                  <ChevronUp className="size-4" />
                ) : (
                  <ChevronDown className="size-4" />
                )}
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                onClick={() => removeFile(item.id)}
                aria-label={`${item.file.name} verwijderen`}
                className="flex size-9 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-red-100 hover:text-red-600"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
        </div>

        <AnimatePresence initial={false}>
          {item.expanded && hasDetails && (
            <motion.div
              key="details"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.35, ease: PREMIUM_EASE }}
              className="overflow-hidden border-t border-black/5 bg-white text-left"
            >
              <div className="px-4 py-3 sm:px-5">
                {item.relevantDisclosures.length > 0 && (
                  <p className="mb-2 text-xs font-medium text-emerald-800 sm:hidden">
                    Disclosures: {disclosuresText}
                  </p>
                )}

                {item.analysisReason && (
                  <p className="mb-2.5 text-xs text-zinc-600">
                    {item.analysisReason}
                  </p>
                )}

                {item.datapoints.length > 0 &&
                  renderFileDatapointsTable(item.datapoints)}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.li>
    );
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-dvh bg-zinc-50 font-sans">
        <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
          <div>
            <h1 className="font-display text-4xl tracking-tight text-zinc-950 sm:text-5xl">
              Dashboard
            </h1>
            <p className="mt-2 text-zinc-600">
              Upload documenten als basis voor uw duurzaamheidsrapportage.
            </p>
          </div>

          {/* Dropzone */}
          <div
            {...getRootProps()}
            className={`mt-8 rounded-2xl border-2 border-dashed p-10 text-center transition-all duration-300 ${
              isAnalyzing
                ? "cursor-not-allowed border-zinc-200 bg-zinc-100/70 opacity-70"
                : isDragActive
                ? "cursor-pointer border-[#008F51] bg-[#008F51]/5"
                : "cursor-pointer border-zinc-300 bg-white hover:border-[#008F51]/60 hover:bg-zinc-50/80"
            }`}
          >
            <input {...getInputProps()} />
            <div className="flex flex-col items-center gap-3">
              <div
                className={`flex size-14 items-center justify-center rounded-2xl transition-colors duration-300 ${
                  isDragActive
                    ? "bg-[#008F51]/15 text-[#008F51]"
                    : "bg-zinc-100 text-zinc-500"
                }`}
              >
                <Upload className="size-6" />
              </div>
              {isDragActive ? (
                <p className="text-sm font-medium text-[#008F51]">
                  Bestanden loslaten om toe te voegen
                </p>
              ) : (
                <div className="space-y-1">
                  <p className="text-sm font-medium text-zinc-800">
                    Sleep PDF-bestanden hierheen of klik om te selecteren
                  </p>
                  <p className="text-xs text-zinc-500">
                    Meerdere documenten tegelijk uploaden is mogelijk
                  </p>
                </div>
              )}
            </div>
          </div>

          {duplicateNotice && (
            <p className="mt-3 text-xs font-medium text-amber-700">
              {duplicateNotice}
            </p>
          )}

          {stopNotice && (
            <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-amber-300/80 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900">
              <AlertCircle className="size-4 shrink-0 text-amber-700" />
              <p>{stopNotice}</p>
            </div>
          )}

          {/* Sync-banner met geanimeerde aftelklok en automatische verdwijning na verwerking */}
          <AnimatePresence initial={false}>
            {(syncCountdown !== null || syncStatus === "synced") && (
              <motion.div
                key="sync-banner"
                initial={{ opacity: 0, y: -8, height: 0 }}
                animate={{ opacity: 1, y: 0, height: "auto" }}
                exit={{ opacity: 0, y: -8, height: 0 }}
                transition={{ duration: 0.3, ease: PREMIUM_EASE }}
                className="overflow-hidden"
              >
                <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-[#008F51]/30 bg-[#008F51]/6 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-zinc-900">
                    {syncCountdown !== null ? (
                      <>
                        <span>
                          Analyse voltooid. Automatische verwerking naar de
                          standaard start over
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#008F51]/15 px-2 py-0.5 font-mono text-xs font-semibold text-[#007744]">
                          <span className="relative inline-flex h-4 min-w-5 items-center justify-center overflow-hidden">
                            <AnimatePresence mode="popLayout" initial={false}>
                              <motion.span
                                key={syncCountdown}
                                initial={{ y: -10, opacity: 0 }}
                                animate={{ y: 0, opacity: 1 }}
                                exit={{ y: 10, opacity: 0 }}
                                transition={{
                                  duration: 0.28,
                                  ease: PREMIUM_EASE,
                                }}
                                className="tabular-nums leading-none"
                              >
                                {syncCountdown}
                              </motion.span>
                            </AnimatePresence>
                          </span>
                          <span>
                            {syncCountdown === 1 ? "seconde" : "seconden"}
                          </span>
                        </span>
                      </>
                    ) : (
                      <span>
                        Ronde verwerkt en ondergebracht in de Voluntary
                        Standard.
                      </span>
                    )}
                  </div>

                  {syncCountdown !== null && (
                    <button
                      type="button"
                      onClick={triggerSync}
                      className="inline-flex shrink-0 items-center justify-center rounded-xl bg-[#008F51] px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#007744]"
                    >
                      Nu verwerken
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bestandenlijst (altijd zichtbaar) */}
          <div className="mt-8">
            <div className="mb-4 flex min-h-11 items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-zinc-900">
                  Mijn documenten
                </h2>

                <AnimatePresence>
                  {showClearAllButton && (
                    <motion.button
                      type="button"
                      onClick={clearAll}
                      initial={{ opacity: 0, y: -3 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -3 }}
                      transition={{ duration: 0.35, ease: PREMIUM_EASE }}
                      className="mt-1 inline-flex items-center gap-1.5 rounded-lg px-1.5 py-0.5 text-sm font-medium text-zinc-500 transition-colors duration-200 hover:bg-zinc-200/60 hover:text-zinc-900"
                    >
                      <Eraser className="size-4" />
                      Alles wissen
                    </motion.button>
                  )}
                </AnimatePresence>
              </div>

              <div className="overflow-hidden rounded-xl">
                <AnimatePresence mode="wait" initial={false}>
                  {isAnalyzing ? (
                    <motion.button
                      key="stop-btn"
                      type="button"
                      onClick={stopAnalysis}
                      initial={{ opacity: 0, x: 14 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -14 }}
                      transition={{ duration: 0.32, ease: PREMIUM_EASE }}
                      className="inline-flex min-w-36 items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-colors duration-200 hover:bg-red-700 active:scale-[0.98]"
                    >
                      <Square className="size-3.5 fill-current" />
                      Stop analyse
                    </motion.button>
                  ) : (
                    showStartButton && (
                      <motion.button
                        key="start-btn"
                        type="button"
                        onClick={startAnalysis}
                        disabled={readyCount === 0}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 14 }}
                        transition={{ duration: 0.42, ease: PREMIUM_EASE }}
                        className="inline-flex min-w-36 items-center justify-center gap-2 rounded-xl bg-zinc-950 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-colors duration-200 hover:bg-zinc-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Start analyse
                      </motion.button>
                    )
                  )}
                </AnimatePresence>
              </div>
            </div>

            {files.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-200 bg-white px-5 py-9 text-center">
                <p className="text-sm font-medium text-zinc-800">
                  Nog geen documenten toegevoegd
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  Gebruik het uploadvak hierboven om PDF-bestanden te selecteren
                  of erin te slepen.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {processedFiles.length > 0 && (
                  <ul className="space-y-2.5">
                    {processedFiles.map((item) => renderFileItem(item, true))}
                  </ul>
                )}

                {pendingFiles.length > 0 && (
                  <ul className="space-y-2.5">
                    {pendingFiles.map((item) => renderFileItem(item, false))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* Altijd zichtbare Voluntary Standard modules + grids */}
          <div className="mt-12">
            <div className="mb-4 flex items-center gap-2.5">
              <div className="flex size-9 items-center justify-center rounded-xl bg-[#008F51]/10 text-[#008F51]">
                <Layers className="size-4" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-zinc-900">
                  Voluntary Standard
                </h2>
                <p className="text-xs text-zinc-500">
                  {lastProcessedAt
                    ? `Laatst bijgewerkt om ${lastProcessedAt}`
                    : "Nog geen verwerkte ronden opgeslagen"}
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {renderModuleSection(
                "B",
                "Module B — Basisonderdelen",
                moduleBBlocks
              )}
              {renderModuleSection(
                "C",
                "Module C — Aanvullende onderdelen",
                moduleCBlocks
              )}
            </div>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}