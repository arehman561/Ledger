export type CurrencyCode =
  | 'USD'
  | 'EUR'
  | 'GBP'
  | 'CAD'
  | 'AUD'
  | 'NZD'
  | 'CHF'
  | 'JPY'
  | 'SGD'
  | 'HKD'
  | 'AED'
  | 'SAR'
  | 'INR'
  | 'PKR'
  | 'BRL'
  | 'MXN'
  | 'SEK'
  | 'NOK'
  | 'DKK'
  | 'ZAR'
  | 'TRY'
  | 'PLN';

export type DateFormatOption = 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';

export type PaperSize = 'A4' | 'LETTER';

export type InvoiceTemplate = 'classic' | 'minimal' | 'structured';

export type WorkspaceTheme = 'light' | 'dark';

export type PaymentMethodCategory = 'bank' | 'global_digital' | 'regional' | 'custom';

export type PaymentMethodType =
  | 'bank_transfer'
  | 'wise'
  | 'paypal'
  | 'stripe_link'
  | 'payoneer'
  | 'revolut'
  | 'zelle'
  | 'venmo'
  | 'upi'
  | 'interac'
  | 'sepa'
  | 'jazzcash'
  | 'easypaisa'
  | 'sadapay'
  | 'nayapay'
  | 'custom';

export interface PaymentMethod {
  id: string;
  type: PaymentMethodType;
  label: string;
  accountTitle: string;
  accountNumber: string; // IBAN, account #, email, handle, phone, or link URL
  institution: string; // Bank name or provider name
  routingInfo?: string; // Legacy combined routing/note field (preserved from v1)
  swiftBic?: string;
  routingNumber?: string; // US ACH / Wire routing number
  sortCode?: string; // UK sort code
  branchAddress?: string;
  enabledByDefault: boolean;
}

export type PkrSymbolStyle = 'Rs.' | 'PKR';

export interface BusinessProfile {
  name: string;
  email: string;
  phone: string;
  address: string;
  cityCountry: string;
  country?: string;
  taxIdLabel: string; // e.g., VAT ID, EIN, GSTIN, ABN, UTR, Tax ID, or custom
  taxId?: string;
  logoDataUrl?: string; // Resized base64 data URL
  defaultCurrency: CurrencyCode;
  pinnedCurrencies: CurrencyCode[];
  dateFormat: DateFormatOption;
  paperSize: PaperSize;
  defaultTemplate: InvoiceTemplate;
  accentColor: string; // Muted print-safe hex
  defaultNotes: string;
  defaultTerms: string;
  invoicePrefix: string; // e.g., "INV-2026-"
  defaultDueDays: number;
  pkrZeroDecimals: boolean;
  pkrSymbolStyle: PkrSymbolStyle;
}

export interface Client {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  address: string;
  cityCountry: string;
  country?: string;
  taxId?: string;
  defaultCurrency: CurrencyCode;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

export type AdjustmentType = 'flat' | 'percent';

export interface Adjustment {
  enabled: boolean;
  type: AdjustmentType;
  value: number;
  label: string;
}

export interface PaymentRecord {
  id: string;
  amount: number;
  date: string; // Always stored as YYYY-MM-DD
  method: string;
  note: string;
  createdAt: string;
}

export type InvoiceStatus = 'draft' | 'sent' | 'partial' | 'paid' | 'overdue';

export interface Invoice {
  id: string;
  invoiceNumber: string;
  poNumber?: string; // Corporate PO / Reference number
  isDraft: boolean;
  issueDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  currency: CurrencyCode;
  hideDecimals?: boolean; // Optional per-invoice rounding toggle
  template?: InvoiceTemplate; // Optional per-invoice template override
  accentColor?: string; // Optional per-invoice accent ink override
  clientId?: string;
  clientSnapshot: {
    name: string;
    company: string;
    email: string;
    phone: string;
    address: string;
    cityCountry: string;
    country?: string;
    taxId?: string;
  };
  title: string; // Optional concise project/reference line
  items: LineItem[];
  discount: Adjustment;
  tax: Adjustment;
  taxExemptNote?: string; // e.g., "Reverse charge — VAT payable by recipient"
  notes: string;
  terms: string;
  enabledPaymentMethodIds: string[];
  payments: PaymentRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface InvoiceTotals {
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  total: number;
  paidAmount: number;
  balanceDue: number;
  status: InvoiceStatus;
  daysPastDue: number;
  daysUntilDue: number;
  paidRatio: number; // 0..1 for progress mini-bar
}

export interface LedgerStoreData {
  schemaVersion: number;
  theme: WorkspaceTheme;
  businessProfile: BusinessProfile;
  paymentMethods: PaymentMethod[];
  clients: Client[];
  invoices: Invoice[];
  summaryCurrency: CurrencyCode | null;
  updatedAt: string;
}

export interface StorageResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
  code?: 'QUOTA_EXCEEDED' | 'PARSE_ERROR' | 'UNAVAILABLE' | 'VALIDATION_ERROR';
}

export interface BackupPayload {
  app: 'ledger';
  schemaVersion: number;
  exportedAt: string;
  data: LedgerStoreData;
}

export interface AccentSwatch {
  id: string;
  name: string;
  hex: string;
}

export const ACCENT_SWATCHES: AccentSwatch[] = [
  { id: 'obsidian', name: 'Obsidian', hex: '#18181B' },
  { id: 'forest', name: 'Forest', hex: '#1F5E43' },
  { id: 'cobalt', name: 'Cobalt', hex: '#1E3A5F' },
  { id: 'oxblood', name: 'Oxblood', hex: '#6B2737' },
  { id: 'umber', name: 'Umber', hex: '#78512A' },
];

export const TAX_ID_LABELS = ['Tax ID', 'VAT ID', 'EIN', 'GSTIN', 'ABN', 'UTR', 'NTN', 'BN'];

export const INVOICE_TAX_LABELS = ['Tax', 'VAT', 'GST', 'Sales Tax', 'HST', 'TVA', 'MwSt'];
