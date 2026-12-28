import {
  CurrencyCode,
  DateFormatOption,
  Invoice,
  InvoiceStatus,
  InvoiceTotals,
  LineItem,
  PaymentMethod,
  PaymentMethodCategory,
  PaymentMethodType,
} from '@/types/ledger';
import { roundMoney } from './currency';

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(baseISO: string, days: number): string {
  const parsed = parseISODate(baseISO) ?? new Date();
  const next = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate() + days);
  const y = next.getFullYear();
  const m = String(next.getMonth() + 1).padStart(2, '0');
  const d = String(next.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseISODate(iso: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

/**
 * Formats YYYY-MM-DD stored date strings according to user's global DateFormatOption.
 * Never shifts dates across timezones.
 */
export function formatDateDisplay(iso: string, format: DateFormatOption = 'YYYY-MM-DD'): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || '—';
  const [y, m, d] = iso.split('-');
  switch (format) {
    case 'DD/MM/YYYY':
      return `${d}/${m}/${y}`;
    case 'MM/DD/YYYY':
      return `${m}/${d}/${y}`;
    case 'YYYY-MM-DD':
    default:
      return `${y}-${m}-${d}`;
  }
}

export function getDaysDifference(fromISO: string, toISO: string): number {
  const a = parseISODate(fromISO);
  const b = parseISODate(toISO);
  if (!a || !b) return 0;
  const diffMs = b.getTime() - a.getTime();
  return Math.round(diffMs / 86_400_000);
}

export function isSameMonth(iso: string, refISO: string): boolean {
  if (!iso || !refISO) return false;
  return iso.slice(0, 7) === refISO.slice(0, 7);
}

export function formatDueHint(status: InvoiceStatus, daysPastDue: number, daysUntilDue: number): string | null {
  if (status === 'paid' || status === 'draft') return null;
  if (daysPastDue > 0) {
    return daysPastDue === 1 ? '1 day overdue' : `${daysPastDue} days overdue`;
  }
  if (daysUntilDue === 0) return 'Due today';
  if (daysUntilDue === 1) return 'Due tomorrow';
  if (daysUntilDue > 0 && daysUntilDue <= 30) return `Due in ${daysUntilDue} days`;
  return null;
}

export function generateNextInvoiceNumber(prefix: string, existingInvoices: Invoice[]): string {
  const normalizedPrefix = prefix.trim() || `INV-${new Date().getFullYear()}-`;
  let maxSeq = 0;
  let padWidth = 3;

  for (const inv of existingInvoices) {
    if (inv.invoiceNumber.startsWith(normalizedPrefix)) {
      const suffix = inv.invoiceNumber.slice(normalizedPrefix.length);
      if (/^\d+$/.test(suffix)) {
        const num = parseInt(suffix, 10);
        if (num > maxSeq) {
          maxSeq = num;
          padWidth = Math.max(3, suffix.length);
        }
      }
    }
  }

  return `${normalizedPrefix}${String(maxSeq + 1).padStart(padWidth, '0')}`;
}

export function calculateLineTotal(item: Pick<LineItem, 'quantity' | 'unitPrice'>): number {
  const qty = Number.isFinite(item.quantity) && item.quantity >= 0 ? item.quantity : 0;
  const price = Number.isFinite(item.unitPrice) && item.unitPrice >= 0 ? item.unitPrice : 0;
  return qty * price;
}

export function calculateInvoiceTotals(
  invoice: Pick<
    Invoice,
    'items' | 'discount' | 'tax' | 'payments' | 'isDraft' | 'dueDate' | 'currency' | 'hideDecimals'
  >,
  pkrZeroDecimals = true,
  todayISO: string = getTodayISO(),
): InvoiceTotals {
  const hideDec = invoice.hideDecimals;
  const rawSubtotal = invoice.items.reduce((sum, item) => sum + calculateLineTotal(item), 0);
  const subtotal = roundMoney(rawSubtotal, invoice.currency, hideDec, pkrZeroDecimals);

  let discountAmount = 0;
  if (invoice.discount.enabled && Number.isFinite(invoice.discount.value) && invoice.discount.value > 0) {
    if (invoice.discount.type === 'percent') {
      const clampedPct = Math.min(100, Math.max(0, invoice.discount.value));
      discountAmount = roundMoney((subtotal * clampedPct) / 100, invoice.currency, hideDec, pkrZeroDecimals);
    } else {
      discountAmount = roundMoney(Math.min(subtotal, invoice.discount.value), invoice.currency, hideDec, pkrZeroDecimals);
    }
  }

  const taxableAmount = Math.max(0, roundMoney(subtotal - discountAmount, invoice.currency, hideDec, pkrZeroDecimals));

  let taxAmount = 0;
  if (invoice.tax.enabled && Number.isFinite(invoice.tax.value) && invoice.tax.value > 0) {
    if (invoice.tax.type === 'percent') {
      const pct = Math.max(0, invoice.tax.value);
      taxAmount = roundMoney((taxableAmount * pct) / 100, invoice.currency, hideDec, pkrZeroDecimals);
    } else {
      taxAmount = roundMoney(invoice.tax.value, invoice.currency, hideDec, pkrZeroDecimals);
    }
  }

  const total = roundMoney(taxableAmount + taxAmount, invoice.currency, hideDec, pkrZeroDecimals);

  const rawPaid = invoice.payments.reduce((sum, p) => sum + (Number.isFinite(p.amount) ? Math.max(0, p.amount) : 0), 0);
  const paidAmount = roundMoney(rawPaid, invoice.currency, hideDec, pkrZeroDecimals);
  const rawBalance = total - paidAmount;
  const balanceDue = rawBalance <= 0.005 ? 0 : roundMoney(rawBalance, invoice.currency, hideDec, pkrZeroDecimals);

  const signedDiff = invoice.dueDate ? getDaysDifference(todayISO, invoice.dueDate) : 0;
  const daysPastDue = signedDiff < 0 ? Math.abs(signedDiff) : 0;
  const daysUntilDue = signedDiff > 0 ? signedDiff : 0;
  const paidRatio = total > 0 ? Math.min(1, Math.max(0, paidAmount / total)) : 0;

  let status: InvoiceStatus;
  if (total > 0 && balanceDue <= 0) {
    status = 'paid';
  } else if (invoice.isDraft && paidAmount <= 0) {
    status = 'draft';
  } else if (balanceDue > 0 && daysPastDue > 0) {
    status = 'overdue';
  } else if (paidAmount > 0 && balanceDue > 0) {
    status = 'partial';
  } else {
    status = 'sent';
  }

  return {
    subtotal,
    discountAmount,
    taxableAmount,
    taxAmount,
    total,
    paidAmount,
    balanceDue,
    status,
    daysPastDue,
    daysUntilDue,
    paidRatio,
  };
}

export const STATUS_META: Record<
  InvoiceStatus,
  {
    label: string;
    dotClass: string;
    textClass: string;
    borderClass: string;
    bgClass: string;
  }
> = {
  draft: {
    label: 'Draft',
    dotClass: 'bg-[#8C8C84] dark:bg-[#7A7A72]',
    textClass: 'text-[#5A5A54] dark:text-[#A8A8A0]',
    borderClass: 'border-[#E0E0DA] dark:border-[#343430]',
    bgClass: 'bg-[#F4F4F1] dark:bg-[#232320]',
  },
  sent: {
    label: 'Sent',
    dotClass: 'bg-[#1E3A5F] dark:bg-[#6E9BC9]',
    textClass: 'text-[#1E3A5F] dark:text-[#9FC0E3]',
    borderClass: 'border-[#CBD7E6] dark:border-[#2C3B4E]',
    bgClass: 'bg-[#F2F6FA] dark:bg-[#1A2430]',
  },
  partial: {
    label: 'Partial',
    dotClass: 'bg-[#B07A17] dark:bg-[#DFA63F]',
    textClass: 'text-[#825608] dark:text-[#E5B863]',
    borderClass: 'border-[#E9D5B0] dark:border-[#493A1E]',
    bgClass: 'bg-[#FBF7EE] dark:bg-[#292216]',
  },
  paid: {
    label: 'Paid',
    dotClass: 'bg-[#1F5E43] dark:bg-[#49A57C]',
    textClass: 'text-[#1F5E43] dark:text-[#78C5A2]',
    borderClass: 'border-[#C1DCD0] dark:border-[#234334]',
    bgClass: 'bg-[#EEF6F2] dark:bg-[#15261F]',
  },
  overdue: {
    label: 'Overdue',
    dotClass: 'bg-[#9F2A2A] dark:bg-[#DF6A6A]',
    textClass: 'text-[#9F2A2A] dark:text-[#EE9494]',
    borderClass: 'border-[#E8C5C5] dark:border-[#4C2626]',
    bgClass: 'bg-[#FBF2F2] dark:bg-[#2A1818]',
  },
};

export function createEmptyLineItem(): LineItem {
  return {
    id: createId('item'),
    description: '',
    quantity: 1,
    unitPrice: 0,
  };
}

export function reorderItems<T>(list: T[], fromIndex: number, toIndex: number): T[] {
  if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || fromIndex >= list.length || toIndex >= list.length) {
    return list;
  }
  const next = [...list];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export interface CurrencySummary {
  currency: CurrencyCode;
  outstanding: number;
  collectedThisMonth: number;
  overdueAmount: number;
  openCount: number;
  overdueCount: number;
  invoiceCount: number;
}

export function computeSummariesByCurrency(
  invoices: Invoice[],
  pkrZeroDecimals: boolean,
  todayISO: string = getTodayISO(),
): CurrencySummary[] {
  const map = new Map<CurrencyCode, CurrencySummary>();

  const ensure = (currency: CurrencyCode): CurrencySummary => {
    const existing = map.get(currency);
    if (existing) return existing;
    const fresh: CurrencySummary = {
      currency,
      outstanding: 0,
      collectedThisMonth: 0,
      overdueAmount: 0,
      openCount: 0,
      overdueCount: 0,
      invoiceCount: 0,
    };
    map.set(currency, fresh);
    return fresh;
  };

  for (const inv of invoices) {
    const totals = calculateInvoiceTotals(inv, pkrZeroDecimals, todayISO);
    const bucket = ensure(inv.currency);
    bucket.invoiceCount += 1;

    if (!inv.isDraft && totals.balanceDue > 0) {
      bucket.outstanding = roundMoney(bucket.outstanding + totals.balanceDue, inv.currency, undefined, pkrZeroDecimals);
      bucket.openCount += 1;
    }

    if (totals.status === 'overdue' && totals.balanceDue > 0) {
      bucket.overdueAmount = roundMoney(bucket.overdueAmount + totals.balanceDue, inv.currency, undefined, pkrZeroDecimals);
      bucket.overdueCount += 1;
    }

    for (const payment of inv.payments) {
      if (isSameMonth(payment.date, todayISO)) {
        bucket.collectedThisMonth = roundMoney(
          bucket.collectedThisMonth + payment.amount,
          inv.currency,
          undefined,
          pkrZeroDecimals,
        );
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => b.invoiceCount - a.invoiceCount);
}

export interface PaymentMethodPreset {
  type: PaymentMethodType;
  category: PaymentMethodCategory;
  label: string;
  institutionPlaceholder: string;
  accountTitlePlaceholder: string;
  accountNumberLabel: string;
  accountNumberPlaceholder: string;
  showBankFields?: boolean;
  routingPlaceholder?: string;
}

export const PAYMENT_CATEGORY_LABELS: Record<PaymentMethodCategory, string> = {
  bank: 'Bank Transfer',
  global_digital: 'Global Digital',
  regional: 'Regional / Local',
  custom: 'Custom',
};

export const PAYMENT_METHOD_PRESETS: PaymentMethodPreset[] = [
  // Bank Transfer
  {
    type: 'bank_transfer',
    category: 'bank',
    label: 'Bank Transfer',
    institutionPlaceholder: 'e.g., Barclays, Chase, Deutsche Bank, Meezan Bank',
    accountTitlePlaceholder: 'Account holder or studio name',
    accountNumberLabel: 'Account # / IBAN',
    accountNumberPlaceholder: 'GB00 BARC 0000 0000 0000 00 or Account #',
    showBankFields: true,
    routingPlaceholder: 'Additional wire instruction (optional)',
  },
  // Global Digital
  {
    type: 'wise',
    category: 'global_digital',
    label: 'Wise',
    institutionPlaceholder: 'Wise Multi-Currency Account',
    accountTitlePlaceholder: 'Account holder name',
    accountNumberLabel: 'IBAN / Account # / Email',
    accountNumberPlaceholder: 'Account details or Wise tag',
    showBankFields: true,
  },
  {
    type: 'paypal',
    category: 'global_digital',
    label: 'PayPal',
    institutionPlaceholder: 'PayPal',
    accountTitlePlaceholder: 'Recipient name',
    accountNumberLabel: 'PayPal email / PayPal.me link',
    accountNumberPlaceholder: 'billing@studio.com or paypal.me/handle',
  },
  {
    type: 'stripe_link',
    category: 'global_digital',
    label: 'Stripe Payment Link',
    institutionPlaceholder: 'Stripe',
    accountTitlePlaceholder: 'Merchant / studio name',
    accountNumberLabel: 'Payment link URL',
    accountNumberPlaceholder: 'https://buy.stripe.com/...',
  },
  {
    type: 'payoneer',
    category: 'global_digital',
    label: 'Payoneer',
    institutionPlaceholder: 'Payoneer Receiving Account',
    accountTitlePlaceholder: 'Beneficiary name',
    accountNumberLabel: 'Account # / Email',
    accountNumberPlaceholder: 'Payoneer receiving account or email',
    showBankFields: true,
  },
  {
    type: 'revolut',
    category: 'global_digital',
    label: 'Revolut',
    institutionPlaceholder: 'Revolut Business / Personal',
    accountTitlePlaceholder: 'Account holder name',
    accountNumberLabel: 'Revtag / IBAN / Account #',
    accountNumberPlaceholder: '@handle or IBAN',
    showBankFields: true,
  },
  {
    type: 'zelle',
    category: 'global_digital',
    label: 'Zelle',
    institutionPlaceholder: 'Zelle',
    accountTitlePlaceholder: 'Enrolled recipient name',
    accountNumberLabel: 'Email or US mobile #',
    accountNumberPlaceholder: 'billing@studio.com or (555) 010-1234',
  },
  {
    type: 'venmo',
    category: 'global_digital',
    label: 'Venmo',
    institutionPlaceholder: 'Venmo',
    accountTitlePlaceholder: 'Account holder name',
    accountNumberLabel: 'Venmo handle',
    accountNumberPlaceholder: '@studio-handle',
  },
  // Regional / Local
  {
    type: 'sepa',
    category: 'regional',
    label: 'SEPA',
    institutionPlaceholder: 'European bank name',
    accountTitlePlaceholder: 'Account holder name',
    accountNumberLabel: 'IBAN',
    accountNumberPlaceholder: 'DE00 0000 0000 0000 0000 00',
    showBankFields: true,
  },
  {
    type: 'interac',
    category: 'regional',
    label: 'Interac e-Transfer',
    institutionPlaceholder: 'Interac (Canada)',
    accountTitlePlaceholder: 'Recipient name',
    accountNumberLabel: 'Registered email',
    accountNumberPlaceholder: 'payments@studio.ca',
  },
  {
    type: 'upi',
    category: 'regional',
    label: 'UPI',
    institutionPlaceholder: 'UPI (India)',
    accountTitlePlaceholder: 'Account holder name',
    accountNumberLabel: 'UPI ID (VPA)',
    accountNumberPlaceholder: 'studio@okicici',
  },
  {
    type: 'jazzcash',
    category: 'regional',
    label: 'JazzCash',
    institutionPlaceholder: 'JazzCash',
    accountTitlePlaceholder: 'Account holder name',
    accountNumberLabel: 'Mobile Account #',
    accountNumberPlaceholder: '0300-0000000',
  },
  {
    type: 'easypaisa',
    category: 'regional',
    label: 'EasyPaisa',
    institutionPlaceholder: 'EasyPaisa',
    accountTitlePlaceholder: 'Account holder name',
    accountNumberLabel: 'Mobile Account #',
    accountNumberPlaceholder: '0345-0000000',
  },
  {
    type: 'sadapay',
    category: 'regional',
    label: 'SadaPay',
    institutionPlaceholder: 'SadaPay',
    accountTitlePlaceholder: 'Account holder name',
    accountNumberLabel: 'IBAN / Mobile #',
    accountNumberPlaceholder: '03XX-XXXXXXX or PK00 SADA ...',
  },
  {
    type: 'nayapay',
    category: 'regional',
    label: 'NayaPay',
    institutionPlaceholder: 'NayaPay',
    accountTitlePlaceholder: 'Account holder name',
    accountNumberLabel: 'NayaPay ID / IBAN',
    accountNumberPlaceholder: 'name@nayapay or 03XX-XXXXXXX',
  },
  // Custom
  {
    type: 'custom',
    category: 'custom',
    label: 'Custom Method',
    institutionPlaceholder: 'Provider / network name',
    accountTitlePlaceholder: 'Account / recipient name',
    accountNumberLabel: 'Account details / address',
    accountNumberPlaceholder: 'Handle, payment link, wallet address, or ID',
    routingPlaceholder: 'Memo, reference, or extra note (optional)',
  },
];

export function createPaymentMethodFromPreset(type: PaymentMethodType): PaymentMethod {
  const preset = PAYMENT_METHOD_PRESETS.find((p) => p.type === type) ?? PAYMENT_METHOD_PRESETS[0];
  return {
    id: createId('pm'),
    type: preset.type,
    label: preset.label,
    institution: preset.category === 'bank' ? '' : preset.label,
    accountTitle: '',
    accountNumber: '',
    swiftBic: '',
    routingNumber: '',
    sortCode: '',
    branchAddress: '',
    routingInfo: '',
    enabledByDefault: true,
  };
}

export function formatPaymentMethodLines(pm: PaymentMethod): string[] {
  const lines: string[] = [];
  if (pm.accountTitle?.trim()) lines.push(`Account holder: ${pm.accountTitle.trim()}`);
  if (pm.accountNumber?.trim()) lines.push(pm.accountNumber.trim());
  if (pm.swiftBic?.trim()) lines.push(`SWIFT / BIC: ${pm.swiftBic.trim()}`);
  if (pm.routingNumber?.trim()) lines.push(`Routing #: ${pm.routingNumber.trim()}`);
  if (pm.sortCode?.trim()) lines.push(`Sort code: ${pm.sortCode.trim()}`);
  if (pm.branchAddress?.trim()) lines.push(`Branch: ${pm.branchAddress.trim()}`);
  if (pm.routingInfo?.trim()) lines.push(pm.routingInfo.trim());
  return lines;
}
