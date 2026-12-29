import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { uploadSiteContentImage } from '../../../lib/siteContent';
import { safeUrl } from '../../../lib/supabase';
import { btnPrimary, btnSoft, inputClass } from '../AdminUi';

export function SubTabActionBar({
  title,
  subtitle,
  contentKey,
  saving,
  resetting,
  dirty,
  onSave,
  onReset,
}: {
  title: string;
  subtitle: string;
  contentKey: string;
  saving: boolean;
  resetting: boolean;
  dirty?: boolean;
  onSave: () => void;
  onReset: () => void;
}) {
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!confirmReset) return;
    const t = window.setTimeout(() => setConfirmReset(false), 4000);
    return () => window.clearTimeout(t);
  }, [confirmReset]);

  const busy = saving || resetting;

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#101114]/10 bg-white px-5 py-4 shadow-xs sticky top-[76px] z-20">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-base font-extrabold tracking-tight text-[#101114]">{title}</h3>
          <code className="rounded-full bg-[#f3f3f5] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#101114]/65">
            {contentKey}
          </code>
          {dirty ? (
            <span className="rounded-full bg-[#fff4e5] px-2.5 py-0.5 text-[11px] font-bold text-[#9a4a06]">
              Belum disimpan
            </span>
          ) : null}
        </div>
        <p className="mt-0.5 text-xs text-[#101114]/55">{subtitle}</p>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {confirmReset ? (
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#c62828]/25 bg-[#fff1f0] px-2 py-1">
            <span className="px-2 text-xs font-bold text-[#b71c1c]">Reset ke default?</span>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setConfirmReset(false);
                onReset();
              }}
              className="rounded-full bg-[#c62828] px-3 py-1 text-xs font-bold text-white hover:bg-[#a61d1d] cursor-pointer disabled:opacity-60"
            >
              {resetting ? 'Mereset...' : 'Ya, Reset'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#101114] hover:bg-[#f3f3f5] cursor-pointer"
            >
              Batal
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={() => setConfirmReset(true)}
            className={btnSoft}
          >
            {resetting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RotateCcw className="h-4 w-4" />
            )}
            Reset ke Default
          </button>
        )}

        <button type="button" disabled={busy} onClick={onSave} className={btnPrimary}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {saving ? 'Menyimpan...' : 'Simpan'}
        </button>
      </div>
    </div>
  );
}

export function ToggleSwitch({
  checked,
  onChange,
  label,
  hint,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  hint?: string;
  disabled?: boolean;
}) {
  return (
    <label
      className={`inline-flex items-center gap-3 select-none ${
        disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
      }`}
    >
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
          checked ? 'bg-[#0061ff]' : 'bg-[#101114]/20'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
      <span className="min-w-0">
        <span className="block text-xs font-bold text-[#101114]">{label}</span>
        {hint ? <span className="block text-[11px] text-[#101114]/50">{hint}</span> : null}
      </span>
    </label>
  );
}

export function ColorHexInput({
  label,
  value,
  onChange,
  fallback = '#101114',
}: {
  label: string;
  value: string;
  onChange: (hex: string) => void;
  fallback?: string;
}) {
  const validHex = /^#[0-9a-fA-F]{6}$/.test(value.trim()) ? value.trim() : fallback;
  return (
    <div>
      <span className="block text-[11px] font-bold uppercase tracking-wider text-[#101114]/55 mb-1">
        {label}
      </span>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={validHex}
          onChange={(e) => onChange(e.target.value)}
          aria-label={label}
          className="h-9 w-11 shrink-0 cursor-pointer rounded-lg border border-[#101114]/15 bg-white p-0.5"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={fallback}
          className={`${inputClass} py-1.5 font-mono text-xs`}
        />
      </div>
    </div>
  );
}

