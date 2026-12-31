import React from 'react';

export const inputClass =
  'w-full min-w-0 rounded-xl border border-[#101114]/15 bg-[#fbfbfc] px-3.5 py-2.5 text-sm text-[#101114] outline-none transition focus:border-[#0061ff] focus:bg-white focus:ring-2 focus:ring-[#0061ff]/15';

export const labelClass = 'block text-xs font-bold uppercase tracking-wider leading-tight break-words text-[#101114]/60 mb-1.5';

export const btnPrimary =
  'inline-flex items-center justify-center gap-2 rounded-full bg-[#0061ff] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#0050d6] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer';

export const btnDark =
  'inline-flex items-center justify-center gap-2 rounded-full bg-[#101114] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#23252c] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer';

export const btnSoft =
  'inline-flex items-center justify-center gap-2 rounded-full bg-[#f3f3f5] px-4 py-2 text-sm font-semibold text-[#101114] transition hover:bg-[#e7e8ec] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer';

export const btnDanger =
  'inline-flex items-center justify-center gap-1.5 rounded-full bg-[#fff1f0] px-3.5 py-1.5 text-xs font-bold text-[#c62828] border border-[#c62828]/20 transition hover:bg-[#ffe1de] cursor-pointer';

export interface ToastMessage {
  id: number;
  kind: 'success' | 'error' | 'info';
  text: string;
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <label className={labelClass}>{label}</label>
      {children}
      {hint ? <p className="mt-1 text-xs text-[#101114]/50 leading-snug">{hint}</p> : null}
    </div>
  );
}

export function ConfirmDeleteButton({
  onConfirm,
  disabled,
  label = 'Hapus',
}: {
  onConfirm: () => void;
  disabled?: boolean;
  label?: string;
}) {
  const [confirming, setConfirming] = React.useState(false);

  React.useEffect(() => {
    if (!confirming) return;
    const t = window.setTimeout(() => setConfirming(false), 3500);
    return () => window.clearTimeout(t);
  }, [confirming]);

  if (confirming) {
    return (
      <span className="inline-flex items-center gap-1.5">
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            setConfirming(false);
            onConfirm();
          }}
          className="rounded-full bg-[#c62828] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#a61d1d] cursor-pointer"
        >
          Yakin?
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="rounded-full bg-[#f3f3f5] px-3 py-1.5 text-xs font-semibold text-[#101114] transition hover:bg-[#e5e6ea] cursor-pointer"
        >
          Batal
        </button>
      </span>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => setConfirming(true)}
      className={btnDanger}
    >
      {label}
    </button>
  );
}

export function linesToArray(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export function arrayToLines(items: string[] | undefined): string {
  return (items || []).join('\n');
}
