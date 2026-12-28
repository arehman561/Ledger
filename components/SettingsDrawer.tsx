'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Download,
  HardDrive,
  Moon,
  Plus,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ACCENT_SWATCHES,
  BusinessProfile,
  CurrencyCode,
  DateFormatOption,
  InvoiceTemplate,
  PaperSize,
  PaymentMethod,
  PaymentMethodCategory,
  PaymentMethodType,
  TAX_ID_LABELS,
  WorkspaceTheme,
} from '@/types/ledger';
import {
  PAYMENT_CATEGORY_LABELS,
  PAYMENT_METHOD_PRESETS,
  createPaymentMethodFromPreset,
} from '@/utils/invoice';
import { resizeLogoFile } from '@/utils/storage';
import { CurrencySelect } from './CurrencySelect';

interface SettingsDrawerProps {
  open: boolean;
  theme: WorkspaceTheme;
  businessProfile: BusinessProfile;
  paymentMethods: PaymentMethod[];
  storageBytes: number;
  onClose: () => void;
  onSetTheme: (theme: WorkspaceTheme) => void;
  onUpdateProfile: (patch: Partial<BusinessProfile>) => void;
  onTogglePinnedCurrency: (code: CurrencyCode) => void;
  onUpsertPaymentMethod: (pm: PaymentMethod) => void;
  onDeletePaymentMethod: (id: string) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File, mode: 'replace' | 'merge') => Promise<{ ok: boolean; message: string }>;
  onClearAllRequest: () => void;
  onNotify: (message: string) => void;
}

const CATEGORIES: PaymentMethodCategory[] = ['bank', 'global_digital', 'regional', 'custom'];

