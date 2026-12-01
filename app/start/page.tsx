"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ArrowRight, ArrowLeft, Search, Loader2 } from "lucide-react";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select";

import countries from "i18n-iso-countries";

const landenObject = countries.getNames("nl", { select: "official" });
const alleLanden = Object.values(landenObject).sort((a, b) =>
  a.localeCompare(b, "nl")
);

const LANDEN_LIJST = [
  "Nederland",
  "België",
  ...alleLanden.filter((land) => land !== "Nederland" && land !== "België"),
];

export default function Start() {

  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    handelsnaam: "",
    rechtsvorm: "",
    naceCode: "",
    adres: "",
    postcode: "",
    plaats: "",
    vestigingsland: "Nederland",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleKvkSearch = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();

    const trimmed = query.trim();
    if (!trimmed) return;

    //TODO regex

    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/kvk?query=${encodeURIComponent(trimmed)}`);
      if (!res.ok) throw new Error("Bedrijf niet gevonden.");

      const data = await res.json();

        setFormData((prev) => ({
          ...prev,
          handelsnaam: data.handelsnaam,
          rechtsvorm: data.rechtsvorm,
          naceCode: data.naceCode,
          adres: data.adres,
          postcode: data.postcode,
          plaats: data.plaats,
          vestigingsland: data.vestigingsland,
        }));
    } catch (err) {
      setError("Er is iets misgegaan bij het ophalen van de gegevens.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <main className="mx-auto flex h-full w-full max-w-4/5 flex-col py-8">
        <section id="progression" className="shrink-0">
          <div className="flex items-center justify-between gap-6">
            <div className="flex items-center gap-6">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-primary text-3xl font-bold text-primary-foreground">
                B1
              </div>
              <h1 className="font-display text-4xl tracking-tight">
                Uw bedrijfsprofiel
              </h1>
            </div>

           <div className="flex w-118 shrink-0 gap-6">
              <div className="flex flex-1 flex-col gap-2.5">
                <span
                  className={`whitespace-nowrap text-lg ${
                    step === 1
                      ? "font-semibold text-zinc-900"
                      : "text-muted-foreground"
                  }`}
                >
                  1. Bedrijfsgegevens
                </span>
                <div
                  className={`h-2 w-full rounded-full transition-colors ${
                    step === 1 ? "bg-primary" : "bg-gray-300"
                  }`}
                />
              </div>

              <div className="flex flex-1 flex-col gap-2.5">
                <span
                  className={`whitespace-nowrap text-lg ${
                    step === 2
                      ? "font-semibold text-zinc-900"
                      : "text-muted-foreground"
                  }`}
                >
                  2. Omvang & cijfers
                </span>
                <div
                  className={`h-2 w-full rounded-full transition-colors ${
                    step === 2 ? "bg-primary" : "bg-gray-300"
                  }`}
                />
              </div>
            </div>
          </div>
        </section>

        <section id="grid" className="mt-6 flex min-h-0 flex-1 flex-col gap-6">
          <div className="shrink-0 rounded-xl border border-gray-300 bg-gray-100 p-8">
            <h2 className="font-display text-2xl font-normal tracking-tight">
              Gegevens ophalen bij de Kamer van Koophandel
            </h2>
            <form onSubmit={async (e) => {handleKvkSearch(e);}} className="mt-4 flex gap-3">
              <div className="relative flex-1"> 
                <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    if (error) setError(null);
                  }}
                  disabled={isLoading}
                  placeholder="Vul uw KVK-nummer of bedrijfsnaam in"
                  className="h-14 bg-white pl-12 text-lg! placeholder:text-base"
                />
              </div>
             <Button type="submit" disabled={isLoading || !query.trim()} className="h-14 shrink-0 gap-2 px-8 text-lg!">
              {isLoading ? (
                <>
                  <Loader2 className="size-5! animate-spin" />
                  Zoeken...
                </>
              ) : (
                "Zoeken"
              )}
            </Button>
            </form>
          </div>
                
          <div className="flex min-h-0 flex-1 gap-6">
            <div className="h-full w-1/2 rounded-xl border border-gray-300 bg-gray-100 p-8">
                <div className="text-3xl font-display">
                  Bedrijfsgegevens
                </div>
                <FieldGroup className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <Field className="md:col-span-2">
                    <FieldLabel
                      htmlFor="handelsnaam"
                      className="text-sm font-medium text-zinc-700"
                    >
                      Statutaire naam / Handelsnaam
                    </FieldLabel>
                    <Input
                      id="handelsnaam"
                      name="handelsnaam"
                      value={formData.handelsnaam}
                      onChange={handleChange}
                      placeholder="Bijv. Bakkerij Jansen B.V."
                      className="h-12 bg-white px-4 text-base!"
                      required
                    />
                  </Field>

                  <Field>
                    <FieldLabel
                      htmlFor="rechtsvorm"
                      className="text-sm font-medium text-zinc-700"
                    >
                      Rechtsvorm
                    </FieldLabel>
                    <Input
                      id="rechtsvorm"
                      name="rechtsvorm"
                      value={formData.rechtsvorm}
                      onChange={handleChange}
                      placeholder="Bijv. B.V. of Eenmanszaak"
                      className="h-12 bg-white px-4 text-base!"
                      required
                    />
                  </Field>

                  <Field>
                    <FieldLabel
                      htmlFor="naceCode"
                      className="text-sm font-medium text-zinc-700"
                    >
                      NACE-code(s)
                    </FieldLabel>
                    <Input
                      id="naceCode"
                      name="naceCode"
                      value={formData.naceCode}
                      onChange={handleChange}
                      placeholder="Bijv. 62.01"
                      className="h-12 bg-white px-4 text-base!"
                      required
                    />
                  </Field>
                </FieldGroup>
            </div>
            <div className="h-full w-1/2 rounded-xl border border-gray-300 bg-gray-100 p-8">
                 <div className="text-3xl font-display">
                  Vestigingsadres
                </div>
                <FieldGroup className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                  <Field className="md:col-span-3">
                    <FieldLabel
                      htmlFor="adres"
                      className="text-sm font-medium text-zinc-700"
                    >
                      Straatnaam en huisnummer
                    </FieldLabel>
                    <Input
                      id="adres"
                      name="adres"
                      value={formData.adres}
                      onChange={handleChange}
                      placeholder="Bijv. Kerkstraat 12"
                      className="h-12 bg-white px-4 text-base!"
                      required
                    />
                  </Field>

                  <Field>
                    <FieldLabel
                      htmlFor="postcode"
                      className="text-sm font-medium text-zinc-700"
                    >
                      Postcode
                    </FieldLabel>
                    <Input
                      id="postcode"
                      name="postcode"
                      value={formData.postcode}
                      onChange={handleChange}
                      placeholder="1234 AB"
                      className="h-12 bg-white px-4 text-base!"
                      required
                    />
                  </Field>

                  <Field className="md:col-span-2">
                    <FieldLabel
                      htmlFor="plaats"
                      className="text-sm font-medium text-zinc-700"
                    >
                      Plaats
                    </FieldLabel>
                    <Input
                      id="plaats"
                      name="plaats"
                      value={formData.plaats}
                      onChange={handleChange}
                      placeholder="Bijv. Arnhem"
                      className="h-12 bg-white px-4 text-base!"
                      required
                    />
                  </Field>

                  <Field className="md:col-span-3">
                    <FieldLabel
                      htmlFor="vestigingsland"
                      className="text-sm font-medium text-zinc-700"
                    >
                      Vestigingsland
                    </FieldLabel>

                   <Select
                      value={formData.vestigingsland}
                      onValueChange={(gekozenLand) => {
                        if (gekozenLand) {
                          setFormData((prev) => ({
                            ...prev,
                            vestigingsland: gekozenLand,
                          }));
                        }
                      }}>
                      <SelectTrigger
                        id="vestigingsland"
                        className="h-12! w-full bg-white px-4 text-base!"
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
                  </Field>
                </FieldGroup>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-between">
            {step === 2 ? (
              <Button
                variant="outline"
                className="h-14 gap-3 px-8 text-lg!"
                onClick={() => setStep(1)}
              >
                <ArrowLeft className="size-6!" />
                Vorige stap
              </Button>
            ) : (
              <div />
            )}

            <Button
              className="h-14 gap-3 px-8 text-lg!"
              onClick={() => {
              if (step === 1) {
                setStep(2);
              } else {
                router.push("/dashboard");
              }
            }}
            >
              {step === 1 ? "Volgende stap" : "Afronden"}
              <ArrowRight className="size-6!" />
            </Button>
          </div>
        </section>
      </main>
    </div>
  );
}