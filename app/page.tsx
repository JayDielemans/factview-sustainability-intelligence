import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main>
        <div className="text-6xl font-display">  
          Factview Sustainability Intelligence
        </div>
        <div className="text-4xl mt-10 mb-14">
          Duurzaamheidsrapportage volgens de <span className="text-green-500 font-display font-semibold text-[43px]">Voluntary Standard</span>
        </div>
       <Button size="lg" className="h-21 w-40 bg-black text-xl text-white transition-colors hover:bg-zinc-800 hover:text-white">
        <Link href="/start">Start meteen</Link>
      </Button>
      </main>
    </div>
  );  
}
