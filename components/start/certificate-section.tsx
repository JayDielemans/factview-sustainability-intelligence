
"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Building2, Check, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import type {
  CertificaatScope,
  Dochteronderneming,
  Duurzaamheidscertificaat,
  RapportageBasis,
} from "@/types/start";

const POPULAR_CERTIFICATES = [
  "ISO 14001",
  "B Corp",
  "FSC",
  "EcoVadis",
  "CO2-Prestatieladder",
] as const;

function createCertificateId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `cert-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

interface CertificateSectionProps {
  certificates: Duurzaamheidscertificaat[];
  onChange: (certificates: Duurzaamheidscertificaat[]) => void;
  rapportageBasis: RapportageBasis;
  companyName?: string;
  subsidiaries: Dochteronderneming[];
  hasError?: boolean;
}

interface DraftCertificate {
  naam: string;
  uitgevendeInstantie: string;
  beschrijving: string;
  doorlopend: boolean;
  geldigTot: string;
  scopeMode: "gehele-groep" | "selectie";
  includeParent: boolean;
  selectedSubsidiaryIds: string[];
}

const EMPTY_DRAFT: DraftCertificate = {
  naam: "",
  uitgevendeInstantie: "",
  beschrijving: "",
  doorlopend: false,
  geldigTot: "",
  scopeMode: "gehele-groep",
  includeParent: true,
  selectedSubsidiaryIds: [],
};

export function CertificateSection({
  certificates,
  onChange,
  rapportageBasis,
  companyName,
  subsidiaries,
  hasError = false,
}: CertificateSectionProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<DraftCertificate>(EMPTY_DRAFT);

  const parentLabel = companyName?.trim() || "Hoofdbedrijf";
  const showScopeSelector =
    rapportageBasis === "geconsolideerd" && subsidiaries.length > 0;

  const isValid =
    draft.naam.trim() !== "" &&
    (draft.doorlopend || draft.geldigTot.trim() !== "") &&
    (!showScopeSelector ||
      draft.scopeMode === "gehele-groep" ||
      draft.includeParent ||
      draft.selectedSubsidiaryIds.length > 0);

  const closeForm = () => {
    setDraft(EMPTY_DRAFT);
    setEditingId(null);
    setIsOpen(false);
  };

  const openNewForm = (presetName = "") => {
    setEditingId(null);
    setDraft({
      ...EMPTY_DRAFT,
      naam: presetName,
    });
    setIsOpen(true);
  };

  const openEditForm = (cert: Duurzaamheidscertificaat) => {
    setEditingId(cert.id);
    setDraft({
      naam: cert.naam,
      uitgevendeInstantie: cert.uitgevendeInstantie ?? "",
      beschrijving: cert.beschrijving ?? "",
      doorlopend: cert.doorlopend,
      geldigTot: cert.geldigTot ?? "",
      scopeMode: cert.scope?.type === "selectie" ? "selectie" : "gehele-groep",
      includeParent:
        cert.scope?.type === "selectie" ? cert.scope.includeParent : true,
      selectedSubsidiaryIds:
        cert.scope?.type === "selectie" ? cert.scope.dochterIds : [],
    });
    setIsOpen(true);
  };

  const toggleSubsidiary = (subId: string) => {
    setDraft((prev) => {
      const exists = prev.selectedSubsidiaryIds.includes(subId);
      return {
        ...prev,
        selectedSubsidiaryIds: exists
          ? prev.selectedSubsidiaryIds.filter((id) => id !== subId)
          : [...prev.selectedSubsidiaryIds, subId],
      };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;

    const scope: CertificaatScope | undefined = showScopeSelector
      ? draft.scopeMode === "selectie"
        ? {
            type: "selectie",
            includeParent: draft.includeParent,
            dochterIds: draft.selectedSubsidiaryIds,
          }
        : { type: "gehele-groep" }
      : undefined;

    const item: Duurzaamheidscertificaat = {
      id: editingId ?? createCertificateId(),
      naam: draft.naam.trim(),
      uitgevendeInstantie: draft.uitgevendeInstantie.trim() || undefined,
      beschrijving: draft.beschrijving.trim() || undefined,
      doorlopend: draft.doorlopend,
      geldigTot: draft.doorlopend
        ? undefined
        : draft.geldigTot.trim() || undefined,
      scope,
    };

    if (editingId) {
      onChange(certificates.map((c) => (c.id === editingId ? item : c)));
    } else {
      onChange([item, ...certificates]);
    }
    closeForm();
  };

  const handleRemove = (id: string) => {
    if (editingId === id) closeForm();
    onChange(certificates.filter((c) => c.id !== id));
  };

  const formatScopeLabel = (scope?: CertificaatScope) => {
    if (!showScopeSelector || !scope) return null;
    if (scope.type === "gehele-groep") return "Gehele groep";

    const parts: string[] = [];
    if (scope.includeParent) parts.push(parentLabel);
    const subNames = subsidiaries
      .filter((s) => scope.dochterIds.includes(s.id))
      .map((s) => s.naam);
    parts.push(...subNames);

    return parts.length > 0 ? parts.join(", ") : null;
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 flex-wrap gap-1.5">
        {POPULAR_CERTIFICATES.map((preset) => {
          const alreadyAdded = certificates.some(
            (c) => c.naam.toLowerCase() === preset.toLowerCase()
          );
          return (
            <button
              key={preset}
              type="button"
              onClick={() => openNewForm(preset)}
              className="rounded-md border border-gray-300 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 transition-colors hover:bg-gray-50"
            >
              {alreadyAdded ? `+ Nog een ${preset}` : `+ ${preset}`}
            </button>
          );
        })}
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            onSubmit={handleSubmit}
            className="mt-3 shrink-0 overflow-hidden rounded-lg border border-gray-300 bg-white p-4 shadow-2xs"
          >
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-medium text-zinc-700">
                    Naam
                  </label>
                  <Input
                    type="text"
                    required
                    autoFocus
                    value={draft.naam}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, naam: e.target.value }))
                    }
                    placeholder="Bijv. ISO 14001"
                    className="mt-1.5 h-9 bg-white text-sm!"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-zinc-700">
                    Uitgevende instantie
                  </label>
                  <Input
                    type="text"
                    value={draft.uitgevendeInstantie}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        uitgevendeInstantie: e.target.value,
                      }))
                    }
                    placeholder="Bijv. TÜV, SKAO, B Lab"
                    className="mt-1.5 h-9 bg-white text-sm!"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-zinc-700">
                  Beschrijving
                </label>
                <Input
                  type="text"
                  value={draft.beschrijving}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      beschrijving: e.target.value,
                    }))
                  }
                  placeholder="Korte toelichting, niveau of scope"
                  className="mt-1.5 h-9 bg-white text-sm!"
                />
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div className="flex-1">
                  <label className="text-xs font-medium text-zinc-700">
                    Einddatum
                  </label>
                  <Input
                    type="date"
                    disabled={draft.doorlopend}
                    required={!draft.doorlopend}
                    value={draft.geldigTot}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        geldigTot: e.target.value,
                      }))
                    }
                    className="mt-1.5 h-9 bg-white text-sm! disabled:bg-gray-100"
                  />
                </div>

                <label className="flex h-9 cursor-pointer items-center gap-2.5 px-1 text-sm text-zinc-700 select-none">
                  <Checkbox
                    checked={draft.doorlopend}
                    onCheckedChange={(checked) => {
                      const isChecked = checked === true;
                      setDraft((prev) => ({
                        ...prev,
                        doorlopend: isChecked,
                        geldigTot: isChecked ? "" : prev.geldigTot,
                      }));
                    }}
                  />
                  <span>Doorlopend</span>
                </label>
              </div>

              {showScopeSelector && (
                <div className="mt-6 border-t border-gray-200 pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-sm font-medium text-zinc-800">
                      Geldt voor
                    </span>
                    <div
                      role="radiogroup"
                      aria-label="Scope van het certificaat"
                      className="inline-grid grid-cols-2 rounded-lg border border-gray-300 bg-gray-200/80 p-1"
                    >
                      {(
                        [
                          { id: "gehele-groep", label: "Gehele groep" },
                          { id: "selectie", label: "Specifieke entiteiten" },
                        ] as const
                      ).map((option) => {
                        const active = draft.scopeMode === option.id;
                        return (
                          <button
                            key={option.id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() =>
                              setDraft((prev) => ({
                                ...prev,
                                scopeMode: option.id,
                              }))
                            }
                            className={`relative flex h-8 items-center justify-center rounded-md px-3.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                              active
                                ? "text-white"
                                : "text-zinc-600 hover:text-zinc-900"
                            }`}
                          >
                            {active && (
                              <motion.div
                                layoutId="certificaatScopePill"
                                transition={{
                                  type: "spring",
                                  stiffness: 420,
                                  damping: 32,
                                }}
                                className="absolute inset-0 rounded-md bg-primary shadow-2xs"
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

                  <AnimatePresence>
                    {draft.scopeMode === "selectie" && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="mb-6 mt-5 grid grid-cols-1 gap-2 sm:flex sm:flex-wrap">
                          <button
                            type="button"
                            aria-pressed={draft.includeParent}
                            onClick={() =>
                              setDraft((prev) => ({
                                ...prev,
                                includeParent: !prev.includeParent,
                              }))
                            }
                            className={`flex w-full cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-all select-none sm:w-auto ${
                              draft.includeParent
                                ? "border-green-600 bg-green-50 text-green-950 shadow-2xs"
                                : "border-gray-300 bg-white text-zinc-700 hover:border-gray-400 hover:bg-gray-50"
                            }`}
                          >
                            <Building2
                              className={`size-3.5 shrink-0 ${
                                draft.includeParent
                                  ? "text-green-700"
                                  : "text-zinc-500"
                              }`}
                            />
                            <span className="font-medium">{parentLabel}</span>
                            <span
                              className={`text-[11px] ${
                                draft.includeParent
                                  ? "text-green-700/80"
                                  : "text-muted-foreground"
                              }`}
                            >
                              (hoofdbedrijf)
                            </span>
                            {draft.includeParent && (
                              <Check className="ml-auto size-3.5 shrink-0 text-green-700 sm:ml-0.5" />
                            )}
                          </button>

                          {subsidiaries.map((sub) => {
                            const checked = draft.selectedSubsidiaryIds.includes(
                              sub.id
                            );
                            return (
                              <button
                                key={sub.id}
                                type="button"
                                aria-pressed={checked}
                                onClick={() => toggleSubsidiary(sub.id)}
                                className={`flex w-full cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-all select-none sm:w-auto ${
                                  checked
                                    ? "border-green-600 bg-green-50 text-green-950 shadow-2xs"
                                    : "border-gray-300 bg-white text-zinc-700 hover:border-gray-400 hover:bg-gray-50"
                                }`}
                              >
                                <Building2
                                  className={`size-3.5 shrink-0 ${
                                    checked ? "text-green-700" : "text-zinc-500"
                                  }`}
                                />
                                <span className="font-medium">{sub.naam}</span>
                                {checked && (
                                  <Check className="ml-auto size-3.5 shrink-0 text-green-700 sm:ml-0.5" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </div>

            <div className="mt-8 flex items-center justify-between gap-3">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={closeForm}
              >
                Annuleren
              </Button>
              <Button type="submit" size="sm" disabled={!isValid}>
                {editingId ? "Opslaan" : "Toevoegen"}
              </Button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      <div className="mt-3 flex min-h-0 flex-1 flex-col">
        {!isOpen && (
          <button
            type="button"
            onClick={() => openNewForm()}
            className={`group mb-2.5 flex w-full shrink-0 items-center gap-3 rounded-lg border border-dashed px-3.5 py-2.5 text-left transition-colors ${
              hasError
                ? "border-red-500"
                : "border-gray-300"
            } bg-white/70 hover:border-zinc-400 hover:bg-white`}
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-gray-100 text-zinc-700 transition-colors group-hover:bg-primary group-hover:text-white">
              <Plus className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium text-zinc-900">
                Certificaat toevoegen
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {certificates.length === 0
                  ? "Voeg een certificaat, keurmerk of label toe"
                  : "Nog een certificaat of label toevoegen"}
              </p>
            </div>
          </button>
        )}

        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
          {certificates.map((cert) => {
            const scopeLabel = formatScopeLabel(cert.scope);
            const metaParts = [
              cert.uitgevendeInstantie,
              cert.doorlopend
                ? "Doorlopend"
                : cert.geldigTot
                  ? `Geldig tot ${cert.geldigTot}`
                  : null,
              scopeLabel,
            ].filter(Boolean);

            return (
              <div
                key={cert.id}
                onClick={() => openEditForm(cert)}
                className="flex cursor-pointer items-start justify-between gap-3 rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 shadow-2xs transition-colors hover:border-gray-300"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-zinc-900">
                    {cert.naam}
                  </p>
                  {cert.beschrijving && (
                    <p className="truncate text-xs text-zinc-600">
                      {cert.beschrijving}
                    </p>
                  )}
                  {metaParts.length > 0 && (
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {metaParts.join(" · ")}
                    </p>
                  )}
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`${cert.naam} verwijderen`}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemove(cert.id);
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
    </div>
  );
}