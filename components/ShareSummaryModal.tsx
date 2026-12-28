'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Copy, Mail, MessageSquare, X } from 'lucide-react';
import { BusinessProfile, Invoice, PaymentMethod } from '@/types/ledger';
import { buildChatSummary, buildEmailSummary } from '@/utils/share';

interface ShareSummaryModalProps {
  open: boolean;
  invoice: Invoice | null;
  businessProfile: BusinessProfile;
  paymentMethods: PaymentMethod[];
  onClose: () => void;
  onNotify: (message: string) => void;
}

async function copyTextSafe(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
  }
}

export function ShareSummaryModal({
  open,
  invoice,
  businessProfile,
  paymentMethods,
  onClose,
  onNotify,
}: ShareSummaryModalProps) {
  const [tab, setTab] = useState<'chat' | 'email'>('chat');
  const [copiedKey, setCopiedKey] = useState<'chat' | 'subject' | 'body' | 'all' | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const chatText = useMemo(() => {
    if (!invoice) return '';
    return buildChatSummary(invoice, businessProfile, paymentMethods);
  }, [invoice, businessProfile, paymentMethods]);

  const emailSnippet = useMemo(() => {
    if (!invoice) return { subject: '', body: '' };
    return buildEmailSummary(invoice, businessProfile, paymentMethods);
  }, [invoice, businessProfile, paymentMethods]);

  const handleCopy = async (text: string, key: 'chat' | 'subject' | 'body' | 'all', label: string) => {
    await copyTextSafe(text);
    setCopiedKey(key);
    onNotify(label);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <AnimatePresence>
      {open && invoice && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-modal-title"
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
            initial={{ opacity: 0, scale: 0.98, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-lg rounded-[8px] border border-[#E5E5E0] bg-white p-6 dark:border-[#2C2C28] dark:bg-[#181816]"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E5E5E0] pb-4 dark:border-[#2C2C28]">
              <div>
                <h2
                  id="share-modal-title"
                  className="text-base font-semibold tracking-tight text-[#18181B] dark:text-[#F2F2EE]"
                >
                  Share summary
                </h2>
                <p className="mt-0.5 font-mono text-xs text-[#686862] tabular-nums dark:text-[#A1A19A]">
                  {invoice.invoiceNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-[6px] p-1 text-[#686862] transition-colors hover:bg-[#F4F4F1] hover:text-[#18181B] dark:text-[#A1A19A] dark:hover:bg-[#252522] dark:hover:text-[#F2F2EE]"
                aria-label="Close share modal"
              >
                <X className="h-4 w-4" strokeWidth={1.6} />
              </button>
            </div>

            {/* Segmented Switch */}
            <div className="mt-4 grid grid-cols-2 gap-1 rounded-[6px] bg-[#EFEFEB] p-0.5 dark:bg-[#252522]">
              <button
                type="button"
                onClick={() => setTab('chat')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-[5px] py-1.5 text-xs font-medium transition-colors ${
                  tab === 'chat'
                    ? 'bg-white text-[#18181B] shadow-sm dark:bg-[#181816] dark:text-[#F2F2EE]'
                    : 'text-[#686862] hover:text-[#18181B] dark:text-[#A1A19A] dark:hover:text-[#F2F2EE]'
                }`}
              >
                <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.6} />
                Chat message
              </button>
              <button
                type="button"
                onClick={() => setTab('email')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-[5px] py-1.5 text-xs font-medium transition-colors ${
                  tab === 'email'
                    ? 'bg-white text-[#18181B] shadow-sm dark:bg-[#181816] dark:text-[#F2F2EE]'
                    : 'text-[#686862] hover:text-[#18181B] dark:text-[#A1A19A] dark:hover:text-[#F2F2EE]'
                }`}
              >
                <Mail className="h-3.5 w-3.5" strokeWidth={1.6} />
                Email snippet
              </button>
            </div>

            {tab === 'chat' ? (
              <div className="mt-4">
                <p className="text-xs text-[#686862] dark:text-[#A1A19A]">
                  Concise plain text formatted for WhatsApp, Slack, or SMS.
                </p>
                <pre className="ledger-scroll mt-2.5 max-h-64 overflow-y-auto whitespace-pre-wrap rounded-[6px] border border-[#E5E5E0] bg-[#FAFAF8] p-3.5 font-mono text-[12px] leading-relaxed text-[#18181B] dark:border-[#2C2C28] dark:bg-[#121210] dark:text-[#E8E8E2]">
                  {chatText}
                </pre>
                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleCopy(chatText, 'chat', 'Chat summary copied.')}
                    className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#18181B] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#2E2E32] dark:bg-[#F2F2EE] dark:text-[#111110] dark:hover:bg-white"
                  >
                    {copiedKey === 'chat' ? (
                      <>
                        <Check className="h-3.5 w-3.5" strokeWidth={1.7} />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" strokeWidth={1.6} />
                        Copy message
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#686862] dark:text-[#A1A19A]">
                      Subject line
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(emailSnippet.subject, 'subject', 'Email subject copied.')
                      }
                      className="text-xs font-medium text-[#1F5E43] hover:underline dark:text-[#78C5A2]"
                    >
                      {copiedKey === 'subject' ? 'Copied' : 'Copy subject'}
                    </button>
                  </div>
                  <div className="mt-1 rounded-[6px] border border-[#E5E5E0] bg-[#FAFAF8] px-3 py-2 text-xs font-medium text-[#18181B] dark:border-[#2C2C28] dark:bg-[#121210] dark:text-[#F2F2EE]">
                    {emailSnippet.subject}
                  </div>
                </div>
                <div>
                  <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#686862] dark:text-[#A1A19A]">
                    Body
                  </span>
                  <pre className="ledger-scroll mt-1 max-h-52 overflow-y-auto whitespace-pre-wrap rounded-[6px] border border-[#E5E5E0] bg-[#FAFAF8] p-3.5 font-mono text-[12px] leading-relaxed text-[#18181B] dark:border-[#2C2C28] dark:bg-[#121210] dark:text-[#E8E8E2]">
                    {emailSnippet.body}
                  </pre>
                </div>
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleCopy(emailSnippet.body, 'body', 'Email body copied.')}
                    className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#E5E5E0] bg-white px-3.5 py-2 text-xs font-medium text-[#18181B] hover:bg-[#F7F7F5] dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE] dark:hover:bg-[#272724]"
                  >
                    {copiedKey === 'body' ? 'Copied body' : 'Copy body'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        `Subject: ${emailSnippet.subject}\n\n${emailSnippet.body}`,
                        'all',
                        'Email subject and body copied.',
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#18181B] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#2E2E32] dark:bg-[#F2F2EE] dark:text-[#111110] dark:hover:bg-white"
                  >
                    {copiedKey === 'all' ? (
                      <>
                        <Check className="h-3.5 w-3.5" strokeWidth={1.7} />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" strokeWidth={1.6} />
                        Copy email
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
