import {
  BackupPayload,
  BusinessProfile,
  Client,
  CurrencyCode,
  DateFormatOption,
  Invoice,
  InvoiceTemplate,
  LedgerStoreData,
  PaperSize,
  PaymentMethod,
  PaymentMethodType,
  PaymentRecord,
  StorageResult,
  WorkspaceTheme,
} from '@/types/ledger';
import { CURRENCY_CODES, DEFAULT_PINNED_CURRENCIES } from './currency';

// Keep key identical to v1 so existing user localStorage data migrates seamlessly in place.
export const STORAGE_KEY = 'ledger_studio_data_v1';
export const CURRENT_SCHEMA_VERSION = 2;

const VALID_DATE_FORMATS: DateFormatOption[] = ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'];
const VALID_PAPER_SIZES: PaperSize[] = ['A4', 'LETTER'];
const VALID_TEMPLATES: InvoiceTemplate[] = ['classic', 'minimal', 'structured'];
const VALID_THEMES: WorkspaceTheme[] = ['light', 'dark'];
const VALID_PM_TYPES: PaymentMethodType[] = [
  'bank_transfer',
  'wise',
  'paypal',
  'stripe_link',
  'payoneer',
  'revolut',
  'zelle',
  'venmo',
  'upi',
  'interac',
  'sepa',
  'jazzcash',
  'easypaisa',
  'sadapay',
  'nayapay',
  'custom',
];

export function createDefaultBusinessProfile(): BusinessProfile {
  return {
    name: '',
    email: '',
    phone: '',
    address: '',
    cityCountry: '',
    country: '',
    taxIdLabel: 'Tax ID',
    taxId: '',
    logoDataUrl: '',
    defaultCurrency: 'USD',
    pinnedCurrencies: DEFAULT_PINNED_CURRENCIES,
    dateFormat: 'YYYY-MM-DD',
    paperSize: 'A4',
    defaultTemplate: 'classic',
    accentColor: '#1F5E43',
    defaultNotes: 'Thank you for your business.',
    defaultTerms: 'Please include the invoice number as your payment reference.',
    invoicePrefix: `INV-${new Date().getFullYear()}-`,
    defaultDueDays: 14,
    pkrZeroDecimals: true,
    pkrSymbolStyle: 'Rs.',
  };
}

