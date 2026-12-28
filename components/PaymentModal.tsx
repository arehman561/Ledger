'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, X } from 'lucide-react';
import { BusinessProfile, Invoice, PaymentMethod, PaymentRecord } from '@/types/ledger';
import { formatMoney, getCurrencyOptionsFromProfile, parseSafeNumber, roundMoney } from '@/utils/currency';
import { calculateInvoiceTotals, getTodayISO } from '@/utils/invoice';

interface PaymentModalProps {
  open: boolean;
  invoice: Invoice | null;
  businessProfile: BusinessProfile;
  paymentMethods: PaymentMethod[];
  editingPayment?: PaymentRecord | null;
  onSave: (invoiceId: string, payment: Omit<PaymentRecord, 'id' | 'createdAt'>, existingId?: string) => void;
  onClose: () => void;
}

const DEFAULT_METHODS = [
  'Bank Transfer',
  'Wise',
  'PayPal',
  'Stripe',
  'SEPA',
  'Payoneer',
  'Revolut',
  'Interac e-Transfer',
  'UPI',
  'Zelle',
  'Cash',
];

interface PaymentFormProps {
  invoice: Invoice;
  businessProfile: BusinessProfile;
  paymentMethods: PaymentMethod[];
  editingPayment: PaymentRecord | null;
  onSave: (invoiceId: string, payment: Omit<PaymentRecord, 'id' | 'createdAt'>, existingId?: string) => void;
  onClose: () => void;
}

