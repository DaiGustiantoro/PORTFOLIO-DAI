import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileEdit,
  Link2,
  Loader2,
  Pencil,
  Plus,
  Save,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  deleteAchievement,
  fetchAdminAchievements,
  upsertAchievement,
} from '../../lib/portfolioService';
import { safeUrl, supabase } from '../../lib/supabase';
import type { AchievementRow, AchievementStatus } from '../../lib/types';
import {
  btnDark,
  btnPrimary,
  btnSoft,
  ConfirmDeleteButton,
  Field,
  inputClass,
} from './AdminUi';

interface AchievementsTabProps {
  achievements: AchievementRow[];
  onAchievementsChanged: (next: AchievementRow[]) => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

interface SyncAchievementsResponse {
  message?: string;
  inserted_count?: number;
  skipped_count?: number;
  error?: string;
}

type AiActionMode = 'search' | 'parse' | null;

interface AiFeedback {
  kind: 'success' | 'error' | 'info';
  text: string;
  insertedCount?: number;
  skippedCount?: number;
}

async function extractFunctionErrorMessage(error: unknown): Promise<string> {
  if (error && typeof error === 'object') {
    const errObj = error as { message?: string; context?: unknown };
    const ctx = errObj.context;
    if (
      ctx &&
      typeof ctx === 'object' &&
      'json' in ctx &&
      typeof (ctx as { json?: unknown }).json === 'function'
    ) {
      try {
        const res = ctx as { clone?: () => Response; json: () => Promise<unknown> };
        const reader = typeof res.clone === 'function' ? res.clone() : res;
        const body = (await reader.json()) as Record<string, unknown> | null;
        if (body) {
          if (typeof body.error === 'string' && body.error.trim()) return body.error.trim();
          if (typeof body.message === 'string' && body.message.trim()) return body.message.trim();
        }
      } catch {
        // Abaikan jika response error bukan JSON valid, gunakan fallback di bawah
      }
    }
    if (typeof errObj.message === 'string' && errObj.message.trim()) {
      return errObj.message.trim();
    }
  }
  return 'Gagal menghubungi fungsi smart-handler. Pastikan Edge Function sudah aktif.';
}

function isHttpUrl(url: string | null | undefined): string {
  const safe = safeUrl(url);
  return safe && (safe.startsWith('http://') || safe.startsWith('https://')) ? safe : '';
}

export function AchievementsTab({
  achievements,
  onAchievementsChanged,
  notify,
}: AchievementsTabProps) {
  const [editing, setEditing] = useState<AchievementRow | null>(null);
  const [busy, setBusy] = useState(false);

  // State untuk panel Asisten AI Pencapaian
  const [focus, setFocus] = useState('');
  const [inputText, setInputText] = useState('');
  const [parseValidation, setParseValidation] = useState<string | null>(null);
  const [aiModeBusy, setAiModeBusy] = useState<AiActionMode>(null);
  const [aiFeedback, setAiFeedback] = useState<AiFeedback | null>(null);

  const aiBusy = aiModeBusy !== null;

  async function refreshAchievementsNewestDraftFirst(previousIds: Set<string>) {
    const latest = await fetchAdminAchievements();
    const newlyAdded = latest
      .filter((row) => !previousIds.has(row.id))
      .sort((a, b) => (a.status === 'draft' ? -1 : 1) - (b.status === 'draft' ? -1 : 1));
    const existing = latest.filter((row) => previousIds.has(row.id));
    onAchievementsChanged([...newlyAdded, ...existing]);
  }

  async function handleAiSearch(e: React.FormEvent) {
    e.preventDefault();
    if (aiBusy) return;
    setAiFeedback(null);
    setParseValidation(null);
    setAiModeBusy('search');
    const previousIds = new Set(achievements.map((a) => a.id));

    try {
      const { data, error } = await supabase.functions.invoke<SyncAchievementsResponse>(
        'smart-handler',
        {
          body: { mode: 'search', focus: focus.trim() },
        }
      );

      if (error) {
        const msg = await extractFunctionErrorMessage(error);
        setAiFeedback({ kind: 'error', text: msg });
        notify('error', msg);
        return;
      }

      if (data?.error) {
        setAiFeedback({ kind: 'error', text: data.error });
        notify('error', data.error);
        return;
      }

      const insertedCount =
        typeof data?.inserted_count === 'number' ? data.inserted_count : undefined;
      const skippedCount =
        typeof data?.skipped_count === 'number' ? data.skipped_count : undefined;
      const baseMsg =
        data?.message?.trim() ||
        (insertedCount && insertedCount > 0
          ? `${insertedCount} pencapaian baru berhasil ditambahkan sebagai Draft.`
          : 'Pencarian selesai. Tidak ada pencapaian baru yang ditemukan.');

      setAiFeedback({
        kind: insertedCount && insertedCount > 0 ? 'success' : 'info',
        text: baseMsg,
        insertedCount,
        skippedCount,
      });
      notify(insertedCount && insertedCount > 0 ? 'success' : 'info', baseMsg);

      if (insertedCount && insertedCount > 0) {
        try {
          await refreshAchievementsNewestDraftFirst(previousIds);
        } catch (refreshErr) {
          const refreshMsg =
            refreshErr instanceof Error
              ? `Data masuk ke Draft, namun gagal memuat ulang daftar: ${refreshErr.message}`
              : 'Data masuk ke Draft, namun gagal memuat ulang daftar.';
          setAiFeedback({
            kind: 'info',
            text: `${baseMsg} (${refreshMsg})`,
            insertedCount,
            skippedCount,
          });
          notify('info', refreshMsg);
        }
      }
    } catch (err) {
      const msg = await extractFunctionErrorMessage(err);
      setAiFeedback({ kind: 'error', text: msg });
      notify('error', msg);
    } finally {
      setAiModeBusy(null);
    }
  }

  async function handleAiParse(e: React.FormEvent) {
    e.preventDefault();
    if (aiBusy) return;
    const trimmed = inputText.trim();
    if (!trimmed) {
      setParseValidation(
        'Mohon tempel tautan berita/sertifikat atau teks pengumuman terlebih dahulu.'
      );
      return;
    }

    setParseValidation(null);
    setAiFeedback(null);
    setAiModeBusy('parse');
    const previousIds = new Set(achievements.map((a) => a.id));

    try {
      const { data, error } = await supabase.functions.invoke<SyncAchievementsResponse>(
        'smart-handler',
        {
          body: { mode: 'parse', inputText: trimmed },
        }
      );

      if (error) {
        const msg = await extractFunctionErrorMessage(error);
        setAiFeedback({ kind: 'error', text: msg });
        notify('error', msg);
        return;
      }

      if (data?.error) {
        setAiFeedback({ kind: 'error', text: data.error });
        notify('error', data.error);
        return;
      }

      const insertedCount =
        typeof data?.inserted_count === 'number' ? data.inserted_count : undefined;
      const skippedCount =
        typeof data?.skipped_count === 'number' ? data.skipped_count : undefined;
      const baseMsg =
        data?.message?.trim() ||
        (insertedCount && insertedCount > 0
          ? `${insertedCount} pencapaian berhasil diekstrak ke Draft.`
          : 'Ekstraksi selesai. Tidak ada item baru yang masuk.');

      setAiFeedback({
        kind: insertedCount && insertedCount > 0 ? 'success' : 'info',
        text: baseMsg,
        insertedCount,
        skippedCount,
      });
      notify(insertedCount && insertedCount > 0 ? 'success' : 'info', baseMsg);

      if (insertedCount && insertedCount > 0) {
        setInputText('');
        try {
          await refreshAchievementsNewestDraftFirst(previousIds);
        } catch (refreshErr) {
          const refreshMsg =
            refreshErr instanceof Error
              ? `Data masuk ke Draft, namun gagal memuat ulang daftar: ${refreshErr.message}`
              : 'Data masuk ke Draft, namun gagal memuat ulang daftar.';
          setAiFeedback({
            kind: 'info',
            text: `${baseMsg} (${refreshMsg})`,
            insertedCount,
            skippedCount,
          });
          notify('info', refreshMsg);
        }
      }
    } catch (err) {
      const msg = await extractFunctionErrorMessage(err);
      setAiFeedback({ kind: 'error', text: msg });
      notify('error', msg);
    } finally {
      setAiModeBusy(null);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    try {
      const saved = await upsertAchievement(editing);
      const exists = achievements.some((a) => a.id === saved.id);
      const next = exists
        ? achievements.map((a) => (a.id === saved.id ? saved : a))
        : [saved, ...achievements];
      onAchievementsChanged(next);
      setEditing(null);
      notify('success', `Pencapaian "${saved.title}" disimpan (${saved.status}).`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menyimpan pencapaian.');
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleStatus(item: AchievementRow) {
    const nextStatus: AchievementStatus = item.status === 'published' ? 'draft' : 'published';
    setBusy(true);
    try {
      const saved = await upsertAchievement({ ...item, status: nextStatus });
      onAchievementsChanged(achievements.map((a) => (a.id === saved.id ? saved : a)));
      notify(
        'info',
        nextStatus === 'published'
          ? `"${saved.title}" dipublikasikan ke halaman depan & CV.`
          : `"${saved.title}" diubah menjadi Draft (tersembunyi dari publik).`
      );
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal mengubah status.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: string) {
    setBusy(true);
    try {
      await deleteAchievement(id);
      onAchievementsChanged(achievements.filter((a) => a.id !== id));
      notify('success', 'Pencapaian dihapus.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menghapus pencapaian.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight">Pencapaian &amp; Sertifikasi</h2>
          <p className="text-xs text-[#101114]/55">
            Hanya item berstatus <b>Published</b> yang tampil di halaman depan dan CV Formal A4.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              id: '',
              title: '',
              issuer: '',
              year: String(new Date().getFullYear()),
              description: '',
              source_url: null,
              status: 'draft',
            })
          }
          className={btnDark}
        >
          <Plus className="h-4 w-4" />
          Tambah Pencapaian
        </button>
      </div>

      {/* Panel Asisten AI Pencapaian */}
      <section
        aria-label="Asisten AI Pencapaian"
        className="rounded-3xl border border-[#0061ff]/20 bg-white p-5 sm:p-6 shadow-xs space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#101114]/10">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#0061ff]/10 text-[#0061ff]">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold tracking-tight text-[#101114]">
                Asisten AI Pencapaian
              </h3>
              <p className="mt-0.5 text-xs text-[#101114]/60">
                Semua hasil baru otomatis masuk dengan status{' '}
                <span className="font-bold text-[#9a4a06]">Draft</span> agar bisa diperiksa terlebih
                dahulu sebelum dipublikasikan ke halaman utama dan CV.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fff4e5] px-3 py-1 text-[11px] font-bold text-[#9a4a06]">
            <FileEdit className="h-3 w-3" />
            Masuk sebagai Draft
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Mode 1 — Cari Otomatis di Web */}
          <form
            onSubmit={handleAiSearch}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-[#101114]/10 bg-[#fbfbfc] p-4 sm:p-5"
          >
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Search className="h-4 w-4 text-[#0061ff]" />
                <h4 className="text-sm font-extrabold text-[#101114]">
                  Mode 1 — Cari Otomatis di Web
                </h4>
              </div>
              <Field
                label="Fokus / Kata Kunci (Opsional)"
                hint="Kosongkan untuk pencarian umum, atau persempit topik yang ingin dicek."
              >
                <input
                  type="text"
                  value={focus}
                  disabled={aiBusy}
                  onChange={(e) => setFocus(e.target.value)}
                  placeholder="Contoh: berita Universitas Amikom Purwokerto, sertifikasi BNSP, lomba komik strip, LinkedIn, GitHub"
                  className={inputClass}
                />
              </Field>
            </div>

            <div className="flex justify-end">
              <button type="submit" disabled={aiBusy} className={btnPrimary}>
                {aiModeBusy === 'search' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    AI sedang mencari...
                  </>
                ) : (
                  <>
                    <Search className="h-4 w-4" />
                    Cari Pencapaian Baru
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Mode 2 — Ekstrak dari Link / Teks */}
          <form
            onSubmit={handleAiParse}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-[#101114]/10 bg-[#fbfbfc] p-4 sm:p-5"
          >
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Link2 className="h-4 w-4 text-[#0061ff]" />
                <h4 className="text-sm font-extrabold text-[#101114]">
                  Mode 2 — Ekstrak dari Link / Teks
                </h4>
              </div>
              <Field label="URL atau Teks Pengumuman">
                <textarea
                  rows={3}
                  value={inputText}
                  disabled={aiBusy}
                  onChange={(e) => {
                    setInputText(e.target.value);
                    if (parseValidation) setParseValidation(null);
                  }}
                  placeholder="Tempel URL berita/sertifikat (https://...) atau teks pengumuman lomba/sertifikasi..."
                  className={`${inputClass} resize-y`}
                />
                {parseValidation ? (
                  <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-[#c62828]">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {parseValidation}
                  </p>
                ) : null}
              </Field>
            </div>

            <div className="flex justify-end">
              <button type="submit" disabled={aiBusy} className={btnDark}>
                {aiModeBusy === 'parse' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    AI sedang mengekstrak...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Ekstrak ke Draft
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Banner hasil / error dari Edge Function */}
        {aiFeedback ? (
          <div
            role={aiFeedback.kind === 'error' ? 'alert' : 'status'}
            className={`flex items-start justify-between gap-3 rounded-2xl border px-4 py-3 text-xs sm:text-sm ${
              aiFeedback.kind === 'error'
                ? 'border-[#c62828]/25 bg-[#fff1f0] text-[#9b1c1c]'
                : aiFeedback.kind === 'success'
                ? 'border-[#0b8a44]/25 bg-[#e8f8ef] text-[#086b34]'
                : 'border-[#0061ff]/20 bg-[#eef4ff] text-[#0044b3]'
            }`}
          >
            <div className="flex items-start gap-2.5 min-w-0">
              {aiFeedback.kind === 'error' ? (
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1 min-w-0">
                <p className="font-semibold break-words">{aiFeedback.text}</p>
                {typeof aiFeedback.insertedCount === 'number' ||
                typeof aiFeedback.skippedCount === 'number' ? (
                  <p className="text-[11px] opacity-85 font-medium">
                    {typeof aiFeedback.insertedCount === 'number'
                      ? `Masuk Draft: ${aiFeedback.insertedCount}`
                      : ''}
                    {typeof aiFeedback.insertedCount === 'number' &&
                    typeof aiFeedback.skippedCount === 'number'
                      ? ' • '
                      : ''}
                    {typeof aiFeedback.skippedCount === 'number'
                      ? `Dilewati (duplikat / tidak relevan): ${aiFeedback.skippedCount}`
                      : ''}
                  </p>
                ) : null}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAiFeedback(null)}
              aria-label="Tutup pemberitahuan"
              className="rounded-full p-1 hover:bg-black/5 cursor-pointer shrink-0"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : null}
      </section>

      {editing ? (
        <form
          onSubmit={handleSave}
          className="rounded-3xl border border-[#0061ff]/25 bg-white p-6 md:p-7 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#101114]/10">
            <h3 className="text-base font-extrabold">
              {editing.id ? 'Edit Pencapaian' : 'Tambah Pencapaian / Sertifikasi'}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-full p-2 text-[#101114]/60 hover:bg-[#f3f3f5] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <Field label="Judul Sertifikasi / Penghargaan">
                <input
                  type="text"
                  required
                  value={editing.title}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  className={inputClass}
                />
              </Field>
            </div>
            <Field label="Penerbit / Penyelenggara">
              <input
                type="text"
                required
                value={editing.issuer}
                onChange={(e) => setEditing({ ...editing, issuer: e.target.value })}
                className={inputClass}
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Tahun / Bulan">
                <input
                  type="text"
                  value={editing.year}
                  onChange={(e) => setEditing({ ...editing, year: e.target.value })}
                  placeholder="2026"
                  className={inputClass}
                />
              </Field>
              <Field label="Status Publikasi">
                <select
                  value={editing.status}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      status: e.target.value === 'published' ? 'published' : 'draft',
                    })
                  }
                  className={inputClass}
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                </select>
              </Field>
            </div>
            <div className="md:col-span-2">
              <Field label="Deskripsi Singkat">
                <textarea
                  rows={3}
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className={inputClass}
                />
              </Field>
            </div>
            <div className="md:col-span-2">
              <Field
                label="Source URL / Link Sertifikat (Opsional)"
                hint="Tautan diawali http:// atau https:// akan ditampilkan sebagai tombol Lihat Sumber."
              >
                <input
                  type="url"
                  value={editing.source_url || ''}
                  onChange={(e) =>
                    setEditing({ ...editing, source_url: e.target.value || null })
                  }
                  placeholder="https://..."
                  className={inputClass}
                />
              </Field>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(null)} className={btnSoft}>
              Batal
            </button>
            <button type="submit" disabled={busy} className={btnPrimary}>
              <Save className="h-4 w-4" />
              Simpan
            </button>
          </div>
        </form>
      ) : null}

      <div className="grid grid-cols-1 gap-3">
        {achievements.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#101114]/20 bg-white p-10 text-center text-sm text-[#101114]/55">
            Belum ada data pencapaian di Supabase.
          </div>
        ) : (
          achievements.map((item) => {
            const isPub = item.status === 'published';
            const srcHref = isHttpUrl(item.source_url);
            return (
              <div
                key={item.id}
                className="rounded-2xl border border-[#101114]/10 bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide ${
                        isPub
                          ? 'bg-[#e8f8ef] text-[#0b8a44]'
                          : 'bg-[#fff4e5] text-[#b45309]'
                      }`}
                    >
                      {isPub ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <FileEdit className="h-3 w-3" />
                      )}
                      {isPub ? 'Published' : 'Draft'}
                    </span>
                    <span className="text-xs font-semibold text-[#101114]/55">{item.year}</span>
                  </div>
                  <h3 className="font-extrabold text-base">{item.title}</h3>
                  <div className="text-xs font-semibold text-[#0061ff]">{item.issuer}</div>
                  <p className="text-xs text-[#101114]/65">{item.description}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {srcHref ? (
                    <a
                      href={srcHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#101114]/15 bg-[#fbfbfc] px-3.5 py-2 text-xs font-bold text-[#101114]/80 transition hover:border-[#0061ff]/40 hover:bg-[#eef4ff] hover:text-[#0061ff]"
                    >
                      Lihat Sumber
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : null}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleToggleStatus(item)}
                    className={`rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer ${
                      isPub
                        ? 'bg-[#fff4e5] text-[#9a4a06] hover:bg-[#ffe8c7]'
                        : 'bg-[#e8f8ef] text-[#0a7a3c] hover:bg-[#d2f2df]'
                    }`}
                  >
                    {isPub ? 'Unpublish' : 'Publish'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing({ ...item })}
                    className={btnSoft}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <ConfirmDeleteButton
                    disabled={busy}
                    onConfirm={() => handleDelete(item.id)}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