export function createDefaultStoreData(): LedgerStoreData {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    theme: 'light',
    businessProfile: createDefaultBusinessProfile(),
    paymentMethods: [],
    clients: [],
    invoices: [],
    summaryCurrency: null,
    updatedAt: new Date().toISOString(),
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isCurrency(value: unknown): value is CurrencyCode {
  return isString(value) && CURRENCY_CODES.includes(value as CurrencyCode);
}

function isHexColor(value: unknown): value is string {
  return isString(value) && /^#[0-9a-fA-F]{6}$/.test(value.trim());
}

function sanitizeBusinessProfile(raw: unknown): BusinessProfile | null {
  if (!isObject(raw)) return null;
  const fallback = createDefaultBusinessProfile();

  const pinnedRaw = Array.isArray(raw.pinnedCurrencies)
    ? raw.pinnedCurrencies.filter(isCurrency)
    : [];
  const pinnedCurrencies =
    pinnedRaw.length > 0 ? Array.from(new Set(pinnedRaw)) : fallback.pinnedCurrencies;

  return {
    name: isString(raw.name) ? raw.name : fallback.name,
    email: isString(raw.email) ? raw.email : fallback.email,
    phone: isString(raw.phone) ? raw.phone : fallback.phone,
    address: isString(raw.address) ? raw.address : fallback.address,
    cityCountry: isString(raw.cityCountry) ? raw.cityCountry : fallback.cityCountry,
    country: isString(raw.country) ? raw.country : '',
    taxIdLabel: isString(raw.taxIdLabel) && raw.taxIdLabel.trim() ? raw.taxIdLabel : 'Tax ID',
    taxId: isString(raw.taxId) ? raw.taxId : '',
    logoDataUrl:
      isString(raw.logoDataUrl) && raw.logoDataUrl.startsWith('data:image/')
        ? raw.logoDataUrl
        : '',
    defaultCurrency: isCurrency(raw.defaultCurrency) ? raw.defaultCurrency : fallback.defaultCurrency,
    pinnedCurrencies,
    dateFormat:
      isString(raw.dateFormat) && VALID_DATE_FORMATS.includes(raw.dateFormat as DateFormatOption)
        ? (raw.dateFormat as DateFormatOption)
        : fallback.dateFormat,
    paperSize:
      isString(raw.paperSize) && VALID_PAPER_SIZES.includes(raw.paperSize as PaperSize)
        ? (raw.paperSize as PaperSize)
        : fallback.paperSize,
    defaultTemplate:
      isString(raw.defaultTemplate) &&
      VALID_TEMPLATES.includes(raw.defaultTemplate as InvoiceTemplate)
        ? (raw.defaultTemplate as InvoiceTemplate)
        : fallback.defaultTemplate,
    accentColor: isHexColor(raw.accentColor) ? raw.accentColor.trim() : fallback.accentColor,
    defaultNotes: isString(raw.defaultNotes) ? raw.defaultNotes : fallback.defaultNotes,
    defaultTerms: isString(raw.defaultTerms) ? raw.defaultTerms : fallback.defaultTerms,
    invoicePrefix: isString(raw.invoicePrefix) ? raw.invoicePrefix : fallback.invoicePrefix,
    defaultDueDays:
      isFiniteNumber(raw.defaultDueDays) && raw.defaultDueDays >= 0
        ? Math.round(raw.defaultDueDays)
        : fallback.defaultDueDays,
    pkrZeroDecimals: typeof raw.pkrZeroDecimals === 'boolean' ? raw.pkrZeroDecimals : true,
    pkrSymbolStyle:
      raw.pkrSymbolStyle === 'PKR' || raw.pkrSymbolStyle === 'Rs.' ? raw.pkrSymbolStyle : 'Rs.',
  };
}

function sanitizePaymentMethod(raw: unknown): PaymentMethod | null {
  if (!isObject(raw) || !isString(raw.id) || !isString(raw.label)) return null;
  const type: PaymentMethodType =
    isString(raw.type) && VALID_PM_TYPES.includes(raw.type as PaymentMethodType)
      ? (raw.type as PaymentMethodType)
      : 'custom';
  return {
    id: raw.id,
    type,
    label: raw.label,
    accountTitle: isString(raw.accountTitle) ? raw.accountTitle : '',
    accountNumber: isString(raw.accountNumber) ? raw.accountNumber : '',
    institution: isString(raw.institution) ? raw.institution : '',
    routingInfo: isString(raw.routingInfo) ? raw.routingInfo : '',
    swiftBic: isString(raw.swiftBic) ? raw.swiftBic : '',
    routingNumber: isString(raw.routingNumber) ? raw.routingNumber : '',
    sortCode: isString(raw.sortCode) ? raw.sortCode : '',
    branchAddress: isString(raw.branchAddress) ? raw.branchAddress : '',
    enabledByDefault: typeof raw.enabledByDefault === 'boolean' ? raw.enabledByDefault : true,
  };
}

function sanitizeClient(raw: unknown): Client | null {
  if (!isObject(raw) || !isString(raw.id)) return null;
  return {
    id: raw.id,
    name: isString(raw.name) ? raw.name : '',
    company: isString(raw.company) ? raw.company : '',
    email: isString(raw.email) ? raw.email : '',
    phone: isString(raw.phone) ? raw.phone : '',
    address: isString(raw.address) ? raw.address : '',
    cityCountry: isString(raw.cityCountry) ? raw.cityCountry : '',
    country: isString(raw.country) ? raw.country : '',
    taxId: isString(raw.taxId) ? raw.taxId : '',
    defaultCurrency: isCurrency(raw.defaultCurrency) ? raw.defaultCurrency : 'USD',
    notes: isString(raw.notes) ? raw.notes : '',
    createdAt: isString(raw.createdAt) ? raw.createdAt : new Date().toISOString(),
    updatedAt: isString(raw.updatedAt) ? raw.updatedAt : new Date().toISOString(),
  };
}

function sanitizePaymentRecord(raw: unknown): PaymentRecord | null {
  if (!isObject(raw) || !isString(raw.id) || !isFiniteNumber(raw.amount) || raw.amount <= 0) {
    return null;
  }
  return {
    id: raw.id,
    amount: raw.amount,
    date: isString(raw.date) ? raw.date : new Date().toISOString().slice(0, 10),
    method: isString(raw.method) ? raw.method : 'Bank Transfer',
    note: isString(raw.note) ? raw.note : '',
    createdAt: isString(raw.createdAt) ? raw.createdAt : new Date().toISOString(),
  };
}

function sanitizeInvoice(raw: unknown): Invoice | null {
  if (!isObject(raw) || !isString(raw.id) || !isString(raw.invoiceNumber)) return null;
  if (!Array.isArray(raw.items)) return null;

  const items = raw.items.filter(isObject).map((item) => ({
    id: isString(item.id) ? item.id : `item_${Math.random().toString(36).slice(2, 8)}`,
    description: isString(item.description) ? item.description : '',
    quantity: isFiniteNumber(item.quantity) && item.quantity >= 0 ? item.quantity : 0,
    unitPrice: isFiniteNumber(item.unitPrice) && item.unitPrice >= 0 ? item.unitPrice : 0,
  }));

  const snapshot = isObject(raw.clientSnapshot) ? raw.clientSnapshot : {};
  const discountRaw = isObject(raw.discount) ? raw.discount : {};
  const taxRaw = isObject(raw.tax) ? raw.tax : {};

  const payments = Array.isArray(raw.payments)
    ? raw.payments.map(sanitizePaymentRecord).filter((p): p is PaymentRecord => p !== null)
    : [];

  return {
    id: raw.id,
    invoiceNumber: raw.invoiceNumber,
    poNumber: isString(raw.poNumber) ? raw.poNumber : '',
    isDraft: typeof raw.isDraft === 'boolean' ? raw.isDraft : true,
    issueDate: isString(raw.issueDate) ? raw.issueDate : new Date().toISOString().slice(0, 10),
    dueDate: isString(raw.dueDate) ? raw.dueDate : new Date().toISOString().slice(0, 10),
    currency: isCurrency(raw.currency) ? raw.currency : 'USD',
    hideDecimals: typeof raw.hideDecimals === 'boolean' ? raw.hideDecimals : undefined,
    template:
      isString(raw.template) && VALID_TEMPLATES.includes(raw.template as InvoiceTemplate)
        ? (raw.template as InvoiceTemplate)
        : undefined,
    accentColor: isHexColor(raw.accentColor) ? raw.accentColor.trim() : undefined,
    clientId: isString(raw.clientId) ? raw.clientId : undefined,
    clientSnapshot: {
      name: isString(snapshot.name) ? snapshot.name : '',
      company: isString(snapshot.company) ? snapshot.company : '',
      email: isString(snapshot.email) ? snapshot.email : '',
      phone: isString(snapshot.phone) ? snapshot.phone : '',
      address: isString(snapshot.address) ? snapshot.address : '',
      cityCountry: isString(snapshot.cityCountry) ? snapshot.cityCountry : '',
      country: isString(snapshot.country) ? snapshot.country : '',
      taxId: isString(snapshot.taxId) ? snapshot.taxId : '',
    },
    title: isString(raw.title) ? raw.title : '',
    items,
    discount: {
      enabled: Boolean(discountRaw.enabled),
      type: discountRaw.type === 'percent' ? 'percent' : 'flat',
      value: isFiniteNumber(discountRaw.value) && discountRaw.value >= 0 ? discountRaw.value : 0,
      label: isString(discountRaw.label) ? discountRaw.label : 'Discount',
    },
    tax: {
      enabled: Boolean(taxRaw.enabled),
      type: taxRaw.type === 'flat' ? 'flat' : 'percent',
      value: isFiniteNumber(taxRaw.value) && taxRaw.value >= 0 ? taxRaw.value : 0,
      label: isString(taxRaw.label) ? taxRaw.label : 'Tax',
    },
    taxExemptNote: isString(raw.taxExemptNote) ? raw.taxExemptNote : '',
    notes: isString(raw.notes) ? raw.notes : '',
    terms: isString(raw.terms) ? raw.terms : '',
    enabledPaymentMethodIds: Array.isArray(raw.enabledPaymentMethodIds)
      ? raw.enabledPaymentMethodIds.filter(isString)
      : [],
    payments,
    createdAt: isString(raw.createdAt) ? raw.createdAt : new Date().toISOString(),
    updatedAt: isString(raw.updatedAt) ? raw.updatedAt : new Date().toISOString(),
  };
}

/**
 * Validates and safely migrates v1 or v2 JSON backups / localStorage payloads to v2.
 */
export function validateAndMigrateStore(raw: unknown): StorageResult<LedgerStoreData> {
  if (!isObject(raw)) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: 'Backup file format is invalid. Expected a JSON object.',
    };
  }

  const candidate = isObject(raw.data) && raw.app === 'ledger' ? raw.data : raw;

  const schemaVersion = isFiniteNumber(candidate.schemaVersion) ? candidate.schemaVersion : 1;
  if (schemaVersion > CURRENT_SCHEMA_VERSION) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: `This backup was created with a newer schema version (${schemaVersion}).`,
    };
  }

  const businessProfile = sanitizeBusinessProfile(candidate.businessProfile);
  if (!businessProfile) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: 'Missing or invalid businessProfile section.',
    };
  }

  if (!Array.isArray(candidate.invoices)) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: 'Missing or invalid invoices list.',
    };
  }

  if (!Array.isArray(candidate.clients)) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: 'Missing or invalid clients list.',
    };
  }

  const paymentMethods = Array.isArray(candidate.paymentMethods)
    ? candidate.paymentMethods
        .map(sanitizePaymentMethod)
        .filter((pm): pm is PaymentMethod => pm !== null)
    : [];

  const clients = candidate.clients
    .map(sanitizeClient)
    .filter((c): c is Client => c !== null);

  const invoices = candidate.invoices
    .map(sanitizeInvoice)
    .filter((inv): inv is Invoice => inv !== null);

  if (candidate.invoices.length > 0 && invoices.length === 0) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: 'No valid invoice records could be read from this file.',
    };
  }

  const theme: WorkspaceTheme =
    isString(candidate.theme) && VALID_THEMES.includes(candidate.theme as WorkspaceTheme)
      ? (candidate.theme as WorkspaceTheme)
      : 'light';

  return {
    ok: true,
    data: {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      theme,
      businessProfile,
      paymentMethods,
      clients,
      invoices,
      summaryCurrency: isCurrency(candidate.summaryCurrency) ? candidate.summaryCurrency : null,
      updatedAt: isString(candidate.updatedAt) ? candidate.updatedAt : new Date().toISOString(),
    },
  };
}

