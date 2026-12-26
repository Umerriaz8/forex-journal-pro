'use client';

import { useCallback, useEffect, useState } from 'react';
import { SAMPLE_TRADES } from '@/lib/mock-trades';
import type { Trade } from '@/types/trading';

const STORAGE_KEY = 'forex_journal_pro_trades_v1';
const TRADES_UPDATED_EVENT = 'forex-journal-pro:trades-updated';

function readTradesFromStorage(): Trade[] {
  if (typeof window === 'undefined') {
    return SAMPLE_TRADES;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(SAMPLE_TRADES));
      return SAMPLE_TRADES;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Trade[]) : SAMPLE_TRADES;
  } catch {
    return SAMPLE_TRADES;
  }
}

export function useTrades() {
  const [trades, setTradesState] = useState<Trade[]>(SAMPLE_TRADES);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    setTrades(readTradesFromStorage());
    setTradesState(readTradesFromStorage());
    setIsHydrated(true);

    const handleSync = () => {
      setTradesState(readTradesFromStorage());
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) {
        setTradesState(readTradesFromStorage());
      }
    };

    window.addEventListener(TRADES_UPDATED_EVENT, handleSync);
    window.addEventListener('storage', handleStorage);

    return () => {
      window.removeEventListener(TRADES_UPDATED_EVENT, handleSync);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const setTrades = useCallback(
    (nextOrUpdater: Trade[] | ((prev: Trade[]) => Trade[])) => {
      const current = readTradesFromStorage();
      const nextTrades =
        typeof nextOrUpdater === 'function'
          ? nextOrUpdater(current)
          : nextOrUpdater;

      setTradesState(nextTrades);

      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextTrades));
          window.dispatchEvent(new Event(TRADES_UPDATED_EVENT));
        } catch (err) {
          console.error('Failed to save trades to localStorage:', err);
        }
      }
    },
    []
  );

  const resetTrades = useCallback(() => {
    setTrades(SAMPLE_TRADES);
  }, [setTrades]);

  return {
    trades,
    setTrades,
    resetTrades,
    isHydrated,
  };
}

