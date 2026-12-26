"use client";

import { useEffect, useState } from "react";
import { PnLCalendar } from "@/components/calendar/PnLCalendar";
import { useTrades } from "@/hooks/useTrades";

export default function CalendarPage() {
  const { trades } = useTrades();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className="p-6 text-sm opacity-70">Loading calendar...</div>;
  }

  return <PnLCalendar trades={trades} />;
}
