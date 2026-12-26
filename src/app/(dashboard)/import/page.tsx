"use client";

import React, { useMemo, useRef, useState } from "react";
import * as XLSX from "xlsx";
import { Upload, Download, FileSpreadsheet, CheckCircle2, AlertCircle } from "lucide-react";
import { useTrades } from "@/hooks/useTrades";

const ACCOUNTS = ["Main Account", "Funded Challenge", "Swing Account"];

export default function ImportPage() {
  const { trades, setTrades } = useTrades();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [tab, setTab] = useState<"connect" | "file">("file");
  const [account, setAccount] = useState<string>(ACCOUNTS[0]);
  const [status, setStatus] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  const existingKeys = useMemo(
    () => new Set(trades.map((t) => `${t.pair}|${t.direction}|${t.entry_price}|${t.exit_price}|${((t as unknown as Record<string, unknown>).closed_at ?? (t as unknown as Record<string, unknown>).opened_at ?? (t as unknown as Record<string, unknown>).closedAt ?? (t as unknown as Record<string, unknown>).openedAt ?? "")}`)),
    [trades]
  );

  function downloadTemplate() {
    const ws = XLSX.utils.json_to_sheet([{
      pair: "XAU/USD", direction: "SELL", lots: 0.06, entry_price: 3660, exit_price: 3640,
      net_pnl: 100, strategy_name: "London Breakout", session: "LONDON", status: "CLOSED",
      opened_at: "2026-12-14 14:00", closed_at: "2026-12-14 15:30", pre_trade_emotion: "Calm", notes: "Template example"
    }]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Trades");
    XLSX.writeFile(wb, "forex-journal-pro-template.xlsx");
  }

  async function handleFile(file: File) {
    setStatus(null);
    if (file.size > 10 * 1024 * 1024) {
      setStatus({ type: "err", msg: "File 10 MB se bari nahi honi chahiye." });
      return;
    }
    try {
      const wb = XLSX.read(await file.arrayBuffer(), { type: "array" });
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[wb.SheetNames[0]]);
      if (!rows.length) {
        setStatus({ type: "err", msg: "Sheet mein koi trade rows nahi milein." });
        return;
      }
      type TradeItem = ReturnType<typeof useTrades>["trades"][number];
      const incoming: TradeItem[] = [];
      let skipped = 0;
      rows.forEach((r, idx) => {
        const pair = String(r.pair ?? "").trim().toUpperCase();
        if (!pair) return;
        const direction = String(r.direction ?? "BUY").trim().toUpperCase() === "SELL" ? "SELL" : "BUY";
        const entry = Number(r.entry_price ?? 0), exit = Number(r.exit_price ?? 0);
        const lots = Number(r.lots ?? 0.01), netPnl = Number(r.net_pnl ?? 0);
        const openedAt = String(r.opened_at ?? new Date().toISOString().slice(0, 16).replace("T", " "));
        const closedAt = String(r.closed_at ?? openedAt);
        const key = `${pair}|${direction}|${entry}|${exit}|${closedAt}`;
        if (existingKeys.has(key)) { skipped += 1; return; }
        incoming.push({
          id: `imp-${Date.now()}-${idx}`, pair, direction,
          lots: Number.isFinite(lots) ? lots : 0.01,
          entry_price: Number.isFinite(entry) ? entry : 0,
          exit_price: Number.isFinite(exit) ? exit : 0,
          net_pnl: Number.isFinite(netPnl) ? netPnl : 0,
          strategy_name: String(r.strategy_name ?? "Imported"),
          session: String(r.session ?? "LONDON"),
          status: String(r.status ?? "CLOSED").toUpperCase() === "OPEN" ? "OPEN" : "CLOSED",
          opened_at: openedAt, closed_at: closedAt,
          pre_trade_emotion: String(r.pre_trade_emotion ?? "Neutral"),
          notes: `[${account}] ${String(r.notes ?? "")}`.trim(),
        } as unknown as TradeItem);
      });
      if (!incoming.length) {
        setStatus({ type: "err", msg: `Koi nayi trade add nahi hui (${skipped} duplicate skip).` });
        return;
      }
      setTrades([...incoming, ...trades]);
      setStatus({ type: "ok", msg: `${incoming.length} trades "${account}" mein import ho gayin.` });
    } catch {
      setStatus({ type: "err", msg: "File parse nahi ho saki. Valid .xlsx ya .csv use karein." });
    }
  }

  return (
    <div className="space-y-6 p-6 max-w-3xl">
      <div><h1 className="text-2xl font-semibold tracking-tight">Import Trades</h1><p className="text-sm text-muted-foreground">Sync a broker or import a file</p></div>
      <div className="space-y-1.5">
        <label className="text-xs uppercase tracking-wider text-muted-foreground">Import into</label>
        <select value={account} onChange={(e) => setAccount(e.target.value)} style={{ backgroundColor: "#0b1320", color: "#f1f5f9", colorScheme: "dark" }} className="w-full rounded-lg border border-border px-3 py-2.5 text-sm">
          {ACCOUNTS.map((acc) => <option key={acc} value={acc} style={{ backgroundColor: "#0b1320", color: "#f1f5f9" }}>{acc}</option>)}
        </select>
        <div className="flex items-center gap-2 text-xs text-muted-foreground"><span className="h-2 w-2 rounded-full bg-emerald-500/80" /><span>No broker connected</span></div>
      </div>
      <div className="grid grid-cols-2 border-b">
        <button type="button" onClick={() => setTab("connect")} className={`py-2.5 text-sm font-medium border-b-2 ${tab === "connect" ? "border-emerald-400 text-foreground" : "border-transparent text-muted-foreground"}`}>Connect</button>
        <button type="button" onClick={() => setTab("file")} className={`py-2.5 text-sm font-medium border-b-2 ${tab === "file" ? "border-emerald-400 text-foreground" : "border-transparent text-muted-foreground"}`}>Import File</button>
      </div>
      {tab === "file" ? (
        <div className="space-y-5">
          <div className="rounded-xl border p-5 space-y-3">
            <div className="text-sm font-medium">1. Download the template</div>
            <button type="button" onClick={downloadTemplate} className="inline-flex w-full items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium hover:bg-muted/50"><Download className="h-4 w-4" />Download template (.xlsx)</button>
          </div>
          <div className="rounded-xl border p-5 space-y-3">
            <div className="text-sm font-medium">2. Upload your filled-in template</div>
            <input ref={fileInputRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.currentTarget.value = ""; }} />
            <button type="button" onClick={() => fileInputRef.current?.click()} className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-8 text-center hover:bg-muted/30">
              <FileSpreadsheet className="h-7 w-7 text-muted-foreground" />
              <span className="text-sm font-medium">Choose your filled-in template</span>
              <span className="mt-1 inline-flex items-center gap-1.5 text-xs text-emerald-400"><Upload className="h-3.5 w-3.5" />Select file</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {[
            { code: "MT", name: "MetaTrader 5", sub: "Use MQL5 EA / statement export" },
            { code: "BY", name: "Bybit", sub: "Read-only API key" },
            { code: "IB", name: "Interactive Brokers", sub: "Flex Web Service token" },
          ].map((b) => (
            <div key={b.code} className="flex items-center justify-between rounded-xl border p-4">
              <div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-xs font-bold">{b.code}</div><div><div className="text-sm font-medium">{b.name}</div><div className="text-xs text-muted-foreground">{b.sub}</div></div></div>
              <span className="rounded-md border px-2.5 py-1 text-xs text-muted-foreground">Coming soon</span>
            </div>
          ))}
        </div>
      )}
      {status && (
        <div className={`flex items-center gap-2 rounded-lg border p-3 text-sm ${status.type === "ok" ? "border-emerald-500/40 text-emerald-400" : "border-red-500/40 text-red-400"}`}>
          {status.type === "ok" ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          <span>{status.msg}</span>
        </div>
      )}
    </div>
  );
}