export function loadFromStorage(): StorageResult<LedgerStoreData> {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ok: true, data: createDefaultStoreData() };
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { ok: true, data: createDefaultStoreData() };
    }
    const parsed: unknown = JSON.parse(raw);
    const validated = validateAndMigrateStore(parsed);
    if (!validated.ok) {
      return {
        ok: false,
        code: 'PARSE_ERROR',
        error: validated.error ?? 'Stored data could not be validated.',
        data: createDefaultStoreData(),
      };
    }
    // Persist migrated v2 schema silently if loaded from v1
    if (
      isObject(parsed) &&
      (!isFiniteNumber(parsed.schemaVersion) || parsed.schemaVersion < CURRENT_SCHEMA_VERSION) &&
      validated.data
    ) {
      saveToStorage(validated.data);
    }
    return validated;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to read local browser storage.';
    return {
      ok: false,
      code: 'PARSE_ERROR',
      error: message,
      data: createDefaultStoreData(),
    };
  }
}

export function saveToStorage(data: LedgerStoreData): StorageResult<void> {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ok: false, code: 'UNAVAILABLE', error: 'Browser storage is unavailable.' };
  }

  try {
    const serialized = JSON.stringify({
      ...data,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      updatedAt: new Date().toISOString(),
    });
    window.localStorage.setItem(STORAGE_KEY, serialized);
    return { ok: true };
  } catch (err) {
    const isQuota =
      err instanceof DOMException &&
      (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED');
    return {
      ok: false,
      code: isQuota ? 'QUOTA_EXCEEDED' : 'UNAVAILABLE',
      error: isQuota
        ? 'Browser storage is full. Export a backup and consider removing or shrinking your logo image.'
        : 'Unable to save changes to browser storage.',
    };
  }
}

