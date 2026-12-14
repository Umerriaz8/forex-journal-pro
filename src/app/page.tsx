import Link from "next/link";
import { Activity, ArrowUpRight, ShieldCheck } from "lucide-react";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#090d16] text-white flex flex-col justify-center px-6">
      <div className="max-w-2xl mx-auto w-full rounded-2xl border border-slate-800/80 bg-[#0c1220] p-8 shadow-2xl">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400 mb-6">
          <Activity className="h-3.5 w-3.5" />
          <span>Phase 1 Environment Verified</span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
          Forex Journal <span className="text-emerald-400">Pro</span>
        </h1>

        <p className="mt-3 text-sm sm:text-base text-slate-400 leading-relaxed">
          Architecture initialized. Next.js App Router, TypeScript, Tailwind CSS,
          and shadcn/ui primitives are ready for Phase 2.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition-colors"
          >
            <span>Launch Terminal</span>
            <ArrowUpRight className="h-4 w-4" />
          </Link>

          <div className="inline-flex items-center gap-2 text-xs text-slate-400">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span>Strict TypeScript • Institutional Dark Theme</span>
          </div>
        </div>
      </div>
    </main>
  );
}