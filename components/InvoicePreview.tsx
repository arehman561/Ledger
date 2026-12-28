'use client';

import React from 'react';
import { BusinessProfile, Invoice, PaymentMethod } from '@/types/ledger';
import { formatMoney, getCurrencyOptionsFromProfile } from '@/utils/currency';
import {
  STATUS_META,
  calculateInvoiceTotals,
  calculateLineTotal,
  formatDateDisplay,
  formatPaymentMethodLines,
} from '@/utils/invoice';

interface InvoicePreviewProps {
  invoice: Invoice;
  businessProfile: BusinessProfile;
  paymentMethods: PaymentMethod[];
  forPrint?: boolean;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex.slice(1) : '18181B';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Editorial physical invoice sheet supporting Classic, Minimal, and Structured
 * templates, print-safe accent inks, and A4 / US Letter dimensions.
 * Always remains crisp bright white regardless of workspace dark mode.
 */
export function InvoicePreview({
  invoice,
  businessProfile,
  paymentMethods,
  forPrint = false,
}: InvoicePreviewProps) {
  const template = invoice.template ?? businessProfile.defaultTemplate ?? 'classic';
  const accent = invoice.accentColor ?? businessProfile.accentColor ?? '#1F5E43';
  const paperSize = businessProfile.paperSize ?? 'A4';
  const dateFmt = businessProfile.dateFormat ?? 'YYYY-MM-DD';

  const moneyOpts = getCurrencyOptionsFromProfile(businessProfile, invoice.hideDecimals);
  const totals = calculateInvoiceTotals(invoice, businessProfile.pkrZeroDecimals);
  const fmt = (value: number) => formatMoney(value, invoice.currency, moneyOpts);

  const enabledMethods = paymentMethods.filter((pm) =>
    invoice.enabledPaymentMethodIds.includes(pm.id),
  );

  const bizAddressLine = [
    businessProfile.address.trim(),
    businessProfile.cityCountry.trim(),
    businessProfile.country?.trim(),
  ]
    .filter(Boolean)
    .join(', ');

  const clientAddressLine = [
    invoice.clientSnapshot.address.trim(),
    invoice.clientSnapshot.cityCountry.trim(),
    invoice.clientSnapshot.country?.trim(),
  ]
    .filter(Boolean)
    .join(', ');

  const statusMeta = STATUS_META[totals.status];
  const isStructured = template === 'structured';
  const isMinimal = template === 'minimal';

  // Physical sheet proportions for on-screen desk view
  const paperFrameClass = forPrint
    ? 'p-0'
    : `paper-shadow mx-auto w-full rounded-[4px] border border-[#E2E2DC] bg-white ${
        paperSize === 'LETTER'
          ? 'max-w-[816px] min-h-[1056px]'
          : 'max-w-[794px] min-h-[1123px]'
      } ${isStructured ? 'overflow-hidden p-0' : 'p-7 sm:p-11'}`;

  const bodyPadClass = !forPrint && isStructured ? 'px-7 pb-10 pt-6 sm:px-11' : '';

  return (
    <article
      className={`print-invoice-paper bg-white text-[#18181B] ${paperFrameClass}`}
      aria-label={`Invoice ${invoice.invoiceNumber} preview`}
    >
      {/* Masthead */}
      {isStructured ? (
        <header
          className={`flex flex-col gap-6 border-b sm:flex-row sm:items-start sm:justify-between ${
            forPrint ? 'p-6 pb-5' : 'px-7 py-8 sm:px-11'
          }`}
          style={{
            backgroundColor: hexToRgba(accent, 0.055),
            borderBottomColor: hexToRgba(accent, 0.22),
          }}
        >
          <div className="min-w-0 flex-1 space-y-2">
            {businessProfile.logoDataUrl && (
              <div className="mb-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={businessProfile.logoDataUrl}
                  alt={businessProfile.name || 'Business logo'}
                  className="max-h-11 w-auto object-contain"
                />
              </div>
            )}
            <h1 className="text-xl font-semibold tracking-tight text-[#18181B] break-words">
              {businessProfile.name.trim() || 'Your Studio Name'}
            </h1>
            <div className="space-y-0.5 text-[12px] leading-relaxed text-[#52524C]">
              {bizAddressLine && <p className="break-words">{bizAddressLine}</p>}
              {(businessProfile.email.trim() || businessProfile.phone.trim()) && (
                <p className="font-mono text-[11px] tabular-nums break-words">
                  {[businessProfile.email.trim(), businessProfile.phone.trim()]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              )}
              {businessProfile.taxId?.trim() && (
                <p className="font-mono text-[11px] tabular-nums">
                  {businessProfile.taxIdLabel || 'Tax ID'}: {businessProfile.taxId.trim()}
                </p>
              )}
            </div>
          </div>

          <div className="shrink-0 sm:text-right">
            <div
              className="text-[11px] font-semibold uppercase tracking-[0.14em]"
              style={{ color: accent }}
            >
              Invoice
            </div>
            <div className="mt-1 font-mono text-xl font-medium tracking-tight text-[#18181B] tabular-nums">
              {invoice.invoiceNumber || '—'}
            </div>
            {invoice.poNumber?.trim() && (
              <div className="mt-1 font-mono text-[11px] text-[#52524C] tabular-nums">
                PO: {invoice.poNumber.trim()}
              </div>
            )}
            {totals.status === 'paid' && (
              <div
                className="mt-2.5 inline-block border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]"
                style={{ borderColor: accent, color: accent }}
              >
                Paid in Full
              </div>
            )}
            {!forPrint && totals.status !== 'paid' && (
              <div className={`mt-2 inline-block text-[11px] font-medium ${statusMeta.textClass}`}>
                {statusMeta.label}
                {totals.status === 'overdue' && totals.daysPastDue > 0
                  ? ` · ${totals.daysPastDue}d overdue`
                  : ''}
              </div>
            )}
          </div>
        </header>
      ) : (
        <header
          className={`flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between ${
            isMinimal
              ? 'pb-9'
              : 'border-b pb-7'
          }`}
          style={!isMinimal ? { borderBottomColor: accent } : undefined}
        >
          <div className="min-w-0 flex-1 space-y-2">
            {businessProfile.logoDataUrl && (
              <div className="mb-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={businessProfile.logoDataUrl}
                  alt={businessProfile.name || 'Business logo'}
                  className="max-h-12 w-auto object-contain"
                />
              </div>
            )}
            <h1
              className={`tracking-tight text-[#18181B] break-words ${
                isMinimal ? 'text-lg font-medium' : 'text-xl font-semibold'
              }`}
            >
              {businessProfile.name.trim() || 'Your Studio Name'}
            </h1>
            <div className="space-y-0.5 text-[12px] leading-relaxed text-[#686862]">
              {bizAddressLine && <p className="break-words">{bizAddressLine}</p>}
              {(businessProfile.email.trim() || businessProfile.phone.trim()) && (
                <p className="font-mono text-[11px] tabular-nums break-words">
                  {[businessProfile.email.trim(), businessProfile.phone.trim()]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              )}
              {businessProfile.taxId?.trim() && (
                <p className="font-mono text-[11px] tabular-nums">
                  {businessProfile.taxIdLabel || 'Tax ID'}: {businessProfile.taxId.trim()}
                </p>
              )}
            </div>
          </div>

          <div className="shrink-0 sm:text-right">
            <div
              className={`uppercase tracking-[0.16em] ${
                isMinimal ? 'text-[10px] font-medium text-[#686862]' : 'text-[11px] font-semibold'
              }`}
              style={!isMinimal ? { color: accent } : undefined}
            >
              Invoice
            </div>
            <div
              className={`mt-1 font-mono tracking-tight tabular-nums ${
                isMinimal
                  ? 'text-2xl font-normal text-[#18181B]'
                  : 'text-xl font-semibold text-[#18181B]'
              }`}
            >
              {invoice.invoiceNumber || '—'}
            </div>
            {invoice.poNumber?.trim() && (
              <div className="mt-1 font-mono text-[11px] text-[#686862] tabular-nums">
                PO: {invoice.poNumber.trim()}
              </div>
            )}
            {totals.status === 'paid' && (
              <div
                className="mt-2 inline-block border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]"
                style={{ borderColor: accent, color: accent }}
              >
                Paid in Full
              </div>
            )}
            {!forPrint && totals.status !== 'paid' && (
              <div className={`mt-2 inline-block text-[11px] font-medium ${statusMeta.textClass}`}>
                {statusMeta.label}
                {totals.status === 'overdue' && totals.daysPastDue > 0
                  ? ` · ${totals.daysPastDue}d overdue`
                  : ''}
              </div>
            )}
          </div>
        </header>
      )}

      {/* Main Content Container */}
      <div className={bodyPadClass}>
        {/* Bill To & Metadata */}
        <section
          className={`print-avoid-break grid grid-cols-1 gap-6 py-6 sm:grid-cols-12 ${
            isMinimal ? '' : 'border-b border-[#E5E5E0]'
          }`}
        >
          <div className="min-w-0 sm:col-span-7">
            <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#686862]">
              Bill to
            </p>
            <div className="mt-2 space-y-0.5">
              <p className="text-sm font-semibold text-[#18181B] break-words">
                {invoice.clientSnapshot.company.trim() ||
                  invoice.clientSnapshot.name.trim() ||
                  'Client name'}
              </p>
              {invoice.clientSnapshot.company.trim() && invoice.clientSnapshot.name.trim() && (
                <p className="text-[13px] text-[#3F3F3C] break-words">
                  Attn: {invoice.clientSnapshot.name.trim()}
                </p>
              )}
              {clientAddressLine && (
                <p className="text-[12px] leading-relaxed text-[#686862] break-words">
                  {clientAddressLine}
                </p>
              )}
              {(invoice.clientSnapshot.email.trim() || invoice.clientSnapshot.phone.trim()) && (
                <p className="font-mono text-[11px] text-[#686862] tabular-nums break-words">
                  {[invoice.clientSnapshot.email.trim(), invoice.clientSnapshot.phone.trim()]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              )}
              {invoice.clientSnapshot.taxId?.trim() && (
                <p className="font-mono text-[11px] text-[#686862] tabular-nums">
                  Tax / VAT ID: {invoice.clientSnapshot.taxId.trim()}
                </p>
              )}
            </div>
            {invoice.title.trim() && (
              <div className="mt-4">
                <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#686862]">
                  Project
                </p>
                <p className="mt-0.5 text-[13px] font-medium text-[#18181B] break-words">
                  {invoice.title.trim()}
                </p>
              </div>
            )}
          </div>

          <dl className="grid grid-cols-2 gap-x-4 gap-y-3.5 sm:col-span-5 sm:content-start">
            <div>
              <dt className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#686862]">
                Issue date
              </dt>
              <dd className="mt-1 font-mono text-[12px] text-[#18181B] tabular-nums">
                {formatDateDisplay(invoice.issueDate, dateFmt)}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#686862]">
                Due date
              </dt>
              <dd className="mt-1 font-mono text-[12px] text-[#18181B] tabular-nums">
                {formatDateDisplay(invoice.dueDate, dateFmt)}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#686862]">
                Currency
              </dt>
              <dd className="mt-1 font-mono text-[12px] text-[#18181B]">{invoice.currency}</dd>
            </div>
            <div>
              <dt className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#686862]">
                Balance due
              </dt>
              <dd
                className="mt-1 font-mono text-[12px] font-semibold tabular-nums"
                style={{ color: totals.balanceDue === 0 && totals.total > 0 ? accent : '#18181B' }}
              >
                {fmt(totals.balanceDue)}
              </dd>
            </div>
          </dl>
        </section>

        {/* Line Items Table */}
        <section className={isMinimal ? 'py-8' : 'py-6'}>
          <table className="w-full table-fixed border-collapse text-left">
            <thead>
              <tr
                className="border-b text-[10px] font-medium uppercase tracking-[0.12em] text-[#686862]"
                style={{
                  borderBottomColor: isMinimal ? '#E5E5E0' : accent,
                }}
              >
                <th className="w-[52%] pb-2.5 pr-3 font-medium">Description</th>
                <th className="w-[12%] pb-2.5 pr-3 text-right font-medium">Qty</th>
                <th className="w-[18%] pb-2.5 pr-3 text-right font-medium">Rate</th>
                <th className="w-[18%] pb-2.5 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-xs text-[#686862]">
                    No line items added yet.
                  </td>
                </tr>
              ) : (
                invoice.items.map((item) => {
                  const lineTotal = calculateLineTotal(item);
                  return (
                    <tr key={item.id} className="border-b border-[#EFEFEB] align-top">
                      <td className="py-3.5 pr-3 text-[13px] leading-relaxed text-[#18181B] break-words whitespace-pre-wrap">
                        {item.description.trim() || 'Untitled item'}
                      </td>
                      <td className="py-3.5 pr-3 text-right font-mono text-[12px] text-[#3F3F3C] tabular-nums">
                        {item.quantity}
                      </td>
                      <td className="py-3.5 pr-3 text-right font-mono text-[12px] text-[#3F3F3C] tabular-nums whitespace-nowrap">
                        {fmt(item.unitPrice)}
                      </td>
                      <td className="py-3.5 text-right font-mono text-[12px] font-medium text-[#18181B] tabular-nums whitespace-nowrap">
                        {fmt(lineTotal)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </section>

        {/* Totals Summary */}
        <section className="print-avoid-break flex justify-end pb-7">
          <div
            className={`w-full max-w-[310px] ${
              isStructured ? 'rounded-[4px] border p-4' : ''
            }`}
            style={
              isStructured
                ? {
                    backgroundColor: hexToRgba(accent, 0.045),
                    borderColor: hexToRgba(accent, 0.16),
                  }
                : undefined
            }
          >
            <dl className="space-y-2 text-[13px]">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-[#686862]">Subtotal</dt>
                <dd className="font-mono text-[#18181B] tabular-nums whitespace-nowrap">
                  {fmt(totals.subtotal)}
                </dd>
              </div>

              {invoice.discount.enabled && totals.discountAmount > 0 && (
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-[#686862] break-words">
                    {invoice.discount.label.trim() || 'Discount'}
                    {invoice.discount.type === 'percent' ? ` (${invoice.discount.value}%)` : ''}
                  </dt>
                  <dd className="font-mono text-[#18181B] tabular-nums whitespace-nowrap">
                    -{fmt(totals.discountAmount)}
                  </dd>
                </div>
              )}

              {invoice.tax.enabled && totals.taxAmount > 0 && (
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-[#686862] break-words">
                    {invoice.tax.label.trim() || 'Tax'}
                    {invoice.tax.type === 'percent' ? ` (${invoice.tax.value}%)` : ''}
                  </dt>
                  <dd className="font-mono text-[#18181B] tabular-nums whitespace-nowrap">
                    {fmt(totals.taxAmount)}
                  </dd>
                </div>
              )}

              <div className="flex items-center justify-between gap-4 border-t border-[#E5E5E0] pt-2.5 text-[14px] font-semibold">
                <dt className="text-[#18181B]">Total</dt>
                <dd className="font-mono text-[#18181B] tabular-nums whitespace-nowrap">
                  {fmt(totals.total)}
                </dd>
              </div>

              {totals.paidAmount > 0 && (
                <div className="flex items-center justify-between gap-4" style={{ color: accent }}>
                  <dt>Paid to date</dt>
                  <dd className="font-mono tabular-nums whitespace-nowrap">
                    -{fmt(totals.paidAmount)}
                  </dd>
                </div>
              )}

              <div
                className="flex items-center justify-between gap-4 border-t pt-2.5 text-[14px] font-semibold"
                style={{ borderTopColor: accent }}
              >
                <dt style={{ color: accent }}>Balance due</dt>
                <dd className="font-mono tabular-nums whitespace-nowrap" style={{ color: accent }}>
                  {fmt(totals.balanceDue)}
                </dd>
              </div>
            </dl>
          </div>
        </section>

        {/* Tax-Exempt / Reverse-Charge Notice */}
        {invoice.taxExemptNote?.trim() && (
          <section className="print-avoid-break pb-5">
            <p className="text-[11px] italic text-[#686862]">{invoice.taxExemptNote.trim()}</p>
          </section>
        )}

        {/* Recorded Payments History */}
        {invoice.payments.length > 0 && (
          <section className="print-avoid-break border-t border-[#E5E5E0] py-5">
            <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#686862]">
              Payments received
            </p>
            <ul className="mt-2.5 divide-y divide-[#F0F0EB]">
              {invoice.payments.map((payment) => (
                <li
                  key={payment.id}
                  className="flex items-baseline justify-between gap-4 py-1.5 text-[12px]"
                >
                  <div className="min-w-0 flex-1 text-[#3F3F3C] break-words">
                    <span className="font-mono text-[11px] text-[#686862] tabular-nums">
                      {formatDateDisplay(payment.date, dateFmt)}
                    </span>
                    <span className="mx-1.5 text-[#C8C8C0]" aria-hidden="true">
                      ·
                    </span>
                    <span>{payment.method}</span>
                    {payment.note && (
                      <>
                        <span className="mx-1.5 text-[#C8C8C0]" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-[#686862]">{payment.note}</span>
                      </>
                    )}
                  </div>
                  <span
                    className="shrink-0 font-mono font-medium tabular-nums"
                    style={{ color: accent }}
                  >
                    {fmt(payment.amount)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Payment Instructions */}
        {enabledMethods.length > 0 && totals.balanceDue > 0 && (
          <section className="print-avoid-break border-t border-[#E5E5E0] py-5">
            <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#686862]">
              Payment instructions
            </p>
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {enabledMethods.map((pm) => {
                const lines = formatPaymentMethodLines(pm);
                return (
                  <div key={pm.id} className="space-y-0.5 text-[12px] leading-relaxed">
                    <p className="font-semibold text-[#18181B]">
                      {pm.label}
                      {pm.institution && pm.institution !== pm.label ? (
                        <span className="font-normal text-[#686862]"> · {pm.institution}</span>
                      ) : null}
                    </p>
                    {lines.map((line, i) => (
                      <p
                        key={i}
                        className={`${
                          i === 1 ? 'font-mono text-[11px] text-[#18181B]' : 'font-mono text-[11px] text-[#52524C]'
                        } tabular-nums break-all`}
                      >
                        {line}
                      </p>
                    ))}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Notes & Terms Footer */}
        {(invoice.notes.trim() || invoice.terms.trim()) && (
          <footer className="print-avoid-break mt-2 border-t border-[#E5E5E0] pt-5">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {invoice.notes.trim() && (
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#686862]">
                    Notes
                  </p>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-[#3F3F3C] whitespace-pre-wrap break-words">
                    {invoice.notes.trim()}
                  </p>
                </div>
              )}
              {invoice.terms.trim() && (
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#686862]">
                    Terms
                  </p>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-[#686862] whitespace-pre-wrap break-words">
                    {invoice.terms.trim()}
                  </p>
                </div>
              )}
            </div>
          </footer>
        )}
      </div>
    </article>
  );
}
