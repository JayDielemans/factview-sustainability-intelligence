import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="relative flex min-h-dvh flex-1 flex-col items-center justify-center overflow-hidden bg-zinc-50 font-sans dark:bg-black">
      {/* Subtiele achtergrondglow in Factview-groen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-[500px] w-[800px] -translate-x-1/2 rounded-full bg-[#008F51]/[0.07] blur-3xl"
      />

      <main className="relative px-6">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 font-display text-[44px] tracking-tight sm:text-[50px]">
          <img
            src="/images/logo.png"
            alt="Factview"
            className="h-24 w-auto object-contain translate-y-3"
          />
          <span className="leading-none mt-7">Sustainability Intelligence</span>
        </div>

        <div className="mt-10 mb-12 text-3xl text-zinc-600 sm:text-4xl dark:text-zinc-400">
          Duurzaamheidsrapportage volgens de{" "}
          <span className="font-display text-[36px] text-[#008F51] sm:text-[43px]">
            Voluntary Standard
          </span>
        </div>

        <div className="flex flex-col items-start gap-4">
          <Button
            size="lg"
            className="group h-14 rounded-xl bg-zinc-950 px-8 text-base font-medium text-white shadow-sm transition-colors hover:bg-zinc-800"
          >
            <Link href="/start" prefetch className="inline-flex items-center gap-2.5">
              Start meteen
              <ArrowRight className="size-4 transition-transform duration-150 group-hover:translate-x-0.5" />
            </Link>
          </Button>
        </div>
      </main>
    </div>
  );
}