export function clearStorage(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage removal errors in restricted environments
  }
}

export function estimateStorageBytes(): number {
  if (typeof window === 'undefined' || !window.localStorage) return 0;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY) ?? '';
    return new Blob([raw]).size;
  } catch {
    return 0;
  }
}

export function exportBackupJSON(data: LedgerStoreData): void {
  const payload: BackupPayload = {
    app: 'ledger',
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data: {
      ...data,
      schemaVersion: CURRENT_SCHEMA_VERSION,
    },
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const stamp = new Date().toISOString().slice(0, 10);
  const link = document.createElement('a');
  link.href = url;
  link.download = `ledger-backup-${stamp}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseBackupFileText(text: string): StorageResult<LedgerStoreData> {
  try {
    const parsed: unknown = JSON.parse(text);
    return validateAndMigrateStore(parsed);
  } catch {
    return {
      ok: false,
      code: 'PARSE_ERROR',
      error: 'The selected file is not valid JSON. Please choose an unmodified Ledger backup file.',
    };
  }
}

export function resizeLogoFile(file: File, maxDimension = 320): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a PNG, JPEG, WebP, or SVG image.'));
      return;
    }

    if (file.size > 4 * 1024 * 1024) {
      reject(new Error('Logo file must be under 4 MB.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (file.type === 'image/svg+xml') {
        if (dataUrl.length > 80_000) {
          reject(new Error('SVG logo is too large. Please upload a compact SVG or PNG.'));
          return;
        }
        resolve(dataUrl);
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('Could not decode the uploaded image.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable for image resizing.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/png', 0.9);
        resolve(compressed);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}
