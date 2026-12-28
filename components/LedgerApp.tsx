'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, Check, Moon, Plus, Search, Sun, X } from 'lucide-react';
import { useLedgerStore } from '@/hooks/useLedgerStore';
import { Client, CurrencyCode, Invoice, PaymentRecord } from '@/types/ledger';
import { InvoiceList } from './InvoiceList';
import { InvoiceEditor } from './InvoiceEditor';
import { InvoicePreview } from './InvoicePreview';
import { ClientDirectory } from './ClientDirectory';
import { SettingsDrawer } from './SettingsDrawer';
import { PaymentModal } from './PaymentModal';
import { ConfirmDialog } from './ConfirmDialog';
import { ShareSummaryModal } from './ShareSummaryModal';
import { CommandPalette } from './CommandPalette';

type ActiveView = 'invoices' | 'clients';

interface PendingConfirm {
  title: string;
  description: string;
  confirmLabel: string;
  variant: 'danger' | 'default';
  onConfirm: () => void;
}

export function LedgerApp() {
  const store = useLedgerStore();
  const [view, setView] = useState<ActiveView>('invoices');
  const [activeInvoiceId, setActiveInvoiceId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [shareInvoice, setShareInvoice] = useState<Invoice | null>(null);

  const [paymentModalState, setPaymentModalState] = useState<{
    open: boolean;
    invoice: Invoice | null;
    editingPayment: PaymentRecord | null;
  }>({ open: false, invoice: null, editingPayment: null });

  const [confirmState, setConfirmState] = useState<PendingConfirm | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Sync Tailwind v4 class-based dark mode on <html>
  useEffect(() => {
    if (!store.hydrated) return;
    document.documentElement.classList.toggle('dark', store.data.theme === 'dark');
  }, [store.data.theme, store.hydrated]);

  const activeInvoice = useMemo(
    () => store.data.invoices.find((i) => i.id === activeInvoiceId) ?? null,
    [store.data.invoices, activeInvoiceId],
  );

  const handleCreateInvoice = useCallback(
    (client?: Client) => {
      const created = store.createDraftInvoice(client);
      setView('invoices');
      setActiveInvoiceId(created.id);
    },
    [store],
  );

  const handlePrint = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  }, []);

  // Global keyboard shortcuts: Cmd/Ctrl+K (search), N (new invoice), Cmd/Ctrl+P (clean print)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'p' && activeInvoiceId) {
        e.preventDefault();
        handlePrint();
        return;
      }

      if (
        !isEditable &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        e.key.toLowerCase() === 'n' &&
        !settingsOpen &&
        !commandOpen &&
        !paymentModalState.open &&
        !confirmState &&
        !shareInvoice
      ) {
        e.preventDefault();
        handleCreateInvoice();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeInvoiceId,
    commandOpen,
    confirmState,
    handleCreateInvoice,
    handlePrint,
    paymentModalState.open,
    settingsOpen,
    shareInvoice,
  ]);

  const handleDuplicateInvoice = (id: string) => {
    const clone = store.duplicateInvoice(id);
    if (clone) {
      setActiveInvoiceId(clone.id);
      notify(`Created duplicate ${clone.invoiceNumber}.`);
    }
  };

  const handleRequestDeleteInvoice = (id: string) => {
    const inv = store.data.invoices.find((i) => i.id === id);
    if (!inv) return;
    setConfirmState({
      title: `Delete ${inv.invoiceNumber}?`,
      description:
        'This permanently removes the invoice and any payments recorded against it from local storage.',
      confirmLabel: 'Delete invoice',
      variant: 'danger',
      onConfirm: () => {
        store.deleteInvoice(id);
        if (activeInvoiceId === id) setActiveInvoiceId(null);
        setConfirmState(null);
        notify(`Deleted ${inv.invoiceNumber}.`);
      },
    });
  };

  const handleRequestDeletePayment = (invoiceId: string, paymentId: string) => {
    setConfirmState({
      title: 'Delete payment record?',
      description:
        'The invoice balance and status will recalculate automatically after removing this payment.',
      confirmLabel: 'Delete payment',
      variant: 'danger',
      onConfirm: () => {
        store.deletePayment(invoiceId, paymentId);
        setConfirmState(null);
        notify('Payment removed.');
      },
    });
  };

  const handleRequestDeleteClient = (client: Client) => {
    const label = client.company || client.name;
    setConfirmState({
      title: `Delete ${label}?`,
      description:
        'Existing invoices keep their client details snapshot, and this client will be removed from your directory.',
      confirmLabel: 'Delete client',
      variant: 'danger',
      onConfirm: () => {
        store.deleteClient(client.id);
        setConfirmState(null);
        notify(`Removed ${label}.`);
      },
    });
  };

  const handleRequestClearAll = () => {
    setConfirmState({
      title: 'Clear all local data?',
      description:
        'This permanently erases all invoices, clients, payment methods, and business settings stored in this browser. Export a JSON backup first to keep a copy.',
      confirmLabel: 'Clear everything',
      variant: 'danger',
      onConfirm: () => {
        store.clearAllData();
        setActiveInvoiceId(null);
        setSettingsOpen(false);
        setConfirmState(null);
        notify('All local data cleared.');
      },
    });
  };

  const handleSavePayment = (
    invoiceId: string,
    payload: Omit<PaymentRecord, 'id' | 'createdAt'>,
    existingId?: string,
  ) => {
    if (existingId) {
      const targetInvoice = store.data.invoices.find((i) => i.id === invoiceId);
      const existing = targetInvoice?.payments.find((p) => p.id === existingId);
      if (existing) {
        store.updatePayment(invoiceId, { ...existing, ...payload });
        notify('Payment updated.');
      }
    } else {
      store.addPayment(invoiceId, payload);
      notify('Payment recorded.');
    }
  };

  const handleSaveClientFromInvoice = (
    snapshot: Invoice['clientSnapshot'],
    currency: CurrencyCode,
  ): Client => {
    return store.upsertClient({
      name: snapshot.name.trim(),
      company: snapshot.company.trim(),
      email: snapshot.email.trim(),
      phone: snapshot.phone.trim(),
      address: snapshot.address.trim(),
      cityCountry: snapshot.cityCountry.trim(),
      country: snapshot.country?.trim() ?? '',
      taxId: snapshot.taxId?.trim() ?? '',
      defaultCurrency: currency,
      notes: '',
    });
  };

  const pageSizeCss =
    store.data.businessProfile.paperSize === 'LETTER'
      ? '@media print { @page { size: 8.5in 11in; margin: 0.45in; } }'
      : '@media print { @page { size: 210mm 297mm; margin: 12mm; } }';

  if (!store.hydrated) {
    return (
      <div className="min-h-screen bg-[#F3F3EF] dark:bg-[#111110]">
        <div className="h-[56px] border-b border-[#E5E5E0] bg-white dark:border-[#2C2C28] dark:bg-[#181816]" />
        <div className="mx-auto max-w-[1200px] px-4 py-9 sm:px-6">
          <div className="h-6 w-32 rounded-[4px] bg-[#E5E5E0]/70 dark:bg-[#242420]" />
          <div className="mt-5 h-28 rounded-[8px] border border-[#E5E5E0] bg-white dark:border-[#2C2C28] dark:bg-[#181816]" />
          <div className="mt-6 h-64 rounded-[8px] border border-[#E5E5E0] bg-white dark:border-[#2C2C28] dark:bg-[#181816]" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F3F3EF] text-[#18181B] dark:bg-[#111110] dark:text-[#F2F2EE]">
      {/* Dynamic @page rule wired strictly to A4 or US Letter */}
      <style dangerouslySetInnerHTML={{ __html: pageSizeCss }} />

      {/* Top Bar — calm, restrained, single-row studio navigation */}
      <header className="no-print sticky top-0 z-30 border-b border-[#E5E5E0] bg-white dark:border-[#2C2C28] dark:bg-[#181816]">
        <div className="mx-auto flex h-[56px] max-w-[1680px] items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6">
          {/* Brand wordmark */}
          <button
            type="button"
            onClick={() => {
              setActiveInvoiceId(null);
              setView('invoices');
            }}
            className="shrink-0 whitespace-nowrap text-[17px] font-semibold tracking-tight text-[#18181B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F5E43]/40 dark:text-[#F2F2EE]"
          >
            Ledger
          </button>

          {/* Navigation links */}
          <nav
            className="flex items-center gap-5 text-sm font-medium sm:gap-7"
            aria-label="Primary navigation"
          >
            <button
              type="button"
              onClick={() => {
                setActiveInvoiceId(null);
                setView('invoices');
              }}
              className={`shrink-0 whitespace-nowrap border-b-2 py-[16px] transition-colors ${
                view === 'invoices' && !activeInvoice
                  ? 'border-[#18181B] text-[#18181B] dark:border-[#F2F2EE] dark:text-[#F2F2EE]'
                  : 'border-transparent text-[#686862] hover:text-[#18181B] dark:text-[#A1A19A] dark:hover:text-[#F2F2EE]'
              }`}
            >
              Invoices
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveInvoiceId(null);
                setView('clients');
              }}
              className={`shrink-0 whitespace-nowrap border-b-2 py-[16px] transition-colors ${
                view === 'clients' && !activeInvoice
                  ? 'border-[#18181B] text-[#18181B] dark:border-[#F2F2EE] dark:text-[#F2F2EE]'
                  : 'border-transparent text-[#686862] hover:text-[#18181B] dark:text-[#A1A19A] dark:hover:text-[#F2F2EE]'
              }`}
            >
              Clients
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="shrink-0 whitespace-nowrap border-b-2 border-transparent py-[16px] text-[#686862] transition-colors hover:text-[#18181B] dark:text-[#A1A19A] dark:hover:text-[#F2F2EE]"
            >
              Settings
            </button>
          </nav>

          {/* Right Utilities & Primary Action */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Search (Ctrl+K)"
              title="Quick search (⌘K / Ctrl+K)"
              className="hidden h-8 items-center gap-2 rounded-[6px] border border-[#E5E5E0] bg-[#FAFAF8] px-2.5 text-xs text-[#686862] transition-colors hover:text-[#18181B] md:inline-flex dark:border-[#2C2C28] dark:bg-[#141412] dark:text-[#A1A19A] dark:hover:text-[#F2F2EE]"
            >
              <Search className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span className="font-mono text-[10px]">⌘K</span>
            </button>
            <button
              type="button"
              onClick={store.toggleTheme}
              aria-label={store.data.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={store.data.theme === 'dark' ? 'Light mode' : 'Dark mode'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#E5E5E0] bg-white text-[#686862] transition-colors hover:text-[#18181B] dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#A1A19A] dark:hover:text-[#F2F2EE]"
            >
              {store.data.theme === 'dark' ? (
                <Sun className="h-3.5 w-3.5" strokeWidth={1.6} />
              ) : (
                <Moon className="h-3.5 w-3.5" strokeWidth={1.6} />
              )}
            </button>
            <button
              type="button"
              onClick={() => handleCreateInvoice()}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[6px] bg-[#1F5E43] px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-[#184B35] sm:px-3.5"
            >
              <Plus className="h-4 w-4" strokeWidth={1.6} />
              <span className="hidden sm:inline">New invoice</span>
              <span className="sm:hidden">New</span>
            </button>
          </div>
        </div>
      </header>

      {/* Storage Notice */}
      {store.storageError && (
        <div
          role="alert"
          className="no-print border-b border-[#E8C5C5] bg-[#FBF2F2] px-4 py-2.5 text-xs text-[#9F2A2A] dark:border-[#4C2626] dark:bg-[#2A1818] dark:text-[#EE9494]"
        >
          <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.6} />
              <span>{store.storageError}</span>
            </div>
            <button
              type="button"
              onClick={store.dismissStorageError}
              className="rounded-[4px] p-1 hover:bg-[#9F2A2A]/10"
              aria-label="Dismiss storage notice"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.6} />
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      {activeInvoice ? (
        <InvoiceEditor
          invoice={activeInvoice}
          businessProfile={store.data.businessProfile}
          paymentMethods={store.data.paymentMethods}
          clients={store.data.clients}
          onChange={store.updateInvoice}
          onUpdatePaperSize={(paperSize) => store.updateBusinessProfile({ paperSize })}
          onTogglePinnedCurrency={store.togglePinnedCurrency}
          onBack={() => setActiveInvoiceId(null)}
          onDuplicate={handleDuplicateInvoice}
          onDeleteRequest={handleRequestDeleteInvoice}
          onMarkSent={(id) => {
            store.markInvoiceSent(id);
            notify('Invoice marked as sent.');
          }}
          onMarkDraft={(id) => {
            store.markInvoiceDraft(id);
            notify('Invoice moved to draft.');
          }}
          onRecordPaymentClick={(inv) =>
            setPaymentModalState({ open: true, invoice: inv, editingPayment: null })
          }
          onEditPaymentClick={(inv, payment) =>
            setPaymentModalState({ open: true, invoice: inv, editingPayment: payment })
          }
          onDeletePaymentRequest={handleRequestDeletePayment}
          onSaveClientFromInvoice={handleSaveClientFromInvoice}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenShareModal={(inv) => setShareInvoice(inv)}
          onPrint={handlePrint}
          onNotify={notify}
        />
      ) : view === 'clients' ? (
        <ClientDirectory
          clients={store.data.clients}
          invoices={store.data.invoices}
          businessProfile={store.data.businessProfile}
          onTogglePinnedCurrency={store.togglePinnedCurrency}
          onSaveClient={(client) => {
            const saved = store.upsertClient(client);
            notify(client.id ? 'Client updated.' : 'Client added.');
            return saved;
          }}
          onDeleteClientRequest={handleRequestDeleteClient}
          onNewInvoiceForClient={(client) => handleCreateInvoice(client)}
        />
      ) : (
        <InvoiceList
          invoices={store.data.invoices}
          businessProfile={store.data.businessProfile}
          summaryCurrency={store.data.summaryCurrency}
          onSelectSummaryCurrency={store.setSummaryCurrency}
          onCreateInvoice={() => handleCreateInvoice()}
          onOpenInvoice={(id) => setActiveInvoiceId(id)}
          onDuplicateInvoice={handleDuplicateInvoice}
          onShareInvoice={(inv) => setShareInvoice(inv)}
          onQuickRecordPayment={(inv) =>
            setPaymentModalState({ open: true, invoice: inv, editingPayment: null })
          }
          onLoadSampleData={() => {
            store.loadSampleData();
            notify('Sample studio entries loaded.');
          }}
        />
      )}

      {/* Sole Print Output — crisp white sheet respecting A4 / US Letter */}
      {activeInvoice && (
        <div className="print-only-sheet" aria-hidden="true">
          <InvoicePreview
            invoice={activeInvoice}
            businessProfile={store.data.businessProfile}
            paymentMethods={store.data.paymentMethods}
            forPrint
          />
        </div>
      )}

      {/* Drawers & Modals */}
      <SettingsDrawer
        open={settingsOpen}
        theme={store.data.theme}
        businessProfile={store.data.businessProfile}
        paymentMethods={store.data.paymentMethods}
        storageBytes={store.storageBytes}
        onClose={() => setSettingsOpen(false)}
        onSetTheme={store.setTheme}
        onUpdateProfile={store.updateBusinessProfile}
        onTogglePinnedCurrency={store.togglePinnedCurrency}
        onUpsertPaymentMethod={store.upsertPaymentMethod}
        onDeletePaymentMethod={store.deletePaymentMethod}
        onExportBackup={() => {
          store.exportBackup();
          notify('Backup file downloaded.');
        }}
        onImportBackup={store.importBackup}
        onClearAllRequest={handleRequestClearAll}
        onNotify={notify}
      />

      <ShareSummaryModal
        open={shareInvoice !== null}
        invoice={shareInvoice}
        businessProfile={store.data.businessProfile}
        paymentMethods={store.data.paymentMethods}
        onClose={() => setShareInvoice(null)}
        onNotify={notify}
      />

      <CommandPalette
        open={commandOpen}
        invoices={store.data.invoices}
        clients={store.data.clients}
        businessProfile={store.data.businessProfile}
        theme={store.data.theme}
        onClose={() => setCommandOpen(false)}
        onOpenInvoice={(id) => {
          setView('invoices');
          setActiveInvoiceId(id);
        }}
        onNewInvoice={handleCreateInvoice}
        onNavigateView={(nextView) => {
          setActiveInvoiceId(null);
          setView(nextView);
        }}
        onOpenSettings={() => setSettingsOpen(true)}
        onToggleTheme={store.toggleTheme}
      />

      <PaymentModal
        open={paymentModalState.open}
        invoice={paymentModalState.invoice}
        businessProfile={store.data.businessProfile}
        paymentMethods={store.data.paymentMethods}
        editingPayment={paymentModalState.editingPayment}
        onSave={handleSavePayment}
        onClose={() =>
          setPaymentModalState({ open: false, invoice: null, editingPayment: null })
        }
      />

      <ConfirmDialog
        open={confirmState !== null}
        title={confirmState?.title ?? ''}
        description={confirmState?.description ?? ''}
        confirmLabel={confirmState?.confirmLabel ?? 'Confirm'}
        variant={confirmState?.variant ?? 'default'}
        onConfirm={() => confirmState?.onConfirm()}
        onCancel={() => setConfirmState(null)}
      />

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            role="status"
            aria-live="polite"
            className="no-print pointer-events-none fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-[6px] border border-[#18181B] bg-[#18181B] px-4 py-2 text-xs font-medium text-white dark:border-[#3A3A34] dark:bg-[#242420]"
          >
            <Check className="h-3.5 w-3.5 text-[#7BD4AA]" strokeWidth={1.7} />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
