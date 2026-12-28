import { BusinessProfile, Invoice, PaymentMethod } from '@/types/ledger';
import { formatMoney, getCurrencyOptionsFromProfile } from './currency';
import {
  calculateInvoiceTotals,
  formatDateDisplay,
  formatPaymentMethodLines,
} from './invoice';

export function buildChatSummary(
  invoice: Invoice,
  business: BusinessProfile,
  paymentMethods: PaymentMethod[],
): string {
  const moneyOpts = getCurrencyOptionsFromProfile(business, invoice.hideDecimals);
  const totals = calculateInvoiceTotals(invoice, business.pkrZeroDecimals);
  const fmt = (val: number) => formatMoney(val, invoice.currency, moneyOpts);

  const clientName = invoice.clientSnapshot.company || invoice.clientSnapshot.name || 'Client';
  const sender = business.name || 'Studio';

  const lines: string[] = [
    `Invoice ${invoice.invoiceNumber} from ${sender}`,
    `Client: ${clientName}`,
  ];

  if (invoice.poNumber?.trim()) {
    lines.push(`PO / Ref: ${invoice.poNumber.trim()}`);
  }
  if (invoice.title.trim()) {
    lines.push(`For: ${invoice.title.trim()}`);
  }

  lines.push('');
  lines.push(`Total: ${fmt(totals.total)}`);

  if (totals.paidAmount > 0) {
    lines.push(`Paid: ${fmt(totals.paidAmount)}`);
  }

  lines.push(`Balance due: ${fmt(totals.balanceDue)}`);

  if (totals.balanceDue > 0 && invoice.dueDate) {
    lines.push(`Due date: ${formatDateDisplay(invoice.dueDate, business.dateFormat)}`);
  }

  if (totals.status === 'paid') {
    lines.push('Status: Paid in full. Thank you.');
  } else {
    const selectedMethods = paymentMethods.filter((pm) =>
      invoice.enabledPaymentMethodIds.includes(pm.id),
    );
    if (selectedMethods.length > 0) {
      lines.push('');
      lines.push('Payment details:');
      for (const pm of selectedMethods) {
        const header =
          pm.institution && pm.institution !== pm.label
            ? `${pm.label} (${pm.institution})`
            : pm.label;
        const details = formatPaymentMethodLines(pm);
        lines.push(`- ${[header, ...details].join(' | ')}`);
      }
    }
    lines.push('');
    lines.push('Please let us know once the transfer has been initiated.');
  }

  return lines.join('\n');
}

export function buildEmailSummary(
  invoice: Invoice,
  business: BusinessProfile,
  paymentMethods: PaymentMethod[],
): { subject: string; body: string } {
  const moneyOpts = getCurrencyOptionsFromProfile(business, invoice.hideDecimals);
  const totals = calculateInvoiceTotals(invoice, business.pkrZeroDecimals);
  const fmt = (val: number) => formatMoney(val, invoice.currency, moneyOpts);

  const greetingName = invoice.clientSnapshot.name.trim() || invoice.clientSnapshot.company.trim() || 'there';
  const sender = business.name.trim() || 'Our Studio';
  const projectSuffix = invoice.title.trim() ? ` — ${invoice.title.trim()}` : '';
  const subject = `Invoice ${invoice.invoiceNumber} from ${sender}${projectSuffix}`;

  const lines: string[] = [
    `Hello ${greetingName},`,
    '',
    totals.status === 'paid'
      ? `Thank you for your payment. Please find the receipt details for invoice ${invoice.invoiceNumber} below.`
      : `Please find the summary for invoice ${invoice.invoiceNumber} attached.`,
    '',
    `Invoice number: ${invoice.invoiceNumber}`,
  ];

  if (invoice.poNumber?.trim()) {
    lines.push(`PO / Reference: ${invoice.poNumber.trim()}`);
  }
  if (invoice.title.trim()) {
    lines.push(`Project: ${invoice.title.trim()}`);
  }

  lines.push(`Issue date: ${formatDateDisplay(invoice.issueDate, business.dateFormat)}`);
  lines.push(`Due date: ${formatDateDisplay(invoice.dueDate, business.dateFormat)}`);
  lines.push(`Total amount: ${fmt(totals.total)}`);

  if (totals.paidAmount > 0) {
    lines.push(`Amount paid: ${fmt(totals.paidAmount)}`);
  }
  lines.push(`Balance due: ${fmt(totals.balanceDue)}`);

  if (invoice.taxExemptNote?.trim()) {
    lines.push(`Tax note: ${invoice.taxExemptNote.trim()}`);
  }

  if (totals.status !== 'paid') {
    const selectedMethods = paymentMethods.filter((pm) =>
      invoice.enabledPaymentMethodIds.includes(pm.id),
    );
    if (selectedMethods.length > 0) {
      lines.push('');
      lines.push('Payment instructions:');
      for (const pm of selectedMethods) {
        const header =
          pm.institution && pm.institution !== pm.label
            ? `${pm.label} (${pm.institution})`
            : pm.label;
        lines.push(`${header}`);
        for (const detailLine of formatPaymentMethodLines(pm)) {
          lines.push(`  ${detailLine}`);
        }
      }
    }
    lines.push('');
    lines.push(
      `Kindly reference ${invoice.invoiceNumber} with your payment. Feel free to reply if you need any updated billing details.`,
    );
  }

  lines.push('');
  lines.push('Best regards,');
  lines.push(sender);
  if (business.email.trim()) {
    lines.push(business.email.trim());
  }

  return { subject, body: lines.join('\n') };
}
