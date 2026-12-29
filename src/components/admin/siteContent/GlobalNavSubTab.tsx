import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import {
  resetSiteContent,
  saveSiteContent,
  type GlobalNavContent,
  type NavLinkItem,
} from '../../../lib/siteContent';
import { btnSoft, Field, inputClass } from '../AdminUi';
import {
  ColorHexInput,
  moveArrayItem,
  OrderControls,
  SiteImageUploadField,
  SubTabActionBar,
  ToggleSwitch,
} from './SiteContentShared';

interface GlobalNavSubTabProps {
  value: GlobalNavContent;
  profileFullName: string;
  profileInitial: string;
  onSaved: (next: GlobalNavContent) => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function GlobalNavSubTab({
  value,
  profileFullName,
  profileInitial,
  onSaved,
  notify,
}: GlobalNavSubTabProps) {
  const [draft, setDraft] = useState<GlobalNavContent>(value);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  const dirty = JSON.stringify(draft) !== JSON.stringify(value);

  async function handleSave() {
    setSaving(true);
    try {
      const saved = await saveSiteContent('global_nav', draft);
      onSaved(saved);
      notify('success', 'Konten Global & Navbar berhasil disimpan.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menyimpan Global & Navbar.');
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    setResetting(true);
    try {
      const def = await resetSiteContent('global_nav');
      setDraft(def);
      onSaved(def);
      notify('info', 'Global & Navbar dikembalikan ke default.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal mereset Global & Navbar.');
    } finally {
      setResetting(false);
    }
  }

  function updateLink(idx: number, patch: Partial<NavLinkItem>) {
    setDraft((prev) => ({
      ...prev,
      nav_links: prev.nav_links.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    }));
  }

  const previewInitial = (draft.brand_initial.trim() || profileInitial || 'D').slice(0, 2);
  const previewName = draft.brand_name_override.trim() || profileFullName;

  return (
    <div className="space-y-5">
      <SubTabActionBar
        title="Global & Navbar"
        subtitle="Atur judul tab browser, logo & nama brand kiri atas, menu navigasi, dan label tombol kanan navbar."
        contentKey="global_nav"
        saving={saving}
        resetting={resetting}
        dirty={dirty}
        onSave={handleSave}
        onReset={handleReset}
      />

      {/* Live mini preview navbar */}
      <div className="rounded-3xl border border-[#101114]/10 bg-[#f3f3f5] p-4">
        <div className="mx-auto flex flex-wrap items-center justify-between gap-3 rounded-full border border-[#101114]/10 bg-white px-4 py-2 shadow-xs">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full text-sm font-extrabold text-white"
              style={{ background: draft.brand_bg_color || '#101114' }}
            >
              {draft.logo_image_url ? (
                <img
                  src={draft.logo_image_url}
                  alt="Logo brand"
                  className="h-full w-full object-contain p-1"
                />
              ) : (
                <>
                  {previewInitial}
                  <span style={{ color: draft.brand_dot_color || '#c6f135' }}>.</span>
                </>
              )}
            </span>
            <span className="text-sm font-extrabold tracking-tight">{previewName}</span>
          </div>
          <div className="hidden md:flex items-center gap-2 text-xs font-bold text-[#101114]/65">
            {draft.nav_links
              .filter((l) => l.enabled !== false)
              .map((l, i) => (
                <span key={`${l.href}-${i}`} className="px-2 py-1">
                  {l.label || '(tanpa label)'}
                </span>
              ))}
          </div>
          <span className="rounded-full bg-[#101114] px-3.5 py-1.5 text-xs font-bold text-white">
            {draft.cv_button_label || 'CV Formal'}
          </span>
        </div>
      </div>

      {/* Browser Title & Brand Identity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-3xl border border-[#101114]/10 bg-white p-6 space-y-4 shadow-xs">
          <h4 className="text-sm font-extrabold text-[#101114]">Judul Tab &amp; Tombol Navbar</h4>

          <Field
            label="Judul Tab Browser (document.title)"
            hint="Otomatis diterapkan saat halaman dibuka."
          >
            <input
              type="text"
              value={draft.document_title}
              onChange={(e) => setDraft({ ...draft, document_title: e.target.value })}
              className={inputClass}
            />
          </Field>

          <Field
            label="Nama Brand (opsional override)"
            hint={`Kosongkan untuk memakai nama dari tab Profil (${profileFullName}).`}
          >
            <input
              type="text"
              value={draft.brand_name_override}
              onChange={(e) => setDraft({ ...draft, brand_name_override: e.target.value })}
              placeholder={profileFullName}
              className={inputClass}
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Label Tombol Kanan Navbar">
              <input
                type="text"
                value={draft.cv_button_label}
                onChange={(e) => setDraft({ ...draft, cv_button_label: e.target.value })}
                placeholder="CV Formal"
                className={inputClass}
              />
            </Field>
            <Field label="Aria Label Menu Mobile">
              <input
                type="text"
                value={draft.mobile_menu_aria_label}
                onChange={(e) => setDraft({ ...draft, mobile_menu_aria_label: e.target.value })}
                className={inputClass}
              />
            </Field>
          </div>
        </div>

        <div className="rounded-3xl border border-[#101114]/10 bg-white p-6 space-y-4 shadow-xs">
          <h4 className="text-sm font-extrabold text-[#101114]">Logo Brand Kiri Atas</h4>

          <SiteImageUploadField
            label="Upload Logo Custom (Opsional)"
            value={draft.logo_image_url}
            folder="logos"
            previewBg={draft.brand_bg_color || '#101114'}
            onChange={(url) => setDraft({ ...draft, logo_image_url: url })}
            notify={notify}
            hint="Jika diunggah, gambar ini menggantikan teks inisial D. (JPG/PNG/WebP/GIF, maks 5 MB; SVG mentah ditolak)."
          />

          <Field
            label="Teks Inisial (dipakai jika tanpa logo custom)"
            hint={`Default mengikuti huruf pertama nama (${profileInitial}). Titik warna otomatis ditambahkan di belakang.`}
          >
            <input
              type="text"
              maxLength={2}
              value={draft.brand_initial}
              onChange={(e) => setDraft({ ...draft, brand_initial: e.target.value })}
              placeholder={profileInitial || 'D'}
              className={`${inputClass} max-w-[140px] font-extrabold`}
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ColorHexInput
              label="Warna Latar Logo"
              value={draft.brand_bg_color}
              fallback="#101114"
              onChange={(hex) => setDraft({ ...draft, brand_bg_color: hex })}
            />
            <ColorHexInput
              label="Warna Titik Inisial"
              value={draft.brand_dot_color}
              fallback="#c6f135"
              onChange={(hex) => setDraft({ ...draft, brand_dot_color: hex })}
            />
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <div className="rounded-3xl border border-[#101114]/10 bg-white p-6 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-extrabold text-[#101114]">Daftar Link Navigasi</h4>
            <p className="text-xs text-[#101114]/55">
              Aktifkan/sembunyikan, ubah label, atau atur urutan menu (dipakai juga di mobile drawer &amp; footer).
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setDraft((prev) => ({
                ...prev,
                nav_links: [...prev.nav_links, { href: '#kontak', label: 'Menu Baru', enabled: true }],
              }))
            }
            className={btnSoft}
          >
            <Plus className="h-4 w-4" />
            Tambah Menu
          </button>
        </div>

        <div className="space-y-2.5">
          {draft.nav_links.map((link, idx) => (
            <div
              key={`${idx}-${link.href}`}
              className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl border border-[#101114]/10 bg-[#fbfbfc] p-3.5"
            >
              <ToggleSwitch
                checked={link.enabled !== false}
                onChange={(checked) => updateLink(idx, { enabled: checked })}
                label=""
              />
              <div className="grid flex-1 grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={link.label}
                  placeholder="Label menu"
                  onChange={(e) => updateLink(idx, { label: e.target.value })}
                  className={`${inputClass} py-2`}
                />
                <input
                  type="text"
                  value={link.href}
                  placeholder="#karya atau https://..."
                  onChange={(e) => updateLink(idx, { href: e.target.value })}
                  className={`${inputClass} py-2 font-mono text-xs`}
                />
              </div>
              <OrderControls
                index={idx}
                length={draft.nav_links.length}
                onMoveUp={() =>
                  setDraft((prev) => ({
                    ...prev,
                    nav_links: moveArrayItem(prev.nav_links, idx, idx - 1),
                  }))
                }
                onMoveDown={() =>
                  setDraft((prev) => ({
                    ...prev,
                    nav_links: moveArrayItem(prev.nav_links, idx, idx + 1),
                  }))
                }
                onRemove={() =>
                  setDraft((prev) => ({
                    ...prev,
                    nav_links: prev.nav_links.filter((_, i) => i !== idx),
                  }))
                }
              />
            </div>
          ))}
        </div>
      </div>

      {/* Info: no separate Intro overlay */}
      <div className="rounded-2xl border border-[#101114]/10 bg-[#f6f7f9] px-4 py-3 text-xs text-[#101114]/65">
        <b>Catatan layar intro:</b> Web ini tidak memiliki layar splash/intro pembuka terpisah — pengunjung langsung masuk ke Hero agar cepat diakses.
      </div>
    </div>
  );
}
