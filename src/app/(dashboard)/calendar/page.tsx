import React from 'react';
import { PnLCalendar } from '@/components/calendar/PnLCalendar';
import { SAMPLE_TRADES } from '@/lib/mock-trades';

export default function CalendarPage() {
  return (
    <div className="space-y-6">
      <PnLCalendar
        trades={SAMPLE_TRADES}
        initialYear={2026}
        initialMonthZeroIndexed={11}
      />
    </div>
  );
}