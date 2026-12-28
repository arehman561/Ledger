'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ChevronDown,
  Files,
  GripVertical,
  Pencil,
  Plus,
  Printer,
  Send,
  Share2,
  Trash2,
  UserPlus,
  Wallet,
} from 'lucide-react';
import {
  ACCENT_SWATCHES,
  Adjustment,
  BusinessProfile,
  Client,
  CurrencyCode,
  INVOICE_TAX_LABELS,
  Invoice,
  InvoiceTemplate,
  LineItem,
  PaperSize,
  PaymentMethod,
  PaymentRecord,
} from '@/types/ledger';
import { formatMoney, getCurrencyOptionsFromProfile, getDefaultDecimals, parseSafeNumber } from '@/utils/currency';
import {
  STATUS_META,
  calculateInvoiceTotals,
  calculateLineTotal,
  createEmptyLineItem,
  formatDateDisplay,
  reorderItems,
} from '@/utils/invoice';
import { CurrencySelect } from './CurrencySelect';
import { InvoicePreview } from './InvoicePreview';

type ZoomLevel = 'fit' | '75' | '90' | '100';

interface InvoiceEditorProps {
  invoice: Invoice;
  businessProfile: BusinessProfile;
  paymentMethods: PaymentMethod[];
  clients: Client[];
  onChange: (updated: Invoice) => void;
  onUpdatePaperSize: (size: PaperSize) => void;
  onTogglePinnedCurrency: (code: CurrencyCode) => void;
  onBack: () => void;
  onDuplicate: (id: string) => void;
  onDeleteRequest: (id: string) => void;
  onMarkSent: (id: string) => void;
  onMarkDraft: (id: string) => void;
  onRecordPaymentClick: (invoice: Invoice) => void;
  onEditPaymentClick: (invoice: Invoice, payment: PaymentRecord) => void;
  onDeletePaymentRequest: (invoiceId: string, paymentId: string) => void;
  onSaveClientFromInvoice: (snapshot: Invoice['clientSnapshot'], currency: CurrencyCode) => Client;
  onOpenSettings: () => void;
  onOpenShareModal: (invoice: Invoice) => void;
  onPrint: () => void;
  onNotify: (message: string) => void;
}

const TEMPLATES: { id: InvoiceTemplate; label: string }[] = [
  { id: 'classic', label: 'Classic' },
  { id: 'minimal', label: 'Minimal' },
  { id: 'structured', label: 'Structured' },
];

