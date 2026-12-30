import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import {
  resetSiteContent,
  saveSiteContent,
  type SectionHeaderBlock,
  type SectionHeadersContent,
  type ToolIconOverrideItem,
} from '../../../lib/siteContent';
import { btnSoft, Field, inputClass } from '../AdminUi';
import {
  OrderControls,
  SectionHeaderFields,
  SiteImageUploadField,
  SubTabActionBar,
} from './SiteContentShared';

interface SectionHeadersSubTabProps {
  value: SectionHeadersContent;
  onSaved: (next: SectionHeadersContent) => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function SectionHeadersSubTab({ value, onSaved, notify }: SectionHeadersSubTabProps) {
  const [draft, setDraft] = useState<SectionHeadersContent>(value);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  const dirty = JSON.stringify(draft) !== JSON.stringify(value);

  async function handleSave() {
    setSaving(true);
    try {
      const saved = await saveSiteContent('section_headers', draft);
      setDraft(saved);
      onSaved(saved);
      notify('success', 'Judul Seksi berhasil disimpan.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menyimpan Judul Seksi.');
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    setResetting(true);
    try {
      const def = await resetSiteContent('section_headers');
      setDraft(def);
      onSaved(def);
      notify('info', 'Judul Seksi dikembalikan ke default.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal mereset Judul Seksi.');
    } finally {
      setResetting(false);
    }
  }

  function updateBlock(
    key: 'karya' | 'keahlian' | 'layanan' | 'pengalaman' | 'pencapaian' | 'kontak',
    next: SectionHeaderBlock
  ) {
    setDraft((prev) => ({ ...prev, [key]: next }));
  }

  function updateToolIcon(idx: number, patch: Partial<ToolIconOverrideItem>) {
    setDraft((prev) => ({
      ...prev,
      keahlian_tool_icons: (prev.keahlian_tool_icons || []).map((item, i) =>
        i === idx ? { ...item, ...patch } : item
      ),
    }));
  }

  function addToolIcon() {
    setDraft((prev) => ({
      ...prev,
      keahlian_tool_icons: [
        ...(prev.keahlian_tool_icons || []),
        { tool_name: '', icon_url: null },
      ],
    }));
  }

  function removeToolIcon(idx: number) {
    setDraft((prev) => ({
      ...prev,
      keahlian_tool_icons: (prev.keahlian_tool_icons || []).filter((_, i) => i !== idx),
    }));
  }

  return (
    <div className="space-y-5">
      <SubTabActionBar
        title="Judul Seksi"
        subtitle="Atur header pembuka, label filter, tombol, serta teks kosong untuk seksi Karya, Keahlian & Tools, Layanan, Pengalaman & Pendidikan, Pencapaian, dan Kontak."
        contentKey="section_headers"
        saving={saving}
        resetting={resetting}
        dirty={dirty}
        onSave={handleSave}
        onReset={handleReset}
      />

      {/* 1. Karya */}
      <div className="rounded-3xl border border-[#101114]/10 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div>
          <h4 className="text-sm font-extrabold tracking-tight">Seksi 1 — Karya Pilihan</h4>
          <p className="text-xs text-[#101114]/55">
            Daftar proyek tetap dikelola di tab <b>Karya</b>.
          </p>
        </div>
        <SectionHeaderFields value={draft.karya} onChange={(next) => updateBlock('karya', next)} />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-[#101114]/8 pt-4">
          <Field label="Label Filter Semua">
            <input
              type="text"
              value={draft.karya_filter_all_label}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, karya_filter_all_label: e.target.value }))
              }
              placeholder="Semua"
              className={`${inputClass} py-2`}
            />
          </Field>
          <Field label="Label Tombol Detail">
            <input
              type="text"
              value={draft.karya_detail_label}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, karya_detail_label: e.target.value }))
              }
              placeholder="Detail"
              className={`${inputClass} py-2`}
            />
          </Field>
          <Field label="Teks State Kosong">
            <input
              type="text"
              value={draft.karya_empty_text}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, karya_empty_text: e.target.value }))
              }
              placeholder="Belum ada karya pada kategori ini."
              className={`${inputClass} py-2`}
            />
          </Field>
        </div>
      </div>

      {/* 2. Keahlian & Tools */}
      <div className="rounded-3xl border border-[#101114]/10 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div>
          <h4 className="text-sm font-extrabold tracking-tight">Seksi 2 — Keahlian &amp; Tools</h4>
          <p className="text-xs text-[#101114]/55">
            Data kategori keahlian CV tetap ada di tab <b>Pengalaman, Pendidikan &amp; Keahlian</b>. Isi kartu keahlian (Level, Tools/Fokus &amp; Bukti Karya) dapat diedit di sub-tab <b>Alur Kerja</b>.
          </p>
        </div>
        <SectionHeaderFields
          value={draft.keahlian}
          onChange={(next) => updateBlock('keahlian', next)}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-[#101114]/8 pt-4">
          <Field label="Judul Seksi Kartu Keahlian">
            <input
              type="text"
              value={draft.keahlian_creative_bars_title}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, keahlian_creative_bars_title: e.target.value }))
              }
              className={`${inputClass} py-2`}
            />
          </Field>
          <Field label="Judul Ringkasan Kategori Keahlian">
            <input
              type="text"
              value={draft.keahlian_tech_bars_title}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, keahlian_tech_bars_title: e.target.value }))
              }
              className={`${inputClass} py-2`}
            />
          </Field>
        </div>

        {/* Custom tool logo overrides */}
        <div className="border-t border-[#101114]/8 pt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-[#101114]/60">
                Override Logo/Ikon Tool Kustom (Opsional)
              </span>
              <p className="text-[11px] text-[#101114]/50">
                Cocokkan nama tool dengan marquee (mis. Blender, Figma UI/UX, CapCut) untuk menampilkan logo PNG/WebP/JPG transparan dari portfolio-media tanpa mengubah tab lama.
              </p>
            </div>
            <button type="button" onClick={addToolIcon} className={btnSoft}>
              <Plus className="h-3.5 w-3.5" />
              Tambah Ikon Tool
            </button>
          </div>

          {(draft.keahlian_tool_icons || []).length === 0 ? (
            <p className="text-xs text-[#101114]/50 italic">
              Belum ada override ikon kustom (marquee menggunakan warna/ikon bawaan dari sub-tab Logo Melayang).
            </p>
          ) : (
            <div className="space-y-3">
              {(draft.keahlian_tool_icons || []).map((item, idx) => (
                <div
                  key={`tool-icon-${idx}`}
                  className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-2xl border border-[#101114]/10 bg-[#fbfbfc] p-4"
                >
                  <div className="flex-1 min-w-0 space-y-3">
                    <Field label="Nama Tool (sesuai label marquee)">
                      <input
                        type="text"
                        value={item.tool_name}
                        onChange={(e) => updateToolIcon(idx, { tool_name: e.target.value })}
                        placeholder="Blender"
                        className={`${inputClass} py-2`}
                      />
                    </Field>
                    <SiteImageUploadField
                      label="Logo / Ikon Kustom"
                      value={item.icon_url}
                      folder="logos"
                      onChange={(url) => updateToolIcon(idx, { icon_url: url })}
                      notify={notify}
                    />
                  </div>
                  <OrderControls
                    index={idx}
                    length={draft.keahlian_tool_icons.length}
                    onMoveUp={() => {
                      const next = [...draft.keahlian_tool_icons];
                      if (idx > 0) {
                        [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                        setDraft((prev) => ({ ...prev, keahlian_tool_icons: next }));
                      }
                    }}
                    onMoveDown={() => {
                      const next = [...draft.keahlian_tool_icons];
                      if (idx < next.length - 1) {
                        [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                        setDraft((prev) => ({ ...prev, keahlian_tool_icons: next }));
                      }
                    }}
                    onRemove={() => removeToolIcon(idx)}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 3B. Layanan */}
      <div className="rounded-3xl border border-[#101114]/10 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div>
          <h4 className="text-sm font-extrabold tracking-tight">Seksi 3B — Layanan</h4>
          <p className="text-xs text-[#101114]/55">
            Daftar kartu layanan dikelola di sub-tab <b>Alur Kerja</b>.
          </p>
        </div>
        <SectionHeaderFields
          value={draft.layanan}
          onChange={(next) => updateBlock('layanan', next)}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-[#101114]/8 pt-4">
          <Field label="Awalan Estimasi Waktu">
            <input
              type="text"
              value={draft.layanan_eta_prefix}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, layanan_eta_prefix: e.target.value }))
              }
              placeholder="Est."
              className={`${inputClass} py-2`}
            />
          </Field>
        </div>
      </div>

      {/* 4. Pengalaman & Pendidikan */}
      <div className="rounded-3xl border border-[#101114]/10 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div>
          <h4 className="text-sm font-extrabold tracking-tight">
            Seksi 4 — Pengalaman &amp; Pendidikan
          </h4>
          <p className="text-xs text-[#101114]/55">
            Daftar pengalaman &amp; pendidikan dikelola di tab <b>Pengalaman, Pendidikan &amp; Keahlian</b>; kartu gelap ringkasan kepemimpinan dikelola di sub-tab <b>Tentang &amp; FAQ</b>.
          </p>
        </div>
        <SectionHeaderFields
          value={draft.pengalaman}
          onChange={(next) => updateBlock('pengalaman', next)}
          showDescription={false}
        />
        <Field label="Teks State Kosong Pengalaman">
          <input
            type="text"
            value={draft.pengalaman_empty_text}
            onChange={(e) =>
              setDraft((prev) => ({ ...prev, pengalaman_empty_text: e.target.value }))
            }
            placeholder="Belum ada data pengalaman yang ditampilkan."
            className={`${inputClass} py-2`}
          />
        </Field>
      </div>

      {/* 5. Pencapaian */}
      <div className="rounded-3xl border border-[#101114]/10 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div>
          <h4 className="text-sm font-extrabold tracking-tight">
            Seksi 5 — Pencapaian &amp; Sertifikasi
          </h4>
          <p className="text-xs text-[#101114]/55">
            Item pencapaian tetap dikelola di tab <b>Pencapaian</b>.
          </p>
        </div>
        <SectionHeaderFields
          value={draft.pencapaian}
          onChange={(next) => updateBlock('pencapaian', next)}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-[#101114]/8 pt-4">
          <Field label="Label Link Sumber / Bukti">
            <input
              type="text"
              value={draft.pencapaian_source_label}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, pencapaian_source_label: e.target.value }))
              }
              placeholder="Lihat bukti / sumber"
              className={`${inputClass} py-2`}
            />
          </Field>
          <Field label="Teks State Kosong Pencapaian">
            <input
              type="text"
              value={draft.pencapaian_empty_text}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, pencapaian_empty_text: e.target.value }))
              }
              placeholder="Belum ada pencapaian yang dipublikasikan."
              className={`${inputClass} py-2`}
            />
          </Field>
        </div>
      </div>

      {/* 8. Kontak (header pembuka saja) */}
      <div className="rounded-3xl border border-[#101114]/10 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div>
          <h4 className="text-sm font-extrabold tracking-tight">
            Seksi 8 — Kontak (Header Pembuka)
          </h4>
          <p className="text-xs text-[#101114]/55">
            Hanya mengatur judul &amp; deskripsi pembuka seksi Kontak. Form Brief WhatsApp, opsi layanan/budget, dan Footer akan dihubungkan di Tahap 5.
          </p>
        </div>
        <SectionHeaderFields
          value={draft.kontak}
          onChange={(next) => updateBlock('kontak', next)}
          highlightLabel="Teks Highlight (Lime)"
        />
      </div>
    </div>
  );
}
