"use client";

import React, { useMemo, useRef, useState } from "react";
import * as XLSX from "xlsx";

function toNum(v: unknown): number {
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  if (typeof v === "string") {
    const cleaned = v.replace(/[^0-9.-]+/g, "");
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}
import { Upload, Download, FileSpreadsheet, CheckCircle2, AlertCircle } from "lucide-react";
import { useTrades } from "@/hooks/useTrades";

const ACCOUNTS = ["Main Account", "Funded Challenge", "Swing Account"];

function pickVal(row: Record<string, unknown>, keys: string[]): unknown {
  const lower = Object.fromEntries(
    Object.entries(row).map(([k, v]) => [k.trim().toLowerCase().replace(/[^a-z0-9]/g, ""), v])
  );
  for (const key of keys) {
    const k = key.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (k in lower && lower[k] !== undefined && lower[k] !== null && String(lower[k]).trim() !== "") {
      return lower[k];
    }
  }
  return undefined;
}

function parseMt5Matrix(matrix: unknown[][]): Record<string, unknown>[] {
  const headerIdx = matrix.findIndex((r) => {
    if (!Array.isArray(r)) return false;
    const joined = r.map((c) => String(c ?? "").trim().toLowerCase()).join("|");
    return (joined.includes("symbol") || joined.includes("pair") || joined.includes("item") || joined.includes("instrument")) && (joined.includes("profit") || joined.includes("pnl") || joined.includes("net_pnl") || joined.includes("swap") || joined.includes("commission"));
  });
  if (headerIdx === -1) return [];
  const headers = (matrix[headerIdx] as unknown[]).map((h) => String(h ?? "").trim());
  const out: Record<string, unknown>[] = [];
  for (let i = headerIdx + 1; i < matrix.length; i++) {
    const row = matrix[i];
    if (!Array.isArray(row)) continue;
    const obj: Record<string, unknown> = {};
    let hasData = false;
    headers.forEach((h, idx) => {
      if (!h) return;
      const val = row[idx];
      if (val !== undefined && val !== null && String(val).trim() !== "") hasData = true;
      obj[h] = val;
    });
    if (!hasData) continue;
    const firstCol = String(row[0] ?? "").trim().toLowerCase();
    if (firstCol.startsWith("total") || firstCol.startsWith("balance") || firstCol.startsWith("credit") || firstCol.startsWith("swap")) continue;
    out.push(obj);
  }
  return out;
}

function normalizeRow(r: Record<string, unknown>, account: string, idx: number, existingKeys: Set<string>) {
  const rawPair = String(pickVal(r, ["pair", "symbol", "item", "instrument"]) ?? "").trim().toUpperCase();
  if (!rawPair || rawPair.includes("BALANCE") || rawPair.includes("DEPOSIT") || rawPair.includes("WITHDRAWAL")) return null;
  const pair = rawPair.replace(/^([A-Z]{3})([A-Z]{3})$/, "export default function ImportPage()/$2");
  const rawDir = String(pickVal(r, ["direction", "type", "side", "action"]) ?? "BUY").trim().toUpperCase();
  if (rawDir.includes("BALANCE") || rawDir.includes("CREDIT")) return null;
  const direction = rawDir.includes("SELL") ? "SELL" : "BUY";
  const lots = Number(pickVal(r, ["lots", "volume", "size", "qty"]) ?? 0.01);
  const entry = Number(pickVal(r, ["entry_price", "price", "open_price", "entry"]) ?? 0);
  const exit = Number(pickVal(r, ["exit_price", "close_price", "exit"]) ?? entry);
  const commission = Number(pickVal(r, ["commission", "fee"]) ?? 0);
  const swap = Number(pickVal(r, ["swap"]) ?? 0);
  const rawProfit = toNum(pickVal(r, ["net_pnl", "profit", "pnl", "realized_pnl", "net profit", "closed p&l"]));
  const netPnl = Number.isFinite(rawProfit) ? rawProfit + (Number.isFinite(commission) ? commission : 0) + (Number.isFinite(swap) ? swap : 0) : 0;
  const openedAt = String(pickVal(r, ["opened_at", "time", "open_time", "opentime"]) ?? new Date().toISOString().slice(0, 16).replace("T", " "));
  const closedAt = String(pickVal(r, ["closed_at", "close_time", "closetime"]) ?? openedAt);
  const key = `${pair}|${direction}|${entry}|${exit}|${closedAt}`;
  if (existingKeys.has(key)) return { duplicate: true as const };
  return {
    duplicate: false as const,
    trade: {
      id: `imp-${Date.now()}-${idx}`,
      pair,
      direction,
      lots: Number.isFinite(lots) && lots > 0 ? lots : 0.01,
      entry_price: Number.isFinite(entry) ? entry : 0,
      exit_price: Number.isFinite(exit) ? exit : 0,
      net_pnl: Number.isFinite(netPnl) ? Number(netPnl.toFixed(2)) : 0,
      strategy_name: String(pickVal(r, ["strategy_name", "strategy", "comment"]) ?? "MT5 Import"),
      session: String(pickVal(r, ["session"]) ?? "LONDON"),
      status: String(pickVal(r, ["status"]) ?? "CLOSED").toUpperCase() === "OPEN" ? "OPEN" : "CLOSED",
      opened_at: openedAt,
      closed_at: closedAt,
      pre_trade_emotion: String(pickVal(r, ["pre_trade_emotion", "emotion"]) ?? "Neutral"),
      notes: `[${account}] ${String(pickVal(r, ["notes", "comment", "ticket", "deal"]) ?? "")}`.trim(),
    },
  };
}

export default function ImportPage() {
  const { trades, setTrades } = useTrades();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [tab, setTab] = useState<"connect" | "file">("file");
  const [account, setAccount] = useState<string>(ACCOUNTS[0]);
  const [status, setStatus] = useState<{ type: "ok" | "err"; msg: string } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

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
  function handleDragOver(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  }

  function handleDragLeave(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setIsDragging(false);
    }
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f) void handleFile(f);
  }


  async function handleFile(file: File) {
    setStatus(null);
    if (file.size > 10 * 1024 * 1024) {
      setStatus({ type: "err", msg: "File 10 MB se bari nahi honi chahiye." });
      return;
    }
    try {
            const lowerName = file.name.toLowerCase();
      let rows: Record<string, unknown>[] = [];
      if (lowerName.endsWith(".json") || lowerName.endsWith(".html") || lowerName.endsWith(".htm")) {
        const text = await file.text();
        const match = text.match(/window\.__report\s*=\s*(\{[\s\S]*?\});?\s*(?:<\/script>|$)/);
        const parsed = JSON.parse(match ? match[1] : text) as {
          account?: { account?: number | string; currency?: string };
          balance?: { total?: number };
          profitTotal?: { profit?: number; loss?: number };
          longShortTotal?: { long?: number; short?: number };
          start_ts?: number;
          end_ts?: number;
        };
        const total = (parsed.longShortTotal?.long ?? 0) + (parsed.longShortTotal?.short ?? 0);
        const openedIso = parsed.start_ts ? new Date(parsed.start_ts * 1000).toISOString() : new Date().toISOString();
        const tradeDate = openedIso.slice(0, 10);
        rows = [{
          pair: "XAU/USD",
          direction: (parsed.longShortTotal?.short ?? 0) >= (parsed.longShortTotal?.long ?? 0) ? "SELL" : "BUY",
          lots: 0.01,
          net_pnl: (() => {
            const raw = parsed as Record<string, unknown>;
            const bal = (raw.balance ?? {}) as Record<string, unknown>;
            const pt = (raw.profitTotal ?? {}) as Record<string, unknown>;
            return toNum(pt.profit ?? bal.profit ?? raw.profit ?? raw.realized_pnl ?? bal.total);
          })(),
          status: "CLOSED",
          trade_date: tradeDate,
          created_at: openedIso,
          opened_at: openedIso,
          closed_at: parsed.end_ts ? new Date(parsed.end_ts * 1000).toISOString() : openedIso,
          notes: `Exness ${parsed.account?.account ?? ""} (${parsed.account?.currency ?? "USC"}) - ${total} trades`,
        }];
      } else {
        const wb = XLSX.read(await file.arrayBuffer(), { type: "array" });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);
        const hasTemplateCols = rows.some((r) => "pair" in r || "symbol" in r || "Symbol" in r || "profit" in r || "Profit" in r);
        if (!hasTemplateCols) {
          const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1 });
          rows = parseMt5Matrix(matrix);
        }
      }
      if (!rows.length) {
        setStatus({ type: "err", msg: "Sheet mein koi trade rows nahi milein." });
        return;
      }
      type TradeItem = ReturnType<typeof useTrades>["trades"][number];
      const incoming: TradeItem[] = [];
      let skipped = 0;
      rows.forEach((r, idx) => {
        const res = normalizeRow(r, account, idx, existingKeys);
        if (!res) return;
        if (res.duplicate) { skipped += 1; return; }
        incoming.push(res.trade as unknown as TradeItem);
      });
      if (!incoming.length) {
        setStatus({ type: "err", msg: `Koi nayi trade add nahi hui (${skipped} duplicate skip).` });
        return;
      }
      setTrades([...incoming, ...trades]);
      setStatus({ type: "ok", msg: `${incoming.length} trades "${account}" mein import ho gayin${skipped ? ` (${skipped} duplicate skip)` : ""}.` });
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
            <input ref={fileInputRef} type="file" accept=".xlsx,.xls,.csv,.json,.html,.htm" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.currentTarget.value = ""; }} />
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








