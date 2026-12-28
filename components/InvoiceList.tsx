'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  FileText,
  Files,
  Plus,
  Search,
  Share2,
  Wallet,
} from 'lucide-react';
import {
  BusinessProfile,
  CurrencyCode,
  Invoice,
  InvoiceStatus,
} from '@/types/ledger';
import { formatMoney, getCurrencyOptionsFromProfile } from '@/utils/currency';
import {
  STATUS_META,
  calculateInvoiceTotals,
  computeSummariesByCurrency,
  formatDateDisplay,
  formatDueHint,
} from '@/utils/invoice';

type FilterTab = 'all' | InvoiceStatus;
type SortField = 'issueDate' | 'dueDate' | 'invoiceNumber' | 'total' | 'balanceDue';

interface InvoiceListProps {
  invoices: Invoice[];
  businessProfile: BusinessProfile;
  summaryCurrency: CurrencyCode | null;
  onSelectSummaryCurrency: (currency: CurrencyCode) => void;
  onCreateInvoice: () => void;
  onOpenInvoice: (id: string) => void;
  onDuplicateInvoice: (id: string) => void;
  onShareInvoice: (invoice: Invoice) => void;
  onQuickRecordPayment: (invoice: Invoice) => void;
  onLoadSampleData: () => void;
}

const FILTER_TABS: { id: FilterTab; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'draft', label: 'Draft' },
  { id: 'sent', label: 'Sent' },
  { id: 'partial', label: 'Partial' },
  { id: 'overdue', label: 'Overdue' },
  { id: 'paid', label: 'Paid' },
];