export function SiteImageUploadField({
  label,
  value,
  folder = 'site-content',
  hint = 'JPG, PNG, WebP, atau GIF (maks 5 MB). SVG mentah ditolak.',
  onChange,
  notify,
  previewBg = '#f3f3f5',
  previewAspect = 'square',
  previewFit = 'contain',
}: {
  label: string;
  value: string | null | undefined;
  folder?: 'site-content' | 'logos' | 'grading' | 'hero';
  hint?: string;
  onChange: (url: string | null) => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
  previewBg?: string;
  previewAspect?: 'square' | 'wide';
  previewFit?: 'contain' | 'cover';
}) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const safePreview = safeUrl(value);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setUploading(true);
    try {
      const publicUrl = await uploadSiteContentImage(file, folder);
      onChange(publicUrl);
      notify('success', 'Gambar berhasil diunggah ke portfolio-media.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengunggah gambar.';
      setErrorMsg(msg);
      notify('error', msg);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  return (
    <div className="space-y-2">
      <span className="block text-[11px] font-bold uppercase tracking-wider text-[#101114]/55">
        {label}
      </span>
      <div className="flex flex-wrap items-center gap-3">
        <div
          className={`flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#101114]/15 ${
            previewAspect === 'wide' ? 'h-16 w-28' : 'h-14 w-14'
          }`}
          style={{ background: previewBg }}
        >
          {safePreview ? (
            <img
              src={safePreview}
              alt="Pratinjau"
              className={`h-full w-full ${previewFit === 'cover' ? 'object-cover' : 'object-contain p-1'}`}
            />
          ) : (
            <ImageIcon className="h-5 w-5 text-[#101114]/35" />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleFile}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className={btnSoft}
          >
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
            {uploading ? 'Mengunggah...' : safePreview ? 'Ganti Gambar' : 'Upload Gambar'}
          </button>

          {safePreview ? (
            <button
              type="button"
              disabled={uploading}
              onClick={() => onChange(null)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#c62828]/25 bg-[#fff1f0] px-3 py-2 text-xs font-bold text-[#c62828] hover:bg-[#ffe1de] cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Hapus
            </button>
          ) : null}
        </div>
      </div>

      {errorMsg ? (
        <p className="text-xs font-semibold text-[#c62828]">{errorMsg}</p>
      ) : (
        <p className="text-[11px] text-[#101114]/50">{hint}</p>
      )}
    </div>
  );
}

export function OrderControls({
  index,
  length,
  onMoveUp,
  onMoveDown,
  onRemove,
  disableRemove,
}: {
  index: number;
  length: number;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove?: () => void;
  disableRemove?: boolean;
}) {
  return (
    <div className="inline-flex items-center gap-1 shrink-0">
      <button
        type="button"
        disabled={index <= 0}
        onClick={onMoveUp}
        title="Naik"
        aria-label="Naikkan urutan"
        className="grid h-7 w-7 place-items-center rounded-lg border border-[#101114]/12 bg-white text-[#101114]/75 hover:bg-[#f3f3f5] disabled:opacity-35 cursor-pointer"
      >
        <ArrowUp className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        disabled={index >= length - 1}
        onClick={onMoveDown}
        title="Turun"
        aria-label="Turunkan urutan"
        className="grid h-7 w-7 place-items-center rounded-lg border border-[#101114]/12 bg-white text-[#101114]/75 hover:bg-[#f3f3f5] disabled:opacity-35 cursor-pointer"
      >
        <ArrowDown className="h-3.5 w-3.5" />
      </button>
      {onRemove ? (
        <button
          type="button"
          disabled={disableRemove}
          onClick={onRemove}
          title="Hapus"
          aria-label="Hapus item"
          className="grid h-7 w-7 place-items-center rounded-lg border border-[#c62828]/20 bg-[#fff1f0] text-[#c62828] hover:bg-[#ffe1de] disabled:opacity-35 cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </div>
  );
}

export function moveArrayItem<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length || from === to) return list;
  const next = [...list];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

export function SectionHeaderFields({
  value,
  onChange,
  showSuffix = false,
  showDescription = true,
  highlightLabel = 'Teks Highlight (Berwarna)',
}: {
  value: {
    num: string;
    tag: string;
    heading_prefix: string;
    heading_highlight: string;
    heading_suffix: string;
    description: string;
  };
  onChange: (next: {
    num: string;
    tag: string;
    heading_prefix: string;
    heading_highlight: string;
    heading_suffix: string;
    description: string;
  }) => void;
  showSuffix?: boolean;
  showDescription?: boolean;
  highlightLabel?: string;
}) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div>
          <span className="block text-[11px] font-bold uppercase tracking-wider text-[#101114]/55 mb-1">
            Nomor Badge
          </span>
          <input
            type="text"
            value={value.num}
            onChange={(e) => onChange({ ...value, num: e.target.value })}
            placeholder="1"
            className={`${inputClass} py-2`}
          />
        </div>
        <div className="sm:col-span-3">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-[#101114]/55 mb-1">
            Label Seksi
          </span>
          <input
            type="text"
            value={value.tag}
            onChange={(e) => onChange({ ...value, tag: e.target.value })}
            placeholder="Nama seksi"
            className={`${inputClass} py-2`}
          />
        </div>
      </div>

      <div className={`grid grid-cols-1 gap-3 ${showSuffix ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
        <div>
          <span className="block text-[11px] font-bold uppercase tracking-wider text-[#101114]/55 mb-1">
            Judul Utama (Awal)
          </span>
          <input
            type="text"
            value={value.heading_prefix}
            onChange={(e) => onChange({ ...value, heading_prefix: e.target.value })}
            className={`${inputClass} py-2`}
          />
        </div>
        <div>
          <span className="block text-[11px] font-bold uppercase tracking-wider text-[#101114]/55 mb-1">
            {highlightLabel}
          </span>
          <input
            type="text"
            value={value.heading_highlight}
            onChange={(e) => onChange({ ...value, heading_highlight: e.target.value })}
            className={`${inputClass} py-2`}
          />
        </div>
        {showSuffix ? (
          <div>
            <span className="block text-[11px] font-bold uppercase tracking-wider text-[#101114]/55 mb-1">
              Lanjutan Judul (Akhir)
            </span>
            <input
              type="text"
              value={value.heading_suffix}
              onChange={(e) => onChange({ ...value, heading_suffix: e.target.value })}
              className={`${inputClass} py-2`}
            />
          </div>
        ) : null}
      </div>

      {showDescription ? (
        <div>
          <span className="block text-[11px] font-bold uppercase tracking-wider text-[#101114]/55 mb-1">
            Subjudul / Deskripsi
          </span>
          <textarea
            rows={2}
            value={value.description}
            onChange={(e) => onChange({ ...value, description: e.target.value })}
            className={`${inputClass} py-2`}
          />
        </div>
      ) : null}
    </div>
  );
}

