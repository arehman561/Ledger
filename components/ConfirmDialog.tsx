'use client';

import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  variant?: 'danger' | 'default';
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  variant = 'default',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const confirmButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKey);
    const timer = window.setTimeout(() => confirmButtonRef.current?.focus(), 40);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.clearTimeout(timer);
    };
  }, [open, onCancel]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          aria-describedby="confirm-dialog-desc"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="absolute inset-0 bg-[#18181B]/40 dark:bg-black/60"
            onClick={onCancel}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-md rounded-[8px] border border-[#E5E5E0] bg-white p-6 dark:border-[#2C2C28] dark:bg-[#181816]"
          >
            <div className="flex items-start justify-between gap-4">
              <h2
                id="confirm-dialog-title"
                className="text-base font-semibold tracking-tight text-[#18181B] dark:text-[#F2F2EE]"
              >
                {title}
              </h2>
              <button
                type="button"
                onClick={onCancel}
                className="rounded-[6px] p-1 text-[#686862] transition-colors hover:bg-[#F4F4F1] hover:text-[#18181B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F5E43]/40 dark:text-[#A1A19A] dark:hover:bg-[#252522] dark:hover:text-[#F2F2EE]"
                aria-label="Close dialog"
              >
                <X className="h-4 w-4" strokeWidth={1.6} />
              </button>
            </div>
            <p
              id="confirm-dialog-desc"
              className="mt-2.5 text-sm leading-relaxed text-[#686862] dark:text-[#A1A19A]"
            >
              {description}
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onCancel}
                className="whitespace-nowrap rounded-[6px] border border-[#E5E5E0] bg-white px-4 py-2 text-sm font-medium text-[#18181B] transition-colors hover:bg-[#F7F7F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F5E43]/40 dark:border-[#2C2C28] dark:bg-[#1E1E1B] dark:text-[#F2F2EE] dark:hover:bg-[#272724]"
              >
                {cancelLabel}
              </button>
              <button
                ref={confirmButtonRef}
                type="button"
                onClick={onConfirm}
                className={`whitespace-nowrap rounded-[6px] px-4 py-2 text-sm font-medium text-white transition-colors focus-visible:outline-none focus-visible:ring-2 ${
                  variant === 'danger'
                    ? 'bg-[#9F2A2A] hover:bg-[#842222] focus-visible:ring-[#9F2A2A]/40'
                    : 'bg-[#18181B] hover:bg-[#2E2E32] dark:bg-[#F2F2EE] dark:text-[#111110] dark:hover:bg-white'
                }`}
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