export function InvoiceEditor({
  invoice,
  businessProfile,
  paymentMethods,
  clients,
  onChange,
  onUpdatePaperSize,
  onTogglePinnedCurrency,
  onBack,
  onDuplicate,
  onDeleteRequest,
  onMarkSent,
  onMarkDraft,
  onRecordPaymentClick,
  onEditPaymentClick,
  onDeletePaymentRequest,
  onSaveClientFromInvoice,
  onOpenSettings,
  onOpenShareModal,
  onPrint,
  onNotify,
}: InvoiceEditorProps) {
  const [mobileTab, setMobileTab] = useState<'edit' | 'preview'>('edit');
  const [zoom, setZoom] = useState<ZoomLevel>('fit');
  const [showCompliance, setShowCompliance] = useState(
    Boolean(
      invoice.poNumber?.trim() ||
        invoice.clientSnapshot.taxId?.trim() ||
        invoice.clientSnapshot.country?.trim() ||
        invoice.taxExemptNote?.trim(),
    ),
  );
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const moneyOpts = getCurrencyOptionsFromProfile(businessProfile, invoice.hideDecimals);
  const totals = useMemo(
    () => calculateInvoiceTotals(invoice, businessProfile.pkrZeroDecimals),
    [invoice, businessProfile.pkrZeroDecimals],
  );
  const statusMeta = STATUS_META[totals.status];
  const fmt = (value: number) => formatMoney(value, invoice.currency, moneyOpts);
  const activeTemplate = invoice.template ?? businessProfile.defaultTemplate ?? 'classic';
  const activeAccent = invoice.accentColor ?? businessProfile.accentColor ?? '#1F5E43';
  const isZeroDefaultCurrency =
    getDefaultDecimals(invoice.currency, businessProfile.pkrZeroDecimals) === 0;

  const patchInvoice = (patch: Partial<Invoice>) => {
    onChange({ ...invoice, ...patch });
  };

  const patchClientSnapshot = (patch: Partial<Invoice['clientSnapshot']>) => {
    patchInvoice({
      clientSnapshot: { ...invoice.clientSnapshot, ...patch },
    });
  };

  const handleSelectClient = (clientId: string) => {
    if (!clientId) {
      patchInvoice({ clientId: undefined });
      return;
    }
    const found = clients.find((c) => c.id === clientId);
    if (!found) return;
    patchInvoice({
      clientId: found.id,
      currency: found.defaultCurrency,
      clientSnapshot: {
        name: found.name,
        company: found.company,
        email: found.email,
        phone: found.phone,
        address: found.address,
        cityCountry: found.cityCountry,
        country: found.country ?? '',
        taxId: found.taxId ?? '',
      },
    });
  };

  const handleSaveClient = () => {
    const hasName = invoice.clientSnapshot.name.trim() || invoice.clientSnapshot.company.trim();
    if (!hasName) {
      onNotify('Add a client name or company before saving to directory.');
      return;
    }
    const saved = onSaveClientFromInvoice(invoice.clientSnapshot, invoice.currency);
    patchInvoice({ clientId: saved.id });
    onNotify(`Saved ${saved.company || saved.name} to clients.`);
  };

  const updateLineItem = (itemId: string, patch: Partial<LineItem>) => {
    patchInvoice({
      items: invoice.items.map((item) => (item.id === itemId ? { ...item, ...patch } : item)),
    });
  };

  const addLineItem = () => {
    patchInvoice({ items: [...invoice.items, createEmptyLineItem()] });
  };

  const removeLineItem = (itemId: string) => {
    if (invoice.items.length <= 1) {
      patchInvoice({ items: [createEmptyLineItem()] });
      return;
    }
    patchInvoice({ items: invoice.items.filter((item) => item.id !== itemId) });
  };

  const moveLineItem = (fromIndex: number, toIndex: number) => {
    patchInvoice({ items: reorderItems(invoice.items, fromIndex, toIndex) });
  };

  const updateDiscount = (patch: Partial<Adjustment>) => {
    patchInvoice({ discount: { ...invoice.discount, ...patch } });
  };

  const updateTax = (patch: Partial<Adjustment>) => {
    patchInvoice({ tax: { ...invoice.tax, ...patch } });
  };

  const togglePaymentMethod = (pmId: string) => {
    const has = invoice.enabledPaymentMethodIds.includes(pmId);
    patchInvoice({
      enabledPaymentMethodIds: has
        ? invoice.enabledPaymentMethodIds.filter((id) => id !== pmId)
        : [...invoice.enabledPaymentMethodIds, pmId],
    });
  };

  const canSaveClient =
    !invoice.clientId &&
    Boolean(invoice.clientSnapshot.name.trim() || invoice.clientSnapshot.company.trim());

  const zoomScale =
    zoom === '75' ? 0.75 : zoom === '90' ? 0.9 : zoom === '100' ? 1 : 0.88;

  const inputClass =
    'mt-1.5 w-full rounded-[6px] border border-[#E5E5E0] bg-white px-3 py-2 text-sm text-[#18181B] transition-colors placeholder:text-[#A3A39B] focus:border-[#1F5E43] focus:outline-none focus:ring-2 focus:ring-[#1F5E43]/15 dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE] dark:placeholder:text-[#66665E]';
  const monoInputClass = `${inputClass} font-mono tabular-nums`;
  const labelClass = 'text-xs font-medium text-[#18181B] dark:text-[#E5E5E0]';

  return (
    <div className="no-print flex min-h-[calc(100vh-56px)] flex-col bg-[#F3F3EF] dark:bg-[#111110]">
      {/* Editor Contextual Header */}
      <div className="sticky top-[56px] z-20 border-b border-[#E5E5E0] bg-white dark:border-[#2C2C28] dark:bg-[#181816]">
        <div className="mx-auto flex max-w-[1680px] flex-wrap items-center justify-between gap-2.5 px-4 py-2 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[6px] px-2 py-1.5 text-sm font-medium text-[#686862] transition-colors hover:bg-[#F4F4F1] hover:text-[#18181B] dark:text-[#A1A19A] dark:hover:bg-[#252522] dark:hover:text-[#F2F2EE]"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={1.6} />
              <span>Invoices</span>
            </button>
            <span className="h-4 w-px bg-[#E5E5E0] dark:bg-[#2C2C28]" aria-hidden="true" />
            <span className="truncate font-mono text-sm font-medium text-[#18181B] tabular-nums dark:text-[#F2F2EE]">
              {invoice.invoiceNumber}
            </span>
            <span
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[4px] border px-1.5 py-0.5 text-[11px] font-medium ${statusMeta.bgClass} ${statusMeta.borderClass} ${statusMeta.textClass}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`} />
              {statusMeta.label}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {invoice.isDraft && totals.paidAmount === 0 && (
              <button
                type="button"
                onClick={() => onMarkSent(invoice.id)}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[6px] border border-[#E5E5E0] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] transition-colors hover:bg-[#F7F7F5] dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE] dark:hover:bg-[#272724]"
              >
                <Send className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>Mark as sent</span>
              </button>
            )}

            {!invoice.isDraft && totals.paidAmount === 0 && (
              <button
                type="button"
                onClick={() => onMarkDraft(invoice.id)}
                className="inline-flex shrink-0 items-center whitespace-nowrap rounded-[6px] border border-[#E5E5E0] bg-white px-3 py-1.5 text-xs font-medium text-[#686862] transition-colors hover:bg-[#F7F7F5] hover:text-[#18181B] dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#A1A19A] dark:hover:text-[#F2F2EE]"
              >
                Move to draft
              </button>
            )}

            <button
              type="button"
              onClick={() => onOpenShareModal(invoice)}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[6px] border border-[#E5E5E0] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] transition-colors hover:bg-[#F7F7F5] dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE] dark:hover:bg-[#272724]"
            >
              <Share2 className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span className="hidden sm:inline">Share summary</span>
              <span className="sm:hidden">Share</span>
            </button>

            <button
              type="button"
              onClick={() => onDuplicate(invoice.id)}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[6px] border border-[#E5E5E0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#18181B] transition-colors hover:bg-[#F7F7F5] dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE] dark:hover:bg-[#272724]"
              title="Duplicate invoice"
              aria-label="Duplicate invoice"
            >
              <Files className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span className="hidden xl:inline">Duplicate</span>
            </button>

            {totals.balanceDue > 0 && (
              <button
                type="button"
                onClick={() => onRecordPaymentClick(invoice)}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[6px] bg-[#1F5E43] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#184B35]"
              >
                <Wallet className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>Record payment</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onDeleteRequest(invoice.id)}
              className="inline-flex shrink-0 items-center justify-center rounded-[6px] border border-[#E5E5E0] bg-white p-1.5 text-[#686862] transition-colors hover:border-[#E8C5C5] hover:bg-[#FBF2F2] hover:text-[#9F2A2A] dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#A1A19A] dark:hover:border-[#4C2626] dark:hover:bg-[#2A1818] dark:hover:text-[#EE9494]"
              title="Delete invoice"
              aria-label="Delete invoice"
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
            </button>
          </div>
        </div>

        {/* Mobile Edit / Preview Switch */}
        <div className="flex border-t border-[#E5E5E0] bg-[#F3F3EF] px-4 py-1.5 lg:hidden dark:border-[#2C2C28] dark:bg-[#141412]">
          <div className="grid w-full grid-cols-2 gap-1 rounded-[6px] bg-[#E6E6E0] p-0.5 dark:bg-[#242420]">
            <button
              type="button"
              onClick={() => setMobileTab('edit')}
              className={`rounded-[5px] py-1.5 text-xs font-medium transition-colors ${
                mobileTab === 'edit'
                  ? 'bg-white text-[#18181B] shadow-sm dark:bg-[#181816] dark:text-[#F2F2EE]'
                  : 'text-[#686862] dark:text-[#A1A19A]'
              }`}
            >
              Edit
            </button>
            <button
              type="button"
              onClick={() => setMobileTab('preview')}
              className={`rounded-[5px] py-1.5 text-xs font-medium transition-colors ${
                mobileTab === 'preview'
                  ? 'bg-white text-[#18181B] shadow-sm dark:bg-[#181816] dark:text-[#F2F2EE]'
                  : 'text-[#686862] dark:text-[#A1A19A]'
              }`}
            >
              Preview
            </button>
          </div>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="mx-auto grid w-full max-w-[1680px] flex-1 grid-cols-1 lg:grid-cols-12">
        {/* Left: Editor Form */}
        <div
          className={`ledger-scroll border-[#E5E5E0] bg-white lg:col-span-5 lg:max-h-[calc(100vh-106px)] lg:overflow-y-auto lg:border-r dark:border-[#2C2C28] dark:bg-[#181816] ${
            mobileTab === 'edit' ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="divide-y divide-[#EAEAE5] px-5 py-2 sm:px-7 dark:divide-[#262622]">
            {/* Invoice Details */}
            <section className="py-5">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#686862] dark:text-[#A1A19A]">
                Invoice details
              </h2>
              <div className="mt-3.5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="inv-number" className={labelClass}>
                    Invoice number
                  </label>
                  <input
                    id="inv-number"
                    type="text"
                    value={invoice.invoiceNumber}
                    onChange={(e) => patchInvoice({ invoiceNumber: e.target.value })}
                    className={monoInputClass}
                  />
                </div>
                <div>
                  <label htmlFor="inv-currency" className={labelClass}>
                    Currency
                  </label>
                  <div className="mt-1.5">
                    <CurrencySelect
                      id="inv-currency"
                      value={invoice.currency}
                      pinnedCurrencies={businessProfile.pinnedCurrencies}
                      onChange={(code) => patchInvoice({ currency: code })}
                      onTogglePin={onTogglePinnedCurrency}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="inv-issue-date" className={labelClass}>
                    Issue date
                  </label>
                  <input
                    id="inv-issue-date"
                    type="date"
                    value={invoice.issueDate}
                    onChange={(e) => patchInvoice({ issueDate: e.target.value })}
                    className={monoInputClass}
                  />
                </div>
                <div>
                  <label htmlFor="inv-due-date" className={labelClass}>
                    Due date
                  </label>
                  <input
                    id="inv-due-date"
                    type="date"
                    value={invoice.dueDate}
                    onChange={(e) => patchInvoice({ dueDate: e.target.value })}
                    className={monoInputClass}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="inv-title" className={labelClass}>
                    Project or description{' '}
                    <span className="font-normal text-[#686862] dark:text-[#A1A19A]">(optional)</span>
                  </label>
                  <input
                    id="inv-title"
                    type="text"
                    value={invoice.title}
                    onChange={(e) => patchInvoice({ title: e.target.value })}
                    placeholder="e.g., Q3 product design & prototyping"
                    className={inputClass}
                  />
                </div>
              </div>

              {!isZeroDefaultCurrency && (
                <label className="mt-3.5 inline-flex cursor-pointer items-center gap-2 text-xs text-[#686862] dark:text-[#A1A19A]">
                  <input
                    type="checkbox"
                    checked={Boolean(invoice.hideDecimals)}
                    onChange={(e) => patchInvoice({ hideDecimals: e.target.checked })}
                    className="h-3.5 w-3.5 rounded border-[#D4D4CC] accent-[#1F5E43]"
                  />
                  <span>Round and hide decimals on this invoice</span>
                </label>
              )}
            </section>

            {/* Bill To */}
            <section className="py-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#686862] dark:text-[#A1A19A]">
                  Bill to
                </h2>
                {canSaveClient && (
                  <button
                    type="button"
                    onClick={handleSaveClient}
                    className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-[#1F5E43] underline-offset-2 hover:underline dark:text-[#78C5A2]"
                  >
                    <UserPlus className="h-3.5 w-3.5" strokeWidth={1.6} />
                    Save to clients
                  </button>
                )}
              </div>

              {clients.length > 0 && (
                <div className="mt-3">
                  <label htmlFor="inv-client-select" className="sr-only">
                    Select saved client
                  </label>
                  <select
                    id="inv-client-select"
                    value={invoice.clientId ?? ''}
                    onChange={(e) => handleSelectClient(e.target.value)}
                    className="w-full rounded-[6px] border border-[#E5E5E0] bg-[#F7F7F5] px-3 py-2 text-sm text-[#18181B] transition-colors focus:border-[#1F5E43] focus:bg-white focus:outline-none dark:border-[#2C2C28] dark:bg-[#141412] dark:text-[#F2F2EE]"
                  >
                    <option value="">Choose a saved client or type below...</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.company ? `${c.company} — ${c.name}` : c.name} ({c.defaultCurrency})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="mt-3.5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="client-company" className={labelClass}>
                    Company / organization
                  </label>
                  <input
                    id="client-company"
                    type="text"
                    value={invoice.clientSnapshot.company}
                    onChange={(e) => patchClientSnapshot({ company: e.target.value })}
                    placeholder="Bramwell Audio"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="client-name" className={labelClass}>
                    Contact name
                  </label>
                  <input
                    id="client-name"
                    type="text"
                    value={invoice.clientSnapshot.name}
                    onChange={(e) => patchClientSnapshot({ name: e.target.value })}
                    placeholder="David Bramwell"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="client-email" className={labelClass}>
                    Email
                  </label>
                  <input
                    id="client-email"
                    type="email"
                    value={invoice.clientSnapshot.email}
                    onChange={(e) => patchClientSnapshot({ email: e.target.value })}
                    placeholder="accounts@company.com"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="client-phone" className={labelClass}>
                    Phone
                  </label>
                  <input
                    id="client-phone"
                    type="tel"
                    value={invoice.clientSnapshot.phone}
                    onChange={(e) => patchClientSnapshot({ phone: e.target.value })}
                    placeholder="+1 416 555 0194"
                    className={monoInputClass}
                  />
                </div>
                <div>
                  <label htmlFor="client-address" className={labelClass}>
                    Address
                  </label>
                  <input
                    id="client-address"
                    type="text"
                    value={invoice.clientSnapshot.address}
                    onChange={(e) => patchClientSnapshot({ address: e.target.value })}
                    placeholder="Street address"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="client-city" className={labelClass}>
                    City / postal code
                  </label>
                  <input
                    id="client-city"
                    type="text"
                    value={invoice.clientSnapshot.cityCountry}
                    onChange={(e) => patchClientSnapshot({ cityCountry: e.target.value })}
                    placeholder="Toronto, ON"
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Progressive disclosure for global corporate compliance fields */}
              <div className="mt-4 border-t border-[#F0F0EB] pt-3 dark:border-[#262622]">
                <button
                  type="button"
                  onClick={() => setShowCompliance((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#686862] transition-colors hover:text-[#18181B] dark:text-[#A1A19A] dark:hover:text-[#F2F2EE]"
                >
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${showCompliance ? 'rotate-180' : ''}`}
                    strokeWidth={1.6}
                  />
                  <span>PO number, country & tax compliance</span>
                </button>

                {showCompliance && (
                  <div className="mt-3 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="inv-po" className={labelClass}>
                        PO / reference #
                      </label>
                      <input
                        id="inv-po"
                        type="text"
                        value={invoice.poNumber ?? ''}
                        onChange={(e) => patchInvoice({ poNumber: e.target.value })}
                        placeholder="PO-2026-441"
                        className={monoInputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="client-tax-id" className={labelClass}>
                        Client tax / VAT ID
                      </label>
                      <input
                        id="client-tax-id"
                        type="text"
                        value={invoice.clientSnapshot.taxId ?? ''}
                        onChange={(e) => patchClientSnapshot({ taxId: e.target.value })}
                        placeholder="e.g., GB 412 8890 14"
                        className={monoInputClass}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="client-country" className={labelClass}>
                        Client country
                      </label>
                      <input
                        id="client-country"
                        type="text"
                        value={invoice.clientSnapshot.country ?? ''}
                        onChange={(e) => patchClientSnapshot({ country: e.target.value })}
                        placeholder="e.g., United Kingdom, Germany, United States"
                        className={inputClass}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="inv-tax-note" className={labelClass}>
                        Tax-exempt / reverse-charge note
                      </label>
                      <input
                        id="inv-tax-note"
                        type="text"
                        value={invoice.taxExemptNote ?? ''}
                        onChange={(e) => patchInvoice({ taxExemptNote: e.target.value })}
                        placeholder="Reverse charge — VAT payable by recipient."
                        className={inputClass}
                      />
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* Line Items */}
            <section className="py-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#686862] dark:text-[#A1A19A]">
                  Line items
                </h2>
                <button
                  type="button"
                  onClick={addLineItem}
                  className="inline-flex items-center gap-1 whitespace-nowrap rounded-[6px] px-2 py-1 text-xs font-medium text-[#1F5E43] transition-colors hover:bg-[#EEF6F2] dark:text-[#78C5A2] dark:hover:bg-[#192D24]"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={1.6} />
                  Add item
                </button>
              </div>

              <div className="mt-3 divide-y divide-[#EAEAE5] dark:divide-[#262622]">
                {invoice.items.map((item, idx) => {
                  const lineTotal = calculateLineTotal(item);
                  const isDragTarget = dragOverIndex === idx && dragIndex !== idx;
                  return (
                    <div
                      key={item.id}
                      draggable
                      onDragStart={() => setDragIndex(idx)}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (dragOverIndex !== idx) setDragOverIndex(idx);
                      }}
                      onDragLeave={() => {
                        if (dragOverIndex === idx) setDragOverIndex(null);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (dragIndex !== null && dragIndex !== idx) {
                          moveLineItem(dragIndex, idx);
                        }
                        setDragIndex(null);
                        setDragOverIndex(null);
                      }}
                      onDragEnd={() => {
                        setDragIndex(null);
                        setDragOverIndex(null);
                      }}
                      className={`py-3.5 transition-colors ${
                        isDragTarget ? 'bg-[#EEF6F2]/60 dark:bg-[#192D24]/60' : ''
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <span
                          className="mt-2 hidden cursor-grab text-[#B4B4AC] active:cursor-grabbing sm:inline-flex dark:text-[#585850]"
                          title="Drag to reorder"
                          aria-hidden="true"
                        >
                          <GripVertical className="h-4 w-4" strokeWidth={1.6} />
                        </span>
                        <div className="min-w-0 flex-1 space-y-2.5">
                          <div>
                            <label htmlFor={`item-desc-${item.id}`} className="sr-only">
                              Item {idx + 1} description
                            </label>
                            <textarea
                              id={`item-desc-${item.id}`}
                              rows={2}
                              value={item.description}
                              onChange={(e) =>
                                updateLineItem(item.id, { description: e.target.value })
                              }
                              placeholder="Deliverable or service description"
                              className="w-full resize-y rounded-[6px] border border-[#E5E5E0] bg-white px-3 py-2 text-sm leading-snug text-[#18181B] placeholder:text-[#A3A39B] focus:border-[#1F5E43] focus:outline-none focus:ring-2 focus:ring-[#1F5E43]/15 dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE]"
                            />
                          </div>
                          <div className="grid grid-cols-12 items-end gap-2.5">
                            <div className="col-span-3">
                              <label
                                htmlFor={`item-qty-${item.id}`}
                                className="text-[11px] text-[#686862] dark:text-[#A1A19A]"
                              >
                                Qty
                              </label>
                              <input
                                id={`item-qty-${item.id}`}
                                type="number"
                                min="0"
                                step="any"
                                value={item.quantity}
                                onChange={(e) =>
                                  updateLineItem(item.id, {
                                    quantity: Math.max(0, parseSafeNumber(e.target.value)),
                                  })
                                }
                                className="mt-1 w-full rounded-[6px] border border-[#E5E5E0] bg-white px-2.5 py-1.5 font-mono text-sm text-[#18181B] tabular-nums focus:border-[#1F5E43] focus:outline-none dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE]"
                              />
                            </div>
                            <div className="col-span-5">
                              <label
                                htmlFor={`item-price-${item.id}`}
                                className="text-[11px] text-[#686862] dark:text-[#A1A19A]"
                              >
                                Rate ({invoice.currency})
                              </label>
                              <input
                                id={`item-price-${item.id}`}
                                type="number"
                                min="0"
                                step="any"
                                value={item.unitPrice}
                                onChange={(e) =>
                                  updateLineItem(item.id, {
                                    unitPrice: Math.max(0, parseSafeNumber(e.target.value)),
                                  })
                                }
                                className="mt-1 w-full rounded-[6px] border border-[#E5E5E0] bg-white px-2.5 py-1.5 font-mono text-sm text-[#18181B] tabular-nums focus:border-[#1F5E43] focus:outline-none dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE]"
                              />
                            </div>
                            <div className="col-span-4 text-right">
                              <span className="block text-[11px] text-[#686862] dark:text-[#A1A19A]">
                                Total
                              </span>
                              <span className="mt-1.5 block truncate font-mono text-sm font-medium text-[#18181B] tabular-nums dark:text-[#F2F2EE]">
                                {fmt(lineTotal)}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-col items-center gap-0.5 pt-1">
                          <button
                            type="button"
                            onClick={() => moveLineItem(idx, idx - 1)}
                            disabled={idx === 0}
                            className="rounded-[4px] p-1 text-[#686862] transition-colors hover:bg-[#F4F4F1] hover:text-[#18181B] disabled:opacity-30 dark:text-[#A1A19A] dark:hover:bg-[#252522]"
                            aria-label={`Move item ${idx + 1} up`}
                          >
                            <ArrowUp className="h-3.5 w-3.5" strokeWidth={1.6} />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveLineItem(idx, idx + 1)}
                            disabled={idx === invoice.items.length - 1}
                            className="rounded-[4px] p-1 text-[#686862] transition-colors hover:bg-[#F4F4F1] hover:text-[#18181B] disabled:opacity-30 dark:text-[#A1A19A] dark:hover:bg-[#252522]"
                            aria-label={`Move item ${idx + 1} down`}
                          >
                            <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.6} />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeLineItem(item.id)}
                            className="rounded-[4px] p-1 text-[#686862] transition-colors hover:bg-[#FBF2F2] hover:text-[#9F2A2A] dark:text-[#A1A19A] dark:hover:bg-[#2A1818] dark:hover:text-[#EE9494]"
                            aria-label={`Remove item ${idx + 1}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={addLineItem}
                className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-[6px] border border-dashed border-[#D4D4CC] py-2 text-xs font-medium text-[#686862] transition-colors hover:border-[#1F5E43] hover:bg-[#F7F7F5] hover:text-[#1F5E43] dark:border-[#3A3A34] dark:text-[#A1A19A] dark:hover:border-[#49A57C] dark:hover:bg-[#1D1D1A] dark:hover:text-[#78C5A2]"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={1.6} />
                Add line item
              </button>
            </section>

            {/* Adjustments */}
            <section className="py-5">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#686862] dark:text-[#A1A19A]">
                Adjustments
              </h2>

              <div className="mt-3.5 space-y-4">
                <div className="space-y-2.5">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-[#18181B] dark:text-[#E5E5E0]">
                    <input
                      type="checkbox"
                      checked={invoice.discount.enabled}
                      onChange={(e) => updateDiscount({ enabled: e.target.checked })}
                      className="h-4 w-4 rounded border-[#D4D4CC] accent-[#1F5E43]"
                    />
                    <span>Apply discount</span>
                  </label>
                  {invoice.discount.enabled && (
                    <div className="grid grid-cols-12 gap-2.5 pl-6">
                      <div className="col-span-5">
                        <input
                          type="text"
                          aria-label="Discount label"
                          value={invoice.discount.label}
                          onChange={(e) => updateDiscount({ label: e.target.value })}
                          placeholder="Discount"
                          className="w-full rounded-[6px] border border-[#E5E5E0] bg-white px-2.5 py-1.5 text-sm text-[#18181B] dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE]"
                        />
                      </div>
                      <div className="col-span-3">
                        <select
                          aria-label="Discount type"
                          value={invoice.discount.type}
                          onChange={(e) =>
                            updateDiscount({ type: e.target.value as 'flat' | 'percent' })
                          }
                          className="w-full rounded-[6px] border border-[#E5E5E0] bg-white px-2 py-1.5 text-sm text-[#18181B] dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE]"
                        >
                          <option value="flat">{invoice.currency}</option>
                          <option value="percent">%</option>
                        </select>
                      </div>
                      <div className="col-span-4">
                        <input
                          type="number"
                          aria-label="Discount value"
                          min="0"
                          step="any"
                          value={invoice.discount.value}
                          onChange={(e) =>
                            updateDiscount({
                              value: Math.max(0, parseSafeNumber(e.target.value)),
                            })
                          }
                          className="w-full rounded-[6px] border border-[#E5E5E0] bg-white px-2.5 py-1.5 font-mono text-sm text-[#18181B] tabular-nums dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE]"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-2.5">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-[#18181B] dark:text-[#E5E5E0]">
                    <input
                      type="checkbox"
                      checked={invoice.tax.enabled}
                      onChange={(e) => updateTax({ enabled: e.target.checked })}
                      className="h-4 w-4 rounded border-[#D4D4CC] accent-[#1F5E43]"
                    />
                    <span>Apply tax</span>
                  </label>
                  {invoice.tax.enabled && (
                    <div className="grid grid-cols-12 gap-2.5 pl-6">
                      <div className="col-span-5">
                        <input
                          type="text"
                          list="invoice-tax-label-options"
                          aria-label="Tax label"
                          value={invoice.tax.label}
                          onChange={(e) => updateTax({ label: e.target.value })}
                          placeholder="VAT / GST / Tax"
                          className="w-full rounded-[6px] border border-[#E5E5E0] bg-white px-2.5 py-1.5 text-sm text-[#18181B] dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE]"
                        />
                        <datalist id="invoice-tax-label-options">
                          {INVOICE_TAX_LABELS.map((l) => (
                            <option key={l} value={l} />
                          ))}
                        </datalist>
                      </div>
                      <div className="col-span-3">
                        <select
                          aria-label="Tax type"
                          value={invoice.tax.type}
                          onChange={(e) =>
                            updateTax({ type: e.target.value as 'flat' | 'percent' })
                          }
                          className="w-full rounded-[6px] border border-[#E5E5E0] bg-white px-2 py-1.5 text-sm text-[#18181B] dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE]"
                        >
                          <option value="percent">%</option>
                          <option value="flat">{invoice.currency}</option>
                        </select>
                      </div>
                      <div className="col-span-4">
                        <input
                          type="number"
                          aria-label="Tax value"
                          min="0"
                          step="any"
                          value={invoice.tax.value}
                          onChange={(e) =>
                            updateTax({ value: Math.max(0, parseSafeNumber(e.target.value)) })
                          }
                          className="w-full rounded-[6px] border border-[#E5E5E0] bg-white px-2.5 py-1.5 font-mono text-sm text-[#18181B] tabular-nums dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE]"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-5 flex items-baseline justify-between border-t border-[#EAEAE5] pt-3.5 text-sm dark:border-[#262622]">
                <span className="text-[#686862] dark:text-[#A1A19A]">Invoice total</span>
                <span className="font-mono text-base font-semibold text-[#18181B] tabular-nums dark:text-[#F2F2EE]">
                  {fmt(totals.total)}
                </span>
              </div>
            </section>

            {/* Payments */}
            <section className="py-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#686862] dark:text-[#A1A19A]">
                  Payments ({invoice.payments.length})
                </h2>
                <button
                  type="button"
                  onClick={() => onRecordPaymentClick(invoice)}
                  className="inline-flex items-center gap-1 whitespace-nowrap rounded-[6px] px-2 py-1 text-xs font-medium text-[#1F5E43] transition-colors hover:bg-[#EEF6F2] dark:text-[#78C5A2] dark:hover:bg-[#192D24]"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={1.6} />
                  Record payment
                </button>
              </div>

              {invoice.payments.length === 0 ? (
                <p className="mt-2.5 text-xs text-[#686862] dark:text-[#A1A19A]">
                  No payments recorded yet. Log deposits, milestones, or full settlement here.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-[#EAEAE5] dark:divide-[#262622]">
                  {invoice.payments.map((payment) => (
                    <li
                      key={payment.id}
                      className="flex items-start justify-between gap-3 py-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-2">
                          <span className="font-mono text-sm font-medium text-[#1F5E43] tabular-nums dark:text-[#78C5A2]">
                            {fmt(payment.amount)}
                          </span>
                          <span className="font-mono text-[11px] text-[#686862] tabular-nums dark:text-[#A1A19A]">
                            {formatDateDisplay(payment.date, businessProfile.dateFormat)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-[#686862] break-words dark:text-[#A1A19A]">
                          {payment.method}
                          {payment.note ? ` · ${payment.note}` : ''}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEditPaymentClick(invoice, payment)}
                          className="rounded-[4px] p-1 text-[#686862] transition-colors hover:bg-[#F4F4F1] hover:text-[#18181B] dark:text-[#A1A19A] dark:hover:bg-[#252522]"
                          aria-label="Edit payment"
                        >
                          <Pencil className="h-3.5 w-3.5" strokeWidth={1.6} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePaymentRequest(invoice.id, payment.id)}
                          className="rounded-[4px] p-1 text-[#686862] transition-colors hover:bg-[#FBF2F2] hover:text-[#9F2A2A] dark:text-[#A1A19A] dark:hover:bg-[#2A1818] dark:hover:text-[#EE9494]"
                          aria-label="Delete payment"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-3 flex items-baseline justify-between border-t border-[#EAEAE5] pt-3 text-xs dark:border-[#262622]">
                <span className="text-[#686862] dark:text-[#A1A19A]">Balance due</span>
                <span
                  className={`font-mono text-sm font-semibold tabular-nums ${
                    totals.balanceDue === 0 && totals.total > 0
                      ? 'text-[#1F5E43] dark:text-[#78C5A2]'
                      : 'text-[#18181B] dark:text-[#F2F2EE]'
                  }`}
                >
                  {fmt(totals.balanceDue)}
                </span>
              </div>
            </section>

            {/* Payment Methods */}
            <section className="py-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#686862] dark:text-[#A1A19A]">
                  Payment methods shown
                </h2>
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="text-xs font-medium text-[#1F5E43] underline-offset-2 hover:underline dark:text-[#78C5A2]"
                >
                  Manage methods
                </button>
              </div>
              {paymentMethods.length === 0 ? (
                <p className="mt-2.5 text-xs text-[#686862] dark:text-[#A1A19A]">
                  Add bank transfer, SEPA, Wise, PayPal, Stripe, or regional wallets in Settings.
                </p>
              ) : (
                <div className="mt-3 space-y-2">
                  {paymentMethods.map((pm) => {
                    const checked = invoice.enabledPaymentMethodIds.includes(pm.id);
                    return (
                      <label
                        key={pm.id}
                        className="flex cursor-pointer items-start gap-2.5 rounded-[6px] py-1 text-sm"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => togglePaymentMethod(pm.id)}
                          className="mt-0.5 h-4 w-4 rounded border-[#D4D4CC] accent-[#1F5E43]"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium text-[#18181B] dark:text-[#E5E5E0]">
                            {pm.label}
                          </span>
                          {pm.accountNumber && (
                            <span className="block truncate font-mono text-[11px] text-[#686862] tabular-nums dark:text-[#A1A19A]">
                              {pm.accountNumber}
                            </span>
                          )}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Notes & Terms */}
            <section className="py-5 pb-10">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#686862] dark:text-[#A1A19A]">
                Notes & terms
              </h2>
              <div className="mt-3.5 space-y-3.5">
                <div>
                  <label htmlFor="inv-notes" className={labelClass}>
                    Notes
                  </label>
                  <textarea
                    id="inv-notes"
                    rows={2}
                    value={invoice.notes}
                    onChange={(e) => patchInvoice({ notes: e.target.value })}
                    placeholder="Thank you for your business."
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="inv-terms" className={labelClass}>
                    Payment terms
                  </label>
                  <textarea
                    id="inv-terms"
                    rows={2}
                    value={invoice.terms}
                    onChange={(e) => patchInvoice({ terms: e.target.value })}
                    placeholder="Please include the invoice number as your payment reference."
                    className={inputClass}
                  />
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* Right: Desk & Crisp White Paper Preview with Floating Minimal Toolbar */}
        <div
          className={`ledger-scroll flex flex-col bg-[#F3F3EF] lg:col-span-7 lg:max-h-[calc(100vh-106px)] lg:overflow-y-auto dark:bg-[#111110] ${
            mobileTab === 'preview' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* Floating Minimal Toolbar */}
          <div className="sticky top-0 z-10 px-4 pt-3 sm:px-6">
            <div className="mx-auto flex max-w-[820px] flex-wrap items-center justify-between gap-2.5 rounded-[8px] border border-[#E2E2DC] bg-white px-3 py-2 dark:border-[#2C2C28] dark:bg-[#181816]">
              {/* Template Switcher */}
              <div className="flex flex-wrap items-center gap-2.5">
                <div
                  className="inline-flex items-center rounded-[5px] bg-[#F3F3EF] p-0.5 dark:bg-[#242420]"
                  role="tablist"
                  aria-label="Invoice template"
                >
                  {TEMPLATES.map((tpl) => {
                    const active = activeTemplate === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => patchInvoice({ template: tpl.id })}
                        className={`whitespace-nowrap rounded-[4px] px-2 py-1 text-[11px] font-medium transition-colors ${
                          active
                            ? 'bg-white text-[#18181B] shadow-sm dark:bg-[#181816] dark:text-[#F2F2EE]'
                            : 'text-[#686862] hover:text-[#18181B] dark:text-[#A1A19A] dark:hover:text-[#F2F2EE]'
                        }`}
                      >
                        {tpl.label}
                      </button>
                    );
                  })}
                </div>

                {/* Curated Accent Ink Dots */}
                <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Invoice accent color">
                  {ACCENT_SWATCHES.map((swatch) => {
                    const selected = activeAccent.toLowerCase() === swatch.hex.toLowerCase();
                    return (
                      <button
                        key={swatch.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        aria-label={swatch.name}
                        title={swatch.name}
                        onClick={() => patchInvoice({ accentColor: swatch.hex })}
                        className={`h-4 w-4 rounded-full transition-transform ${
                          selected ? 'scale-110 ring-2 ring-[#18181B]/30 ring-offset-1 dark:ring-[#F2F2EE]/40 dark:ring-offset-[#181816]' : 'hover:scale-105'
                        }`}
                        style={{ backgroundColor: swatch.hex }}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Paper Size, Zoom & PDF Action */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center rounded-[5px] bg-[#F3F3EF] p-0.5 dark:bg-[#242420]">
                  {(['A4', 'LETTER'] as PaperSize[]).map((size) => {
                    const active = businessProfile.paperSize === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => onUpdatePaperSize(size)}
                        className={`whitespace-nowrap rounded-[4px] px-2 py-1 font-mono text-[10px] font-medium transition-colors ${
                          active
                            ? 'bg-white text-[#18181B] shadow-sm dark:bg-[#181816] dark:text-[#F2F2EE]'
                            : 'text-[#686862] hover:text-[#18181B] dark:text-[#A1A19A]'
                        }`}
                      >
                        {size === 'LETTER' ? 'Letter' : 'A4'}
                      </button>
                    );
                  })}
                </div>

                <select
                  aria-label="Preview zoom"
                  value={zoom}
                  onChange={(e) => setZoom(e.target.value as ZoomLevel)}
                  className="hidden rounded-[5px] border border-[#E5E5E0] bg-white px-2 py-1 font-mono text-[11px] text-[#18181B] sm:block dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE]"
                >
                  <option value="fit">Fit</option>
                  <option value="75">75%</option>
                  <option value="90">90%</option>
                  <option value="100">100%</option>
                </select>

                <button
                  type="button"
                  onClick={onPrint}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-[5px] bg-[#18181B] px-2.5 py-1 text-[11px] font-medium text-white transition-colors hover:bg-[#2E2E32] dark:bg-[#F2F2EE] dark:text-[#111110] dark:hover:bg-white"
                >
                  <Printer className="h-3 w-3" strokeWidth={1.6} />
                  <span>PDF</span>
                </button>
              </div>
            </div>
          </div>

          {/* Desk Canvas Framing the White Physical Paper */}
          <div className="flex-1 overflow-x-auto px-4 py-6 sm:px-8 sm:py-8">
            <div
              className="mx-auto origin-top transition-transform duration-150"
              style={{
                transform: zoom === 'fit' ? undefined : `scale(${zoomScale})`,
                width: '100%',
                marginBottom:
                  zoom === 'fit' ? undefined : `-${Math.round((1 - zoomScale) * 900)}px`,
              }}
            >
              <InvoicePreview
                invoice={invoice}
                businessProfile={businessProfile}
                paymentMethods={paymentMethods}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
