'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search, Star } from 'lucide-react';
import { CurrencyCode } from '@/types/ledger';
import { CURRENCIES, CURRENCY_MAP } from '@/utils/currency';

interface CurrencySelectProps {
  id?: string;
  value: CurrencyCode;
  pinnedCurrencies: CurrencyCode[];
  onChange: (code: CurrencyCode) => void;
  onTogglePin?: (code: CurrencyCode) => void;
  compact?: boolean;
}

export function CurrencySelect({
  id,
  value,
  pinnedCurrencies,
  onChange,
  onTogglePin,
  compact = false,
}: CurrencySelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    const t = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
      window.clearTimeout(t);
    };
  }, [open]);

  const { pinned, rest } = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matches = CURRENCIES.filter(
      (c) =>
        !q ||
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.symbol.toLowerCase().includes(q),
    );
    return {
      pinned: matches.filter((c) => pinnedCurrencies.includes(c.code)),
      rest: matches.filter((c) => !pinnedCurrencies.includes(c.code)),
    };
  }, [query, pinnedCurrencies]);

  const selectedMeta = CURRENCY_MAP[value] ?? CURRENCY_MAP.USD;

  const renderRow = (c: (typeof CURRENCIES)[number]) => {
    const isPinned = pinnedCurrencies.includes(c.code);
    const isSelected = c.code === value;
    return (
      <div
        key={c.code}
        className={`flex items-center justify-between gap-2 rounded-[5px] px-2 py-1.5 text-xs transition-colors ${
          isSelected
            ? 'bg-[#EEF6F2] text-[#1F5E43] dark:bg-[#192D24] dark:text-[#78C5A2]'
            : 'text-[#18181B] hover:bg-[#F4F4F1] dark:text-[#F2F2EE] dark:hover:bg-[#252522]'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            onChange(c.code);
            setOpen(false);
            setQuery('');
          }}
          className="flex min-w-0 flex-1 items-center gap-2 text-left"
        >
          <span className="w-9 shrink-0 font-mono font-medium">{c.code}</span>
          <span className="truncate text-[#686862] dark:text-[#A1A19A]">{c.name}</span>
        </button>
        {onTogglePin && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onTogglePin(c.code);
            }}
            aria-label={isPinned ? `Unpin ${c.code}` : `Pin ${c.code}`}
            className={`shrink-0 rounded-[4px] p-1 transition-colors ${
              isPinned
                ? 'text-[#B07A17] hover:bg-[#FBF7EE] dark:text-[#E5B863] dark:hover:bg-[#292216]'
                : 'text-[#B4B4AC] hover:text-[#18181B] dark:text-[#5F5F58] dark:hover:text-[#F2F2EE]'
            }`}
          >
            <Star
              className="h-3.5 w-3.5"
              strokeWidth={1.6}
              fill={isPinned ? 'currentColor' : 'none'}
            />
          </button>
        )}
      </div>
    );
  };

  return (
    <div ref={wrapperRef} className="relative">
      <button
        id={id}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`flex w-full items-center justify-between gap-2 rounded-[6px] border border-[#E5E5E0] bg-white px-3 text-left text-sm text-[#18181B] transition-colors hover:border-[#D4D4CC] focus-visible:border-[#1F5E43] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F5E43]/20 dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE] dark:hover:border-[#3D3D38] ${
          compact ? 'py-1.5 text-xs' : 'py-2'
        }`}
      >
        <span className="truncate font-mono">
          {selectedMeta.code}
          {!compact && (
            <span className="font-sans text-[#686862] dark:text-[#A1A19A]">
              {' '}
              — {selectedMeta.name}
            </span>
          )}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[#686862] transition-transform dark:text-[#A1A19A] ${
            open ? 'rotate-180' : ''
          }`}
          strokeWidth={1.6}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 right-0 z-40 mt-1.5 min-w-[240px] rounded-[8px] border border-[#E5E5E0] bg-white p-2 shadow-lg dark:border-[#2C2C28] dark:bg-[#1B1B18]"
        >
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8C8C84]"
              strokeWidth={1.6}
            />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search currency..."
              className="w-full rounded-[5px] border border-[#E5E5E0] bg-[#F7F7F5] py-1.5 pl-8 pr-2.5 text-xs text-[#18181B] placeholder:text-[#8C8C84] focus:border-[#1F5E43] focus:bg-white focus:outline-none dark:border-[#2C2C28] dark:bg-[#141412] dark:text-[#F2F2EE] dark:focus:bg-[#181816]"
            />
          </div>

          <div className="ledger-scroll mt-2 max-h-60 space-y-1 overflow-y-auto">
            {pinned.length > 0 && (
              <div>
                <p className="px-2 pb-1 pt-0.5 text-[10px] font-medium uppercase tracking-[0.08em] text-[#8C8C84]">
                  Pinned
                </p>
                {pinned.map(renderRow)}
              </div>
            )}
            {rest.length > 0 && (
              <div className={pinned.length > 0 ? 'border-t border-[#EAEAE5] pt-1.5 dark:border-[#2C2C28]' : ''}>
                {pinned.length > 0 && (
                  <p className="px-2 pb-1 pt-0.5 text-[10px] font-medium uppercase tracking-[0.08em] text-[#8C8C84]">
                    All currencies
                  </p>
                )}
                {rest.map(renderRow)}
              </div>
            )}
            {pinned.length === 0 && rest.length === 0 && (
              <p className="px-2 py-4 text-center text-xs text-[#686862] dark:text-[#A1A19A]">
                No currency matches &ldquo;{query}&rdquo;.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
