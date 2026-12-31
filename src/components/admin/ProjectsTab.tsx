import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Image as ImageIcon,
  Pencil,
  Plus,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  deleteProject,
  swapProjectOrder,
  uploadPortfolioImage,
  upsertProject,
} from '../../lib/portfolioService';
import {
  collectProjectCategories,
  DEFAULT_PROJECT_CATEGORIES,
  isSameCategory,
  normalizeCategoryName,
} from '../../lib/projectCategories';
import { safeUrl } from '../../lib/supabase';
import type { ProjectRow } from '../../lib/types';
import { ProjectCategoryBadge } from '../portfolio/ProjectCategoryBadge';
import { AdminModal } from './AdminModal';
import {
  arrayToLines,
  btnDark,
  btnPrimary,
  btnSoft,
  ConfirmDeleteButton,
  Field,
  inputClass,
  linesToArray,
} from './AdminUi';

const NEW_CATEGORY_VALUE = '__NEW_CATEGORY__';

function emptyProject(nextOrder: number, defaultCategory: string): ProjectRow {
  return {
    id: '',
    title: '',
    category: defaultCategory,
    year: String(new Date().getFullYear()),
    role: '',
    tools: '',
    client: '',
    summary: '',
    highlights: [],
    image_url: null,
    demo_url: null,
    sort_order: nextOrder,
  };
}

