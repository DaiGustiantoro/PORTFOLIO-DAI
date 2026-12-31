import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  FileDown,
  Image as ImageIcon,
  Maximize2,
  Printer,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  UserCheck,
} from 'lucide-react';
import { downloadFormalCvDoc, triggerPrintFormalCv } from '../../lib/cvExport';
import { DEFAULT_CV_SETTINGS, normalizeCvSettings } from '../../lib/cvSettings';
import {
  compressCvPhoto,
  formatFileSizeId,
  formatStorageUploadError,
} from '../../lib/imageCompression';
import { saveCvSettings, uploadPortfolioImage } from '../../lib/portfolioService';
import { safeUrl } from '../../lib/supabase';
import type {
  CvFontFamily,
  CvFontSize,
  CvLanguage,
  CvSectionsVisibility,
  CvSettings,
  PortfolioBundle,
} from '../../lib/types';
import { CvScaleFrame } from '../cv/CvScaleFrame';
import { FormalCvSheet } from '../cv/FormalCvSheet';
import { AdminModal } from './AdminModal';
import { btnDark, btnPrimary, btnSoft, Field, inputClass } from './AdminUi';

interface CvSettingsTabProps {
  bundle: PortfolioBundle;
  onSettingsSaved: (settings: CvSettings) => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

const SECTION_TOGGLES: { key: keyof CvSectionsVisibility; label: string }[] = [
  { key: 'summary', label: 'Bio / Profil' },
  { key: 'education', label: 'Pendidikan' },
  { key: 'certifications', label: 'Sertifikasi' },
  { key: 'organizations', label: 'Organisasi' },
  { key: 'experience', label: 'Pengalaman' },
  { key: 'projects', label: 'Proyek Pilihan' },
  { key: 'skills', label: 'Keahlian & Tools' },
  { key: 'achievements', label: 'Penghargaan & Prestasi' },
  { key: 'activities', label: 'Kegiatan & Kontribusi' },
  { key: 'social_links', label: 'Tautan Profil' },
];

export function CvSettingsTab({ bundle, onSettingsSaved, notify }: CvSettingsTabProps) {
  const [settings, setSettings] = useState<CvSettings>(() =>
    normalizeCvSettings(bundle.profile.cv_settings)
  );
  const [saving, setSaving] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [overflowPx, setOverflowPx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    setSettings(normalizeCvSettings(bundle.profile.cv_settings));
  }, [bundle.profile.cv_settings]);

  const sortedProjects = useMemo(
    () => [...bundle.projects].sort((a, b) => a.sort_order - b.sort_order),
    [bundle.projects]
  );

  const publishedAchievements = useMemo(
    () => bundle.achievements.filter((a) => a.status === 'published'),
    [bundle.achievements]
  );

  const previewBundle: PortfolioBundle = useMemo(
    () => ({
      ...bundle,
      profile: {
        ...bundle.profile,
        cv_settings: settings,
      },
    }),
    [bundle, settings]
  );

  const safeCvPhoto = safeUrl(settings.photo_url);
  const safeProfilePhoto = safeUrl(bundle.profile.photo_url);
  const activeWithPhoto = Boolean(settings.show_photo && safeCvPhoto);

  function toggleSection(key: keyof CvSectionsVisibility) {
    setSettings((prev) => ({
      ...prev,
      sections: {
        ...prev.sections,
        [key]: !(prev.sections[key] ?? true),
      },
    }));
  }

  function isProjectChecked(id: string): boolean {
    if (settings.selected_project_ids === null) return true;
    return settings.selected_project_ids.includes(id);
  }

  function toggleProject(id: string) {
    setSettings((prev) => {
      const current =
        prev.selected_project_ids === null
          ? sortedProjects.map((p) => p.id)
          : [...prev.selected_project_ids];
      const next = current.includes(id)
        ? current.filter((x) => x !== id)
        : [...current, id];
      return { ...prev, selected_project_ids: next };
    });
  }

  function isAchievementChecked(id: string): boolean {
    if (settings.selected_achievement_ids === null) return true;
    return settings.selected_achievement_ids.includes(id);
  }

  function toggleAchievement(id: string) {
    setSettings((prev) => {
      const current =
        prev.selected_achievement_ids === null
          ? publishedAchievements.map((a) => a.id)
          : [...prev.selected_achievement_ids];
      const next = current.includes(id)
        ? current.filter((x) => x !== id)
        : [...current, id];
      return { ...prev, selected_achievement_ids: next };
    });
  }

