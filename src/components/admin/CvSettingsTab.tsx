import React, { useMemo, useState } from 'react';
import { FileDown, Printer, RotateCcw, Save } from 'lucide-react';
import { downloadFormalCvDoc, triggerPrintFormalCv } from '../../lib/cvExport';
import { DEFAULT_CV_SETTINGS, normalizeCvSettings } from '../../lib/cvSettings';
import { saveCvSettings } from '../../lib/portfolioService';
import type {
  CvFontFamily,
  CvFontSize,
  CvLanguage,
  CvSectionsVisibility,
  CvSettings,
  PortfolioBundle,
} from '../../lib/types';
import { FormalCvSheet } from '../cv/FormalCvSheet';
import { btnDark, btnPrimary, btnSoft, Field, inputClass } from './AdminUi';

interface CvSettingsTabProps {
  bundle: PortfolioBundle;
  onSettingsSaved: (settings: CvSettings) => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

const SECTION_TOGGLES: { key: keyof CvSectionsVisibility; label: string }[] = [
  { key: 'summary', label: 'Ringkasan Profesional' },
  { key: 'education', label: 'Pendidikan' },
  { key: 'experience', label: 'Pengalaman & Organisasi' },
  { key: 'projects', label: 'Karya & Proyek Pilihan' },
  { key: 'skills', label: 'Keahlian & Perangkat' },
  { key: 'achievements', label: 'Pencapaian & Sertifikasi' },
];

export function CvSettingsTab({ bundle, onSettingsSaved, notify }: CvSettingsTabProps) {
  const [settings, setSettings] = useState<CvSettings>(() =>
    normalizeCvSettings(bundle.profile.cv_settings)
  );
  const [saving, setSaving] = useState(false);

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

  function toggleSection(key: keyof CvSectionsVisibility) {
    setSettings((prev) => ({
      ...prev,
      sections: { ...prev.sections, [key]: !prev.sections[key] },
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

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await saveCvSettings(bundle.profile, settings);
      onSettingsSaved(res.cvSettings);
      if (res.savedToSupabase) {
        notify('success', 'Pengaturan CV Formal berhasil disimpan ke Supabase.');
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
    setSettings({
      ...DEFAULT_CV_SETTINGS,
      sections: { ...DEFAULT_CV_SETTINGS.sections },
    });
    notify('info', 'Pengaturan CV dikembalikan ke default (klik Simpan untuk menerapkan).');
  }

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#101114]/10 bg-white px-6 py-4 shadow-xs">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight">Editor &amp; Live Preview CV Formal</h2>
          <p className="text-xs text-[#101114]/55 mt-0.5">
            Format resmi rata kiri, murni hitam-putih A4 ATS-friendly. Disimpan ke <code className="font-mono">profile.cv_settings</code> dengan fallback localStorage.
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
            Cetak / Simpan PDF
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
          className="no-print xl:col-span-5 space-y-5 rounded-3xl border border-[#101114]/10 bg-white p-6 shadow-xs"
        >
          {/* 1. Override Fields */}
          <div className="space-y-3.5">
            <div className="border-b border-[#101114]/10 pb-2">
              <h3 className="text-sm font-extrabold">1. Data Khusus CV (Opsional)</h3>
              <p className="text-[11px] text-[#101114]/55">
                Kosongkan kolom jika ingin otomatis mengikuti data dari tab Profil.
              </p>
            </div>

            <Field label="Nama CV">
              <input
                type="text"
                placeholder={bundle.profile.full_name}
                value={settings.full_name}
                onChange={(e) => setSettings({ ...settings, full_name: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label="Headline / Peran CV">
              <input
                type="text"
                placeholder={bundle.profile.headline}
                value={settings.headline}
                onChange={(e) => setSettings({ ...settings, headline: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label="Ringkasan Profesional khusus CV">
              <textarea
                rows={3}
                placeholder="Kosongkan untuk memakai bio dari tab Profil..."
                value={settings.summary}
                onChange={(e) => setSettings({ ...settings, summary: e.target.value })}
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
              <Field label="No. Telepon / WA CV">
                <input
                  type="tel"
                  placeholder={bundle.profile.whatsapp}
                  value={settings.phone}
                  onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                  className={inputClass}
                />
              </Field>
            </div>
            <Field label="Domisili CV">
              <input
                type="text"
                placeholder={bundle.profile.location}
                value={settings.location}
                onChange={(e) => setSettings({ ...settings, location: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label="Link LinkedIn / Portofolio">
              <input
                type="text"
                placeholder="https://linkedin.com/in/..."
                value={settings.portfolio_link}
                onChange={(e) => setSettings({ ...settings, portfolio_link: e.target.value })}
                className={inputClass}
              />
            </Field>
          </div>

          {/* 2. Styling */}
          <div className="space-y-3.5 pt-2">
            <div className="border-b border-[#101114]/10 pb-2">
              <h3 className="text-sm font-extrabold">2. Gaya Dokumen Formal</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Field label="Jenis Font">
                <select
                  value={settings.font_family}
                  onChange={(e) =>
                    setSettings({ ...settings, font_family: e.target.value as CvFontFamily })
                  }
                  className={inputClass}
                >
                  <option value="serif">Serif Formal</option>
                  <option value="sans">Sans Formal</option>
                </select>
              </Field>
              <Field label="Ukuran Font">
                <select
                  value={settings.font_size}
                  onChange={(e) =>
                    setSettings({ ...settings, font_size: e.target.value as CvFontSize })
                  }
                  className={inputClass}
                >
                  <option value="10pt">10pt</option>
                  <option value="10.5pt">10.5pt</option>
                  <option value="11pt">11pt</option>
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <label className="flex items-center gap-2.5 rounded-xl border border-[#101114]/10 bg-[#fbfbfc] px-3 py-2.5 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.show_academic_meta}
                  onChange={(e) =>
                    setSettings({ ...settings, show_academic_meta: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#101114]"
                />
                <span>Tampilkan NIM / Prodi / Kelas</span>
              </label>
              <label className="flex items-center gap-2.5 rounded-xl border border-[#101114]/10 bg-[#fbfbfc] px-3 py-2.5 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.show_photo}
                  onChange={(e) => setSettings({ ...settings, show_photo: e.target.checked })}
                  className="h-4 w-4 accent-[#101114]"
                />
                <span>Tampilkan foto profil kecil</span>
              </label>
            </div>
          </div>

          {/* 3. Section Visibility */}
          <div className="space-y-3 pt-2">
            <div className="border-b border-[#101114]/10 pb-2">
              <h3 className="text-sm font-extrabold">3. Tampilkan / Sembunyikan Bagian</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SECTION_TOGGLES.map((sec) => (
                <label
                  key={sec.key}
                  className="flex items-center gap-2.5 rounded-xl border border-[#101114]/10 bg-[#fbfbfc] px-3 py-2 text-xs font-semibold cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={settings.sections[sec.key]}
                    onChange={() => toggleSection(sec.key)}
                    className="h-4 w-4 accent-[#101114]"
                  />
                  <span>{sec.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* 4. Project Checklist */}
          <div className="space-y-2.5 pt-2">
            <div className="flex items-center justify-between border-b border-[#101114]/10 pb-2">
              <h3 className="text-sm font-extrabold">4. Pilih Karya di CV</h3>
              <button
                type="button"
                onClick={() => setSettings({ ...settings, selected_project_ids: null })}
                className="text-[11px] font-bold text-[#0061ff] hover:underline cursor-pointer"
              >
                Pilih Semua
              </button>
            </div>
            <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
              {sortedProjects.length === 0 ? (
                <p className="text-xs text-[#101114]/50">Belum ada karya.</p>
              ) : (
                sortedProjects.map((pr) => (
                  <label
                    key={pr.id}
                    className="flex items-start gap-2.5 rounded-xl border border-[#101114]/8 px-3 py-2 text-xs cursor-pointer hover:bg-[#f3f3f5]/60"
                  >
                    <input
                      type="checkbox"
                      checked={isProjectChecked(pr.id)}
                      onChange={() => toggleProject(pr.id)}
                      className="mt-0.5 h-4 w-4 accent-[#101114] shrink-0"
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

          {/* 5. Achievements Checklist */}
          <div className="space-y-2.5 pt-2">
            <div className="flex items-center justify-between border-b border-[#101114]/10 pb-2">
              <h3 className="text-sm font-extrabold">5. Pilih Pencapaian di CV</h3>
              <button
                type="button"
                onClick={() => setSettings({ ...settings, selected_achievement_ids: null })}
                className="text-[11px] font-bold text-[#0061ff] hover:underline cursor-pointer"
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
                      className="mt-0.5 h-4 w-4 accent-[#101114] shrink-0"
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

        {/* Live A4 Preview */}
        <div className="xl:col-span-7 rounded-3xl border border-[#101114]/10 bg-[#eceef2] p-4 sm:p-6">
          <div className="no-print mb-3 flex items-center justify-between text-xs font-semibold text-[#101114]/60">
            <span>Live Preview A4 ({settings.font_family === 'serif' ? 'Serif Formal' : 'Sans Formal'} · {settings.font_size})</span>
            <span>Rata Kiri · Hitam-Putih ATS</span>
          </div>
          <div className="overflow-x-auto">
            <FormalCvSheet bundle={previewBundle} sheetId="cv-print-sheet" compactPreview />
          </div>
        </div>
      </div>
    </div>
  );
}
