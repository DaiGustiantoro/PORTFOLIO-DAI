import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

let openModalCount = 0;
let previousBodyOverflow = '';

interface AdminModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  onSubmit?: (e: React.FormEvent) => void;
  footer?: React.ReactNode;
  maxWidthClass?: string;
  busy?: boolean;
  children: React.ReactNode;
}

export function AdminModal({
  open,
  title,
  subtitle,
  onClose,
  onSubmit,
  footer,
  maxWidthClass = 'max-w-2xl',
  busy = false,
  children,
}: AdminModalProps) {
  useEffect(() => {
    if (!open || typeof document === 'undefined') return;

    if (openModalCount === 0) {
      previousBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    openModalCount += 1;

    return () => {
      openModalCount = Math.max(0, openModalCount - 1);
      if (openModalCount === 0) {
        document.body.style.overflow = previousBodyOverflow;
      }
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, busy, onClose]);

  if (typeof document === 'undefined') return null;

  const content = (
    <AnimatePresence>
      {open ? (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !busy) {
              onClose();
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3 sm:p-5 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className={`relative flex w-full ${maxWidthClass} max-h-[90dvh] sm:max-h-[85vh] flex-col overflow-hidden rounded-3xl border border-[#101114]/12 bg-white shadow-2xl`}
          >
            {/* Header sticky */}
            <div className="shrink-0 flex items-start justify-between gap-4 border-b border-[#101114]/10 bg-white px-5 sm:px-7 py-4">
              <div className="min-w-0">
                <h3 className="text-base sm:text-lg font-extrabold tracking-tight text-[#101114] truncate">
                  {title}
                </h3>
                {subtitle ? (
                  <p className="mt-0.5 text-xs text-[#101114]/55 truncate">{subtitle}</p>
                ) : null}
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={onClose}
                aria-label="Tutup dialog"
                className="shrink-0 rounded-full p-2 text-[#101114]/60 hover:bg-[#f3f3f5] hover:text-[#101114] disabled:opacity-40 transition cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body + Footer */}
            {onSubmit ? (
              <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
                <div className="min-h-0 flex-1 overflow-y-auto px-5 sm:px-7 py-5">
                  {children}
                </div>
                {footer ? (
                  <div className="shrink-0 flex flex-wrap items-center justify-end gap-2 border-t border-[#101114]/10 bg-[#fbfbfc] px-5 sm:px-7 py-3.5">
                    {footer}
                  </div>
                ) : null}
              </form>
            ) : (
              <>
                <div className="min-h-0 flex-1 overflow-y-auto px-5 sm:px-7 py-5">
                  {children}
                </div>
                {footer ? (
                  <div className="shrink-0 flex flex-wrap items-center justify-end gap-2 border-t border-[#101114]/10 bg-[#fbfbfc] px-5 sm:px-7 py-3.5">
                    {footer}
                  </div>
                ) : null}
              </>
            )}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );

  return createPortal(content, document.body);
}