  async function handleUploadCvPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploadStatus(null);
    setCompressing(true);
    setUploading(true);
    try {
      const processed = await compressCvPhoto(file);
      setCompressing(false);

      const summaryNote = processed.compressed
        ? `Foto dikompres otomatis dari ${formatFileSizeId(processed.originalSize)} menjadi ${formatFileSizeId(processed.finalSize)}.`
        : `Foto siap dipakai (${formatFileSizeId(processed.finalSize)}).`;
      setUploadStatus(processed.compressed ? `${summaryNote} Mengunggah...` : 'Mengunggah foto...');

      const publicUrl = await uploadPortfolioImage(processed.file, 'cv');
      setSettings((prev) => ({
        ...prev,
        photo_url: publicUrl,
        show_photo: true,
      }));
      setUploadStatus(summaryNote);
      notify(
        'success',
        processed.compressed
          ? `${summaryNote} Klik Simpan Pengaturan CV untuk menyimpan.`
          : 'Foto CV berhasil diunggah. Klik Simpan Pengaturan CV untuk menyimpan.'
      );
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : 'Gagal memproses atau mengunggah foto CV.';
      const friendlyMsg = formatStorageUploadError(rawMsg);
      setUploadStatus(null);
      setUploadError(
        `${friendlyMsg} Kamu tetap bisa menempel URL gambar langsung di bawah atau klik "Pakai Foto Profil".`
      );
      notify('error', friendlyMsg);
    } finally {
      setCompressing(false);
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  function handleUseProfilePhoto() {
    if (!safeProfilePhoto) {
      notify('info', 'Belum ada foto di tab Profil. Upload foto CV atau tempel URL gambar dulu.');
      return;
    }
    setUploadError(null);
    setUploadStatus(null);
    setSettings((prev) => ({
      ...prev,
      photo_url: safeProfilePhoto,
      show_photo: true,
    }));
    notify('info', 'Foto profil dipakai untuk CV. Klik Simpan Pengaturan CV untuk menyimpan.');
  }

  function handleRemovePhoto() {
    setUploadError(null);
    setUploadStatus(null);
    setSettings((prev) => ({
      ...prev,
      photo_url: null,
      show_photo: false,
    }));
    notify('info', 'Foto CV dihapus. Pratinjau otomatis memakai layout Tanpa Foto.');
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await saveCvSettings(bundle.profile, settings);
      onSettingsSaved(res.cvSettings);
      if (res.savedToSupabase) {
        notify('success', 'Pengaturan CV berhasil disimpan ke Supabase.');
      } else {
        notify('info', res.warning || 'Pengaturan CV disimpan ke penyimpanan lokal.');
      }
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menyimpan pengaturan CV.');
    } finally {
      setSaving(false);
    }
  }

  function handleResetOverrides() {
    setUploadError(null);
    setSettings({
      ...DEFAULT_CV_SETTINGS,
      sections: { ...DEFAULT_CV_SETTINGS.sections },
    });
    notify('info', 'Pengaturan CV dikembalikan ke default (klik Simpan untuk menerapkan).');
  }

