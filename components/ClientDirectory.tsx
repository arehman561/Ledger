'use client';

import React, { useMemo, useState } from 'react';
import { FilePlus2, Pencil, Plus, Search, Trash2, Users, X } from 'lucide-react';
import { BusinessProfile, Client, CurrencyCode, Invoice } from '@/types/ledger';
import { formatMoney, getCurrencyOptionsFromProfile, roundMoney } from '@/utils/currency';
import { calculateInvoiceTotals } from '@/utils/invoice';
import { CurrencySelect } from './CurrencySelect';

interface ClientDirectoryProps {
  clients: Client[];
  invoices: Invoice[];
  businessProfile: BusinessProfile;
  onTogglePinnedCurrency: (code: CurrencyCode) => void;
  onSaveClient: (client: Omit<Client, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Client;
  onDeleteClientRequest: (client: Client) => void;
  onNewInvoiceForClient: (client: Client) => void;
}

interface ClientFormState {
  id?: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  address: string;
  cityCountry: string;
  country: string;
  taxId: string;
  defaultCurrency: CurrencyCode;
  notes: string;
}

function createEmptyForm(defaultCurrency: CurrencyCode): ClientFormState {
  return {
    name: '',
    company: '',
    email: '',
    phone: '',
    address: '',
    cityCountry: '',
    country: '',
    taxId: '',
    defaultCurrency,
    notes: '',
  };
}

export function ClientDirectory({
  clients,
  invoices,
  businessProfile,
  onTogglePinnedCurrency,
  onSaveClient,
  onDeleteClientRequest,
  onNewInvoiceForClient,
}: ClientDirectoryProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [editing, setEditing] = useState<ClientFormState | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const moneyOpts = getCurrencyOptionsFromProfile(businessProfile);

  const statsByClient = useMemo(() => {
    const map = new Map<
      string,
      { invoiceCount: number; outstandingByCurrency: Map<CurrencyCode, number> }
    >();
    for (const inv of invoices) {
      if (!inv.clientId) continue;
      const entry = map.get(inv.clientId) ?? {
        invoiceCount: 0,
        outstandingByCurrency: new Map<CurrencyCode, number>(),
      };
      entry.invoiceCount += 1;
      const totals = calculateInvoiceTotals(inv, businessProfile.pkrZeroDecimals);
      if (!inv.isDraft && totals.balanceDue > 0) {
        const prev = entry.outstandingByCurrency.get(inv.currency) ?? 0;
        entry.outstandingByCurrency.set(
          inv.currency,
          roundMoney(
            prev + totals.balanceDue,
            inv.currency,
            undefined,
            businessProfile.pkrZeroDecimals,
          ),
        );
      }
      map.set(inv.clientId, entry);
    }
    return map;
  }, [invoices, businessProfile.pkrZeroDecimals]);

  const filteredClients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.company.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.cityCountry.toLowerCase().includes(q) ||
        (c.country ?? '').toLowerCase().includes(q) ||
        (c.taxId ?? '').toLowerCase().includes(q),
    );
  }, [clients, searchQuery]);

  const handleOpenNew = () => {
    setFormError(null);
    setEditing(createEmptyForm(businessProfile.defaultCurrency));
  };

  const handleOpenEdit = (client: Client) => {
    setFormError(null);
    setEditing({
      id: client.id,
      name: client.name,
      company: client.company,
      email: client.email,
      phone: client.phone,
      address: client.address,
      cityCountry: client.cityCountry,
      country: client.country ?? '',
      taxId: client.taxId ?? '',
      defaultCurrency: client.defaultCurrency,
      notes: client.notes ?? '',
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (!editing.name.trim() && !editing.company.trim()) {
      setFormError('Enter a contact name or company name.');
      return;
    }
    onSaveClient({
      id: editing.id,
      name: editing.name.trim(),
      company: editing.company.trim(),
      email: editing.email.trim(),
      phone: editing.phone.trim(),
      address: editing.address.trim(),
      cityCountry: editing.cityCountry.trim(),
      country: editing.country.trim(),
      taxId: editing.taxId.trim(),
      defaultCurrency: editing.defaultCurrency,
      notes: editing.notes.trim(),
    });
    setEditing(null);
    setFormError(null);
  };

  const inputClass =
    'mt-1.5 w-full rounded-[6px] border border-[#E5E5E0] bg-white px-3 py-2 text-sm text-[#18181B] placeholder:text-[#A3A39B] focus:border-[#1F5E43] focus:outline-none focus:ring-2 focus:ring-[#1F5E43]/15 dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE] dark:placeholder:text-[#66665E]';
  const labelClass = 'text-xs font-medium text-[#18181B] dark:text-[#E5E5E0]';

  return (
    <main className="mx-auto max-w-[1200px] px-4 py-7 sm:px-6 sm:py-9">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#18181B] dark:text-[#F2F2EE]">
            Clients
          </h1>
          <p className="mt-1 text-xs text-[#686862] dark:text-[#A1A19A]">
            Save recurring clients worldwide with their default currency and tax details.
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenNew}
          className="inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-[6px] border border-[#E5E5E0] bg-white px-3.5 py-2 text-sm font-medium text-[#18181B] transition-colors hover:bg-[#F7F7F5] dark:border-[#2C2C28] dark:bg-[#181816] dark:text-[#F2F2EE] dark:hover:bg-[#232320]"
        >
          <Plus className="h-4 w-4" strokeWidth={1.6} />
          Add client
        </button>
      </div>

      {editing && (
        <section
          aria-label={editing.id ? 'Edit client' : 'New client'}
          className="mt-5 rounded-[8px] border border-[#E5E5E0] bg-white p-5 sm:p-6 dark:border-[#2C2C28] dark:bg-[#181816]"
        >
          <div className="flex items-center justify-between border-b border-[#EAEAE5] pb-3 dark:border-[#2C2C28]">
            <h2 className="text-sm font-semibold text-[#18181B] dark:text-[#F2F2EE]">
              {editing.id ? 'Edit client' : 'New client'}
            </h2>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-[6px] p-1 text-[#686862] hover:bg-[#F4F4F1] hover:text-[#18181B] dark:text-[#A1A19A] dark:hover:bg-[#252522]"
              aria-label="Close client form"
            >
              <X className="h-4 w-4" strokeWidth={1.6} />
            </button>
          </div>

          <form
            onSubmit={handleSubmit}
            className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            <div>
              <label htmlFor="cl-company" className={labelClass}>
                Company / organization
              </label>
              <input
                id="cl-company"
                type="text"
                value={editing.company}
                onChange={(e) => setEditing({ ...editing, company: e.target.value })}
                placeholder="Bramwell Audio"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="cl-name" className={labelClass}>
                Contact name
              </label>
              <input
                id="cl-name"
                type="text"
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                placeholder="David Bramwell"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="cl-currency" className={labelClass}>
                Default currency
              </label>
              <div className="mt-1.5">
                <CurrencySelect
                  id="cl-currency"
                  value={editing.defaultCurrency}
                  pinnedCurrencies={businessProfile.pinnedCurrencies}
                  onChange={(code) => setEditing({ ...editing, defaultCurrency: code })}
                  onTogglePin={onTogglePinnedCurrency}
                />
              </div>
            </div>

            <div>
              <label htmlFor="cl-email" className={labelClass}>
                Email
              </label>
              <input
                id="cl-email"
                type="email"
                value={editing.email}
                onChange={(e) => setEditing({ ...editing, email: e.target.value })}
                placeholder="accounts@company.com"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="cl-phone" className={labelClass}>
                Phone
              </label>
              <input
                id="cl-phone"
                type="tel"
                value={editing.phone}
                onChange={(e) => setEditing({ ...editing, phone: e.target.value })}
                placeholder="+1 416 555 0194"
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>

            <div>
              <label htmlFor="cl-tax-id" className={labelClass}>
                Tax / VAT ID <span className="font-normal text-[#686862]">(optional)</span>
              </label>
              <input
                id="cl-tax-id"
                type="text"
                value={editing.taxId}
                onChange={(e) => setEditing({ ...editing, taxId: e.target.value })}
                placeholder="e.g., GB 412 8890 14"
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>

            <div>
              <label htmlFor="cl-address" className={labelClass}>
                Address
              </label>
              <input
                id="cl-address"
                type="text"
                value={editing.address}
                onChange={(e) => setEditing({ ...editing, address: e.target.value })}
                placeholder="Street address or suite"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="cl-city" className={labelClass}>
                City / postal code
              </label>
              <input
                id="cl-city"
                type="text"
                value={editing.cityCountry}
                onChange={(e) => setEditing({ ...editing, cityCountry: e.target.value })}
                placeholder="Toronto, ON"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="cl-country" className={labelClass}>
                Country
              </label>
              <input
                id="cl-country"
                type="text"
                value={editing.country}
                onChange={(e) => setEditing({ ...editing, country: e.target.value })}
                placeholder="Canada"
                className={inputClass}
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label htmlFor="cl-notes" className={labelClass}>
                Internal note
              </label>
              <input
                id="cl-notes"
                type="text"
                value={editing.notes}
                onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
                placeholder="Billing contact preferences, PO requirements"
                className={inputClass}
              />
            </div>

            {formError && (
              <p
                role="alert"
                className="text-xs font-medium text-[#9F2A2A] sm:col-span-2 lg:col-span-3 dark:text-[#EE9494]"
              >
                {formError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2.5 border-t border-[#EAEAE5] pt-4 sm:col-span-2 lg:col-span-3 dark:border-[#2C2C28]">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-[6px] border border-[#E5E5E0] bg-white px-4 py-2 text-sm font-medium text-[#18181B] hover:bg-[#F7F7F5] dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-[6px] bg-[#1F5E43] px-4 py-2 text-sm font-medium text-white hover:bg-[#184B35]"
              >
                {editing.id ? 'Save client' : 'Add client'}
              </button>
            </div>
          </form>
        </section>
      )}

      {clients.length === 0 && !editing ? (
        <div className="mt-6 rounded-[8px] border border-[#E5E5E0] bg-white px-8 py-14 text-center dark:border-[#2C2C28] dark:bg-[#181816]">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-[6px] bg-[#F4F4F1] text-[#686862] dark:bg-[#242420] dark:text-[#A1A19A]">
            <Users className="h-5 w-5" strokeWidth={1.6} />
          </div>
          <h2 className="mt-4 text-base font-semibold text-[#18181B] dark:text-[#F2F2EE]">
            No clients saved
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-[#686862] dark:text-[#A1A19A]">
            Add a client here or save one directly from any invoice editor to reuse their details.
          </p>
          <button
            type="button"
            onClick={handleOpenNew}
            className="mt-5 inline-flex items-center gap-1.5 rounded-[6px] bg-[#1F5E43] px-4 py-2 text-sm font-medium text-white hover:bg-[#184B35]"
          >
            <Plus className="h-4 w-4" strokeWidth={1.6} />
            Add first client
          </button>
        </div>
      ) : clients.length > 0 ? (
        <>
          <div className="mt-5 flex justify-end">
            <div className="relative w-full sm:w-72">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8C8C84]"
                strokeWidth={1.6}
                aria-hidden="true"
              />
              <label htmlFor="client-search" className="sr-only">
                Search clients
              </label>
              <input
                id="client-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search clients..."
                className="w-full rounded-[6px] border border-[#E5E5E0] bg-white py-1.5 pl-8 pr-3 text-sm text-[#18181B] placeholder:text-[#A3A39B] focus:border-[#1F5E43] focus:outline-none dark:border-[#2C2C28] dark:bg-[#181816] dark:text-[#F2F2EE]"
              />
            </div>
          </div>

          <div className="mt-3 overflow-hidden rounded-[8px] border border-[#E5E5E0] bg-white dark:border-[#2C2C28] dark:bg-[#181816]">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#E5E5E0] bg-[#FAFAF8] text-[11px] font-medium uppercase tracking-[0.06em] text-[#686862] dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#A1A19A]">
                    <th className="py-2.5 pl-4 pr-3 font-medium sm:pl-5">Client</th>
                    <th className="hidden py-2.5 px-3 font-medium md:table-cell">Contact</th>
                    <th className="hidden py-2.5 px-3 font-medium lg:table-cell">Currency</th>
                    <th className="py-2.5 px-3 text-right font-medium">Invoices</th>
                    <th className="py-2.5 px-3 text-right font-medium">Outstanding</th>
                    <th className="w-28 py-2.5 pr-4 text-right font-medium sm:pr-5">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAEAE5] dark:divide-[#252522]">
                  {filteredClients.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-10 text-center text-sm text-[#686862] dark:text-[#A1A19A]"
                      >
                        No clients match &ldquo;{searchQuery}&rdquo;.
                      </td>
                    </tr>
                  ) : (
                    filteredClients.map((client) => {
                      const stats = statsByClient.get(client.id);
                      const outstandingList = stats
                        ? Array.from(stats.outstandingByCurrency.entries())
                        : [];

                      return (
                        <tr
                          key={client.id}
                          className="transition-colors hover:bg-[#FAFAF8] dark:hover:bg-[#20201D]"
                        >
                          <td className="py-3.5 pl-4 pr-3 sm:pl-5">
                            <div className="text-sm font-medium text-[#18181B] dark:text-[#F2F2EE]">
                              {client.company || client.name}
                            </div>
                            <div className="text-xs text-[#686862] dark:text-[#A1A19A]">
                              {[
                                client.company && client.name ? client.name : null,
                                client.country || client.cityCountry || null,
                              ]
                                .filter(Boolean)
                                .join(' · ') || '—'}
                            </div>
                          </td>
                          <td className="hidden py-3.5 px-3 font-mono text-xs text-[#686862] tabular-nums md:table-cell dark:text-[#A1A19A]">
                            <div>{client.email || '—'}</div>
                            {client.taxId && (
                              <div className="mt-0.5 text-[11px] text-[#8C8C84]">
                                {client.taxId}
                              </div>
                            )}
                          </td>
                          <td className="hidden py-3.5 px-3 font-mono text-xs text-[#18181B] lg:table-cell dark:text-[#E5E5E0]">
                            {client.defaultCurrency}
                          </td>
                          <td className="py-3.5 px-3 text-right font-mono text-xs text-[#686862] tabular-nums dark:text-[#A1A19A]">
                            {stats?.invoiceCount ?? 0}
                          </td>
                          <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums">
                            {outstandingList.length === 0 ? (
                              <span className="text-[#8C8C84]">—</span>
                            ) : (
                              <div className="space-y-0.5">
                                {outstandingList.map(([cur, amt]) => (
                                  <div
                                    key={cur}
                                    className="font-medium text-[#18181B] dark:text-[#F2F2EE]"
                                  >
                                    {formatMoney(amt, cur, moneyOpts)}
                                  </div>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 pr-4 text-right sm:pr-5">
                            <div className="inline-flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => onNewInvoiceForClient(client)}
                                title={`New invoice for ${client.company || client.name}`}
                                aria-label={`New invoice for ${client.company || client.name}`}
                                className="rounded-[5px] p-1.5 text-[#686862] transition-colors hover:bg-[#EEF6F2] hover:text-[#1F5E43] dark:text-[#A1A19A] dark:hover:bg-[#192D24] dark:hover:text-[#78C5A2]"
                              >
                                <FilePlus2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenEdit(client)}
                                title="Edit client"
                                aria-label={`Edit ${client.company || client.name}`}
                                className="rounded-[5px] p-1.5 text-[#686862] transition-colors hover:bg-[#F4F4F1] hover:text-[#18181B] dark:text-[#A1A19A] dark:hover:bg-[#252522]"
                              >
                                <Pencil className="h-3.5 w-3.5" strokeWidth={1.6} />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteClientRequest(client)}
                                title="Delete client"
                                aria-label={`Delete ${client.company || client.name}`}
                                className="rounded-[5px] p-1.5 text-[#686862] transition-colors hover:bg-[#FBF2F2] hover:text-[#9F2A2A] dark:text-[#A1A19A] dark:hover:bg-[#2A1818] dark:hover:text-[#EE9494]"
                              >
                                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : null}
    </main>
  );
}