interface ProjectsTabProps {
  projects: ProjectRow[];
  onProjectsChanged: (next: ProjectRow[]) => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function ProjectsTab({ projects, onProjectsChanged, notify }: ProjectsTabProps) {
  const [editing, setEditing] = useState<ProjectRow | null>(null);
  const [customCategoryMode, setCustomCategoryMode] = useState(false);
  const [customCategoryText, setCustomCategoryText] = useState('');
  const [highlightsText, setHighlightsText] = useState('');
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const sorted = [...projects].sort((a, b) => a.sort_order - b.sort_order);

  const categoryOptions = useMemo(
    () =>
      collectProjectCategories(projects, {
        includeDefaults: true,
        extra: editing && !customCategoryMode ? [editing.category] : undefined,
      }),
    [projects, editing, customCategoryMode]
  );

  const selectedCategoryValue = useMemo(() => {
    if (!editing) return '';
    return (
      categoryOptions.find((c) => isSameCategory(c, editing.category)) ||
      normalizeCategoryName(editing.category) ||
      categoryOptions[0] ||
      ''
    );
  }, [categoryOptions, editing]);

  function openNew() {
    const defaultCategory = categoryOptions[0] || DEFAULT_PROJECT_CATEGORIES[0];
    const p = emptyProject(sorted.length + 1, defaultCategory);
    setEditing(p);
    setCustomCategoryMode(false);
    setCustomCategoryText('');
    setHighlightsText('');
    setIsNew(true);
  }

  function openEdit(item: ProjectRow) {
    setEditing({ ...item, category: normalizeCategoryName(item.category) });
    setCustomCategoryMode(false);
    setCustomCategoryText('');
    setHighlightsText(arrayToLines(item.highlights));
    setIsNew(false);
  }

  function cancelEdit() {
    setEditing(null);
    setCustomCategoryMode(false);
    setCustomCategoryText('');
    setIsNew(false);
  }

  async function handleUploadThumb(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    setUploading(true);
    try {
      const publicUrl = await uploadPortfolioImage(file, 'projects');
      setEditing({ ...editing, image_url: publicUrl });
      notify('success', 'Thumbnail berhasil diunggah ke portfolio-media. Klik Simpan Karya.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal upload thumbnail.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    const finalCategory = normalizeCategoryName(
      customCategoryMode ? customCategoryText : editing.category
    );
    if (!finalCategory) {
      notify('error', 'Kategori karya tidak boleh kosong. Pilih kategori atau tulis nama kategori baru.');
      return;
    }
    setSaving(true);
    try {
      const saved = await upsertProject({
        ...editing,
        category: finalCategory,
        highlights: linesToArray(highlightsText),
      });
      const exists = projects.some((p) => p.id === saved.id);
      const next = exists
        ? projects.map((p) => (p.id === saved.id ? saved : p))
        : [...projects, saved];
      onProjectsChanged(next.sort((a, b) => a.sort_order - b.sort_order));
      notify('success', `Karya "${saved.title}" berhasil disimpan.`);
      cancelEdit();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menyimpan karya.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setSaving(true);
    try {
      await deleteProject(id);
      onProjectsChanged(projects.filter((p) => p.id !== id));
      if (editing?.id === id) cancelEdit();
      notify('success', 'Karya dihapus dari Supabase.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menghapus karya.');
    } finally {
      setSaving(false);
    }
  }

  async function handleMove(index: number, delta: -1 | 1) {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= sorted.length) return;
    const a = sorted[index];
    const b = sorted[targetIdx];
    setSaving(true);
    try {
      await swapProjectOrder(a, b);
      const newOrderA = a.sort_order === b.sort_order ? b.sort_order + 1 : b.sort_order;
      const newOrderB = a.sort_order;
      const next = projects
        .map((p) => {
          if (p.id === a.id) return { ...p, sort_order: newOrderA };
          if (p.id === b.id) return { ...p, sort_order: newOrderB };
          return p;
        })
        .sort((x, y) => x.sort_order - y.sort_order);
      onProjectsChanged(next);
      notify('info', 'Urutan karya diperbarui.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal mengubah urutan.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight">Manajemen Karya Pilihan</h2>
          <p className="text-xs text-[#101114]/55">
            Jika karya belum memiliki <code className="font-mono">image_url</code>, kartu di halaman depan otomatis memakai visual bawaan.
          </p>
        </div>
        <button type="button" onClick={openNew} className={btnDark}>
          <Plus className="h-4 w-4" />
          Tambah Karya
        </button>
      </div>

      <AdminModal
        open={Boolean(editing)}
        title={isNew ? 'Tambah Karya Baru' : `Edit Karya: ${editing?.title || ''}`}
        subtitle="Isi detail karya dan kategori (bisa pilih dari daftar atau tambah baru)."
        onClose={cancelEdit}
        onSubmit={handleSave}
        busy={saving || uploading}
        maxWidthClass="max-w-3xl"
        footer={
          <>
            <button type="button" onClick={cancelEdit} className={btnSoft}>
              Batal
            </button>
            <button type="submit" disabled={saving || uploading} className={btnPrimary}>
              <Save className="h-4 w-4" />
              {saving ? 'Menyimpan...' : 'Simpan Karya'}
            </button>
          </>
        }
      >
        {editing ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="ID Unik (Slug)" hint="Contoh: rawalo-anyami (huruf kecil & tanda hubung)">
              <input
                type="text"
                value={editing.id}
                disabled={!isNew}
                onChange={(e) => setEditing({ ...editing, id: e.target.value })}
                placeholder="nama-proyek-2026"
                className={`${inputClass} disabled:opacity-60 font-mono text-xs`}
                required
              />
            </Field>
            <Field label="Urutan Tampil (sort_order)">
              <input
                type="number"
                min={1}
                value={editing.sort_order}
                onChange={(e) =>
                  setEditing({ ...editing, sort_order: parseInt(e.target.value, 10) || 1 })
                }
                className={inputClass}
              />
            </Field>
            <Field label="Judul Karya">
              <input
                type="text"
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className={inputClass}
                required
              />
            </Field>
            <Field
              label="Kategori"
              hint={
                customCategoryMode
                  ? 'Ketik nama kategori bebas (contoh: IoT & Hardware)'
                  : 'Otomatis menggabungkan preset bawaan dan kategori karya di Supabase'
              }
            >
              {customCategoryMode ? (
                <div className="space-y-2">
                  <input
                    type="text"
                    autoFocus
                    value={customCategoryText}
                    onChange={(e) => setCustomCategoryText(e.target.value)}
                    placeholder="Contoh: IoT & Hardware"
                    className={inputClass}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setCustomCategoryMode(false);
                      setCustomCategoryText('');
                    }}
                    className="text-xs font-bold text-[#0061ff] hover:underline cursor-pointer"
                  >
                    ← Pilih dari daftar kategori
                  </button>
                </div>
              ) : (
                <select
                  value={selectedCategoryValue}
                  onChange={(e) => {
                    if (e.target.value === NEW_CATEGORY_VALUE) {
                      setCustomCategoryMode(true);
                      setCustomCategoryText('');
                      return;
                    }
                    setEditing({ ...editing, category: e.target.value });
                  }}
                  className={inputClass}
                  required
                >
                  {categoryOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                  <option value={NEW_CATEGORY_VALUE}>+ Tambah kategori baru...</option>
                </select>
              )}
            </Field>
            <Field label="Tahun">
              <input
                type="text"
                value={editing.year}
                onChange={(e) => setEditing({ ...editing, year: e.target.value })}
                placeholder="2026"
                className={inputClass}
              />
            </Field>
            <Field label="Peran">
              <input
                type="text"
                value={editing.role}
                onChange={(e) => setEditing({ ...editing, role: e.target.value })}
                placeholder="Colorist & Video Editor"
                className={inputClass}
              />
            </Field>
            <Field label="Tools">
              <input
                type="text"
                value={editing.tools}
                onChange={(e) => setEditing({ ...editing, tools: e.target.value })}
                placeholder="Blender, Adobe Premiere Pro"
                className={inputClass}
              />
            </Field>
            <Field label="Klien / Konteks">
              <input
                type="text"
                value={editing.client}
                onChange={(e) => setEditing({ ...editing, client: e.target.value })}
                className={inputClass}
              />
            </Field>
            <div className="md:col-span-2">
              <Field label="URL Demo / Tautan Karya (Opsional)">
                <input
                  type="url"
                  value={editing.demo_url || ''}
                  onChange={(e) =>
                    setEditing({ ...editing, demo_url: e.target.value || null })
                  }
                  placeholder="https://..."
                  className={inputClass}
                />
              </Field>
            </div>
            <div className="md:col-span-2">
              <Field label="Ringkasan Karya">
                <textarea
                  rows={3}
                  value={editing.summary}
                  onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
                  className={inputClass}
                />
              </Field>
            </div>
            <div className="md:col-span-2">
              <Field label="Highlight Poin (satu poin per baris)">
                <textarea
                  rows={4}
                  value={highlightsText}
                  onChange={(e) => setHighlightsText(e.target.value)}
                  placeholder="Poin 1&#10;Poin 2&#10;Poin 3"
                  className={inputClass}
                />
              </Field>
            </div>

            <div className="md:col-span-2 rounded-2xl border border-[#101114]/10 bg-[#fbfbfc] p-4 flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="h-24 w-36 shrink-0 rounded-xl overflow-hidden bg-[#eceef2] grid place-items-center text-[#101114]/35 border border-[#101114]/10">
                {safeUrl(editing.image_url) ? (
                  <img
                    src={safeUrl(editing.image_url)}
                    alt="Thumbnail"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ImageIcon className="h-6 w-6" />
                )}
              </div>
              <div className="space-y-2 flex-1">
                <div className="text-xs font-bold uppercase tracking-wider text-[#101114]/60">
                  Thumbnail Karya (portfolio-media)
                </div>
                <p className="text-xs text-[#101114]/55">
                  Opsional — upload gambar untuk mengganti kotak visual bawaan pada kartu karya ini.
                </p>
                <div className="flex flex-wrap gap-2">
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handleUploadThumb}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileRef.current?.click()}
                    className={btnSoft}
                  >
                    <Upload className="h-4 w-4" />
                    {uploading ? 'Mengunggah...' : 'Upload Thumbnail'}
                  </button>
                  {editing.image_url ? (
                    <button
                      type="button"
                      onClick={() => setEditing({ ...editing, image_url: null })}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#101114]/10 px-3.5 py-2 text-xs font-semibold text-[#101114]/70 hover:bg-white cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Pakai Visual Bawaan
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </AdminModal>

      <div className="grid grid-cols-1 gap-3">
        {sorted.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#101114]/20 bg-white p-10 text-center text-sm text-[#101114]/55">
            Belum ada data karya di Supabase. Klik <b>Tambah Karya</b> untuk menambahkan proyek baru.
          </div>
        ) : (
          sorted.map((item, idx) => (
            <div
              key={item.id}
              className="rounded-2xl border border-[#101114]/10 bg-white p-4 flex flex-col sm:flex-row sm:items-center gap-4 shadow-xs"
            >
              <div className="h-20 w-28 shrink-0 overflow-hidden rounded-xl bg-[#f3f3f5] grid place-items-center border border-[#101114]/8">
                {safeUrl(item.image_url) ? (
                  <img
                    src={safeUrl(item.image_url)}
                    alt={item.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-[11px] font-bold text-[#101114]/40 text-center px-2">
                    Visual Bawaan
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                  <span className="rounded-full bg-[#eef4ff] px-2.5 py-0.5 text-[#0061ff]">
                    #{item.sort_order}
                  </span>
                  <ProjectCategoryBadge category={item.category} className="py-0.5" />
                  <span className="text-[#101114]/35">·</span>
                  <span className="text-[#101114]/55">{item.year}</span>
                </div>
                <h3 className="font-extrabold text-base mt-1 truncate">{item.title}</h3>
                <p className="text-xs text-[#101114]/60 mt-0.5 line-clamp-1">{item.summary}</p>
                {safeUrl(item.demo_url) ? (
                  <a
                    href={safeUrl(item.demo_url)}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#0061ff] hover:underline"
                  >
                    Tautan Demo <ExternalLink className="h-3 w-3" />
                  </a>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={saving || idx === 0}
                  onClick={() => handleMove(idx, -1)}
                  className="rounded-full border border-[#101114]/10 p-2 hover:bg-[#f3f3f5] disabled:opacity-35 cursor-pointer"
                  title="Naikkan urutan"
                  aria-label="Naikkan urutan"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={saving || idx === sorted.length - 1}
                  onClick={() => handleMove(idx, 1)}
                  className="rounded-full border border-[#101114]/10 p-2 hover:bg-[#f3f3f5] disabled:opacity-35 cursor-pointer"
                  title="Turunkan urutan"
                  aria-label="Turunkan urutan"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  className={btnSoft}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
                <ConfirmDeleteButton
                  disabled={saving}
                  onConfirm={() => handleDelete(item.id)}
                />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
