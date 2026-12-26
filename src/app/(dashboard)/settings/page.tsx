'use client';
import { useEffect } from "react";

import React, { useState } from 'react';
import {
  CheckCircle2,
  RotateCcw,
  Save,
  ShieldAlert,
  Sliders,
  Wallet,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface JournalSettings {
  accountName: string;
  baseCurrency: 'USD' | 'EUR' | 'GBP';
  startingBalance: string;
  defaultRiskPercent: string;
  defaultCommissionPerLot: string;
  dailyLossLimit: string;
  defaultSession: 'LONDON' | 'NEW_YORK' | 'ASIAN';
  strictChecklistRequired: boolean;
}

const STORAGE_KEY = 'forex_journal_pro_settings_v1';

const DEFAULT_SETTINGS: JournalSettings = {
  accountName: 'Main Funded / Personal Account',
  baseCurrency: 'USD',
  startingBalance: '10000',
  defaultRiskPercent: '1.0',
  defaultCommissionPerLot: '-7',
  dailyLossLimit: '-500',
  defaultSession: 'LONDON',
  strictChecklistRequired: true,
};

function loadInitialSettings(): JournalSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<JournalSettings>;
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<JournalSettings>(DEFAULT_SETTINGS);
  useEffect(() => { setSettings(loadInitialSettings()); }, []);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      setStatusMessage('Preferences saved locally in browser storage.');
    } catch {
      setStatusMessage('Could not persist preferences in local storage.');
    }
  };

  const handleReset = () => {
    setSettings(DEFAULT_SETTINGS);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setStatusMessage('Reset settings to default institutional values.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800/90 bg-[#0c1220] p-4">
        <div>
          <h1 className="text-sm font-bold text-white">Journal & Risk Settings</h1>
          <p className="text-xs text-slate-400">
            Configure account baseline, default execution costs, and risk
            guardrails
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#090d16] px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Defaults
          </button>
          <button
            type="submit"
            form="journal-settings-form"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
          >
            <Save className="h-3.5 w-3.5" />
            Save Settings
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      <form
        id="journal-settings-form"
        onSubmit={handleSave}
        className="grid grid-cols-1 gap-6 lg:grid-cols-2"
      >
        <div className="rounded-2xl border border-slate-800/90 bg-[#0c1220] p-5 space-y-4 text-xs">
          <div className="flex items-center gap-2.5 border-b border-slate-800 pb-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-[#090d16]">
              <Wallet className="h-4 w-4 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">Account Profile</h2>
              <p className="text-xs text-slate-400">
                Label, currency, and starting equity
              </p>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-slate-400">Account Name</label>
            <input
              type="text"
              value={settings.accountName}
              onChange={(e) =>
                setSettings({ ...settings, accountName: e.target.value })
              }
              className="h-9 w-full rounded-lg border border-slate-800 bg-[#090d16] px-3 text-white focus:border-emerald-500/60 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-slate-400">Base Currency</label>
              <select
                value={settings.baseCurrency}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    baseCurrency: e.target.value as 'USD' | 'EUR' | 'GBP',
                  })
                }
                className="h-9 w-full rounded-lg border border-slate-800 bg-[#090d16] px-3 text-white focus:border-emerald-500/60 focus:outline-none"
              >
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-slate-400">
                Starting Balance
              </label>
              <input
                type="number"
                step="any"
                value={settings.startingBalance}
                onChange={(e) =>
                  setSettings({ ...settings, startingBalance: e.target.value })
                }
                className="h-9 w-full rounded-lg border border-slate-800 bg-[#090d16] px-3 font-mono text-white focus:border-emerald-500/60 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800/90 bg-[#0c1220] p-5 space-y-4 text-xs">
          <div className="flex items-center gap-2.5 border-b border-slate-800 pb-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-[#090d16]">
              <ShieldAlert className="h-4 w-4 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">
                Risk & Execution Defaults
              </h2>
              <p className="text-xs text-slate-400">
                Guardrails, fees, and primary trading session
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-slate-400">
                Risk Per Trade (%)
              </label>
              <input
                type="number"
                step="0.1"
                value={settings.defaultRiskPercent}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    defaultRiskPercent: e.target.value,
                  })
                }
                className="h-9 w-full rounded-lg border border-slate-800 bg-[#090d16] px-3 font-mono text-white focus:border-emerald-500/60 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-slate-400">
                Default Commission
              </label>
              <input
                type="number"
                step="any"
                value={settings.defaultCommissionPerLot}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    defaultCommissionPerLot: e.target.value,
                  })
                }
                className="h-9 w-full rounded-lg border border-slate-800 bg-[#090d16] px-3 font-mono text-white focus:border-emerald-500/60 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-slate-400">
                Daily Loss Cap
              </label>
              <input
                type="number"
                step="any"
                value={settings.dailyLossLimit}
                onChange={(e) =>
                  setSettings({ ...settings, dailyLossLimit: e.target.value })
                }
                className="h-9 w-full rounded-lg border border-slate-800 bg-[#090d16] px-3 font-mono text-white focus:border-emerald-500/60 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 items-center pt-1">
            <div>
              <label className="mb-1 block text-slate-400">
                Primary Session
              </label>
              <select
                value={settings.defaultSession}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    defaultSession: e.target.value as
                      | 'LONDON'
                      | 'NEW_YORK'
                      | 'ASIAN',
                  })
                }
                className="h-9 w-full rounded-lg border border-slate-800 bg-[#090d16] px-3 text-white focus:border-emerald-500/60 focus:outline-none"
              >
                <option value="LONDON">London</option>
                <option value="NEW_YORK">New York</option>
                <option value="ASIAN">Asian</option>
              </select>
            </div>

            <label
              className={cn(
                'mt-4 flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-[#090d16] px-3.5 py-2.5'
              )}
            >
              <span className="flex items-center gap-2 text-slate-200">
                <Sliders className="h-3.5 w-3.5 text-emerald-400" />
                Pre-trade checklist guard
              </span>
              <input
                type="checkbox"
                checked={settings.strictChecklistRequired}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    strictChecklistRequired: e.target.checked,
                  })
                }
                className="h-4 w-4 accent-emerald-500"
              />
            </label>
          </div>
        </div>
      </form>
    </div>
  );
}

