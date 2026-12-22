"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useAnimate,
  type Variants,
} from "motion/react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { CertificateSection } from "@/components/start/certificate-section";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  ArrowRight,
  ArrowLeft,
  Search,
  Loader2,
  Check,
  Eraser,
  ChevronDown,
  ChevronRight,
  X,
  Info,
  Plus,
  Trash2,
} from "lucide-react";
import {
  Field,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {
  CompanyForm,
  Dochteronderneming,
  FormErrors,
  NaceSubItem,
  Step,
  SearchStatus,
} from "@/types/start";
import { KVK_RECHTSVORMEN, NACE_CATEGORIES } from "@/lib/company-data";
import countries from "i18n-iso-countries";
import { searchBusinessData } from "@/lib/providers/kvk";

type Step2Errors = Partial<
  Record<"fte" | "dochterondernemingen" | "certificaten", boolean>
>;

let idCounter = 0;
function createId(prefix = "id"): string {
  idCounter += 1;
  return `${prefix}-${idCounter}`;
}

const landenObject = countries.getNames("nl", { select: "official" });
const LAND_NAAR_CODE: Record<string, string> = Object.fromEntries(
  Object.entries(landenObject).map(([code, naam]) => [naam, code])
);
const alleLanden = Object.values(landenObject).sort((a, b) =>
  a.localeCompare(b, "nl")
);

const LANDEN_LIJST = [
  "Nederland",
  "België",
  ...alleLanden.filter((land) => land !== "Nederland" && land !== "België"),
];

const ADRES_REGEX = /^[A-Za-zÀ-ÿ0-9'’.\-\s]{2,}\s+\d+[A-Za-z0-9\-\s/]*$/;
const NL_POSTCODE_REGEX = /^[1-9][0-9]{3}\s?[A-Za-z]{2}$/;
const INTL_POSTCODE_REGEX = /^[A-Za-z0-9\-\s]{3,10}$/;
const NL_KVK_REGEX = /^[0-9]{8}$/;

function isValidFieldValue(
  key: keyof CompanyForm,
  value: string,
  form: CompanyForm
): boolean {
  const trimmed = value.trim();

  if (key === "registratieNummer") {
    if (!trimmed) return form.vestigingsland !== "Nederland";
    if (form.vestigingsland === "Nederland") {
      return NL_KVK_REGEX.test(trimmed);
    }
    return true;
  }

  if (!trimmed) return false;

  if (key === "adres") {
    return ADRES_REGEX.test(trimmed);
  }
  if (key === "postcode") {
    return form.vestigingsland === "Nederland"
      ? NL_POSTCODE_REGEX.test(trimmed)
      : INTL_POSTCODE_REGEX.test(trimmed);
  }
  return true;
}

function isValidFte(value: string | number): boolean {
  const trimmed = String(value).trim();
  if (trimmed === "") return false;
  const num = Number(trimmed);
  return !Number.isNaN(num) && num >= 0;
}

function normalizeRechtsvorm(raw?: string): string {
  if (!raw) return "";
  const lower = raw.toLowerCase().trim();

  if (lower.includes("eenmanszaak")) return "Eenmanszaak";
  if (lower.includes("besloten vennootschap") || lower === "bv" || lower === "b.v.")
    return "Besloten Vennootschap (B.V.)";
  if (lower.includes("naamloze vennootschap") || lower === "nv" || lower === "n.v.")
    return "Naamloze Vennootschap (N.V.)";
  if (lower.includes("vennootschap onder firma") || lower === "vof" || lower === "v.o.f.")
    return "Vennootschap onder firma (V.O.F.)";
  if (lower.includes("commanditaire") || lower === "cv" || lower === "c.v.")
    return "Commanditaire Vennootschap (C.V.)";
  if (lower.includes("maatschap")) return "Maatschap";
  if (lower.includes("stichting")) return "Stichting";
  if (lower.includes("vereniging") || lower.includes("eigenaars") || lower === "vve")
    return "Vereniging";
  if (lower.includes("coöperatie") || lower === "cooperatie")
    return "Coöperatie";

  const exactMatch = KVK_RECHTSVORMEN.find(
    (rv) => rv.toLowerCase() === lower
  );
  return exactMatch ?? "Overige rechtsvorm";
}

const EMPTY_FORM: CompanyForm = {
  handelsnaam: "",
  registratieNummer: "",
  rechtsvorm: "",
  naceCode: "",
  adres: "",
  postcode: "",
  plaats: "",
  vestigingsland: "Nederland",
  fte: "",
  rapportageBasis: "individueel",
  dochterondernemingen: [],
  certificatenStatus: "geen",
  certificaten: [],
};

const EMPTY_SUBSIDIARY: Omit<Dochteronderneming, "id"> = {
  naam: "",
  adres: "",
  postcode: "",
  plaats: "",
  land: "Nederland",
};

const REQUIRED_STEP1_FIELDS: (keyof Pick<
  CompanyForm,
  | "handelsnaam"
  | "registratieNummer"
  | "rechtsvorm"
  | "naceCode"
  | "adres"
  | "postcode"
  | "plaats"
  | "vestigingsland"
>)[] = [
  "handelsnaam",
  "registratieNummer",
  "rechtsvorm",
  "naceCode",
  "adres",
  "postcode",
  "plaats",
  "vestigingsland",
];

const KVK_FIELDS = [
  "handelsnaam",
  "registratieNummer",
  "rechtsvorm",
  "naceCode",
  "adres",
  "postcode",
  "plaats",
] as const;

const AUTOFILL_FIELDS = [...KVK_FIELDS, "vestigingsland"] as const;

const STEPS = [
  { id: 1, label: "Onderneming" },
  { id: 2, label: "Rapportagebasis" },
  { id: 3, label: "Vestigingen" },
] as const;

const stepVariants: Variants = {
  enter: (dir: number) => ({ opacity: 0, x: dir * 40 }),
  center: { opacity: 1, x: 0 },
  exit: (dir: number) => ({ opacity: 0, x: dir * -40 }),
};

function StepBar({ state }: { state: "todo" | "active" | "done" }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-300">
      <motion.div
        className="h-full origin-left rounded-full"
        initial={false}
        animate={{
          scaleX: state === "todo" ? 0 : 1,
          backgroundColor: state === "done" ? "#16a34a" : "#111827",
        }}
        transition={{ duration: 0.35, ease: "easeOut" }}
      />
    </div>
  );
}

function CountrySelect({
  id,
  value,
  onChange,
  hasError = false,
  className = "",
}: {
  id: string;
  value: string;
  onChange: (land: string) => void;
  hasError?: boolean;
  className?: string;
}) {
  return (
    <Select value={value} onValueChange={(land) => land && onChange(land)}>
      <SelectTrigger
        id={id}
        aria-invalid={hasError}
        className={`h-11! w-full bg-white px-4 text-base! ${className}`}
      >
        <SelectValue placeholder="Selecteer een land" />
      </SelectTrigger>
      <SelectContent className="max-h-72">
        {LANDEN_LIJST.map((land) => (
          <SelectItem key={land} value={land} className="text-base">
            {land}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function NaceSelector({
  id,
  value,
  onChange,
  hasError = false,
  className = "",
}: {
  id: string;
  value: string;
  onChange: (commaSeparated: string) => void;
  hasError?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedCodes = useMemo(
    () =>
      value
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean),
    [value]
  );

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const toggleCode = (code: string) => {
    const exists = selectedCodes.includes(code);
    const updated = exists
      ? selectedCodes.filter((c) => c !== code)
      : [...selectedCodes, code];
    onChange(updated.join(", "));
  };

  const trimmedSearch = search.trim().toLowerCase();

  const searchResults = useMemo(() => {
    if (!trimmedSearch) return [];
    const matches: (NaceSubItem & { section: string; sectionTitle: string })[] =
      [];
    for (const cat of NACE_CATEGORIES) {
      for (const item of cat.items) {
        if (
          item.code.toLowerCase().includes(trimmedSearch) ||
          item.label.toLowerCase().includes(trimmedSearch) ||
          cat.title.toLowerCase().includes(trimmedSearch)
        ) {
          matches.push({
            ...item,
            section: cat.section,
            sectionTitle: cat.title,
          });
        }
      }
    }
    return matches;
  }, [trimmedSearch]);

  const currentCategory = useMemo(
    () => NACE_CATEGORIES.find((c) => c.section === activeSection) ?? null,
    [activeSection]
  );

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        id={id}
        type="button"
        aria-expanded={open}
        aria-invalid={hasError}
        onClick={() => setOpen((o) => !o)}
        className={`flex h-11 w-full items-center justify-between gap-2 rounded-md border border-input bg-white px-4 text-left text-base shadow-2xs transition-colors focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 ${className}`}
      >
        <span
          className={`truncate ${
            selectedCodes.length > 0
              ? "text-zinc-900"
              : "text-muted-foreground"
          }`}
        >
          {selectedCodes.length > 0
            ? selectedCodes.join(", ")
            : "Bijv. 62.01, 62.02"}
        </span>
        <div className="flex shrink-0 items-center gap-1.5">
          {selectedCodes.length > 1 && (
            <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700">
              {selectedCodes.length}
            </span>
          )}
          <ChevronDown
            className={`size-4 text-muted-foreground transition-transform duration-200 ${
              open ? "rotate-180" : ""
            }`}
          />
        </div>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 bottom-full left-0 z-50 mb-1.5 w-full overflow-hidden rounded-lg border border-gray-200 bg-white shadow-xl"
          >
            <div className="border-b border-gray-200 p-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Zoek op NACE-code of activiteit..."
                  autoComplete="off"
                  className="h-9 bg-gray-50 pl-9 pr-8 text-sm!"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label="Zoekopdracht wissen"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-zinc-900"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>
            </div>

            {!trimmedSearch && currentCategory && (
              <div className="flex items-center gap-2 border-b border-gray-200 bg-gray-50 px-3 py-2">
                <button
                  type="button"
                  onClick={() => setActiveSection(null)}
                  className="flex items-center gap-1 text-xs font-medium text-zinc-700 hover:text-zinc-950"
                >
                  <ArrowLeft className="size-3.5" />
                  Categorieën
                </button>
                <span className="text-gray-300">/</span>
                <span className="truncate text-xs font-semibold text-zinc-900">
                  {currentCategory.section}. {currentCategory.title}
                </span>
              </div>
            )}

            <div className="max-h-72 overflow-y-auto p-1.5">
              {trimmedSearch ? (
                searchResults.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    Geen NACE-codes gevonden voor &ldquo;{search}&rdquo;.
                  </p>
                ) : (
                  searchResults.map((item) => {
                    const checked = selectedCodes.includes(item.code);
                    return (
                      <label
                        key={item.code}
                        className="flex cursor-pointer items-start gap-2.5 rounded-md px-2.5 py-2 text-sm hover:bg-gray-100"
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={() => toggleCode(item.code)}
                          className="mt-0.5"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-zinc-900">
                              {item.code}
                            </span>
                            <span className="truncate text-xs text-muted-foreground">
                              Sectie {item.section}
                            </span>
                          </div>
                          <p className="text-zinc-700">{item.label}</p>
                        </div>
                      </label>
                    );
                  })
                )
              ) : currentCategory ? (
                currentCategory.items.map((item: NaceSubItem) => {
                  const checked = selectedCodes.includes(item.code);
                  return (
                    <label
                      key={item.code}
                      className="flex cursor-pointer items-start gap-2.5 rounded-md px-2.5 py-2 text-sm hover:bg-gray-100"
                    >
                      <Checkbox
                        checked={checked}
                        onCheckedChange={() => toggleCode(item.code)}
                        className="mt-0.5"
                      />
                      <div className="min-w-0 flex-1">
                        <span className="font-mono text-xs font-semibold text-zinc-900">
                          {item.code}
                        </span>
                        <p className="text-zinc-700">{item.label}</p>
                      </div>
                    </label>
                  );
                })
              ) : (
                NACE_CATEGORIES.map((cat) => {
                  const selectedInCat = cat.items.filter((item : NaceSubItem) =>
                    selectedCodes.includes(item.code)
                  ).length;
                  return (
                    <button
                      key={cat.section}
                      type="button"
                      onClick={() => setActiveSection(cat.section)}
                      className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-sm hover:bg-gray-100"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex size-6 shrink-0 items-center justify-center rounded bg-gray-100 font-mono text-xs font-semibold text-zinc-800">
                          {cat.section}
                        </span>
                        <span className="truncate text-zinc-800">
                          {cat.title}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {selectedInCat > 0 && (
                          <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">
                            {selectedInCat}
                          </span>
                        )}
                        <ChevronRight className="size-4 text-muted-foreground" />
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {selectedCodes.length > 0 && (
              <div className="flex items-center justify-between border-t border-gray-200 bg-gray-50 px-3 py-2 text-xs">
                <span className="truncate font-medium text-zinc-700">
                  Geselecteerd: {selectedCodes.join(", ")}
                </span>
                <button
                  type="button"
                  onClick={() => onChange("")}
                  className="ml-2 shrink-0 text-muted-foreground underline underline-offset-2 hover:text-zinc-900"
                >
                  Wissen
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const CARD_BASE = "min-w-0 rounded-xl border p-5 lg:p-6";
const CARD = `${CARD_BASE} border-gray-300 bg-gray-100`;
const CARD_TITLE = "font-display text-2xl lg:text-3xl";
const LABEL = "text-sm font-medium text-zinc-700";
const FIELD = "h-11 bg-white px-4 text-base!";
const GRID = "mt-3 grid grid-cols-1 gap-3 lg:mt-4 lg:gap-4";
const ERROR_STYLE =
  "border-red-500 bg-red-50/40 focus-visible:border-red-500";

export default function Start() {
  const router = useRouter();
  const [[step, dir], setPage] = useState<[Step, number]>([1, 1]);
  const [isFinishing, setIsFinishing] = useState(false);

  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<SearchStatus>("idle");
  const [searchError, setSearchError] = useState(false);
  const [fillKey, setFillKey] = useState(0);
  const [flashing, setFlashing] = useState(false);
  const [formData, setFormData] = useState<CompanyForm>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [step2Errors, setStep2Errors] = useState<Step2Errors>({});
  const [autoFilled, setAutoFilled] = useState<Set<string>>(new Set());
  const [searchScope, animateSearch] = useAnimate();

  const [isAddingSub, setIsAddingSub] = useState(false);
  const [editingSubId, setEditingSubId] = useState<string | null>(null);
  const [newSub, setNewSub] = useState(EMPTY_SUBSIDIARY);

  const isLoading = status === "loading";
  const isQueryEmpty = !query.trim();
  const hasData = KVK_FIELDS.some((k) => formData[k] !== "");

  const goTo = (next: Step) => setPage([next, next > step ? 1 : -1]);

  const fit = step === 2 ? "lg:min-h-0" : "";

  const fieldStyle = (name: keyof CompanyForm) => {
    if (formErrors[name]) return ERROR_STYLE;
    if (!autoFilled.has(name)) return "";
    return flashing ? "animate-fill-flash" : "border-green-300";
  };

  const clearFieldError = (name: keyof CompanyForm) => {
    setFormErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
  };

  const clearStep2Error = (name: keyof Step2Errors) => {
    setStep2Errors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
  };

  const unmarkAutoFilled = (name: string) => {
    setAutoFilled((prev) => {
      if (!prev.has(name)) return prev;
      const next = new Set(prev);
      next.delete(name);
      return next;
    });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.name as keyof CompanyForm;
    const { value } = e.target;
    const nextForm = { ...formData, [name]: value };
    setFormData(nextForm);
    unmarkAutoFilled(name);
    if (name === "fte") {
      if (isValidFte(value)) clearStep2Error("fte");
      return;
    }
    if (isValidFieldValue(name, value, nextForm)) {
      clearFieldError(name);
    }
  };

  const validateStep1 = (): boolean => {
    const nextErrors: FormErrors = {};
    for (const key of REQUIRED_STEP1_FIELDS) {
      if (!isValidFieldValue(key, formData[key], formData)) {
        nextErrors[key] = true;
      }
    }
    setFormErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const validateStep2 = (): boolean => {
    const next: Step2Errors = {};

    if (!isValidFte(formData.fte)) {
      next.fte = true;
    }
    if (
      formData.rapportageBasis === "geconsolideerd" &&
      formData.dochterondernemingen.length === 0
    ) {
      next.dochterondernemingen = true;
    }
    if (
      formData.certificatenStatus === "wel" &&
      formData.certificaten.length === 0
    ) {
      next.certificaten = true;
    }

    setStep2Errors(next);
    return Object.keys(next).length === 0;
  };

  const handleKvkSearch = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();

    const trimmed = query.trim();
    if (!trimmed) return;

    setStatus("loading");
    setSearchError(false);

    try {
      
      const data = await searchBusinessData(trimmed);

      const nextForm: CompanyForm = {
        ...formData,
        handelsnaam: data.handelsnaam ?? "",
        registratieNummer: data.registratieNummer ?? "",
        rechtsvorm: normalizeRechtsvorm(data.rechtsvorm),
        naceCode: Array.isArray(data.naceCode)
          ? data.naceCode.join(", ")
          : (data.naceCode ?? ""),
        adres: data.adres ?? "",
        postcode: data.postcode ?? "",
        plaats: data.plaats ?? "",
        vestigingsland: data.vestigingsland || "Nederland",
      };

      setFormData(nextForm);
      setFormErrors((prev) => {
        const next = { ...prev };
        for (const key of REQUIRED_STEP1_FIELDS) {
          if (isValidFieldValue(key, nextForm[key], nextForm)) {
            delete next[key];
          }
        }
        return next;
      });
      setAutoFilled(
        new Set(AUTOFILL_FIELDS.filter((field) => Boolean(nextForm[field])))
      );
      setFillKey((k) => k + 1);
      setFlashing(true);
      setTimeout(() => setFlashing(false), 1600);
      setStatus("success");

      setTimeout(() => setStatus("idle"), 1800);
    } catch {
      setStatus("idle");
      setSearchError(true);
      if (searchScope.current) {
        animateSearch(
          searchScope.current,
          { x: [0, -6, 6, -4, 4, 0] },
          { duration: 0.35 }
        );
      }
    }
  };

  const handleClear = () => {
    setFormData(EMPTY_FORM);
    setFormErrors({});
    setStep2Errors({});
    setAutoFilled(new Set());
    setQuery("");
    setSearchError(false);
    setStatus("idle");
  };

  const closeSubForm = () => {
    setNewSub(EMPTY_SUBSIDIARY);
    setEditingSubId(null);
    setIsAddingSub(false);
  };

  const handleStartAddSubsidiary = () => {
    setEditingSubId(null);
    setNewSub(EMPTY_SUBSIDIARY);
    setIsAddingSub(true);
  };

  const handleStartEditSubsidiary = (sub: Dochteronderneming) => {
    setEditingSubId(sub.id);
    setNewSub({
      naam: sub.naam,
      adres: sub.adres,
      postcode: sub.postcode,
      plaats: sub.plaats,
      land: sub.land,
    });
    setIsAddingSub(true);
  };

  const isSubValid =
    newSub.naam.trim() !== "" &&
    newSub.adres.trim() !== "" &&
    newSub.postcode.trim() !== "" &&
    newSub.plaats.trim() !== "" &&
    newSub.land.trim() !== "";

  const handleSaveSubsidiary = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSubValid) return;

    const payload = {
      naam: newSub.naam.trim(),
      adres: newSub.adres.trim(),
      postcode: newSub.postcode.trim(),
      plaats: newSub.plaats.trim(),
      land: newSub.land,
    };

    setFormData((prev) => ({
      ...prev,
      dochterondernemingen: editingSubId
        ? prev.dochterondernemingen.map((item) =>
            item.id === editingSubId ? { ...item, ...payload } : item
          )
        : [
            {
              id: createId("sub"),
              ...payload,
            },
            ...prev.dochterondernemingen,
          ],
    }));
    clearStep2Error("dochterondernemingen");
    closeSubForm();
  };

  const handleRemoveSubsidiary = (id: string) => {
    if (editingSubId === id) {
      closeSubForm();
    }
    setFormData((prev) => ({
      ...prev,
      dochterondernemingen: prev.dochterondernemingen.filter(
        (item) => item.id !== id
      ),
    }));
  };

  const handleFinish = () => {
    if (isFinishing) return;
    setIsFinishing(true);
    setTimeout(() => router.push("/dashboard"), 800);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-dvh flex-col overflow-x-clip lg:h-dvh">
        <main
          className={`mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-4 sm:px-6 lg:px-8 lg:py-6 ${fit}`}
        >
          <section id="progression" className="shrink-0">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
              <div className="flex items-center gap-4 lg:gap-5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary text-xl font-bold text-primary-foreground sm:h-14 sm:w-14 sm:text-2xl lg:h-16 lg:w-16">
                  B1
                </div>
                <h1 className="font-display text-2xl tracking-tight sm:text-3xl">
                  Uw bedrijfsprofiel
                </h1>
              </div>

              <div className="w-full shrink-0 lg:w-176">
                <div className="flex gap-3 lg:gap-4">
                  {STEPS.map((s) => (
                    <div key={s.id} className="flex min-w-0 flex-1 flex-col gap-2">
                      <span
                        className={`hidden truncate text-sm transition-colors md:block ${
                          step === s.id
                            ? "font-semibold text-zinc-900"
                            : "text-muted-foreground"
                        }`}
                      >
                        {s.id}. {s.label}
                      </span>
                      <StepBar
                        state={
                          isFinishing || s.id < step
                            ? "done"
                            : step === s.id
                              ? "active"
                              : "todo"
                        }
                      />
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-sm font-medium text-zinc-900 md:hidden">
                  Stap {step} van {STEPS.length}: {STEPS[step - 1].label}
                </p>
              </div>
            </div>
          </section>

          <section
            id="grid"
            className={`mt-4 flex flex-1 flex-col gap-4 lg:mt-5 lg:gap-5 ${fit}`}
          >
            <AnimatePresence mode="wait" custom={dir} initial={false}>
              <motion.div
                key={step}
                custom={dir}
                variants={stepVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.2, ease: "easeOut" }}
                className={`flex flex-1 flex-col gap-4 lg:gap-5 ${fit}`}
              >
                {step === 1 && (
                  <>
                    <div className={`shrink-0 ${CARD}`}>
                      <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-1">
                        <h2 className="font-display text-xl font-normal tracking-tight lg:text-2xl">
                          Gegevens ophalen bij de Kamer van Koophandel
                        </h2>
                        <AnimatePresence>
                          {hasData && (
                            <motion.div
                              initial={{ opacity: 0, y: -4 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0 }}
                              transition={{ duration: 0.2 }}
                            >
                              <Button
                                type="button"
                                variant="ghost"
                                onClick={handleClear}
                                className="gap-2 text-base text-gray-500"
                              >
                                <Eraser className="size-4" />
                                Alles wissen
                              </Button>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                      <form
                        onSubmit={handleKvkSearch}
                        className="mt-3 flex flex-col gap-3 sm:flex-row"
                      >
                        <div ref={searchScope} className="relative flex-1">
                          <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
                          <Input
                            type="text"
                            value={query}
                            onChange={(e) => {
                              setQuery(e.target.value);
                              if (searchError) setSearchError(false);
                            }}
                            readOnly={isLoading}
                            autoComplete="off"
                            aria-invalid={searchError}
                            placeholder="Vul uw KVK-nummer of bedrijfsnaam in"
                            className={`h-12 bg-white pl-12 text-base! placeholder:text-sm sm:placeholder:text-base focus-visible:border-zinc-400 focus-visible:ring-zinc-300/50 [&:-webkit-autofill]:[box-shadow:0_0_0_1000px_white_inset] ${
                              searchError ? "border-red-500 bg-red-50/40" : ""
                            }`}
                          />
                        </div>
                        <Button
                          type="submit"
                          disabled={isLoading || isQueryEmpty}
                          className={`h-12 w-full shrink-0 gap-2 px-0 text-base! transition-colors active:scale-[0.97] disabled:opacity-100 sm:w-40 ${
                            status === "success"
                              ? "bg-green-600 hover:bg-green-600"
                              : isQueryEmpty && !isLoading
                                ? "disabled:bg-gray-200 disabled:text-gray-400"
                                : ""
                          }`}
                        >
                          <AnimatePresence mode="wait" initial={false}>
                            <motion.span
                              key={status}
                              className="flex items-center justify-center gap-2"
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -6 }}
                              transition={{ duration: 0.15 }}
                            >
                              {status === "loading" ? (
                                <>
                                  <Loader2 className="size-5! animate-spin" />
                                  Zoeken...
                                </>
                              ) : status === "success" ? (
                                <>
                                  <Check className="size-5!" />
                                  Gevonden
                                </>
                              ) : (
                                "Zoeken"
                              )}
                            </motion.span>
                          </AnimatePresence>
                        </Button>
                      </form>
                    </div>

                    <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-5">
                      <div className={`${CARD} flex flex-col`}>
                        <div className={CARD_TITLE}>Bedrijfsgegevens</div>
                        <FieldGroup className={`${GRID} sm:grid-cols-2`}>
                          <Field className="sm:col-span-2">
                            <FieldLabel htmlFor="handelsnaam" className={LABEL}>
                              Statutaire naam / Handelsnaam
                            </FieldLabel>
                            <Input
                              key={`handelsnaam-${fillKey}`}
                              id="handelsnaam"
                              name="handelsnaam"
                              value={formData.handelsnaam}
                              onChange={handleChange}
                              aria-invalid={!!formErrors.handelsnaam}
                              placeholder="Bijv. Factview"
                              className={`${FIELD} ${fieldStyle("handelsnaam")}`}
                              required
                            />
                          </Field>

                          <Field>
                            <FieldLabel htmlFor="rechtsvorm" className={LABEL}>
                              Rechtsvorm
                            </FieldLabel>
                            <Select
                              key={`rechtsvorm-${fillKey}`}
                              value={formData.rechtsvorm}
                              onValueChange={(val) => {
                                if (val) {
                                  setFormData((prev) => ({
                                    ...prev,
                                    rechtsvorm: val,
                                  }));
                                  unmarkAutoFilled("rechtsvorm");
                                  clearFieldError("rechtsvorm");
                                }
                              }}
                            >
                              <SelectTrigger
                                id="rechtsvorm"
                                aria-invalid={!!formErrors.rechtsvorm}
                                className={`h-11! w-full bg-white px-4 text-base! ${fieldStyle("rechtsvorm")}`}
                              >
                                <SelectValue placeholder="Selecteer rechtsvorm" />
                              </SelectTrigger>
                              <SelectContent
                                side="top"
                                align="start"
                                className="w-(--radix-select-trigger-width)"
                              >
                                {KVK_RECHTSVORMEN.map((vorm) => (
                                  <SelectItem
                                    key={vorm}
                                    value={vorm}
                                    className="text-base"
                                  >
                                    {vorm}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </Field>

                          <Field>
                            <FieldLabel
                              htmlFor="registratieNummer"
                              className={LABEL}
                            >
                              Registratienummer
                            </FieldLabel>
                            <Input
                              key={`registratieNummer-${fillKey}`}
                              id="registratieNummer"
                              name="registratieNummer"
                              value={formData.registratieNummer}
                              onChange={handleChange}
                              aria-invalid={!!formErrors.registratieNummer}
                              placeholder="Bijv. 01234567"
                              className={`${FIELD} ${fieldStyle("registratieNummer")}`}
                              required={formData.vestigingsland === "Nederland"}
                            />
                          </Field>

                          <Field className="sm:col-span-2">
                            <FieldLabel htmlFor="naceCode" className={LABEL}>
                              NACE-code(s)
                            </FieldLabel>
                            <NaceSelector
                              key={`naceCode-${fillKey}`}
                              id="naceCode"
                              value={formData.naceCode}
                              hasError={!!formErrors.naceCode}
                              onChange={(val) => {
                                setFormData((prev) => ({
                                  ...prev,
                                  naceCode: val,
                                }));
                                unmarkAutoFilled("naceCode");
                                if (val.trim()) clearFieldError("naceCode");
                              }}
                              className={fieldStyle("naceCode")}
                            />
                          </Field>
                        </FieldGroup>
                      </div>

                      <div className={`${CARD} flex flex-col`}>
                        <div className={CARD_TITLE}>Vestigingsadres</div>
                        <FieldGroup className={`${GRID} sm:grid-cols-3`}>
                          <Field className="sm:col-span-3">
                            <FieldLabel htmlFor="adres" className={LABEL}>
                              Straatnaam en huisnummer
                            </FieldLabel>
                            <Input
                              key={`adres-${fillKey}`}
                              id="adres"
                              name="adres"
                              value={formData.adres}
                              onChange={handleChange}
                              aria-invalid={!!formErrors.adres}
                              placeholder="Bijv. Kerkstraat 12"
                              className={`${FIELD} ${fieldStyle("adres")}`}
                              required
                            />
                          </Field>

                          <Field>
                            <FieldLabel htmlFor="postcode" className={LABEL}>
                              Postcode
                            </FieldLabel>
                            <Input
                              key={`postcode-${fillKey}`}
                              id="postcode"
                              name="postcode"
                              value={formData.postcode}
                              onChange={handleChange}
                              aria-invalid={!!formErrors.postcode}
                              placeholder="1234 AB"
                              className={`${FIELD} ${fieldStyle("postcode")}`}
                              required
                            />
                          </Field>

                          <Field className="sm:col-span-2">
                            <FieldLabel htmlFor="plaats" className={LABEL}>
                              Plaats
                            </FieldLabel>
                            <Input
                              key={`plaats-${fillKey}`}
                              id="plaats"
                              name="plaats"
                              value={formData.plaats}
                              onChange={handleChange}
                              aria-invalid={!!formErrors.plaats}
                              placeholder="Bijv. Arnhem"
                              className={`${FIELD} ${fieldStyle("plaats")}`}
                              required
                            />
                          </Field>

                          <Field className="sm:col-span-3">
                            <FieldLabel htmlFor="vestigingsland" className={LABEL}>
                              Vestigingsland
                            </FieldLabel>
                            <CountrySelect
                              key={`vestigingsland-${fillKey}`}
                              id="vestigingsland"
                              value={formData.vestigingsland}
                              hasError={!!formErrors.vestigingsland}
                              onChange={(land) => {
                                const nextForm = {
                                  ...formData,
                                  vestigingsland: land,
                                };
                                setFormData(nextForm);
                                unmarkAutoFilled("vestigingsland");
                                if (land.trim()) clearFieldError("vestigingsland");
                                if (
                                  formData.postcode.trim() &&
                                  isValidFieldValue(
                                    "postcode",
                                    formData.postcode,
                                    nextForm
                                  )
                                ) {
                                  clearFieldError("postcode");
                                }
                                if (
                                  isValidFieldValue(
                                    "registratieNummer",
                                    formData.registratieNummer,
                                    nextForm
                                  )
                                ) {
                                  clearFieldError("registratieNummer");
                                }
                              }}
                              className={fieldStyle("vestigingsland")}
                            />
                          </Field>
                        </FieldGroup>
                      </div>
                    </div>
                  </>
                )}

                {step === 2 && (
                  <div className="grid flex-1 grid-cols-1 gap-4 lg:min-h-0 lg:grid-cols-2 lg:grid-rows-[minmax(0,1fr)] lg:gap-5">
                    <div className={`${CARD} flex min-h-0 flex-col`}>
                      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
                        <h2 className={CARD_TITLE}>Consolidatie</h2>
                        <div
                          role="radiogroup"
                          aria-label="Basis van rapportage"
                          className="inline-grid grid-cols-2 rounded-lg border border-gray-300 bg-gray-200/80 p-1"
                        >
                          {(
                            [
                              { id: "individueel", label: "Individueel" },
                              { id: "geconsolideerd", label: "Geconsolideerd" },
                            ] as const
                          ).map((option) => {
                            const active = formData.rapportageBasis === option.id;
                            return (
                              <button
                                key={option.id}
                                type="button"
                                role="radio"
                                aria-checked={active}
                                onClick={() => {
                                  setFormData((prev) => ({
                                    ...prev,
                                    rapportageBasis: option.id,
                                  }));
                                  if (option.id === "individueel") {
                                    closeSubForm();
                                    clearStep2Error("dochterondernemingen");
                                  }
                                }}
                                className={`relative flex h-8.5 items-center justify-center rounded-md px-3.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                                  active
                                    ? "text-white"
                                    : "text-zinc-600 hover:text-zinc-900"
                                }`}
                              >
                                {active && (
                                  <motion.div
                                    layoutId="rapportageBasisPill"
                                    transition={{
                                      type: "spring",
                                      stiffness: 420,
                                      damping: 32,
                                    }}
                                    className="absolute inset-0 rounded-md bg-primary shadow-xs"
                                  />
                                )}
                                <span className="relative z-10 whitespace-nowrap">
                                  {option.label}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <AnimatePresence mode="wait" initial={false}>
                        {formData.rapportageBasis === "geconsolideerd" ? (
                          <motion.div
                            key="geconsolideerd"
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{ duration: 0.2 }}
                            className="-mx-1 mt-4 flex min-h-0 flex-1 flex-col overflow-y-auto px-1"
                          >
                          <div className="flex min-h-6 items-center justify-between">
                          <span className={LABEL}>
                            Dochterondernemingen
                            {formData.dochterondernemingen.length > 0 && (
                              <span className="ml-1.5 font-normal text-muted-foreground">
                                ({formData.dochterondernemingen.length})
                              </span>
                            )}
                          </span>
                        </div>

                        {step2Errors.dochterondernemingen && (
                          <p role="alert" className="mt-1 text-sm leading-5 text-red-600">
                            Voeg minimaal één dochteronderneming toe, of kies voor Individueel.
                          </p>
                        )}

                            <AnimatePresence>
                              {isAddingSub && (
                                <motion.form
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: "auto" }}
                                  exit={{ opacity: 0, height: 0 }}
                                  transition={{ duration: 0.2 }}
                                  onSubmit={handleSaveSubsidiary}
                                  className="mt-2.5 shrink-0 overflow-hidden rounded-lg border border-gray-300 bg-white p-4 shadow-2xs"
                                >
                                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-12">
                                    <div className="sm:col-span-7">
                                      <label className="text-xs font-medium text-zinc-700">
                                        Naam dochteronderneming
                                      </label>
                                      <Input
                                        type="text"
                                        required
                                        autoFocus
                                        value={newSub.naam}
                                        onChange={(e) =>
                                          setNewSub((prev) => ({
                                            ...prev,
                                            naam: e.target.value,
                                          }))
                                        }
                                        placeholder="Bijv. Factview"
                                        className="mt-1.5 h-9 bg-white text-sm!"
                                      />
                                    </div>

                                    <div className="sm:col-span-5">
                                      <label className="text-xs font-medium text-zinc-700">
                                        Vestigingsland
                                      </label>
                                      <div className="mt-1.5">
                                        <CountrySelect
                                          id="sub-land"
                                          value={newSub.land}
                                          onChange={(land) =>
                                            setNewSub((prev) => ({
                                              ...prev,
                                              land,
                                            }))
                                          }
                                          className="h-9! px-3 text-sm!"
                                        />
                                      </div>
                                    </div>

                                    <div className="sm:col-span-5">
                                      <label className="text-xs font-medium text-zinc-700">
                                        Straat en huisnummer
                                      </label>
                                      <Input
                                        type="text"
                                        required
                                        value={newSub.adres}
                                        onChange={(e) =>
                                          setNewSub((prev) => ({
                                            ...prev,
                                            adres: e.target.value,
                                          }))
                                        }
                                        placeholder="Bijv. Kerkstraat 12"
                                        className="mt-1.5 h-9 bg-white text-sm!"
                                      />
                                    </div>

                                    <div className="sm:col-span-3">
                                      <label className="text-xs font-medium text-zinc-700">
                                        Postcode
                                      </label>
                                      <Input
                                        type="text"
                                        required
                                        value={newSub.postcode}
                                        onChange={(e) =>
                                          setNewSub((prev) => ({
                                            ...prev,
                                            postcode: e.target.value,
                                          }))
                                        }
                                        placeholder="1234 AB"
                                        className="mt-1.5 h-9 bg-white text-sm!"
                                      />
                                    </div>

                                    <div className="sm:col-span-4">
                                      <label className="text-xs font-medium text-zinc-700">
                                        Plaats
                                      </label>
                                      <Input
                                        type="text"
                                        required
                                        value={newSub.plaats}
                                        onChange={(e) =>
                                          setNewSub((prev) => ({
                                            ...prev,
                                            plaats: e.target.value,
                                          }))
                                        }
                                        placeholder="Bijv. Arnhem"
                                        className="mt-1.5 h-9 bg-white text-sm!"
                                      />
                                    </div>
                                  </div>

                                  <div className="mt-8 flex items-center justify-between gap-3">
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      onClick={closeSubForm}
                                    >
                                      Annuleren
                                    </Button>
                                    <Button
                                      type="submit"
                                      size="sm"
                                      disabled={!isSubValid}
                                    >
                                      {editingSubId ? "Opslaan" : "Toevoegen"}
                                    </Button>
                                  </div>
                                </motion.form>
                              )}
                            </AnimatePresence>

                            <div className="mt-3 flex min-h-0 flex-1 flex-col">
                              {!isAddingSub && (
                                <>
                                  <button
                                    type="button"
                                    onClick={handleStartAddSubsidiary}
                                    aria-invalid={!!step2Errors.dochterondernemingen}
                                    className={`group mb-2.5 flex w-full shrink-0 items-center gap-3 rounded-lg border border-dashed px-3.5 py-2.5 text-left transition-colors ${
                                      step2Errors.dochterondernemingen
                                        ? "border-red-500"
                                        : "border-gray-300"
                                    } bg-white/70 hover:border-zinc-400 hover:bg-white`}
                                  >
                                    <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-gray-100 text-zinc-700 transition-colors group-hover:bg-primary group-hover:text-white">
                                      <Plus className="size-4" />
                                    </span>
                                    <div className="min-w-0">
                                      <p className="text-sm font-medium text-zinc-900">
                                        Dochteronderneming toevoegen
                                      </p>
                                      <p className="truncate text-xs text-muted-foreground">
                                        {formData.dochterondernemingen.length === 0
                                          ? "Voeg entiteiten toe die worden meegeconsolideerd"
                                          : "Nog een entiteit toevoegen"}
                                      </p>
                                    </div>
                                  </button>
                                </>
                              )}

                              <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
                                {formData.dochterondernemingen.map((sub) => {
                                  const isEditing = editingSubId === sub.id;
                                  const landCode =
                                    LAND_NAAR_CODE[sub.land] ?? sub.land;
                                  return (
                                    <div
                                      key={sub.id}
                                      onClick={() =>
                                        handleStartEditSubsidiary(sub)
                                      }
                                      className={`flex cursor-pointer items-center gap-4 rounded-lg border px-3.5 py-2.5 shadow-2xs transition-colors ${
                                        isEditing
                                          ? "border-zinc-900 bg-white ring-1 ring-zinc-900/10"
                                          : "border-gray-200 bg-white hover:border-gray-300"
                                      }`}
                                    >
                                      <span className="min-w-0 flex-1 truncate font-medium text-zinc-900">
                                        {sub.naam}
                                      </span>

                                      <span className="shrink-0 truncate text-xs text-muted-foreground">
                                        {sub.plaats}, {landCode}
                                      </span>

                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        aria-label={`${sub.naam} verwijderen`}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleRemoveSubsidiary(sub.id);
                                        }}
                                        className="-mr-1.5 size-8 shrink-0 text-muted-foreground hover:text-red-600"
                                      >
                                        <Trash2 className="size-4" />
                                      </Button>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </motion.div>
                        ) : (
                          <motion.div
                            key="individueel"
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{ duration: 0.15 }}
                            className="mt-4 space-y-3 overflow-y-auto rounded-lg border border-gray-200 bg-white/80 p-5 text-sm leading-relaxed text-zinc-600"
                          >
                            <p>
                              U rapporteert op{" "}
                              <strong className="font-medium text-zinc-900">
                                individuele basis
                              </strong>
                              . Alleen de gegevens van{" "}
                              <span className="font-medium text-zinc-900">
                                {formData.handelsnaam || "deze onderneming"}
                              </span>{" "}
                              worden meegenomen in de duurzaamheidsrapportage.
                            </p>
                            <p>
                              Rapporteert{" "}
                              <span className="font-medium text-zinc-900">
                                {formData.handelsnaam || "deze onderneming"}
                              </span>{" "}
                              voor een gehele groep? Kies dan hierboven voor de optie{" "}
                              <strong className="font-medium text-zinc-900">
                                geconsolideerd
                              </strong>{" "}
                              en voeg de dochterondernemingen toe.
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    <div className="flex min-h-0 flex-col gap-4 lg:gap-5">
                      <div className={`${CARD} shrink-0`}>
                        <div className="flex items-center justify-between gap-4">
                          <div className="min-w-0">
                            <div className={CARD_TITLE}>Omvang</div>
                            <div className="mt-2 flex items-center gap-1.5">
                              <FieldLabel htmlFor="fte" className={LABEL}>
                                Aantal medewerkers
                              </FieldLabel>
                              <Popover>
                                <PopoverTrigger
                                  type="button"
                                  aria-label="Uitleg over FTE"
                                  className="inline-flex items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                >
                                  <Info className="size-4" />
                                </PopoverTrigger>
                                <PopoverContent
                                  side="top"
                                  align="start"
                                  className="w-84 text-sm text-zinc-700"
                                >
                                  <p>
                                    Het totaal aantal{" "}
                                    <span className="font-bold">
                                      werknemers in loondienst
                                    </span>{" "}
                                    omgerekend naar{" "}
                                    <span className="font-bold">
                                      voltijdsequivalenten
                                    </span>{" "}
                                    (FTE), waarbij een volledige werkweek (bijv. 36
                                    of 40 uur) telt als 1 FTE. Zzp’ers,
                                    uitzendkrachten, stagiairs en vrijwilligers
                                    tellen niet mee.
                                  </p>
                                </PopoverContent>
                              </Popover>
                            </div>
                          </div>

                          <div
                            className={`relative flex h-16 w-36 shrink-0 items-center rounded-xl border px-4 shadow-2xs sm:w-44 ${
                              step2Errors.fte
                                ? "border-red-500 bg-red-50/40 focus-within:border-red-500 focus-within:ring-[3px] focus-within:ring-red-500/20"
                                : "border-input bg-white focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50"
                            }`}
                          >
                            <input
                              id="fte"
                              name="fte"
                              type="number"
                              step={0.1}
                              min={0}
                              value={formData.fte}
                              onChange={handleChange}
                              aria-invalid={!!step2Errors.fte}
                              aria-describedby={
                                step2Errors.fte ? "fte-error" : undefined
                              }
                              className="w-full min-w-0 bg-transparent text-center text-3xl font-medium text-zinc-900 outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                            />
                            <span className="pointer-events-none ml-2 shrink-0 text-sm font-medium text-zinc-500 font-display">
                              FTE
                            </span>
                          </div>
                        </div>
                      </div>

                      <div
                        className={`${CARD_BASE} flex min-h-64 flex-1 flex-col lg:min-h-0 border-gray-300 bg-gray-100`}
                      >
                        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
                          <h2 className={CARD_TITLE}>Certificaten</h2>
                          <div
                            role="radiogroup"
                            aria-label="Duurzaamheidscertificaten of labels"
                            className="flex rounded-lg border border-gray-300 bg-gray-200/80 p-1"
                          >
                            {(
                              [
                                { id: "geen", label: "Niet van toepassing" },
                                { id: "wel", label: "Meenemen" },
                              ] as const
                            ).map((option) => {
                              const active =
                                formData.certificatenStatus === option.id;
                              return (
                                <button
                                  key={option.id}
                                  type="button"
                                  role="radio"
                                  aria-checked={active}
                                  onClick={() => {
                                    setFormData((prev) => ({
                                      ...prev,
                                      certificatenStatus: option.id,
                                    }));
                                    if (option.id === "geen") {
                                      clearStep2Error("certificaten");
                                    }
                                  }}
                                  className={`relative flex h-8.5 items-center justify-center rounded-md px-3.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                                    active
                                      ? "text-white"
                                      : "text-zinc-600 hover:text-zinc-900"
                                  }`}
                                >
                                  {active && (
                                    <motion.div
                                      layoutId="certificatenStatusPill"
                                      transition={{
                                        type: "spring",
                                        stiffness: 420,
                                        damping: 32,
                                      }}
                                      className="absolute inset-0 rounded-md bg-primary shadow-xs"
                                    />
                                  )}
                                  <span className="relative z-10 whitespace-nowrap">
                                    {option.label}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <AnimatePresence mode="wait" initial={false}>
                          {formData.certificatenStatus === "wel" ? (
                            <motion.div
                              key="wel-certificaten"
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -6 }}
                              transition={{ duration: 0.2 }}
                              className="-mx-1 mt-4 flex min-h-0 flex-1 flex-col overflow-y-auto px-1"
                            >
                              {step2Errors.certificaten && (
                                <p
                                  role="alert"
                                  className="mb-3 shrink-0 text-sm text-red-600"
                                >
                                  Voeg minimaal één certificaat toe, of kies voor
                                  Niet van toepassing.
                                </p>
                              )}
                              <CertificateSection
                                certificates={formData.certificaten}
                                onChange={(certificaten) => {
                                  setFormData((prev) => ({
                                    ...prev,
                                    certificaten,
                                  }));
                                  if (certificaten.length > 0) {
                                    clearStep2Error("certificaten");
                                  }
                                }}
                                rapportageBasis={formData.rapportageBasis}
                                companyName={formData.handelsnaam}
                                subsidiaries={formData.dochterondernemingen}
                                hasError={!!step2Errors.certificaten}
                              />
                            </motion.div>
                          ) : (
                            <motion.div
                              key="geen-certificaten"
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -6 }}
                              transition={{ duration: 0.15 }}
                              className="mt-4 space-y-3 overflow-y-auto rounded-lg border border-gray-200 bg-white/80 p-5 text-sm leading-relaxed text-zinc-600"
                            >
                              <p>
                                Beschikt uw organisatie over duurzaamheidscertificaten, keurmerken of
                                labels? Kies dan hierboven voor de optie{" "}
                                <strong className="font-medium text-zinc-900">meenemen</strong> om deze
                                toe te voegen.
                              </p>
                              <p>
                                Denk hierbij bijvoorbeeld aan ISO 14001, B Corp, FSC, EcoVadis of de{" "}
                                <span className="whitespace-nowrap">CO2-Prestatieladder</span>.
                              </p>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div className={`${CARD} flex flex-1 flex-col`}>
                    <div className={CARD_TITLE}>Vestigingen</div>
                    <div className="flex flex-1 items-center justify-center py-8 text-lg text-gray-500">
                      Hier wordt nog aan gewerkt...
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            <div className="flex shrink-0 items-center justify-between gap-3 pt-1">
              {step > 1 ? (
                <Button
                  variant="outline"
                  className="h-12 gap-2 px-5 text-base! active:scale-[0.97] sm:px-6"
                  onClick={() => goTo((step - 1) as Step)}
                >
                  <ArrowLeft className="size-5!" />
                  Vorige stap
                </Button>
              ) : (
                <div />
              )}

              <Button
                className={`group h-12 min-w-40 gap-2 px-5 text-base! transition-colors active:scale-[0.97] disabled:opacity-100 sm:px-6 ${
                  isFinishing ? "bg-green-600 hover:bg-green-600" : ""
                }`}
                disabled={isFinishing}
                onClick={() => {
                  if (step === 1) {
                    if (validateStep1()) goTo(2);
                  } else if (step === 2) {
                    if (validateStep2()) goTo(3);
                  } else {
                    handleFinish();
                  }
                }}
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={step < 3 ? "next" : isFinishing ? "saved" : "finish"}
                    className="flex items-center justify-center gap-2"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.15 }}
                  >
                    {step < 3 ? (
                      <>
                        Volgende stap
                        <ArrowRight className="size-5! transition-transform group-hover:translate-x-0.5" />
                      </>
                    ) : isFinishing ? (
                      <>
                        <Check className="size-5!" />
                        Opgeslagen
                      </>
                    ) : (
                      <>
                        Afronden
                        <ArrowRight className="size-5! transition-transform group-hover:translate-x-0.5" />
                      </>
                    )}
                  </motion.span>
                </AnimatePresence>
              </Button>
            </div>
          </section>
        </main>
      </div>
    </MotionConfig>
  );
}