function PaymentFormInner({
  invoice,
  businessProfile,
  paymentMethods,
  editingPayment,
  onSave,
  onClose,
}: PaymentFormProps) {
  const moneyOpts = getCurrencyOptionsFromProfile(businessProfile, invoice.hideDecimals);

  const methodSuggestions = useMemo(() => {
    const configured = paymentMethods.map((pm) => pm.label).filter(Boolean);
    return Array.from(new Set([...configured, ...DEFAULT_METHODS]));
  }, [paymentMethods]);

  const remainingForThisPayment = useMemo(() => {
    const totals = calculateInvoiceTotals(invoice, businessProfile.pkrZeroDecimals);
    const editOffset = editingPayment ? editingPayment.amount : 0;
    return roundMoney(
      totals.balanceDue + editOffset,
      invoice.currency,
      invoice.hideDecimals,
      businessProfile.pkrZeroDecimals,
    );
  }, [invoice, editingPayment, businessProfile.pkrZeroDecimals]);

  const [amountRaw, setAmountRaw] = useState(() => {
    if (editingPayment) return String(editingPayment.amount);
    const totals = calculateInvoiceTotals(invoice, businessProfile.pkrZeroDecimals);
    return totals.balanceDue > 0 ? String(totals.balanceDue) : '';
  });
  const [date, setDate] = useState(() => editingPayment?.date ?? getTodayISO());
  const [method, setMethod] = useState(() => {
    if (editingPayment) return editingPayment.method;
    const firstEnabled = paymentMethods.find((pm) =>
      invoice.enabledPaymentMethodIds.includes(pm.id),
    );
    return firstEnabled?.label || paymentMethods[0]?.label || 'Bank Transfer';
  });
  const [note, setNote] = useState(() => editingPayment?.note ?? '');
  const [error, setError] = useState<string | null>(null);

  const parsedAmount = parseSafeNumber(amountRaw);
  const exceedsBalance =
    remainingForThisPayment > 0 && parsedAmount > remainingForThisPayment + 0.005;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const cleanTrimmed = amountRaw.replace(/,/g, '').trim();
    if (!cleanTrimmed || Number.isNaN(Number(cleanTrimmed))) {
      setError('Enter a valid payment amount.');
      return;
    }

    const numericAmount = Number(cleanTrimmed);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Payment amount must be greater than zero.');
      return;
    }

    if (!date) {
      setError('Select a payment date.');
      return;
    }

    const rounded = roundMoney(
      numericAmount,
      invoice.currency,
      invoice.hideDecimals,
      businessProfile.pkrZeroDecimals,
    );
    onSave(
      invoice.id,
      {
        amount: rounded,
        date,
        method: method.trim() || 'Bank Transfer',
        note: note.trim(),
      },
      editingPayment?.id,
    );
    onClose();
  };

  return (
    <>
      <div className="flex items-start justify-between gap-4 border-b border-[#E5E5E0] pb-4 dark:border-[#2C2C28]">
        <div>
          <h2
            id="payment-modal-title"
            className="text-base font-semibold tracking-tight text-[#18181B] dark:text-[#F2F2EE]"
          >
            {editingPayment ? 'Edit payment' : 'Record payment'}
          </h2>
          <p className="mt-1 font-mono text-xs text-[#686862] tabular-nums dark:text-[#A1A19A]">
            {invoice.invoiceNumber} · Remaining{' '}
            {formatMoney(remainingForThisPayment, invoice.currency, moneyOpts)}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-[6px] p-1 text-[#686862] transition-colors hover:bg-[#F4F4F1] hover:text-[#18181B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F5E43]/40 dark:text-[#A1A19A] dark:hover:bg-[#252522] dark:hover:text-[#F2F2EE]"
          aria-label="Close payment modal"
        >
          <X className="h-4 w-4" strokeWidth={1.6} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor="payment-amount"
              className="text-xs font-medium text-[#18181B] dark:text-[#E8E8E2]"
            >
              Amount ({invoice.currency})
            </label>
            {remainingForThisPayment > 0 && (
              <div className="flex items-center gap-2.5 text-xs">
                <button
                  type="button"
                  onClick={() =>
                    setAmountRaw(
                      String(
                        roundMoney(
                          remainingForThisPayment / 2,
                          invoice.currency,
                          invoice.hideDecimals,
                          businessProfile.pkrZeroDecimals,
                        ),
                      ),
                    )
                  }
                  className="text-[#686862] underline-offset-2 hover:text-[#18181B] hover:underline dark:text-[#A1A19A] dark:hover:text-[#F2F2EE]"
                >
                  50%
                </button>
                <button
                  type="button"
                  onClick={() => setAmountRaw(String(remainingForThisPayment))}
                  className="text-[#1F5E43] underline-offset-2 hover:underline dark:text-[#78C5A2]"
                >
                  Full balance
                </button>
              </div>
            )}
          </div>
          <input
            id="payment-amount"
            type="text"
            inputMode="decimal"
            value={amountRaw}
            onChange={(e) => {
              setAmountRaw(e.target.value);
              if (error) setError(null);
            }}
            placeholder={invoice.currency === 'JPY' || invoice.currency === 'PKR' ? '45000' : '500.00'}
            autoFocus
            className="mt-1.5 w-full rounded-[6px] border border-[#E5E5E0] bg-white px-3 py-2 font-mono text-sm text-[#18181B] tabular-nums transition-colors placeholder:text-[#A3A39B] focus:border-[#1F5E43] focus:outline-none focus:ring-2 focus:ring-[#1F5E43]/15 dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE]"
          />
          {exceedsBalance && (
            <p className="mt-1.5 flex items-start gap-1.5 text-xs text-[#825608] dark:text-[#E5B863]">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
              <span>
                This exceeds the remaining balance of{' '}
                <span className="font-mono tabular-nums">
                  {formatMoney(remainingForThisPayment, invoice.currency, moneyOpts)}
                </span>
                . You can still record it as an overpayment.
              </span>
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="payment-date"
              className="text-xs font-medium text-[#18181B] dark:text-[#E8E8E2]"
            >
              Payment date
            </label>
            <input
              id="payment-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1.5 w-full rounded-[6px] border border-[#E5E5E0] bg-white px-3 py-2 font-mono text-sm text-[#18181B] tabular-nums transition-colors focus:border-[#1F5E43] focus:outline-none focus:ring-2 focus:ring-[#1F5E43]/15 dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE]"
            />
          </div>
          <div>
            <label
              htmlFor="payment-method"
              className="text-xs font-medium text-[#18181B] dark:text-[#E8E8E2]"
            >
              Method
            </label>
            <input
              id="payment-method"
              list="payment-method-options"
              type="text"
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              placeholder="Bank Transfer"
              className="mt-1.5 w-full rounded-[6px] border border-[#E5E5E0] bg-white px-3 py-2 text-sm text-[#18181B] transition-colors placeholder:text-[#A3A39B] focus:border-[#1F5E43] focus:outline-none focus:ring-2 focus:ring-[#1F5E43]/15 dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE]"
            />
            <datalist id="payment-method-options">
              {methodSuggestions.map((label) => (
                <option key={label} value={label} />
              ))}
            </datalist>
          </div>
        </div>

        <div>
          <label
            htmlFor="payment-note"
            className="text-xs font-medium text-[#18181B] dark:text-[#E8E8E2]"
          >
            Note <span className="font-normal text-[#686862] dark:text-[#A1A19A]">(optional)</span>
          </label>
          <input
            id="payment-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g., 50% deposit, Final delivery, Wire ref #4821"
            className="mt-1.5 w-full rounded-[6px] border border-[#E5E5E0] bg-white px-3 py-2 text-sm text-[#18181B] transition-colors placeholder:text-[#A3A39B] focus:border-[#1F5E43] focus:outline-none focus:ring-2 focus:ring-[#1F5E43]/15 dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE]"
          />
        </div>

        {error && (
          <p role="alert" className="text-xs font-medium text-[#9F2A2A] dark:text-[#EE9494]">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-2.5 border-t border-[#E5E5E0] pt-4 dark:border-[#2C2C28]">
          <button
            type="button"
            onClick={onClose}
            className="whitespace-nowrap rounded-[6px] border border-[#E5E5E0] bg-white px-4 py-2 text-sm font-medium text-[#18181B] transition-colors hover:bg-[#F7F7F5] dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE] dark:hover:bg-[#272724]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="whitespace-nowrap rounded-[6px] bg-[#1F5E43] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#184B35] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F5E43]/40"
          >
            {editingPayment ? 'Save changes' : 'Record payment'}
          </button>
        </div>
      </form>
    </>
  );
}

export function PaymentModal({
  open,
  invoice,
  businessProfile,
  paymentMethods,
  editingPayment = null,
  onSave,
  onClose,
}: PaymentModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && invoice && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="payment-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="absolute inset-0 bg-[#18181B]/40 dark:bg-black/60"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-md rounded-[8px] border border-[#E5E5E0] bg-white p-6 dark:border-[#2C2C28] dark:bg-[#181816]"
          >
            <PaymentFormInner
              key={`${invoice.id}-${editingPayment?.id ?? 'new'}`}
              invoice={invoice}
              businessProfile={businessProfile}
              paymentMethods={paymentMethods}
              editingPayment={editingPayment}
              onSave={onSave}
              onClose={onClose}
            />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
