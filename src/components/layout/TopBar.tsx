'use client';

import React from 'react';
import Link from 'next/link';
import { Menu, Plus, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface TopBarProps {
  title: string;
  subtitle?: string;
  onOpenMobileNav: () => void;
  onQuickAddClick?: () => void;
}

export function TopBar({
  title,
  subtitle,
  onOpenMobileNav,
  onQuickAddClick,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-800/80 bg-[#090d16]/90 px-4 backdrop-blur-md sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/70 text-slate-300 transition hover:border-slate-700 hover:text-white md:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div>
          <h1 className="text-base font-semibold tracking-tight text-white sm:text-lg">
            {title}
          </h1>
          {subtitle && (
            <p className="hidden text-xs text-slate-400 sm:block">{subtitle}</p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <div className="hidden items-center gap-1.5 rounded-full border border-slate-800 bg-[#0c1220] px-3 py-1 text-xs text-slate-300 lg:flex">
          <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
          <span>Base: USD</span>
        </div>

        {onQuickAddClick ? (
          <Button
            type="button"
            onClick={onQuickAddClick}
            className="bg-emerald-500 font-semibold text-slate-950 hover:bg-emerald-400"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            <span>Log Trade</span>
          </Button>
        ) : (
          <Button
            className="bg-emerald-500 font-semibold text-slate-950 hover:bg-emerald-400"
          >
            <Link href="/trades">
              <Plus className="mr-1.5 h-4 w-4" />
              <span>Log Trade</span>
            </Link>
          </Button>
        )}
      </div>
    </header>
  );
}