  function setLimit(
    field:
      | 'max_experiences'
      | 'max_projects'
      | 'max_certifications'
      | 'max_awards'
      | 'max_organizations',
    raw: string,
    min: number,
    max: number
  ) {
    const parsed = parseInt(raw, 10);
    const value = Number.isFinite(parsed) ? Math.max(min, Math.min(max, parsed)) : min;
    setSettings((prev) => ({ ...prev, [field]: value }));
  }

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#101114]/10 bg-white px-6 py-4 shadow-xs">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight">Editor &amp; Live Preview CV</h2>
          <p className="text-xs text-[#101114]/55 mt-0.5">
            CV ringkas 1 halaman selaras dengan gaya web. Disimpan di{' '}
            <code className="font-mono">profile.cv_settings</code> dengan cadangan localStorage.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={handleResetOverrides} className={btnSoft}>
            <RotateCcw className="h-4 w-4" />
            Reset Default
          </button>
          <button
            type="button"
            onClick={() => downloadFormalCvDoc(previewBundle)}
            className={btnSoft}
          >
            <FileDown className="h-4 w-4" />
            Unduh .doc
          </button>
          <button
            type="button"
            onClick={triggerPrintFormalCv}
            className={btnDark}
          >
            <Printer className="h-4 w-4" />
            Unduh / Cetak PDF
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className={btnPrimary}
          >
            <Save className="h-4 w-4" />
            {saving ? 'Menyimpan...' : 'Simpan Pengaturan CV'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Form Controls */}
        <form
          onSubmit={handleSave}
          className="no-print xl:col-span-6 min-w-0 space-y-5 rounded-3xl border border-[#101114]/10 bg-white p-5 sm:p-6 shadow-xs"
        >
          {/* 1. Foto Khusus CV */}
          <div className="space-y-3.5 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#101114]/10 pb-2">
              <h3 className="text-sm font-extrabold">1. Foto Khusus CV</h3>
              <label className="inline-flex items-center gap-2 text-xs font-bold text-[#101114] cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.show_photo}
                  onChange={(e) =>
                    setSettings((prev) => ({ ...prev, show_photo: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[#0061ff] shrink-0"
                />
                <span>Tampilkan Foto di CV</span>
              </label>
            </div>

            <div className="rounded-2xl border border-[#101114]/10 bg-[#fbfbfc] p-4 space-y-3">
              <div className="flex items-center gap-4">
                <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-2xl border border-[#101114]/12 bg-[#eef2f7] grid place-items-center text-[#101114]/35">
                  {safeCvPhoto ? (
                    <img
                      src={safeCvPhoto}
                      alt="Preview Foto CV"
                      className={`h-full w-full object-cover transition-opacity ${
                        settings.show_photo ? 'opacity-100' : 'opacity-40 grayscale'
                      }`}
                    />
                  ) : (
                    <ImageIcon className="h-6 w-6" />
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-2">
                  <div className="text-xs font-bold text-[#101114]">
                    {activeWithPhoto
                      ? 'Mode Header: Dengan Foto'
                      : 'Mode Header: Tanpa Foto (2 sisi seimbang)'}
                  </div>
                  <p className="text-[11px] text-[#101114]/55 leading-snug">
                    {activeWithPhoto
                      ? 'Foto tampil rounded di sisi kiri header beserta strip metrik sejajar.'
                      : 'Tidak ada kotak kosong — header otomatis mengisi lebar penuh dengan grid metrik 2×2.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,.heic,.heif"
                  onChange={handleUploadCvPhoto}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploading || compressing}
                  onClick={() => fileRef.current?.click()}
                  className={btnSoft}
                >
                  <Upload className="h-3.5 w-3.5" />
                  {compressing
                    ? 'Mengompres...'
                    : uploading
                    ? 'Mengunggah...'
                    : safeCvPhoto
                    ? 'Ganti Foto'
                    : 'Upload Foto'}
                </button>
                <button
                  type="button"
                  onClick={handleUseProfilePhoto}
                  className={btnSoft}
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  Pakai Foto Profil
                </button>
                {safeCvPhoto ? (
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#d92d20]/20 bg-white px-3.5 py-2 text-xs font-bold text-[#b42318] hover:bg-[#fef3f2] transition cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Hapus Foto
                  </button>
                ) : null}
              </div>

              {compressing ? (
                <div
                  role="status"
                  className="rounded-xl border border-[#0061ff]/20 bg-[#eef4ff] px-3 py-2 text-[11px] font-semibold text-[#0050d8]"
                >
                  Sedang mengompres foto...
                </div>
              ) : uploadStatus ? (
                <div
                  role="status"
                  className="rounded-xl border border-[#0fbf5f]/25 bg-[#f0fdf4] px-3 py-2 text-[11px] font-semibold text-[#15803d]"
                >
                  {uploadStatus}
                </div>
              ) : null}

              {uploadError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-[#d92d20]/20 bg-[#fef3f2] px-3 py-2 text-[11px] font-medium text-[#b42318]"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                  <span>{uploadError}</span>
                </div>
              ) : null}

              <Field
                label="Atau Tempel URL Foto CV (Opsional)"
                hint="Upload mendukung JPG/PNG/WebP hingga 20 MB (otomatis dikompres kalau di atas 5 MB)."
              >
                <input
                  type="url"
                  value={settings.photo_url || ''}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      photo_url: e.target.value || null,
                    }))
                  }
                  placeholder="https://..."
                  className={`${inputClass} py-2 text-xs`}
                />
              </Field>
            </div>
          </div>

          {/* 2. Identitas & Ringkasan CV */}
          <div className="space-y-3.5 pt-1">
            <div className="border-b border-[#101114]/10 pb-2">
              <h3 className="text-sm font-extrabold">2. Identitas &amp; Bio Singkat CV</h3>
              <p className="text-[11px] text-[#101114]/55">
                Kosongkan kalau kamu ingin otomatis memakai data dari tab Profil.
              </p>
            </div>

            <Field label="Nama di CV">
              <input
                type="text"
                placeholder={bundle.profile.full_name}
                value={settings.full_name}
                onChange={(e) => setSettings({ ...settings, full_name: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field
              label="Role Pill CV"
              hint="Teks pendek di dalam badge bawah nama (mis. Content Creator & 3D Animator)."
            >
              <input
                type="text"
                placeholder={bundle.profile.headline}
                value={settings.role_pill || ''}
                onChange={(e) => setSettings({ ...settings, role_pill: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field
              label="Bio Singkat CV (2–3 kalimat)"
              hint="Sebaiknya ringkas agar tetap pas 1 halaman."
            >
              <textarea
                rows={3}
                placeholder="Kosongkan untuk memakai bio ringkas dari tab Profil..."
                value={settings.summary}
                onChange={(e) => setSettings({ ...settings, summary: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field
              label="Ringkasan Kegiatan & Kontribusi (Opsional)"
              hint="Tampil di bagian bawah kolom kanan (1–2 baris)."
            >
              <textarea
                rows={2}
                placeholder="Contoh: Aktif sebagai volunteer dokumentasi acara kampus dan kolaborator proyek kreatif UMKM."
                value={settings.activities_summary || ''}
                onChange={(e) =>
                  setSettings({ ...settings, activities_summary: e.target.value })
                }
                className={inputClass}
              />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Email CV">
                <input
                  type="email"
                  placeholder={bundle.profile.email}
                  value={settings.email}
                  onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                  className={inputClass}
                />
              </Field>
              <Field label="No. HP / WA CV">
                <input
                  type="tel"
                  placeholder={bundle.profile.whatsapp}
                  value={settings.phone}
                  onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                  className={inputClass}
                />
              </Field>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Domisili CV">
                <input
                  type="text"
                  placeholder={bundle.profile.location}
                  value={settings.location}
                  onChange={(e) => setSettings({ ...settings, location: e.target.value })}
                  className={inputClass}
                />
              </Field>
              <Field label="Link Website / Portofolio">
                <input
                  type="text"
                  placeholder="https://gustiantoro.my.id"
                  value={settings.portfolio_link}
                  onChange={(e) => setSettings({ ...settings, portfolio_link: e.target.value })}
                  className={inputClass}
                />
              </Field>
            </div>
          </div>

          {/* 3. Kepadatan & Gaya */}
          <div className="space-y-3.5 pt-1">
            <div className="border-b border-[#101114]/10 pb-2">
              <h3 className="text-sm font-extrabold">3. Kepadatan 1 Halaman &amp; Gaya</h3>
              <p className="text-[11px] text-[#101114]/55">
                Batasi jumlah item yang ditampilkan agar CV selalu rapi dan tidak meluber.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3 gap-3">
              <Field label="Maks. Pengalaman">
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={settings.max_experiences ?? 4}
                  onChange={(e) => setLimit('max_experiences', e.target.value, 1, 10)}
                  className={`${inputClass} py-2`}
                />
              </Field>
              <Field label="Maks. Proyek">
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={settings.max_projects ?? 4}
                  onChange={(e) => setLimit('max_projects', e.target.value, 1, 10)}
                  className={`${inputClass} py-2`}
                />
              </Field>
              <Field label="Maks. Sertifikasi">
                <input
                  type="number"
                  min={0}
                  max={8}
                  value={settings.max_certifications ?? 3}
                  onChange={(e) => setLimit('max_certifications', e.target.value, 0, 8)}
                  className={`${inputClass} py-2`}
                />
              </Field>
              <Field label="Maks. Penghargaan">
                <input
                  type="number"
                  min={0}
                  max={8}
                  value={settings.max_awards ?? 4}
                  onChange={(e) => setLimit('max_awards', e.target.value, 0, 8)}
                  className={`${inputClass} py-2`}
                />
              </Field>
              <Field label="Maks. Organisasi">
                <input
                  type="number"
                  min={0}
                  max={8}
                  value={settings.max_organizations ?? 3}
                  onChange={(e) => setLimit('max_organizations', e.target.value, 0, 8)}
                  className={`${inputClass} py-2`}
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3 gap-3">
              <Field label="Jenis Font">
                <select
                  value={settings.font_family}
                  onChange={(e) =>
                    setSettings({ ...settings, font_family: e.target.value as CvFontFamily })
                  }
                  className={inputClass}
                >
                  <option value="sans">Sans Modern (Web)</option>
                  <option value="serif">Serif Klasik</option>
                </select>
                {settings.font_family === 'serif' ? (
                  <p className="mt-1 text-[11px] text-[#101114]/55 leading-snug">
                    Menggunakan setelan lama Serif.{' '}
                    <button
                      type="button"
                      onClick={() => setSettings({ ...settings, font_family: 'sans' })}
                      className="font-bold text-[#0061ff] hover:underline cursor-pointer"
                    >
                      Ganti ke Sans Modern
                    </button>
                  </p>
                ) : null}
              </Field>
              <Field label="Ukuran Teks">
                <select
                  value={settings.font_size}
                  onChange={(e) =>
                    setSettings({ ...settings, font_size: e.target.value as CvFontSize })
                  }
                  className={inputClass}
                >
                  <option value="10pt">Kompak (90%)</option>
                  <option value="10.5pt">Sedang (100%)</option>
                  <option value="11pt">Lega (112%)</option>
                </select>
              </Field>
              <Field label="Bahasa Judul">
                <select
                  value={settings.language}
                  onChange={(e) =>
                    setSettings({ ...settings, language: e.target.value as CvLanguage })
                  }
                  className={inputClass}
                >
                  <option value="id">Indonesia</option>
                  <option value="en">English</option>
                </select>
              </Field>
            </div>

            <label className="flex items-start gap-2.5 rounded-xl border border-[#101114]/10 bg-[#fbfbfc] px-3 py-2.5 text-xs font-semibold cursor-pointer min-w-0">
              <input
                type="checkbox"
                checked={settings.show_academic_meta}
                onChange={(e) =>
                  setSettings({ ...settings, show_academic_meta: e.target.checked })
                }
                className="mt-0.5 h-4 w-4 accent-[#0061ff] shrink-0"
              />
              <span className="min-w-0 leading-snug">Tampilkan NIM / Prodi / Kelas di header</span>
            </label>
          </div>

          {/* 4. Section Visibility */}
          <div className="space-y-3 pt-1">
            <div className="border-b border-[#101114]/10 pb-2">
              <h3 className="text-sm font-extrabold">4. Tampilkan / Sembunyikan Bagian</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SECTION_TOGGLES.map((sec) => (
                <label
                  key={sec.key}
                  className="flex items-start gap-2.5 rounded-xl border border-[#101114]/10 bg-[#fbfbfc] px-3 py-2 text-xs font-semibold cursor-pointer min-w-0"
                >
                  <input
                    type="checkbox"
                    checked={settings.sections[sec.key] ?? true}
                    onChange={() => toggleSection(sec.key)}
                    className="mt-0.5 h-4 w-4 accent-[#0061ff] shrink-0"
                  />
                  <span className="min-w-0 leading-snug break-words">{sec.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* 5. Project Checklist */}
          <div className="space-y-2.5 pt-1 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#101114]/10 pb-2">
              <h3 className="text-sm font-extrabold">5. Pilih Proyek di CV</h3>
              <button
                type="button"
                onClick={() => setSettings({ ...settings, selected_project_ids: null })}
                className="shrink-0 whitespace-nowrap text-[11px] font-bold text-[#0061ff] hover:underline cursor-pointer"
              >
                Pilih Semua
              </button>
            </div>
            <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
              {sortedProjects.length === 0 ? (
                <p className="text-xs text-[#101114]/50">Belum ada karya.</p>
              ) : (
                sortedProjects.map((pr) => (
                  <label
                    key={pr.id}
                    className="flex items-start gap-2.5 rounded-xl border border-[#101114]/8 px-3 py-2 text-xs cursor-pointer hover:bg-[#f3f3f5]/60 min-w-0"
                  >
                    <input
                      type="checkbox"
                      checked={isProjectChecked(pr.id)}
                      onChange={() => toggleProject(pr.id)}
                      className="mt-0.5 h-4 w-4 accent-[#0061ff] shrink-0"
                    />
                    <span className="min-w-0">
                      <b className="block font-bold truncate">{pr.title}</b>
                      <span className="text-[11px] text-[#101114]/55">
                        {pr.category} · {pr.year}
                      </span>
                    </span>
                  </label>
                ))
              )}
            </div>
          </div>

          {/* 6. Achievements Checklist */}
          <div className="space-y-2.5 pt-1 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#101114]/10 pb-2">
              <h3 className="text-sm font-extrabold">6. Pilih Sertifikasi &amp; Penghargaan</h3>
              <button
                type="button"
                onClick={() => setSettings({ ...settings, selected_achievement_ids: null })}
                className="shrink-0 whitespace-nowrap text-[11px] font-bold text-[#0061ff] hover:underline cursor-pointer"
              >
                Pilih Semua
              </button>
            </div>
            <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
              {publishedAchievements.length === 0 ? (
                <p className="text-xs text-[#101114]/50">
                  Belum ada pencapaian berstatus Published.
                </p>
              ) : (
                publishedAchievements.map((ac) => (
                  <label
                    key={ac.id}
                    className="flex items-start gap-2.5 rounded-xl border border-[#101114]/8 px-3 py-2 text-xs cursor-pointer hover:bg-[#f3f3f5]/60"
                  >
                    <input
                      type="checkbox"
                      checked={isAchievementChecked(ac.id)}
                      onChange={() => toggleAchievement(ac.id)}
                      className="mt-0.5 h-4 w-4 accent-[#0061ff] shrink-0"
                    />
                    <span className="min-w-0">
                      <b className="block font-bold truncate">{ac.title}</b>
                      <span className="text-[11px] text-[#101114]/55">
                        {ac.issuer} · {ac.year}
                      </span>
                    </span>
                  </label>
                ))
              )}
            </div>
          </div>

          <button type="submit" disabled={saving} className={`${btnPrimary} w-full py-2.5`}>
            <Save className="h-4 w-4" />
            {saving ? 'Menyimpan...' : 'Simpan Pengaturan CV'}
          </button>
        </form>

        {/* Live 1-Page Preview */}
        <div className="xl:col-span-6 min-w-0 self-start xl:sticky xl:top-24 rounded-3xl border border-[#101114]/10 bg-[#e9edf3] p-4 sm:p-5 overflow-hidden">
          <div className="no-print mb-3 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#101114]/70">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="font-bold text-[#101114]">Live Preview 1 Halaman</span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  activeWithPhoto
                    ? 'bg-[#eef4ff] text-[#0050d8]'
                    : 'bg-[#0f172a] text-white'
                }`}
              >
                {activeWithPhoto ? 'Dengan Foto' : 'Tanpa Foto'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#101114]/12 bg-white px-3 py-1.5 text-[11px] font-bold text-[#101114] shadow-2xs hover:bg-[#f8fafc] transition cursor-pointer"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              Perbesar Preview
            </button>
          </div>

          {overflowPx > 2 ? (
            <div
              role="alert"
              className="no-print mb-3 flex items-start gap-2 rounded-2xl border border-[#d97706]/30 bg-[#fffbeb] px-3.5 py-2.5 text-xs font-medium text-[#92400e]"
            >
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#d97706]" />
              <span className="leading-snug">
                Isi CV sedikit kepanjangan (±{Math.max(1, Math.round(overflowPx / 3.78))} mm).
                Kurangi jumlah item atau pilih Ukuran Teks <b>Kompak</b> supaya bagian bawah nggak
                kepotong saat dicetak.
              </span>
            </div>
          ) : null}

          <CvScaleFrame>
            <FormalCvSheet
              bundle={previewBundle}
              sheetId="cv-print-sheet"
              onOverflowChange={setOverflowPx}
            />
          </CvScaleFrame>
        </div>
      </div>

      {/* Modal Perbesar Preview */}
      <AdminModal
        open={zoomOpen}
        title="Preview CV 1 Halaman"
        subtitle="Tampilan besar untuk memeriksa kerapian teks dan jarak sebelum disimpan atau dicetak."
        onClose={() => setZoomOpen(false)}
        maxWidthClass="max-w-[235mm]"
        footer={
          <>
            <button type="button" onClick={() => setZoomOpen(false)} className={btnSoft}>
              Tutup
            </button>
            <button
              type="button"
              onClick={() => {
                setZoomOpen(false);
                triggerPrintFormalCv();
              }}
              className={btnDark}
            >
              <Printer className="h-4 w-4" />
              Unduh / Cetak PDF
            </button>
          </>
        }
      >
        <div className="rounded-2xl bg-[#e9edf3] p-3 sm:p-5 overflow-x-auto">
          <CvScaleFrame maxScale={1}>
            <FormalCvSheet bundle={previewBundle} sheetId="cv-zoom-sheet" />
          </CvScaleFrame>
        </div>
      </AdminModal>
    </div>
  );
}
