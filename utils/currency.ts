import { BusinessProfile, CurrencyCode, PkrSymbolStyle } from '@/types/ledger';

export interface CurrencyMeta {
  code: CurrencyCode;
  name: string;
  symbol: string;
  locale: string;
  defaultDecimals: number;
}

export const CURRENCIES: CurrencyMeta[] = [
  { code: 'USD', name: 'US Dollar', symbol: '$', locale: 'en-US', defaultDecimals: 2 },
  { code: 'EUR', name: 'Euro', symbol: '€', locale: 'en-IE', defaultDecimals: 2 },
  { code: 'GBP', name: 'British Pound', symbol: '£', locale: 'en-GB', defaultDecimals: 2 },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'CA$', locale: 'en-CA', defaultDecimals: 2 },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$', locale: 'en-AU', defaultDecimals: 2 },
  { code: 'NZD', name: 'New Zealand Dollar', symbol: 'NZ$', locale: 'en-NZ', defaultDecimals: 2 },
  { code: 'CHF', name: 'Swiss Franc', symbol: 'CHF', locale: 'de-CH', defaultDecimals: 2 },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥', locale: 'ja-JP', defaultDecimals: 0 },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$', locale: 'en-SG', defaultDecimals: 2 },
  { code: 'HKD', name: 'Hong Kong Dollar', symbol: 'HK$', locale: 'en-HK', defaultDecimals: 2 },
  { code: 'AED', name: 'UAE Dirham', symbol: 'AED', locale: 'en-AE', defaultDecimals: 2 },
  { code: 'SAR', name: 'Saudi Riyal', symbol: 'SAR', locale: 'en-SA', defaultDecimals: 2 },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹', locale: 'en-IN', defaultDecimals: 2 },
  { code: 'PKR', name: 'Pakistani Rupee', symbol: 'Rs.', locale: 'en-PK', defaultDecimals: 0 },
  { code: 'BRL', name: 'Brazilian Real', symbol: 'R$', locale: 'pt-BR', defaultDecimals: 2 },
  { code: 'MXN', name: 'Mexican Peso', symbol: 'MX$', locale: 'es-MX', defaultDecimals: 2 },
  { code: 'SEK', name: 'Swedish Krona', symbol: 'kr', locale: 'sv-SE', defaultDecimals: 2 },
  { code: 'NOK', name: 'Norwegian Krone', symbol: 'kr', locale: 'nb-NO', defaultDecimals: 2 },
  { code: 'DKK', name: 'Danish Krone', symbol: 'kr', locale: 'da-DK', defaultDecimals: 2 },
  { code: 'ZAR', name: 'South African Rand', symbol: 'R', locale: 'en-ZA', defaultDecimals: 2 },
  { code: 'TRY', name: 'Turkish Lira', symbol: '₺', locale: 'tr-TR', defaultDecimals: 2 },
  { code: 'PLN', name: 'Polish Zloty', symbol: 'zł', locale: 'pl-PL', defaultDecimals: 2 },
];

export const DEFAULT_PINNED_CURRENCIES: CurrencyCode[] = ['USD', 'EUR', 'GBP', 'CAD', 'AUD'];

export const CURRENCY_CODES: CurrencyCode[] = CURRENCIES.map((c) => c.code);

export const CURRENCY_MAP: Record<CurrencyCode, CurrencyMeta> = CURRENCIES.reduce(
  (acc, item) => {
    acc[item.code] = item;
    return acc;
  },
  {} as Record<CurrencyCode, CurrencyMeta>,
);

export interface FormatMoneyOptions {
  hideDecimals?: boolean;
  pkrZeroDecimals?: boolean;
  pkrSymbolStyle?: PkrSymbolStyle;
  compact?: boolean;
}

export function getDefaultDecimals(currency: CurrencyCode, pkrZeroDecimals = true): number {
  const meta = CURRENCY_MAP[currency];
  if (!meta) return 2;
  if (currency === 'PKR') return pkrZeroDecimals ? 0 : 2;
  return meta.defaultDecimals;
}

export function shouldHideDecimals(
  currency: CurrencyCode,
  invoiceHideDecimals?: boolean,
  pkrZeroDecimals = true,
): boolean {
  if (typeof invoiceHideDecimals === 'boolean') {
    return invoiceHideDecimals || getDefaultDecimals(currency, pkrZeroDecimals) === 0;
  }
  return getDefaultDecimals(currency, pkrZeroDecimals) === 0;
}

export function getCurrencyOptionsFromProfile(
  profile?: Pick<BusinessProfile, 'pkrZeroDecimals' | 'pkrSymbolStyle'>,
  hideDecimals?: boolean,
): FormatMoneyOptions {
  return {
    hideDecimals,
    pkrZeroDecimals: profile?.pkrZeroDecimals ?? true,
    pkrSymbolStyle: profile?.pkrSymbolStyle ?? 'Rs.',
  };
}

export function roundMoney(
  value: number,
  currency: CurrencyCode = 'USD',
  hideDecimals?: boolean,
  pkrZeroDecimals = true,
): number {
  if (!Number.isFinite(value)) return 0;
  const zero = shouldHideDecimals(currency, hideDecimals, pkrZeroDecimals);
  const decimals = zero ? 0 : 2;
  const factor = Math.pow(10, decimals);
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/**
 * Formats monetary amounts cleanly via Intl.NumberFormat with explicit currency decimal rules.
 */
export function formatMoney(
  amount: number,
  currency: CurrencyCode,
  options: FormatMoneyOptions = {},
): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const isNegative = safeAmount < 0;
  const absAmount = Math.abs(safeAmount);
  const pkrZero = options.pkrZeroDecimals ?? true;
  const zeroDecimals = shouldHideDecimals(currency, options.hideDecimals, pkrZero);
  const decimals = zeroDecimals ? 0 : 2;

  // Handle PKR custom style preference cleanly when requested
  if (currency === 'PKR' && options.pkrSymbolStyle === 'Rs.') {
    const formatted = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
      notation: options.compact && absAmount >= 1_000_000 ? 'compact' : 'standard',
    }).format(absAmount);
    return `${isNegative ? '-' : ''}Rs. ${formatted}`;
  }

  const meta = CURRENCY_MAP[currency] ?? CURRENCY_MAP.USD;

  try {
    const formatted = new Intl.NumberFormat(meta.locale, {
      style: 'currency',
      currency,
      currencyDisplay: 'narrowSymbol',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
      notation: options.compact && absAmount >= 1_000_000 ? 'compact' : 'standard',
    }).format(absAmount);
    return isNegative ? `-${formatted}` : formatted;
  } catch {
    const formatted = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(absAmount);
    return `${isNegative ? '-' : ''}${currency} ${formatted}`;
  }
}

export function getCurrencyLabel(code: CurrencyCode): string {
  const meta = CURRENCY_MAP[code];
  return meta ? `${meta.code} · ${meta.name}` : code;
}

export function parseSafeNumber(raw: string): number {
  const cleaned = raw.replace(/,/g, '').trim();
  if (cleaned === '') return 0;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}
