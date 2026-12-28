'use client';

import { useCallback, useSyncExternalStore } from 'react';
import {
  BusinessProfile,
  Client,
  CurrencyCode,
  Invoice,
  LedgerStoreData,
  PaymentMethod,
  PaymentRecord,
  WorkspaceTheme,
} from '@/types/ledger';
import {
  addDaysISO,
  createEmptyLineItem,
  createId,
  generateNextInvoiceNumber,
  getTodayISO,
} from '@/utils/invoice';
import { buildSampleData } from '@/utils/sample-data';
import {
  clearStorage,
  createDefaultStoreData,
  estimateStorageBytes,
  exportBackupJSON,
  loadFromStorage,
  parseBackupFileText,
  saveToStorage,
} from '@/utils/storage';

interface LedgerSnapshot {
  data: LedgerStoreData;
  storageError: string | null;
  storageBytes: number;
  hydrated: boolean;
}

const SERVER_SNAPSHOT: LedgerSnapshot = {
  data: createDefaultStoreData(),
  storageError: null,
  storageBytes: 0,
  hydrated: false,
};

let clientSnapshot: LedgerSnapshot | null = null;
const listeners = new Set<() => void>();

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function ensureClientSnapshot(): LedgerSnapshot {
  if (clientSnapshot) return clientSnapshot;
  const loaded = loadFromStorage();
  clientSnapshot = {
    data: loaded.data ?? createDefaultStoreData(),
    storageError: !loaded.ok && loaded.error ? `Local data notice: ${loaded.error}` : null,
    storageBytes: estimateStorageBytes(),
    hydrated: true,
  };
  return clientSnapshot;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getServerSnapshot(): LedgerSnapshot {
  return SERVER_SNAPSHOT;
}

function getClientSnapshot(): LedgerSnapshot {
  return ensureClientSnapshot();
}

function setClientData(next: LedgerStoreData) {
  const stamped: LedgerStoreData = {
    ...next,
    updatedAt: new Date().toISOString(),
  };
  const res = saveToStorage(stamped);
  clientSnapshot = {
    data: stamped,
    storageError: !res.ok && res.error ? res.error : null,
    storageBytes: estimateStorageBytes(),
    hydrated: true,
  };
  emitChange();
}

function updateClientData(updater: (prev: LedgerStoreData) => LedgerStoreData) {
  const current = ensureClientSnapshot();
  setClientData(updater(current.data));
}

export function useLedgerStore() {
  const snapshot = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
  const { data, hydrated, storageError, storageBytes } = snapshot;

  const setTheme = useCallback((theme: WorkspaceTheme) => {
    updateClientData((prev) => ({ ...prev, theme }));
  }, []);

  const toggleTheme = useCallback(() => {
    updateClientData((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  }, []);

  const updateBusinessProfile = useCallback((patch: Partial<BusinessProfile>) => {
    updateClientData((prev) => ({
      ...prev,
      businessProfile: { ...prev.businessProfile, ...patch },
    }));
  }, []);

  const togglePinnedCurrency = useCallback((code: CurrencyCode) => {
    updateClientData((prev) => {
      const currentPinned = prev.businessProfile.pinnedCurrencies;
      const exists = currentPinned.includes(code);
      const nextPinned = exists
        ? currentPinned.filter((c) => c !== code)
        : [...currentPinned, code];
      return {
        ...prev,
        businessProfile: {
          ...prev.businessProfile,
          pinnedCurrencies: nextPinned,
        },
      };
    });
  }, []);

  const upsertPaymentMethod = useCallback((method: PaymentMethod) => {
    updateClientData((prev) => {
      const exists = prev.paymentMethods.some((pm) => pm.id === method.id);
      return {
        ...prev,
        paymentMethods: exists
          ? prev.paymentMethods.map((pm) => (pm.id === method.id ? method : pm))
          : [...prev.paymentMethods, method],
      };
    });
  }, []);

  const deletePaymentMethod = useCallback((id: string) => {
    updateClientData((prev) => ({
      ...prev,
      paymentMethods: prev.paymentMethods.filter((pm) => pm.id !== id),
      invoices: prev.invoices.map((inv) => ({
        ...inv,
        enabledPaymentMethodIds: inv.enabledPaymentMethodIds.filter((pmId) => pmId !== id),
      })),
    }));
  }, []);

  const upsertClient = useCallback(
    (clientInput: Omit<Client, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Client => {
      const now = new Date().toISOString();
      const id = clientInput.id ?? createId('cl');
      const saved: Client = {
        ...clientInput,
        id,
        createdAt: now,
        updatedAt: now,
      };
      updateClientData((prev) => {
        const existing = prev.clients.find((c) => c.id === id);
        if (existing) {
          saved.createdAt = existing.createdAt;
          return {
            ...prev,
            clients: prev.clients.map((c) => (c.id === id ? saved : c)),
          };
        }
        return {
          ...prev,
          clients: [saved, ...prev.clients],
        };
      });
      return saved;
    },
    [],
  );

  const deleteClient = useCallback((id: string) => {
    updateClientData((prev) => ({
      ...prev,
      clients: prev.clients.filter((c) => c.id !== id),
      invoices: prev.invoices.map((inv) =>
        inv.clientId === id ? { ...inv, clientId: undefined } : inv,
      ),
    }));
  }, []);

  const createDraftInvoice = useCallback((client?: Client): Invoice => {
    const current = ensureClientSnapshot().data;
    const today = getTodayISO();
    const now = new Date().toISOString();
    const profile = current.businessProfile;
    const defaultPMs = current.paymentMethods
      .filter((pm) => pm.enabledByDefault)
      .map((pm) => pm.id);

    const newInvoice: Invoice = {
      id: createId('inv'),
      invoiceNumber: generateNextInvoiceNumber(profile.invoicePrefix, current.invoices),
      poNumber: '',
      isDraft: true,
      issueDate: today,
      dueDate: addDaysISO(today, profile.defaultDueDays || 14),
      currency: client?.defaultCurrency ?? profile.defaultCurrency,
      template: profile.defaultTemplate,
      accentColor: profile.accentColor,
      clientId: client?.id,
      clientSnapshot: client
        ? {
            name: client.name,
            company: client.company,
            email: client.email,
            phone: client.phone,
            address: client.address,
            cityCountry: client.cityCountry,
            country: client.country ?? '',
            taxId: client.taxId ?? '',
          }
        : {
            name: '',
            company: '',
            email: '',
            phone: '',
            address: '',
            cityCountry: '',
            country: '',
            taxId: '',
          },
      title: '',
      items: [createEmptyLineItem()],
      discount: { enabled: false, type: 'flat', value: 0, label: 'Discount' },
      tax: { enabled: false, type: 'percent', value: 0, label: 'Tax' },
      taxExemptNote: '',
      notes: profile.defaultNotes,
      terms: profile.defaultTerms,
      enabledPaymentMethodIds: defaultPMs,
      payments: [],
      createdAt: now,
      updatedAt: now,
    };

    updateClientData((prev) => ({
      ...prev,
      invoices: [newInvoice, ...prev.invoices],
    }));

    return newInvoice;
  }, []);

  const updateInvoice = useCallback((invoice: Invoice) => {
    const updated = { ...invoice, updatedAt: new Date().toISOString() };
    updateClientData((prev) => {
      const exists = prev.invoices.some((i) => i.id === invoice.id);
      return {
        ...prev,
        invoices: exists
          ? prev.invoices.map((i) => (i.id === invoice.id ? updated : i))
          : [updated, ...prev.invoices],
      };
    });
  }, []);

  const duplicateInvoice = useCallback((sourceId: string): Invoice | null => {
    const current = ensureClientSnapshot().data;
    const source = current.invoices.find((i) => i.id === sourceId);
    if (!source) return null;
    const today = getTodayISO();
    const now = new Date().toISOString();
    const clone: Invoice = {
      ...source,
      id: createId('inv'),
      invoiceNumber: generateNextInvoiceNumber(current.businessProfile.invoicePrefix, current.invoices),
      isDraft: true,
      issueDate: today,
      dueDate: addDaysISO(today, current.businessProfile.defaultDueDays || 14),
      items: source.items.map((item) => ({ ...item, id: createId('item') })),
      payments: [],
      createdAt: now,
      updatedAt: now,
    };
    updateClientData((prev) => ({
      ...prev,
      invoices: [clone, ...prev.invoices],
    }));
    return clone;
  }, []);

  const deleteInvoice = useCallback((id: string) => {
    updateClientData((prev) => ({
      ...prev,
      invoices: prev.invoices.filter((i) => i.id !== id),
    }));
  }, []);

  const markInvoiceSent = useCallback((id: string) => {
    updateClientData((prev) => ({
      ...prev,
      invoices: prev.invoices.map((i) =>
        i.id === id ? { ...i, isDraft: false, updatedAt: new Date().toISOString() } : i,
      ),
    }));
  }, []);

  const markInvoiceDraft = useCallback((id: string) => {
    updateClientData((prev) => ({
      ...prev,
      invoices: prev.invoices.map((i) =>
        i.id === id ? { ...i, isDraft: true, updatedAt: new Date().toISOString() } : i,
      ),
    }));
  }, []);

  const addPayment = useCallback(
    (invoiceId: string, paymentInput: Omit<PaymentRecord, 'id' | 'createdAt'>) => {
      const record: PaymentRecord = {
        ...paymentInput,
        id: createId('pay'),
        createdAt: new Date().toISOString(),
      };
      updateClientData((prev) => ({
        ...prev,
        invoices: prev.invoices.map((inv) =>
          inv.id === invoiceId
            ? {
                ...inv,
                isDraft: false,
                payments: [...inv.payments, record],
                updatedAt: new Date().toISOString(),
              }
            : inv,
        ),
      }));
    },
    [],
  );

  const updatePayment = useCallback((invoiceId: string, payment: PaymentRecord) => {
    updateClientData((prev) => ({
      ...prev,
      invoices: prev.invoices.map((inv) =>
        inv.id === invoiceId
          ? {
              ...inv,
              payments: inv.payments.map((p) => (p.id === payment.id ? payment : p)),
              updatedAt: new Date().toISOString(),
            }
          : inv,
      ),
    }));
  }, []);

  const deletePayment = useCallback((invoiceId: string, paymentId: string) => {
    updateClientData((prev) => ({
      ...prev,
      invoices: prev.invoices.map((inv) =>
        inv.id === invoiceId
          ? {
              ...inv,
              payments: inv.payments.filter((p) => p.id !== paymentId),
              updatedAt: new Date().toISOString(),
            }
          : inv,
      ),
    }));
  }, []);

  const setSummaryCurrency = useCallback((currency: CurrencyCode) => {
    updateClientData((prev) => ({ ...prev, summaryCurrency: currency }));
  }, []);

  const loadSampleData = useCallback(() => {
    const currentTheme = ensureClientSnapshot().data.theme;
    setClientData({ ...buildSampleData(), theme: currentTheme });
  }, []);

  const exportBackup = useCallback(() => {
    exportBackupJSON(ensureClientSnapshot().data);
  }, []);

  const importBackup = useCallback(
    async (file: File, mode: 'replace' | 'merge'): Promise<{ ok: boolean; message: string }> => {
      try {
        const text = await file.text();
        const parsed = parseBackupFileText(text);
        if (!parsed.ok || !parsed.data) {
          return { ok: false, message: parsed.error ?? 'Backup file validation failed.' };
        }
        const incoming = parsed.data;
        if (mode === 'replace') {
          setClientData(incoming);
          return {
            ok: true,
            message: `Restored ${incoming.invoices.length} invoice${incoming.invoices.length === 1 ? '' : 's'} and ${incoming.clients.length} client${incoming.clients.length === 1 ? '' : 's'}.`,
          };
        }

        updateClientData((prev) => {
          const clientMap = new Map(prev.clients.map((c) => [c.id, c]));
          for (const c of incoming.clients) {
            if (!clientMap.has(c.id)) clientMap.set(c.id, c);
          }

          const invMap = new Map(prev.invoices.map((i) => [i.id, i]));
          for (const i of incoming.invoices) {
            if (!invMap.has(i.id)) invMap.set(i.id, i);
          }

          const pmMap = new Map(prev.paymentMethods.map((p) => [p.id, p]));
          for (const p of incoming.paymentMethods) {
            if (!pmMap.has(p.id)) pmMap.set(p.id, p);
          }

          return {
            ...prev,
            clients: Array.from(clientMap.values()),
            invoices: Array.from(invMap.values()),
            paymentMethods: Array.from(pmMap.values()),
          };
        });

        return {
          ok: true,
          message: `Merged backup records (${incoming.invoices.length} invoices, ${incoming.clients.length} clients checked).`,
        };
      } catch {
        return { ok: false, message: 'Unable to read the selected backup file.' };
      }
    },
    [],
  );

  const clearAllData = useCallback(() => {
    const currentTheme = ensureClientSnapshot().data.theme;
    clearStorage();
    clientSnapshot = {
      data: { ...createDefaultStoreData(), theme: currentTheme },
      storageError: null,
      storageBytes: 0,
      hydrated: true,
    };
    emitChange();
  }, []);

  const dismissStorageError = useCallback(() => {
    const current = ensureClientSnapshot();
    clientSnapshot = { ...current, storageError: null };
    emitChange();
  }, []);

  return {
    data,
    hydrated,
    storageError,
    storageBytes,
    dismissStorageError,
    setTheme,
    toggleTheme,
    updateBusinessProfile,
    togglePinnedCurrency,
    upsertPaymentMethod,
    deletePaymentMethod,
    upsertClient,
    deleteClient,
    createDraftInvoice,
    updateInvoice,
    duplicateInvoice,
    deleteInvoice,
    markInvoiceSent,
    markInvoiceDraft,
    addPayment,
    updatePayment,
    deletePayment,
    setSummaryCurrency,
    loadSampleData,
    exportBackup,
    importBackup,
    clearAllData,
  };
}
