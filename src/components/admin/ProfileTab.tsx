import React, { useRef, useState } from 'react';
import { ExternalLink, Plus, Save, Trash2, Upload } from 'lucide-react';
import {
  deleteSocialLink,
  saveProfile,
  uploadPortfolioImage,
  upsertSocialLink,
} from '../../lib/portfolioService';
import { safeUrl } from '../../lib/supabase';
import type { ProfileRow, SocialLinkRow } from '../../lib/types';
import {
  btnDark,
  btnPrimary,
  btnSoft,
  ConfirmDeleteButton,
  Field,
  inputClass,
} from './AdminUi';

interface ProfileTabProps {
  profile: ProfileRow;
  socialLinks: SocialLinkRow[];
  onProfileSaved: (updated: ProfileRow) => void;
  onSocialChanged: (links: SocialLinkRow[]) => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function ProfileTab({
  profile,
  socialLinks,
  onProfileSaved,
  onSocialChanged,
  notify,
}: ProfileTabProps) {
  const [form, setForm] = useState<ProfileRow>(profile);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [newPlatform, setNewPlatform] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [socialBusy, setSocialBusy] = useState(false);

  React.useEffect(() => {
    setForm(profile);
  }, [profile]);

  async function handleUploadPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const publicUrl = await uploadPortfolioImage(file, 'profile');
      const next = { ...form, photo_url: publicUrl };
      setForm(next);
      const saved = await saveProfile(next);
      onProfileSaved(saved);
      notify('success', 'Foto profil berhasil diunggah ke portfolio-media dan disimpan.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Upload foto gagal.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const saved = await saveProfile(form);
      onProfileSaved(saved);
      notify('success', 'Profil & ringkasan CV berhasil disimpan ke Supabase.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menyimpan profil.');
    } finally {
      setSaving(false);
    }
  }

