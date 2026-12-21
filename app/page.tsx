import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 font-display text-[44px] sm:text-[50px]">
          <img
            src="/images/logo.png"
            alt="Factview"
            className="h-24 w-auto object-contain translate-y-3"
          />
          <span className="leading-none mt-7">Sustainability Intelligence</span>
        </div>
        <div className="text-4xl mt-10 mb-14">
          Duurzaamheidsrapportage volgens de{" "}
          <span className="font-display text-[43px] text-[#008F51]">
            Voluntary Standard
          </span>
        </div>
        <Button
          size="lg"
          className="h-21 w-40 bg-black text-xl text-white transition-colors hover:bg-zinc-800 hover:text-white"
        >
          <Link href="/start">Start meteen</Link>
        </Button>
      </main>
    </div>
  );
}