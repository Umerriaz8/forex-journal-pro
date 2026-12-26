'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BarChart3, CalendarDays, ChevronLeft, ChevronRight, FileSpreadsheet, LayoutDashboard, LineChart, Settings, TrendingUp, Upload } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
}

const NAV_ITEMS = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'PnL Calendar', href: '/calendar', icon: CalendarDays },
  { label: 'Trade Log', href: '/trades', icon: LineChart },
  { label: 'Analytics', href: '/analytics', icon: BarChart3 },
  { label: 'Reports', href: '/reports', icon: FileSpreadsheet },
  { label: "Import", href: "/import", icon: Upload },
  { label: 'Settings', href: '/settings', icon: Settings },
];

export function Sidebar({ collapsed, onToggleCollapse }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      className={cn(
        'relative hidden h-screen shrink-0 flex-col border-r border-slate-800/80 bg-[#0c1220] transition-all duration-200 md:flex',
        collapsed ? 'w-[76px]' : 'w-64'
      )}
    >
      <div className="flex h-16 items-center justify-between border-b border-slate-800/80 px-4">
        <Link href="/dashboard" className="flex items-center gap-2.5 overflow-hidden">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
            <TrendingUp className="h-5 w-5" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-tight text-white">
                Forex Journal <span className="text-emerald-400">Pro</span>
              </p>
              <p className="truncate text-[11px] text-slate-400">
                Trading Intelligence
              </p>
            </div>
          )}
        </Link>

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-800 bg-slate-900/80 text-slate-400 transition hover:border-slate-700 hover:text-white"
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? item.label : undefined}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-emerald-500/12 text-emerald-400 ring-1 ring-emerald-500/25'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100',
                collapsed && 'justify-center px-2'
              )}
            >
              <Icon
                className={cn(
                  'h-4 w-4 shrink-0',
                  isActive ? 'text-emerald-400' : 'text-slate-400'
                )}
              />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-800/80 p-3">
        {!collapsed ? (
          <div className="rounded-lg border border-slate-800 bg-[#090d16] p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Workspace</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Live Local
              </span>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">
              Sample data active until Phase 5 Supabase link.
            </p>
          </div>
        ) : (
          <div className="flex justify-center">
            <span
              title="Live Local Preview"
              className="h-2.5 w-2.5 rounded-full bg-emerald-400"
            />
          </div>
        )}
      </div>
    </aside>
  );
}