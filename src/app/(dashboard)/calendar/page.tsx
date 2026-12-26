"use client";

import dynamic from "next/dynamic";
import { useTrades } from "@/hooks/useTrades";

const PnLCalendar = dynamic(
  () => import("@/components/calendar/PnLCalendar").then((m) => m.PnLCalendar),
  {
    ssr: false,
    loading: () => <div className="p-6 text-sm opacity-70">Loading calendar...</div>,
  }
);

export default function CalendarPage() {
  const { trades } = useTrades();
  return <PnLCalendar trades={trades} />;
}
