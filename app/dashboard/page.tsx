import Link from "next/link";

export default function Dashboard() {
    return (
        <div>
            <div className="flex text-5xl m-10 gap-10">
                Dashboard
                <Link href="/start" className="underline">Terug</Link>
            </div>
        </div>
    )
}