export function SettingsDrawer({
  open,
  theme,
  businessProfile,
  paymentMethods,
  storageBytes,
  onClose,
  onSetTheme,
  onUpdateProfile,
  onTogglePinnedCurrency,
  onUpsertPaymentMethod,
  onDeletePaymentMethod,
  onExportBackup,
  onImportBackup,
  onClearAllRequest,
  onNotify,
}: SettingsDrawerProps) {
  const [selectedPreset, setSelectedPreset] = useState<PaymentMethodType>('bank_transfer');
  const [logoError, setLogoError] = useState<string | null>(null);
  const [importStatus, setImportStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [importMode, setImportMode] = useState<'replace' | 'merge'>('replace');
  const [customHex, setCustomHex] = useState(businessProfile.accentColor);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoError(null);
    try {
      const dataUrl = await resizeLogoFile(file);
      onUpdateProfile({ logoDataUrl: dataUrl });
      onNotify('Logo updated.');
    } catch (err) {
      setLogoError(err instanceof Error ? err.message : 'Unable to upload logo.');
    } finally {
      if (logoInputRef.current) logoInputRef.current.value = '';
    }
  };

  const handleAddPaymentMethod = () => {
    onUpsertPaymentMethod(createPaymentMethodFromPreset(selectedPreset));
  };

  const handleBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportStatus(null);
    const result = await onImportBackup(file, importMode);
    setImportStatus(result);
    if (result.ok) {
      onNotify(result.message);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleCustomHexChange = (val: string) => {
    setCustomHex(val);
    if (/^#[0-9a-fA-F]{6}$/.test(val.trim())) {
      onUpdateProfile({ accentColor: val.trim() });
    }
  };

  const kbUsed = (storageBytes / 1024).toFixed(1);
  const inputClass =
    'mt-1.5 w-full rounded-[6px] border border-[#E5E5E0] bg-white px-3 py-2 text-sm text-[#18181B] placeholder:text-[#A3A39B] focus:border-[#1F5E43] focus:outline-none focus:ring-2 focus:ring-[#1F5E43]/15 dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE] dark:placeholder:text-[#66665E]';
  const labelClass = 'text-xs font-medium text-[#18181B] dark:text-[#E5E5E0]';

  return (
    <AnimatePresence>
      {open && (
        <div
          className="no-print fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-drawer-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="absolute inset-0 bg-[#18181B]/35 dark:bg-black/60"
            onClick={onClose}
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-[#E5E5E0] bg-white dark:border-[#2C2C28] dark:bg-[#181816]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#E5E5E0] px-6 py-4 dark:border-[#2C2C28]">
              <div>
                <h2
                  id="settings-drawer-title"
                  className="text-base font-semibold tracking-tight text-[#18181B] dark:text-[#F2F2EE]"
                >
                  Settings
                </h2>
                <p className="mt-0.5 text-xs text-[#686862] dark:text-[#A1A19A]">
                  Appearance, regional formats, business profile, payment accounts, and backups.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-[6px] p-1.5 text-[#686862] transition-colors hover:bg-[#F4F4F1] hover:text-[#18181B] dark:text-[#A1A19A] dark:hover:bg-[#252522] dark:hover:text-[#F2F2EE]"
                aria-label="Close settings"
              >
                <X className="h-4 w-4" strokeWidth={1.6} />
              </button>
            </div>

            {/* Body */}
            <div className="ledger-scroll flex-1 divide-y divide-[#EAEAE5] overflow-y-auto px-6 py-2 dark:divide-[#262622]">
              {/* Workspace Appearance & Design */}
              <section className="py-5">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#686862] dark:text-[#A1A19A]">
                  Appearance & print design
                </h3>

                <div className="mt-3.5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <span className={labelClass}>Workspace theme</span>
                    <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-[6px] bg-[#EFEFEB] p-0.5 dark:bg-[#242420]">
                      <button
                        type="button"
                        onClick={() => onSetTheme('light')}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-[5px] py-1.5 text-xs font-medium transition-colors ${
                          theme === 'light'
                            ? 'bg-white text-[#18181B] shadow-sm'
                            : 'text-[#686862] hover:text-[#18181B] dark:text-[#A1A19A]'
                        }`}
                      >
                        <Sun className="h-3.5 w-3.5" strokeWidth={1.6} />
                        Light
                      </button>
                      <button
                        type="button"
                        onClick={() => onSetTheme('dark')}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-[5px] py-1.5 text-xs font-medium transition-colors ${
                          theme === 'dark'
                            ? 'bg-[#141412] text-[#F2F2EE] shadow-sm'
                            : 'text-[#686862] hover:text-[#18181B] dark:text-[#A1A19A]'
                        }`}
                      >
                        <Moon className="h-3.5 w-3.5" strokeWidth={1.6} />
                        Dark
                      </button>
                    </div>
                  </div>

                  <div>
                    <span className={labelClass}>Paper size</span>
                    <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-[6px] bg-[#EFEFEB] p-0.5 dark:bg-[#242420]">
                      {(
                        [
                          { id: 'A4', label: 'A4 (210×297)' },
                          { id: 'LETTER', label: 'US Letter' },
                        ] as { id: PaperSize; label: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onUpdateProfile({ paperSize: opt.id })}
                          className={`whitespace-nowrap rounded-[5px] py-1.5 text-xs font-medium transition-colors ${
                            businessProfile.paperSize === opt.id
                              ? 'bg-white text-[#18181B] shadow-sm dark:bg-[#141412] dark:text-[#F2F2EE]'
                              : 'text-[#686862] hover:text-[#18181B] dark:text-[#A1A19A]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <span className={labelClass}>Default invoice template</span>
                    <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-[6px] bg-[#EFEFEB] p-0.5 dark:bg-[#242420]">
                      {(
                        [
                          { id: 'classic', label: 'Classic' },
                          { id: 'minimal', label: 'Minimal' },
                          { id: 'structured', label: 'Structured' },
                        ] as { id: InvoiceTemplate; label: string }[]
                      ).map((tpl) => (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => onUpdateProfile({ defaultTemplate: tpl.id })}
                          className={`rounded-[5px] py-1.5 text-xs font-medium transition-colors ${
                            businessProfile.defaultTemplate === tpl.id
                              ? 'bg-white text-[#18181B] shadow-sm dark:bg-[#141412] dark:text-[#F2F2EE]'
                              : 'text-[#686862] hover:text-[#18181B] dark:text-[#A1A19A]'
                          }`}
                        >
                          {tpl.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <span className={labelClass}>Invoice accent ink</span>
                    <div className="mt-2 flex flex-wrap items-center gap-2.5">
                      {ACCENT_SWATCHES.map((swatch) => {
                        const selected =
                          businessProfile.accentColor.toLowerCase() === swatch.hex.toLowerCase();
                        return (
                          <button
                            key={swatch.id}
                            type="button"
                            onClick={() => {
                              onUpdateProfile({ accentColor: swatch.hex });
                              setCustomHex(swatch.hex);
                            }}
                            className={`inline-flex items-center gap-1.5 rounded-[6px] border px-2.5 py-1.5 text-xs transition-colors ${
                              selected
                                ? 'border-[#18181B] bg-[#FAFAF8] font-medium text-[#18181B] dark:border-[#F2F2EE] dark:bg-[#242420] dark:text-[#F2F2EE]'
                                : 'border-[#E5E5E0] bg-white text-[#686862] hover:text-[#18181B] dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#A1A19A]'
                            }`}
                          >
                            <span
                              className="h-3 w-3 rounded-full"
                              style={{ backgroundColor: swatch.hex }}
                            />
                            <span>{swatch.name}</span>
                          </button>
                        );
                      })}
                      <div className="flex items-center gap-1.5">
                        <label htmlFor="custom-accent-hex" className="sr-only">
                          Custom accent hex
                        </label>
                        <input
                          id="custom-accent-hex"
                          type="text"
                          value={customHex}
                          onChange={(e) => handleCustomHexChange(e.target.value)}
                          placeholder="#1F5E43"
                          maxLength={7}
                          className="w-24 rounded-[6px] border border-[#E5E5E0] bg-white px-2.5 py-1.5 font-mono text-xs text-[#18181B] dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE]"
                        />
                      </div>
                    </div>
                    <p className="mt-2 text-[11px] text-[#686862] dark:text-[#A1A19A]">
                      The invoice paper sheet stays crisp white in both light and dark workspace
                      modes so printed PDFs always match.
                    </p>
                  </div>
                </div>
              </section>

              {/* Business Profile */}
              <section className="py-5">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#686862] dark:text-[#A1A19A]">
                  Business profile
                </h3>

                <div className="mt-4 flex flex-wrap items-center gap-4">
                  {businessProfile.logoDataUrl ? (
                    <div className="flex h-14 w-28 items-center justify-center rounded-[6px] border border-[#E5E5E0] bg-white p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={businessProfile.logoDataUrl}
                        alt="Studio logo"
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="flex h-14 w-28 items-center justify-center rounded-[6px] border border-dashed border-[#D4D4CC] bg-[#FAFAF8] text-[11px] text-[#686862] dark:border-[#3A3A34] dark:bg-[#141412] dark:text-[#A1A19A]">
                      No logo
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      onChange={handleLogoUpload}
                      className="sr-only"
                      id="business-logo-input"
                    />
                    <label
                      htmlFor="business-logo-input"
                      className="cursor-pointer whitespace-nowrap rounded-[6px] border border-[#E5E5E0] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] transition-colors hover:bg-[#F7F7F5] dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE]"
                    >
                      Upload logo
                    </label>
                    {businessProfile.logoDataUrl && (
                      <button
                        type="button"
                        onClick={() => onUpdateProfile({ logoDataUrl: '' })}
                        className="whitespace-nowrap rounded-[6px] px-2.5 py-1.5 text-xs font-medium text-[#9F2A2A] hover:bg-[#FBF2F2] dark:text-[#EE9494] dark:hover:bg-[#2A1818]"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
                {logoError && (
                  <p role="alert" className="mt-2 text-xs text-[#9F2A2A] dark:text-[#EE9494]">
                    {logoError}
                  </p>
                )}

                <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label htmlFor="biz-name" className={labelClass}>
                      Business / freelancer name
                    </label>
                    <input
                      id="biz-name"
                      type="text"
                      value={businessProfile.name}
                      onChange={(e) => onUpdateProfile({ name: e.target.value })}
                      placeholder="e.g., Klara Novak Design"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="biz-email" className={labelClass}>
                      Email
                    </label>
                    <input
                      id="biz-email"
                      type="email"
                      value={businessProfile.email}
                      onChange={(e) => onUpdateProfile({ email: e.target.value })}
                      placeholder="billing@studio.com"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="biz-phone" className={labelClass}>
                      Phone
                    </label>
                    <input
                      id="biz-phone"
                      type="tel"
                      value={businessProfile.phone}
                      onChange={(e) => onUpdateProfile({ phone: e.target.value })}
                      placeholder="+49 30 5557 2910"
                      className={`${inputClass} font-mono tabular-nums`}
                    />
                  </div>
                  <div>
                    <label htmlFor="biz-address" className={labelClass}>
                      Address
                    </label>
                    <input
                      id="biz-address"
                      type="text"
                      value={businessProfile.address}
                      onChange={(e) => onUpdateProfile({ address: e.target.value })}
                      placeholder="Street address"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="biz-city" className={labelClass}>
                      City / postal code
                    </label>
                    <input
                      id="biz-city"
                      type="text"
                      value={businessProfile.cityCountry}
                      onChange={(e) => onUpdateProfile({ cityCountry: e.target.value })}
                      placeholder="10115 Berlin"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="biz-country" className={labelClass}>
                      Country
                    </label>
                    <input
                      id="biz-country"
                      type="text"
                      value={businessProfile.country ?? ''}
                      onChange={(e) => onUpdateProfile({ country: e.target.value })}
                      placeholder="Germany"
                      className={inputClass}
                    />
                  </div>
                  <div className="grid grid-cols-5 gap-2">
                    <div className="col-span-2">
                      <label htmlFor="biz-tax-label" className={labelClass}>
                        ID label
                      </label>
                      <input
                        id="biz-tax-label"
                        list="biz-tax-label-options"
                        type="text"
                        value={businessProfile.taxIdLabel}
                        onChange={(e) => onUpdateProfile({ taxIdLabel: e.target.value })}
                        placeholder="VAT ID"
                        className={inputClass}
                      />
                      <datalist id="biz-tax-label-options">
                        {TAX_ID_LABELS.map((l) => (
                          <option key={l} value={l} />
                        ))}
                      </datalist>
                    </div>
                    <div className="col-span-3">
                      <label htmlFor="biz-tax-id" className={labelClass}>
                        Number
                      </label>
                      <input
                        id="biz-tax-id"
                        type="text"
                        value={businessProfile.taxId ?? ''}
                        onChange={(e) => onUpdateProfile({ taxId: e.target.value })}
                        placeholder="DE318492017"
                        className={`${inputClass} font-mono tabular-nums`}
                      />
                    </div>
                  </div>
                </div>
              </section>

              {/* Regional & Invoice Defaults */}
              <section className="py-5">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#686862] dark:text-[#A1A19A]">
                  Regional & invoice defaults
                </h3>
                <div className="mt-3.5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="def-currency" className={labelClass}>
                      Default currency
                    </label>
                    <div className="mt-1.5">
                      <CurrencySelect
                        id="def-currency"
                        value={businessProfile.defaultCurrency}
                        pinnedCurrencies={businessProfile.pinnedCurrencies}
                        onChange={(code) => onUpdateProfile({ defaultCurrency: code })}
                        onTogglePin={onTogglePinnedCurrency}
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="date-format" className={labelClass}>
                      Date format
                    </label>
                    <select
                      id="date-format"
                      value={businessProfile.dateFormat}
                      onChange={(e) =>
                        onUpdateProfile({ dateFormat: e.target.value as DateFormatOption })
                      }
                      className={`${inputClass} font-mono`}
                    >
                      <option value="YYYY-MM-DD">YYYY-MM-DD (ISO)</option>
                      <option value="DD/MM/YYYY">DD/MM/YYYY (EU / UK / Asia)</option>
                      <option value="MM/DD/YYYY">MM/DD/YYYY (US)</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="inv-prefix" className={labelClass}>
                      Invoice prefix
                    </label>
                    <input
                      id="inv-prefix"
                      type="text"
                      value={businessProfile.invoicePrefix}
                      onChange={(e) => onUpdateProfile({ invoicePrefix: e.target.value })}
                      placeholder="INV-2026-"
                      className={`${inputClass} font-mono tabular-nums`}
                    />
                  </div>
                  <div>
                    <label htmlFor="def-due-days" className={labelClass}>
                      Default due term (days)
                    </label>
                    <input
                      id="def-due-days"
                      type="number"
                      min="0"
                      max="365"
                      value={businessProfile.defaultDueDays}
                      onChange={(e) =>
                        onUpdateProfile({
                          defaultDueDays: Math.max(0, Math.min(365, Number(e.target.value) || 0)),
                        })
                      }
                      className={`${inputClass} font-mono tabular-nums`}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="def-notes" className={labelClass}>
                      Default notes
                    </label>
                    <textarea
                      id="def-notes"
                      rows={2}
                      value={businessProfile.defaultNotes}
                      onChange={(e) => onUpdateProfile({ defaultNotes: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="def-terms" className={labelClass}>
                      Default payment terms
                    </label>
                    <textarea
                      id="def-terms"
                      rows={2}
                      value={businessProfile.defaultTerms}
                      onChange={(e) => onUpdateProfile({ defaultTerms: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                </div>
              </section>

              {/* Global Payment Methods */}
              <section className="py-5">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#686862] dark:text-[#A1A19A]">
                  Payment methods
                </h3>
                <p className="mt-1 text-xs text-[#686862] dark:text-[#A1A19A]">
                  Add bank accounts, global digital wallets, or regional transfer methods.
                </p>

                <div className="mt-3.5 flex items-center gap-2">
                  <label htmlFor="pm-preset" className="sr-only">
                    Payment method preset
                  </label>
                  <select
                    id="pm-preset"
                    value={selectedPreset}
                    onChange={(e) => setSelectedPreset(e.target.value as PaymentMethodType)}
                    className="flex-1 rounded-[6px] border border-[#E5E5E0] bg-white px-3 py-2 text-sm text-[#18181B] dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE]"
                  >
                    {CATEGORIES.map((category) => (
                      <optgroup key={category} label={PAYMENT_CATEGORY_LABELS[category]}>
                        {PAYMENT_METHOD_PRESETS.filter((p) => p.category === category).map(
                          (preset) => (
                            <option key={preset.type} value={preset.type}>
                              {preset.label}
                            </option>
                          ),
                        )}
                      </optgroup>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleAddPaymentMethod}
                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-[6px] bg-[#1F5E43] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#184B35]"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={1.6} />
                    Add method
                  </button>
                </div>

                {paymentMethods.length === 0 ? (
                  <p className="mt-4 text-xs text-[#686862] dark:text-[#A1A19A]">
                    No payment methods configured yet.
                  </p>
                ) : (
                  <div className="mt-4 divide-y divide-[#EAEAE5] dark:divide-[#262622]">
                    {paymentMethods.map((pm) => {
                      const preset =
                        PAYMENT_METHOD_PRESETS.find((p) => p.type === pm.type) ??
                        PAYMENT_METHOD_PRESETS[0];
                      return (
                        <div key={pm.id} className="space-y-3 py-4">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#18181B] dark:text-[#F2F2EE]">
                              {preset.label}
                              <span className="ml-1.5 font-normal text-[#8C8C84]">
                                · {PAYMENT_CATEGORY_LABELS[preset.category]}
                              </span>
                            </span>
                            <div className="flex items-center gap-3">
                              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[#686862] dark:text-[#A1A19A]">
                                <input
                                  type="checkbox"
                                  checked={pm.enabledByDefault}
                                  onChange={(e) =>
                                    onUpsertPaymentMethod({
                                      ...pm,
                                      enabledByDefault: e.target.checked,
                                    })
                                  }
                                  className="h-3.5 w-3.5 rounded border-[#D4D4CC] accent-[#1F5E43]"
                                />
                                <span>Default on new</span>
                              </label>
                              <button
                                type="button"
                                onClick={() => onDeletePaymentMethod(pm.id)}
                                className="rounded-[4px] p-1 text-[#686862] hover:bg-[#FBF2F2] hover:text-[#9F2A2A] dark:text-[#A1A19A] dark:hover:bg-[#2A1818]"
                                aria-label={`Remove ${pm.label}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <div>
                              <label className="text-[11px] text-[#686862] dark:text-[#A1A19A]">
                                Display label
                              </label>
                              <input
                                type="text"
                                value={pm.label}
                                onChange={(e) =>
                                  onUpsertPaymentMethod({ ...pm, label: e.target.value })
                                }
                                placeholder={preset.label}
                                className="mt-1 w-full rounded-[6px] border border-[#E5E5E0] bg-white px-2.5 py-1.5 text-sm text-[#18181B] dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE]"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] text-[#686862] dark:text-[#A1A19A]">
                                Bank / provider
                              </label>
                              <input
                                type="text"
                                value={pm.institution}
                                onChange={(e) =>
                                  onUpsertPaymentMethod({ ...pm, institution: e.target.value })
                                }
                                placeholder={preset.institutionPlaceholder}
                                className="mt-1 w-full rounded-[6px] border border-[#E5E5E0] bg-white px-2.5 py-1.5 text-sm text-[#18181B] placeholder:text-[#A3A39B] dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE]"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] text-[#686862] dark:text-[#A1A19A]">
                                Account holder
                              </label>
                              <input
                                type="text"
                                value={pm.accountTitle}
                                onChange={(e) =>
                                  onUpsertPaymentMethod({ ...pm, accountTitle: e.target.value })
                                }
                                placeholder={preset.accountTitlePlaceholder}
                                className="mt-1 w-full rounded-[6px] border border-[#E5E5E0] bg-white px-2.5 py-1.5 text-sm text-[#18181B] placeholder:text-[#A3A39B] dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE]"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] text-[#686862] dark:text-[#A1A19A]">
                                {preset.accountNumberLabel}
                              </label>
                              <input
                                type="text"
                                value={pm.accountNumber}
                                onChange={(e) =>
                                  onUpsertPaymentMethod({ ...pm, accountNumber: e.target.value })
                                }
                                placeholder={preset.accountNumberPlaceholder}
                                className="mt-1 w-full rounded-[6px] border border-[#E5E5E0] bg-white px-2.5 py-1.5 font-mono text-xs text-[#18181B] tabular-nums placeholder:text-[#A3A39B] dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE]"
                              />
                            </div>

                            {preset.showBankFields && (
                              <>
                                <div>
                                  <label className="text-[11px] text-[#686862] dark:text-[#A1A19A]">
                                    SWIFT / BIC
                                  </label>
                                  <input
                                    type="text"
                                    value={pm.swiftBic ?? ''}
                                    onChange={(e) =>
                                      onUpsertPaymentMethod({ ...pm, swiftBic: e.target.value })
                                    }
                                    placeholder="Optional"
                                    className="mt-1 w-full rounded-[6px] border border-[#E5E5E0] bg-white px-2.5 py-1.5 font-mono text-xs text-[#18181B] dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE]"
                                  />
                                </div>
                                <div>
                                  <label className="text-[11px] text-[#686862] dark:text-[#A1A19A]">
                                    Routing # (ACH / Wire)
                                  </label>
                                  <input
                                    type="text"
                                    value={pm.routingNumber ?? ''}
                                    onChange={(e) =>
                                      onUpsertPaymentMethod({
                                        ...pm,
                                        routingNumber: e.target.value,
                                      })
                                    }
                                    placeholder="Optional"
                                    className="mt-1 w-full rounded-[6px] border border-[#E5E5E0] bg-white px-2.5 py-1.5 font-mono text-xs text-[#18181B] tabular-nums dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE]"
                                  />
                                </div>
                                <div>
                                  <label className="text-[11px] text-[#686862] dark:text-[#A1A19A]">
                                    Sort code (UK)
                                  </label>
                                  <input
                                    type="text"
                                    value={pm.sortCode ?? ''}
                                    onChange={(e) =>
                                      onUpsertPaymentMethod({ ...pm, sortCode: e.target.value })
                                    }
                                    placeholder="e.g., 23-14-70"
                                    className="mt-1 w-full rounded-[6px] border border-[#E5E5E0] bg-white px-2.5 py-1.5 font-mono text-xs text-[#18181B] tabular-nums dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE]"
                                  />
                                </div>
                                <div>
                                  <label className="text-[11px] text-[#686862] dark:text-[#A1A19A]">
                                    Branch / bank address
                                  </label>
                                  <input
                                    type="text"
                                    value={pm.branchAddress ?? ''}
                                    onChange={(e) =>
                                      onUpsertPaymentMethod({
                                        ...pm,
                                        branchAddress: e.target.value,
                                      })
                                    }
                                    placeholder="Optional"
                                    className="mt-1 w-full rounded-[6px] border border-[#E5E5E0] bg-white px-2.5 py-1.5 text-xs text-[#18181B] dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE]"
                                  />
                                </div>
                              </>
                            )}

                            <div className="sm:col-span-2">
                              <label className="text-[11px] text-[#686862] dark:text-[#A1A19A]">
                                Additional note <span className="opacity-75">(optional)</span>
                              </label>
                              <input
                                type="text"
                                value={pm.routingInfo ?? ''}
                                onChange={(e) =>
                                  onUpsertPaymentMethod({ ...pm, routingInfo: e.target.value })
                                }
                                placeholder={
                                  preset.routingPlaceholder ?? 'Memo, currency note, or instruction'
                                }
                                className="mt-1 w-full rounded-[6px] border border-[#E5E5E0] bg-white px-2.5 py-1.5 font-mono text-xs text-[#18181B] dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE]"
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Backup & Storage */}
              <section className="py-5 pb-8">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#686862] dark:text-[#A1A19A]">
                  Backup & local data
                </h3>

                <div className="mt-3 flex items-start gap-2.5 rounded-[6px] border border-[#E5E5E0] bg-[#FAFAF8] p-3 text-xs leading-relaxed text-[#686862] dark:border-[#2C2C28] dark:bg-[#141412] dark:text-[#A1A19A]">
                  <HardDrive className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.6} />
                  <p>
                    All data lives exclusively in your browser&rsquo;s local storage ({kbUsed} KB
                    used). Export a JSON backup periodically; older v1 backups import seamlessly.
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onExportBackup}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-[6px] border border-[#E5E5E0] bg-white px-3.5 py-2 text-xs font-medium text-[#18181B] transition-colors hover:bg-[#F7F7F5] dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE]"
                  >
                    <Download className="h-3.5 w-3.5" strokeWidth={1.6} />
                    Export JSON backup
                  </button>

                  <select
                    aria-label="Import mode"
                    value={importMode}
                    onChange={(e) => setImportMode(e.target.value as 'replace' | 'merge')}
                    className="rounded-[6px] border border-[#E5E5E0] bg-white px-2.5 py-2 text-xs text-[#18181B] dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE]"
                  >
                    <option value="replace">Replace current</option>
                    <option value="merge">Merge with current</option>
                  </select>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={handleBackupFile}
                    className="sr-only"
                    id="backup-import-input"
                  />
                  <label
                    htmlFor="backup-import-input"
                    className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[6px] border border-[#E5E5E0] bg-white px-3.5 py-2 text-xs font-medium text-[#18181B] transition-colors hover:bg-[#F7F7F5] dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE]"
                  >
                    <Upload className="h-3.5 w-3.5" strokeWidth={1.6} />
                    Import JSON
                  </label>
                </div>

                {importStatus && (
                  <p
                    role={importStatus.ok ? 'status' : 'alert'}
                    className={`mt-2.5 text-xs font-medium ${
                      importStatus.ok
                        ? 'text-[#1F5E43] dark:text-[#78C5A2]'
                        : 'text-[#9F2A2A] dark:text-[#EE9494]'
                    }`}
                  >
                    {importStatus.message}
                  </p>
                )}

                <div className="mt-6 border-t border-[#EAEAE5] pt-4 dark:border-[#262622]">
                  <button
                    type="button"
                    onClick={onClearAllRequest}
                    className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#E8C5C5] bg-white px-3.5 py-2 text-xs font-medium text-[#9F2A2A] transition-colors hover:bg-[#FBF2F2] dark:border-[#4C2626] dark:bg-[#1E1E1B] dark:text-[#EE9494] dark:hover:bg-[#2A1818]"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                    Clear all data
                  </button>
                </div>
              </section>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