export function InvoiceList({
  invoices,
  businessProfile,
  summaryCurrency,
  onSelectSummaryCurrency,
  onCreateInvoice,
  onOpenInvoice,
  onDuplicateInvoice,
  onShareInvoice,
  onQuickRecordPayment,
  onLoadSampleData,
}: InvoiceListProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterTab>('all');
  const [sortField, setSortField] = useState<SortField>('issueDate');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const moneyOpts = getCurrencyOptionsFromProfile(businessProfile);
  const dateFmt = businessProfile.dateFormat ?? 'YYYY-MM-DD';

  const enrichedInvoices = useMemo(() => {
    return invoices.map((invoice) => ({
      invoice,
      totals: calculateInvoiceTotals(invoice, businessProfile.pkrZeroDecimals),
    }));
  }, [invoices, businessProfile.pkrZeroDecimals]);

  const currencySummaries = useMemo(
    () => computeSummariesByCurrency(invoices, businessProfile.pkrZeroDecimals),
    [invoices, businessProfile.pkrZeroDecimals],
  );

  const activeCurrencySummary = useMemo(() => {
    if (currencySummaries.length === 0) return null;
    if (summaryCurrency) {
      const match = currencySummaries.find((s) => s.currency === summaryCurrency);
      if (match) return match;
    }
    return currencySummaries[0];
  }, [currencySummaries, summaryCurrency]);

  const otherCurrencies = useMemo(() => {
    if (!activeCurrencySummary) return [];
    return currencySummaries.filter((s) => s.currency !== activeCurrencySummary.currency);
  }, [currencySummaries, activeCurrencySummary]);

  const statusCounts = useMemo(() => {
    const counts: Record<FilterTab, number> = {
      all: enrichedInvoices.length,
      draft: 0,
      sent: 0,
      partial: 0,
      overdue: 0,
      paid: 0,
    };
    for (const row of enrichedInvoices) {
      counts[row.totals.status] += 1;
    }
    return counts;
  }, [enrichedInvoices]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = enrichedInvoices.filter(({ invoice, totals }) => {
      if (statusFilter !== 'all' && totals.status !== statusFilter) return false;
      if (!q) return true;
      const itemMatch = invoice.items.some((item) => item.description.toLowerCase().includes(q));
      return (
        invoice.invoiceNumber.toLowerCase().includes(q) ||
        (invoice.poNumber ?? '').toLowerCase().includes(q) ||
        invoice.clientSnapshot.name.toLowerCase().includes(q) ||
        invoice.clientSnapshot.company.toLowerCase().includes(q) ||
        invoice.title.toLowerCase().includes(q) ||
        itemMatch
      );
    });

    return filtered.sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case 'issueDate':
          cmp = a.invoice.issueDate.localeCompare(b.invoice.issueDate);
          break;
        case 'dueDate':
          cmp = a.invoice.dueDate.localeCompare(b.invoice.dueDate);
          break;
        case 'invoiceNumber':
          cmp = a.invoice.invoiceNumber.localeCompare(b.invoice.invoiceNumber);
          break;
        case 'total':
          cmp = a.totals.total - b.totals.total;
          break;
        case 'balanceDue':
          cmp = a.totals.balanceDue - b.totals.balanceDue;
          break;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [enrichedInvoices, searchQuery, statusFilter, sortField, sortDir]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'invoiceNumber' ? 'asc' : 'desc');
    }
  };

  if (invoices.length === 0) {
    return (
      <main className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-md rounded-[8px] border border-[#E5E5E0] bg-white px-8 py-12 text-center dark:border-[#2C2C28] dark:bg-[#181816]">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-[6px] bg-[#F4F4F1] text-[#686862] dark:bg-[#242420] dark:text-[#A1A19A]">
            <FileText className="h-5 w-5" strokeWidth={1.6} />
          </div>
          <h1 className="mt-5 text-lg font-semibold tracking-tight text-[#18181B] dark:text-[#F2F2EE]">
            No invoices yet
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#686862] dark:text-[#A1A19A]">
            Create your first invoice to begin tracking payments. All records stay stored locally
            in your browser with no account required.
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={onCreateInvoice}
              className="inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-[6px] bg-[#1F5E43] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#184B35] sm:w-auto"
            >
              <Plus className="h-4 w-4" strokeWidth={1.6} />
              Create invoice
            </button>
            <button
              type="button"
              onClick={onLoadSampleData}
              className="whitespace-nowrap rounded-[6px] border border-[#E5E5E0] bg-white px-4 py-2 text-sm font-medium text-[#686862] transition-colors hover:bg-[#F7F7F5] hover:text-[#18181B] dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#A1A19A] dark:hover:text-[#F2F2EE]"
            >
              Load sample data
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[1200px] px-4 py-7 sm:px-6 sm:py-9">
      {/* Header & Currency Switcher */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#18181B] dark:text-[#F2F2EE]">
            Invoices
          </h1>
          {otherCurrencies.length > 0 && activeCurrencySummary && (
            <p className="mt-1 text-xs text-[#686862] dark:text-[#A1A19A]">
              Showing {activeCurrencySummary.currency} totals only (kept separate from{' '}
              {otherCurrencies.map((c) => c.currency).join(', ')}).
            </p>
          )}
        </div>

        {currencySummaries.length > 1 && activeCurrencySummary && (
          <div
            className="inline-flex w-fit items-center gap-0.5 rounded-[6px] border border-[#E5E5E0] bg-[#E8E8E2] p-0.5 dark:border-[#2C2C28] dark:bg-[#1F1F1C]"
            role="tablist"
            aria-label="Summary currency"
          >
            {currencySummaries.map((bucket) => {
              const active = bucket.currency === activeCurrencySummary.currency;
              return (
                <button
                  key={bucket.currency}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectSummaryCurrency(bucket.currency)}
                  className={`whitespace-nowrap rounded-[5px] px-2.5 py-1 font-mono text-xs font-medium transition-colors ${
                    active
                      ? 'bg-white text-[#18181B] shadow-sm dark:bg-[#141412] dark:text-[#F2F2EE]'
                      : 'text-[#686862] hover:text-[#18181B] dark:text-[#A1A19A] dark:hover:text-[#F2F2EE]'
                  }`}
                >
                  {bucket.currency}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Single-Currency Summary Strip */}
      {activeCurrencySummary && (
        <section
          aria-label="Financial summary"
          className="mt-5 grid grid-cols-1 divide-y divide-[#E5E5E0] overflow-hidden rounded-[8px] border border-[#E5E5E0] bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0 dark:divide-[#2C2C28] dark:border-[#2C2C28] dark:bg-[#181816]"
        >
          <div className="px-5 py-4">
            <p className="text-xs font-medium text-[#686862] dark:text-[#A1A19A]">
              Total outstanding
            </p>
            <p className="mt-1.5 font-mono text-2xl font-medium tracking-tight text-[#18181B] tabular-nums dark:text-[#F2F2EE]">
              {formatMoney(
                activeCurrencySummary.outstanding,
                activeCurrencySummary.currency,
                moneyOpts,
              )}
            </p>
            <p className="mt-1 text-xs text-[#686862] dark:text-[#A1A19A]">
              {activeCurrencySummary.openCount} open{' '}
              {activeCurrencySummary.openCount === 1 ? 'invoice' : 'invoices'}
            </p>
          </div>

          <div className="px-5 py-4">
            <p className="text-xs font-medium text-[#686862] dark:text-[#A1A19A]">
              Collected this month
            </p>
            <p className="mt-1.5 font-mono text-2xl font-medium tracking-tight text-[#1F5E43] tabular-nums dark:text-[#78C5A2]">
              {formatMoney(
                activeCurrencySummary.collectedThisMonth,
                activeCurrencySummary.currency,
                moneyOpts,
              )}
            </p>
            <p className="mt-1 text-xs text-[#686862] dark:text-[#A1A19A]">
              Payments dated in{' '}
              {new Intl.DateTimeFormat('en-US', { month: 'long' }).format(new Date())}
            </p>
          </div>

          <div className="px-5 py-4">
            <p className="text-xs font-medium text-[#686862] dark:text-[#A1A19A]">
              Overdue amount
            </p>
            <p
              className={`mt-1.5 font-mono text-2xl font-medium tracking-tight tabular-nums ${
                activeCurrencySummary.overdueAmount > 0
                  ? 'text-[#9F2A2A] dark:text-[#EE9494]'
                  : 'text-[#18181B] dark:text-[#F2F2EE]'
              }`}
            >
              {formatMoney(
                activeCurrencySummary.overdueAmount,
                activeCurrencySummary.currency,
                moneyOpts,
              )}
            </p>
            <p className="mt-1 text-xs text-[#686862] dark:text-[#A1A19A]">
              {activeCurrencySummary.overdueCount === 0
                ? 'Nothing past due'
                : `${activeCurrencySummary.overdueCount} past due`}
            </p>
          </div>
        </section>
      )}

      {/* Search & Filter Toolbar */}
      <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Filter by status">
          {FILTER_TABS.map((tab) => {
            const active = statusFilter === tab.id;
            const count = statusCounts[tab.id];
            if (tab.id !== 'all' && count === 0 && !active) return null;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[6px] px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[#18181B] text-white dark:bg-[#F2F2EE] dark:text-[#111110]'
                    : 'text-[#686862] hover:bg-[#E7E7E0] hover:text-[#18181B] dark:text-[#A1A19A] dark:hover:bg-[#232320] dark:hover:text-[#F2F2EE]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    active ? 'opacity-75' : 'text-[#8C8C84]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8C8C84]"
            strokeWidth={1.6}
            aria-hidden="true"
          />
          <label htmlFor="invoice-search" className="sr-only">
            Search invoices
          </label>
          <input
            id="invoice-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search client, invoice #, PO..."
            className="w-full rounded-[6px] border border-[#E5E5E0] bg-white py-1.5 pl-8 pr-3 text-sm text-[#18181B] transition-colors placeholder:text-[#A3A39B] focus:border-[#1F5E43] focus:outline-none focus:ring-2 focus:ring-[#1F5E43]/15 dark:border-[#2C2C28] dark:bg-[#181816] dark:text-[#F2F2EE]"
          />
        </div>
      </div>

      {/* Ledger Table */}
      <div className="mt-4 overflow-hidden rounded-[8px] border border-[#E5E5E0] bg-white dark:border-[#2C2C28] dark:bg-[#181816]">
        {filteredRows.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-[#18181B] dark:text-[#F2F2EE]">
              No matching invoices
            </p>
            <p className="mt-1 text-xs text-[#686862] dark:text-[#A1A19A]">
              Try adjusting your search or switching status filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
              }}
              className="mt-4 text-xs font-medium text-[#1F5E43] underline-offset-2 hover:underline dark:text-[#78C5A2]"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E5E5E0] bg-[#FAFAF8] text-[11px] font-medium uppercase tracking-[0.06em] text-[#686862] dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#A1A19A]">
                  <th className="py-2.5 pl-4 pr-3 font-medium sm:pl-5">
                    <button
                      type="button"
                      onClick={() => toggleSort('invoiceNumber')}
                      className="inline-flex items-center gap-1 whitespace-nowrap hover:text-[#18181B] dark:hover:text-[#F2F2EE]"
                    >
                      <span>Invoice</span>
                      <ArrowUpDown className="h-3 w-3 opacity-60" strokeWidth={1.6} />
                    </button>
                  </th>
                  <th className="py-2.5 px-3 font-medium">Client</th>
                  <th className="hidden py-2.5 px-3 font-medium md:table-cell">
                    <button
                      type="button"
                      onClick={() => toggleSort('issueDate')}
                      className="inline-flex items-center gap-1 whitespace-nowrap hover:text-[#18181B] dark:hover:text-[#F2F2EE]"
                    >
                      <span>Issued</span>
                      <ArrowUpDown className="h-3 w-3 opacity-60" strokeWidth={1.6} />
                    </button>
                  </th>
                  <th className="hidden py-2.5 px-3 font-medium sm:table-cell">
                    <button
                      type="button"
                      onClick={() => toggleSort('dueDate')}
                      className="inline-flex items-center gap-1 whitespace-nowrap hover:text-[#18181B] dark:hover:text-[#F2F2EE]"
                    >
                      <span>Due</span>
                      <ArrowUpDown className="h-3 w-3 opacity-60" strokeWidth={1.6} />
                    </button>
                  </th>
                  <th className="py-2.5 px-3 font-medium">Status</th>
                  <th className="hidden py-2.5 px-3 text-right font-medium lg:table-cell">
                    <button
                      type="button"
                      onClick={() => toggleSort('total')}
                      className="inline-flex items-center gap-1 whitespace-nowrap hover:text-[#18181B] dark:hover:text-[#F2F2EE]"
                    >
                      <span>Total</span>
                      <ArrowUpDown className="h-3 w-3 opacity-60" strokeWidth={1.6} />
                    </button>
                  </th>
                  <th className="py-2.5 pl-3 pr-4 text-right font-medium sm:pr-5">
                    <button
                      type="button"
                      onClick={() => toggleSort('balanceDue')}
                      className="inline-flex items-center gap-1 whitespace-nowrap hover:text-[#18181B] dark:hover:text-[#F2F2EE]"
                    >
                      <span>Balance due</span>
                      <ArrowUpDown className="h-3 w-3 opacity-60" strokeWidth={1.6} />
                    </button>
                  </th>
                  <th className="hidden w-28 py-2.5 pr-4 sm:table-cell">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAEAE5] dark:divide-[#252522]">
                {filteredRows.map(({ invoice, totals }) => {
                  const meta = STATUS_META[totals.status];
                  const clientDisplay =
                    invoice.clientSnapshot.company.trim() ||
                    invoice.clientSnapshot.name.trim() ||
                    'Untitled client';
                  const dueHint = formatDueHint(
                    totals.status,
                    totals.daysPastDue,
                    totals.daysUntilDue,
                  );
                  const rowMoneyOpts = { ...moneyOpts, hideDecimals: invoice.hideDecimals };

                  return (
                    <tr
                      key={invoice.id}
                      onClick={() => onOpenInvoice(invoice.id)}
                      className="group cursor-pointer transition-colors hover:bg-[#FAFAF8] dark:hover:bg-[#20201D]"
                    >
                      <td className="whitespace-nowrap py-3.5 pl-4 pr-3 sm:pl-5">
                        <div className="font-mono text-xs font-medium text-[#18181B] tabular-nums dark:text-[#F2F2EE]">
                          {invoice.invoiceNumber}
                        </div>
                        {invoice.poNumber?.trim() && (
                          <div className="mt-0.5 font-mono text-[10px] text-[#8C8C84] tabular-nums">
                            {invoice.poNumber}
                          </div>
                        )}
                      </td>

                      <td className="max-w-[240px] py-3.5 px-3">
                        <div className="truncate text-sm font-medium text-[#18181B] dark:text-[#F2F2EE]">
                          {clientDisplay}
                        </div>
                        {invoice.title.trim() && (
                          <div className="truncate text-xs text-[#686862] dark:text-[#A1A19A]">
                            {invoice.title}
                          </div>
                        )}
                      </td>

                      <td className="hidden whitespace-nowrap py-3.5 px-3 font-mono text-xs text-[#686862] tabular-nums md:table-cell dark:text-[#A1A19A]">
                        {formatDateDisplay(invoice.issueDate, dateFmt)}
                      </td>

                      <td className="hidden whitespace-nowrap py-3.5 px-3 sm:table-cell">
                        <div
                          className={`font-mono text-xs tabular-nums ${
                            totals.status === 'overdue'
                              ? 'text-[#9F2A2A] dark:text-[#EE9494]'
                              : 'text-[#686862] dark:text-[#A1A19A]'
                          }`}
                        >
                          {formatDateDisplay(invoice.dueDate, dateFmt)}
                        </div>
                        {dueHint && (
                          <div
                            className={`mt-0.5 text-[11px] ${
                              totals.status === 'overdue'
                                ? 'text-[#9F2A2A] dark:text-[#EE9494]'
                                : 'text-[#8C8C84] dark:text-[#9A9A92]'
                            }`}
                          >
                            {dueHint}
                          </div>
                        )}
                      </td>

                      <td className="whitespace-nowrap py-3.5 px-3">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-[4px] border px-1.5 py-0.5 text-[11px] font-medium ${meta.bgClass} ${meta.borderClass} ${meta.textClass}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                          {meta.label}
                        </span>
                        {totals.status === 'partial' && (
                          <div
                            className="mt-1.5 h-1 w-16 overflow-hidden rounded-full bg-[#EAEAE5] dark:bg-[#2F2F2A]"
                            title={`${Math.round(totals.paidRatio * 100)}% paid`}
                          >
                            <div
                              className="h-full rounded-full bg-[#B07A17] dark:bg-[#E5B863]"
                              style={{ width: `${Math.max(8, Math.round(totals.paidRatio * 100))}%` }}
                            />
                          </div>
                        )}
                      </td>

                      <td className="hidden whitespace-nowrap py-3.5 px-3 text-right font-mono text-xs text-[#686862] tabular-nums lg:table-cell dark:text-[#A1A19A]">
                        {formatMoney(totals.total, invoice.currency, rowMoneyOpts)}
                      </td>

                      <td className="whitespace-nowrap py-3.5 pl-3 pr-4 text-right font-mono text-xs font-medium tabular-nums sm:pr-5">
                        <span
                          className={
                            totals.balanceDue === 0 && totals.total > 0
                              ? 'text-[#1F5E43] dark:text-[#78C5A2]'
                              : 'text-[#18181B] dark:text-[#F2F2EE]'
                          }
                        >
                          {formatMoney(totals.balanceDue, invoice.currency, rowMoneyOpts)}
                        </span>
                      </td>

                      <td
                        className="hidden py-3.5 pr-4 text-right sm:table-cell"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center justify-end gap-0.5 opacity-60 transition-opacity group-hover:opacity-100">
                          {totals.balanceDue > 0 && (
                            <button
                              type="button"
                              onClick={() => onQuickRecordPayment(invoice)}
                              title="Record payment"
                              aria-label={`Record payment for ${invoice.invoiceNumber}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-[5px] text-[#686862] transition-colors hover:bg-[#EEF6F2] hover:text-[#1F5E43] dark:text-[#A1A19A] dark:hover:bg-[#192D24] dark:hover:text-[#78C5A2]"
                            >
                              <Wallet className="h-3.5 w-3.5" strokeWidth={1.6} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onShareInvoice(invoice)}
                            title="Share summary"
                            aria-label={`Share summary for ${invoice.invoiceNumber}`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-[5px] text-[#686862] transition-colors hover:bg-[#F4F4F1] hover:text-[#18181B] dark:text-[#A1A19A] dark:hover:bg-[#2A2A26] dark:hover:text-[#F2F2EE]"
                          >
                            <Share2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicateInvoice(invoice.id)}
                            title="Duplicate invoice"
                            aria-label={`Duplicate ${invoice.invoiceNumber}`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-[5px] text-[#686862] transition-colors hover:bg-[#F4F4F1] hover:text-[#18181B] dark:text-[#A1A19A] dark:hover:bg-[#2A2A26] dark:hover:text-[#F2F2EE]"
                          >
                            <Files className="h-3.5 w-3.5" strokeWidth={1.6} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