  async function handleAddSocial(e: React.FormEvent) {
    e.preventDefault();
    if (!newPlatform.trim() || !newUrl.trim()) {
      notify('error', 'Platform dan URL wajib diisi.');
      return;
    }
    setSocialBusy(true);
    try {
      const created = await upsertSocialLink({
        id: '',
        platform: newPlatform.trim(),
        url: newUrl.trim(),
        sort_order: socialLinks.length + 1,
      });
      onSocialChanged([...socialLinks, created]);
      setNewPlatform('');
      setNewUrl('');
      notify('success', `Tautan ${created.platform} ditambahkan.`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menambah tautan sosial.');
    } finally {
      setSocialBusy(false);
    }
  }

  async function handleDeleteSocial(id: string) {
    setSocialBusy(true);
    try {
      await deleteSocialLink(id);
      onSocialChanged(socialLinks.filter((s) => s.id !== id));
      notify('success', 'Tautan media sosial dihapus.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menghapus tautan.');
    } finally {
      setSocialBusy(false);
    }
  }

  const photoSrc = safeUrl(form.photo_url);

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSaveProfile}
        className="rounded-3xl border border-[#101114]/10 bg-white p-6 md:p-8 shadow-xs space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-[#101114]/10">
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full bg-[#101114] text-white grid place-items-center text-2xl font-extrabold border-2 border-[#101114]/10">
            {photoSrc ? (
              <img
                src={photoSrc}
                alt={form.full_name}
                className="h-full w-full object-cover"
              />
            ) : (
              <span>
                {(form.nickname || form.full_name || 'D').slice(0, 1).toUpperCase()}
                <span className="text-[#c6f135]">.</span>
              </span>
            )}
          </div>
          <div className="space-y-2">
            <h2 className="text-lg font-extrabold tracking-tight">Foto Profil</h2>
            <p className="text-xs text-[#101114]/55">
              Upload ke bucket publik <code className="font-mono">portfolio-media</code> (JPG/PNG/WebP, maks 5 MB). Jika kosong, otomatis memakai inisial.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleUploadPhoto}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
                className={btnSoft}
              >
                <Upload className="h-4 w-4" />
                {uploading ? 'Mengunggah...' : 'Upload Foto Baru'}
              </button>
              {form.photo_url ? (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, photo_url: null })}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#101114]/10 px-3.5 py-2 text-xs font-semibold text-[#101114]/70 hover:bg-[#f3f3f5] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Kembali ke Inisial
                </button>
              ) : null}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Nama Lengkap">
            <input
              type="text"
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              className={inputClass}
              required
            />
          </Field>
          <Field label="Nama Panggilan">
            <input
              type="text"
              value={form.nickname}
              onChange={(e) => setForm({ ...form, nickname: e.target.value })}
              className={inputClass}
            />
          </Field>
          <div className="md:col-span-2">
            <Field label="Headline / Peran Utama">
              <input
                type="text"
                value={form.headline}
                onChange={(e) => setForm({ ...form, headline: e.target.value })}
                className={inputClass}
              />
            </Field>
          </div>
          <Field label="Email Publik (tampil di CV & Kontak)">
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="No. WhatsApp (tampil di CV & Kontak)">
            <input
              type="tel"
              placeholder="085726038795"
              value={form.whatsapp}
              onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
              className={inputClass}
            />
          </Field>
          <div className="md:col-span-2">
            <Field label="Domisili / Lokasi">
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className={inputClass}
              />
            </Field>
          </div>
          <Field label="Universitas">
            <input
              type="text"
              value={form.university}
              onChange={(e) => setForm({ ...form, university: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Program Studi">
            <input
              type="text"
              value={form.major}
              onChange={(e) => setForm({ ...form, major: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Kelas & Semester">
            <input
              type="text"
              value={form.class_semester}
              onChange={(e) => setForm({ ...form, class_semester: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="NIM">
            <input
              type="text"
              value={form.nim}
              onChange={(e) => setForm({ ...form, nim: e.target.value })}
              className={inputClass}
            />
          </Field>
          <div className="md:col-span-2">
            <Field label="Ringkasan Profil / Bio (juga dipakai di CV Formal)">
              <textarea
                rows={4}
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                className={inputClass}
              />
            </Field>
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className={btnPrimary}>
            <Save className="h-4 w-4" />
            {saving ? 'Menyimpan...' : 'Simpan Profil'}
          </button>
        </div>
      </form>

      {/* Social Links Manager */}
      <div className="rounded-3xl border border-[#101114]/10 bg-white p-6 md:p-8 shadow-xs space-y-5">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight">Tautan Media Sosial</h2>
          <p className="text-xs text-[#101114]/55 mt-1">
            Ditampilkan di footer portofolio dan disinkronkan dari tabel <code className="font-mono">social_links</code>.
          </p>
        </div>

        <div className="divide-y divide-[#101114]/8 rounded-2xl border border-[#101114]/10 overflow-hidden">
          {socialLinks.length === 0 ? (
            <div className="p-4 text-sm text-[#101114]/50">Belum ada tautan sosial tersimpan.</div>
          ) : (
            socialLinks.map((link) => (
              <div
                key={link.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#fbfbfc]"
              >
                <div className="min-w-0">
                  <div className="font-bold text-sm">{link.platform}</div>
                  <a
                    href={safeUrl(link.url) || '#'}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-[#0061ff] hover:underline break-all"
                  >
                    {link.url}
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                </div>
                <ConfirmDeleteButton
                  disabled={socialBusy}
                  onConfirm={() => handleDeleteSocial(link.id)}
                />
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleAddSocial} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4">
            <Field label="Platform">
              <input
                type="text"
                placeholder="Instagram, GitHub, LinkedIn..."
                value={newPlatform}
                onChange={(e) => setNewPlatform(e.target.value)}
                className={inputClass}
              />
            </Field>
          </div>
          <div className="md:col-span-6">
            <Field label="URL Tautan">
              <input
                type="url"
                placeholder="https://..."
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                className={inputClass}
              />
            </Field>
          </div>
          <div className="md:col-span-2">
            <button type="submit" disabled={socialBusy} className={`${btnDark} w-full`}>
              <Plus className="h-4 w-4" />
              Tambah
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
