'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  FileText,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  Users,
} from 'lucide-react';
import { BusinessProfile, Client, Invoice, WorkspaceTheme } from '@/types/ledger';
import { formatMoney, getCurrencyOptionsFromProfile } from '@/utils/currency';
import { STATUS_META, calculateInvoiceTotals } from '@/utils/invoice';

interface CommandPaletteProps {
  open: boolean;
  invoices: Invoice[];
  clients: Client[];
  businessProfile: BusinessProfile;
  theme: WorkspaceTheme;
  onClose: () => void;
  onOpenInvoice: (id: string) => void;
  onNewInvoice: (client?: Client) => void;
  onNavigateView: (view: 'invoices' | 'clients') => void;
  onOpenSettings: () => void;
  onToggleTheme: () => void;
}

export function CommandPalette({
  open,
  invoices,
  clients,
  businessProfile,
  theme,
  onClose,
  onOpenInvoice,
  onNewInvoice,
  onNavigateView,
  onOpenSettings,
  onToggleTheme,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const t = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(t);
    };
  }, [open, onClose]);

  const moneyOpts = getCurrencyOptionsFromProfile(businessProfile);

  const matchedInvoices = useMemo(() => {
    const q = query.trim().toLowerCase();
    return invoices
      .filter((inv) => {
        if (!q) return true;
        return (
          inv.invoiceNumber.toLowerCase().includes(q) ||
          inv.clientSnapshot.company.toLowerCase().includes(q) ||
          inv.clientSnapshot.name.toLowerCase().includes(q) ||
          inv.title.toLowerCase().includes(q) ||
          (inv.poNumber ?? '').toLowerCase().includes(q)
        );
      })
      .slice(0, 6);
  }, [invoices, query]);

  const matchedClients = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clients
      .filter((c) => {
        if (!q) return true;
        return (
          c.company.toLowerCase().includes(q) ||
          c.name.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q)
        );
      })
      .slice(0, 4);
  }, [clients, query]);

  const actions = [
    {
      id: 'new',
      label: 'Create new invoice',
      shortcut: 'N',
      icon: Plus,
      run: () => onNewInvoice(),
    },
    {
      id: 'invoices',
      label: 'Go to invoices',
      icon: FileText,
      run: () => onNavigateView('invoices'),
    },
    {
      id: 'clients',
      label: 'Go to clients',
      icon: Users,
      run: () => onNavigateView('clients'),
    },
    {
      id: 'settings',
      label: 'Open settings',
      icon: Settings,
      run: onOpenSettings,
    },
    {
      id: 'theme',
      label: theme === 'dark' ? 'Switch to light workspace' : 'Switch to dark workspace',
      icon: theme === 'dark' ? Sun : Moon,
      run: onToggleTheme,
    },
  ].filter((a) => !query.trim() || a.label.toLowerCase().includes(query.trim().toLowerCase()));

  const handleClose = () => {
    setQuery('');
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="no-print fixed inset-0 z-50 flex items-start justify-center px-4 pt-[14vh]"
          role="dialog"
          aria-modal="true"
          aria-label="Quick search and commands"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            className="absolute inset-0 bg-[#18181B]/35 dark:bg-black/60"
            onClick={handleClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: -4 }}
            transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-lg overflow-hidden rounded-[8px] border border-[#E5E5E0] bg-white shadow-xl dark:border-[#2C2C28] dark:bg-[#181816]"
          >
            <div className="flex items-center gap-2.5 border-b border-[#EAEAE5] px-4 py-3 dark:border-[#2C2C28]">
              <Search className="h-4 w-4 shrink-0 text-[#8C8C84]" strokeWidth={1.6} />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to invoice, client, or command..."
                className="w-full bg-transparent text-sm text-[#18181B] placeholder:text-[#8C8C84] focus:outline-none dark:text-[#F2F2EE]"
              />
              <kbd className="hidden shrink-0 rounded-[4px] border border-[#E5E5E0] px-1.5 py-0.5 font-mono text-[10px] text-[#686862] sm:inline-block dark:border-[#2C2C28] dark:text-[#A1A19A]">
                Esc
              </kbd>
            </div>

            <div className="ledger-scroll max-h-[60vh] overflow-y-auto p-2">
              {actions.length > 0 && (
                <div className="mb-2">
                  <p className="px-2.5 pb-1 pt-1 text-[10px] font-medium uppercase tracking-[0.08em] text-[#8C8C84]">
                    Actions
                  </p>
                  {actions.map((action) => {
                    const Icon = action.icon;
                    return (
                      <button
                        key={action.id}
                        type="button"
                        onClick={() => {
                          action.run();
                          handleClose();
                        }}
                        className="flex w-full items-center justify-between rounded-[6px] px-2.5 py-2 text-left text-sm text-[#18181B] transition-colors hover:bg-[#F4F4F1] dark:text-[#F2F2EE] dark:hover:bg-[#242420]"
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4 text-[#686862] dark:text-[#A1A19A]" strokeWidth={1.6} />
                          <span>{action.label}</span>
                        </span>
                        {action.shortcut && (
                          <kbd className="rounded-[4px] border border-[#E5E5E0] px-1.5 py-0.5 font-mono text-[10px] text-[#686862] dark:border-[#2C2C28] dark:text-[#A1A19A]">
                            {action.shortcut}
                          </kbd>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {matchedInvoices.length > 0 && (
                <div className={actions.length > 0 ? 'border-t border-[#EAEAE5] pt-2 dark:border-[#2C2C28]' : ''}>
                  <p className="px-2.5 pb-1 pt-1 text-[10px] font-medium uppercase tracking-[0.08em] text-[#8C8C84]">
                    Invoices
                  </p>
                  {matchedInvoices.map((inv) => {
                    const totals = calculateInvoiceTotals(inv, businessProfile.pkrZeroDecimals);
                    const meta = STATUS_META[totals.status];
                    return (
                      <button
                        key={inv.id}
                        type="button"
                        onClick={() => {
                          onOpenInvoice(inv.id);
                          handleClose();
                        }}
                        className="flex w-full items-center justify-between gap-3 rounded-[6px] px-2.5 py-2 text-left transition-colors hover:bg-[#F4F4F1] dark:hover:bg-[#242420]"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dotClass}`} />
                          <span className="shrink-0 font-mono text-xs font-medium text-[#18181B] tabular-nums dark:text-[#F2F2EE]">
                            {inv.invoiceNumber}
                          </span>
                          <span className="truncate text-xs text-[#686862] dark:text-[#A1A19A]">
                            {inv.clientSnapshot.company || inv.clientSnapshot.name || 'Untitled'}
                          </span>
                        </div>
                        <span className="shrink-0 font-mono text-xs text-[#18181B] tabular-nums dark:text-[#F2F2EE]">
                          {formatMoney(totals.total, inv.currency, {
                            ...moneyOpts,
                            hideDecimals: inv.hideDecimals,
                          })}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {matchedClients.length > 0 && (
                <div className="mt-2 border-t border-[#EAEAE5] pt-2 dark:border-[#2C2C28]">
                  <p className="px-2.5 pb-1 pt-1 text-[10px] font-medium uppercase tracking-[0.08em] text-[#8C8C84]">
                    Clients · New invoice
                  </p>
                  {matchedClients.map((client) => (
                    <button
                      key={client.id}
                      type="button"
                      onClick={() => {
                        onNewInvoice(client);
                        handleClose();
                      }}
                      className="flex w-full items-center justify-between rounded-[6px] px-2.5 py-2 text-left text-xs transition-colors hover:bg-[#F4F4F1] dark:hover:bg-[#242420]"
                    >
                      <span className="truncate font-medium text-[#18181B] dark:text-[#F2F2EE]">
                        {client.company || client.name}
                      </span>
                      <span className="shrink-0 font-mono text-[11px] text-[#686862] dark:text-[#A1A19A]">
                        {client.defaultCurrency}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {actions.length === 0 && matchedInvoices.length === 0 && matchedClients.length === 0 && (
                <p className="py-8 text-center text-xs text-[#686862] dark:text-[#A1A19A]">
                  No results for &ldquo;{query}&rdquo;.
                </p>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
