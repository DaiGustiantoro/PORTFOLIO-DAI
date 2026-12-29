import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { PRESET_ICON_OPTIONS, renderPresetIcon } from '../../../lib/iconRegistry';
import {
  resetSiteContent,
  saveSiteContent,
  type BokehDotItem,
  type FloatingLogosContent,
  type HangingChipItem,
  type StatementBadgeItem,
  type ToolMarqueeItem,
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

interface FloatingLogosSubTabProps {
  value: FloatingLogosContent;
  onSaved: (next: FloatingLogosContent) => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function FloatingLogosSubTab({
  value,
  onSaved,
  notify,
}: FloatingLogosSubTabProps) {
  const [draft, setDraft] = useState<FloatingLogosContent>(value);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [newTicker2, setNewTicker2] = useState('');

  useEffect(() => {
    setDraft(value);
  }, [value]);

  const dirty = JSON.stringify(draft) !== JSON.stringify(value);

  async function handleSave() {
    setSaving(true);
    try {
      const saved = await saveSiteContent('floating_logos', draft);
      onSaved(saved);
      notify('success', 'Konfigurasi Logo Melayang berhasil disimpan.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menyimpan Logo Melayang.');
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    setResetting(true);
    try {
      const def = await resetSiteContent('floating_logos');
      setDraft(def);
      onSaved(def);
      notify('info', 'Logo Melayang dikembalikan ke default.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal mereset Logo Melayang.');
    } finally {
      setResetting(false);
    }
  }

  function updateChip(idx: number, patch: Partial<HangingChipItem>) {
    setDraft((prev) => ({
      ...prev,
      hanging_chips: prev.hanging_chips.map((c, i) => (i === idx ? { ...c, ...patch } : c)),
    }));
  }

  function updateBokeh(idx: number, patch: Partial<BokehDotItem>) {
    setDraft((prev) => ({
      ...prev,
      hero_bokeh_dots: prev.hero_bokeh_dots.map((b, i) => (i === idx ? { ...b, ...patch } : b)),
    }));
  }

  function updateStatementBadge(idx: number, patch: Partial<StatementBadgeItem>) {
    setDraft((prev) => ({
      ...prev,
      statement_badges: prev.statement_badges.map((s, i) => (i === idx ? { ...s, ...patch } : s)),
    }));
  }

  function updateMarqueeItem(idx: number, patch: Partial<ToolMarqueeItem>) {
    setDraft((prev) => ({
      ...prev,
      tool_marquee_items: prev.tool_marquee_items.map((m, i) =>
        i === idx ? { ...m, ...patch } : m
      ),
    }));
  }

  return (
    <div className="space-y-5">
      <SubTabActionBar
        title="Logo Melayang & Marquee"
        subtitle="Kelola 7 ikon tali karet di Hero, titik bokeh melayang, 4 mini-badge statement, marquee tools, dan marquee lime."
        contentKey="floating_logos"
        saving={saving}
        resetting={resetting}
        dirty={dirty}
        onSave={handleSave}
        onReset={handleReset}
      />

      {/* Global toggle */}
      <div className="rounded-3xl border border-[#0061ff]/20 bg-white p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <ToggleSwitch
          checked={draft.enabled}
          onChange={(checked) => setDraft({ ...draft, enabled: checked })}
          label="Tampilkan Semua Logo & Ikon Melayang"
          hint="Toggle global untuk ikon gantung Hero, titik bokeh, dan mini-badge statement."
        />
        <span
          className={`rounded-full px-3 py-1 text-[11px] font-extrabold ${
            draft.enabled ? 'bg-[#e8f8ef] text-[#0b8a44]' : 'bg-[#fff4e5] text-[#9a4a06]'
          }`}
        >
          {draft.enabled ? 'Aktif' : 'Disembunyikan Global'}
        </span>
      </div>

      {/* 1. Hanging Chips (Hero elastic rubber-band icons) */}
      <div className="rounded-3xl border border-[#101114]/10 bg-white p-6 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#101114]/8">
          <div>
            <h4 className="text-sm font-extrabold text-[#101114]">
              1. Ikon Tali Karet Menggantung di Hero (`HangingChips.tsx`)
            </h4>
            <p className="text-xs text-[#101114]/55">
              Ikon desktop elastis tanpa teks di dalam chip. Bisa memakai ikon bawaan Lucide atau upload logo PNG/WebP/JPG transparan.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <ToggleSwitch
              checked={draft.hanging_chips_enabled}
              onChange={(checked) => setDraft({ ...draft, hanging_chips_enabled: checked })}
              label="Tampilkan Grup"
            />
            <button
              type="button"
              onClick={() =>
                setDraft((prev) => ({
                  ...prev,
                  hanging_chips: [
                    ...prev.hanging_chips,
                    {
                      id: `chip-${Date.now()}`,
                      label: 'Logo Gantung Baru',
                      xPct: 0.08,
                      restY: 320,
                      depth: 18,
                      gradient: 'linear-gradient(145deg,#2b7dff,#004ed1)',
                      color: '#0061ff',
                      icon_key: 'sparkles',
                      image_url: null,
                      enabled: true,
                    },
                  ],
                }))
              }
              className={btnSoft}
            >
              <Plus className="h-4 w-4" />
              Tambah Ikon
            </button>
          </div>
        </div>

        <div className="space-y-3.5">
          {draft.hanging_chips.map((chip, idx) => (
            <div
              key={chip.id}
              className="rounded-2xl border border-[#101114]/10 bg-[#fbfbfc] p-4 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-2xl shadow-sm ${
                      chip.darkText ? 'text-[#16240a]' : 'text-white'
                    }`}
                    style={{ background: chip.gradient || chip.color }}
                  >
                    {chip.image_url ? (
                      <img
                        src={chip.image_url}
                        alt={chip.label}
                        className="h-full w-full object-contain p-1.5"
                      />
                    ) : (
                      renderPresetIcon(chip.icon_key, 'h-5 w-5')
                    )}
                  </div>
                  <ToggleSwitch
                    checked={chip.enabled}
                    onChange={(checked) => updateChip(idx, { enabled: checked })}
                    label={`Item #${idx + 1}: ${chip.label || chip.id}`}
                  />
                </div>
                <OrderControls
                  index={idx}
                  length={draft.hanging_chips.length}
                  onMoveUp={() =>
                    setDraft((prev) => ({
                      ...prev,
                      hanging_chips: moveArrayItem(prev.hanging_chips, idx, idx - 1),
                    }))
                  }
                  onMoveDown={() =>
                    setDraft((prev) => ({
                      ...prev,
                      hanging_chips: moveArrayItem(prev.hanging_chips, idx, idx + 1),
                    }))
                  }
                  onRemove={() =>
                    setDraft((prev) => ({
                      ...prev,
                      hanging_chips: prev.hanging_chips.filter((_, i) => i !== idx),
                    }))
                  }
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                <Field label="Label Aksesibilitas / Tooltip">
                  <input
                    type="text"
                    value={chip.label}
                    onChange={(e) => updateChip(idx, { label: e.target.value })}
                    className={`${inputClass} py-2 text-xs`}
                  />
                </Field>
                <div>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-[#101114]/55 mb-1">
                    Ikon Bawaan (jika tanpa logo upload)
                  </span>
                  <select
                    value={chip.icon_key}
                    onChange={(e) => updateChip(idx, { icon_key: e.target.value })}
                    className={`${inputClass} py-2 text-xs`}
                  >
                    {PRESET_ICON_OPTIONS.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <ColorHexInput
                  label="Warna Aksen & Tali"
                  value={chip.color}
                  fallback="#0061ff"
                  onChange={(hex) => updateChip(idx, { color: hex })}
                />
                <div className="flex items-end pb-1.5">
                  <ToggleSwitch
                    checked={Boolean(chip.darkText)}
                    onChange={(checked) => updateChip(idx, { darkText: checked })}
                    label="Ikon Gelap"
                    hint="Cocok untuk warna latar terang."
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                <Field label="Posisi Horizontal (0.04 – 0.96)">
                  <input
                    type="number"
                    step="0.005"
                    min="0.03"
                    max="0.97"
                    value={chip.xPct}
                    onChange={(e) =>
                      updateChip(idx, { xPct: Number(e.target.value) || 0.08 })
                    }
                    className={`${inputClass} py-2 text-xs font-mono`}
                  />
                </Field>
                <Field label="Tinggi Tali / Rest Y (px)">
                  <input
                    type="number"
                    min="90"
                    max="580"
                    value={chip.restY}
                    onChange={(e) =>
                      updateChip(idx, { restY: Number(e.target.value) || 200 })
                    }
                    className={`${inputClass} py-2 text-xs font-mono`}
                  />
                </Field>
                <Field label="Kedalaman Parallax">
                  <input
                    type="number"
                    min="4"
                    max="40"
                    value={chip.depth}
                    onChange={(e) =>
                      updateChip(idx, { depth: Number(e.target.value) || 18 })
                    }
                    className={`${inputClass} py-2 text-xs font-mono`}
                  />
                </Field>
                <Field label="CSS Gradient / Latar">
                  <input
                    type="text"
                    value={chip.gradient}
                    onChange={(e) => updateChip(idx, { gradient: e.target.value })}
                    placeholder="linear-gradient(145deg,#ff852e,#e85600)"
                    className={`${inputClass} py-2 text-[11px] font-mono`}
                  />
                </Field>
              </div>

              <SiteImageUploadField
                label="Upload Logo Custom (Opsional)"
                value={chip.image_url}
                folder="logos"
                previewBg={chip.gradient || chip.color}
                onChange={(url) => updateChip(idx, { image_url: url })}
                notify={notify}
                hint="Kosongkan untuk tetap memakai ikon bawaan Lucide. Upload PNG/WebP/JPG transparan (maks 5 MB)."
              />
            </div>
          ))}
        </div>
      </div>

      {/* 2. Statement Inline Badges */}
      <div className="rounded-3xl border border-[#101114]/10 bg-white p-6 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#101114]/8">
          <div>
            <h4 className="text-sm font-extrabold text-[#101114]">
              2. Mini-Badge Ikon Inline di Statement
            </h4>
            <p className="text-xs text-[#101114]/55">
              4 ikon kecil yang berayun di dalam kalimat besar di bawah Hero.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setDraft((prev) => ({
                ...prev,
                statement_badges: [
                  ...prev.statement_badges,
                  {
                    id: `st-${Date.now()}`,
                    label: 'Badge Baru',
                    icon_key: 'sparkles',
                    image_url: null,
                    bg: '#0061ff',
                    color: '#ffffff',
                    enabled: true,
                  },
                ],
              }))
            }
            className={btnSoft}
          >
            <Plus className="h-4 w-4" />
            Tambah Badge
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {draft.statement_badges.map((sb, idx) => (
            <div
              key={sb.id}
              className="rounded-2xl border border-[#101114]/10 bg-[#fbfbfc] p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className="inline-flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl shadow-xs"
                    style={{ background: sb.bg, color: sb.color }}
                  >
                    {sb.image_url ? (
                      <img src={sb.image_url} alt={sb.label} className="h-full w-full object-contain p-1" />
                    ) : (
                      renderPresetIcon(sb.icon_key, 'h-4 w-4')
                    )}
                  </span>
                  <ToggleSwitch
                    checked={sb.enabled}
                    onChange={(checked) => updateStatementBadge(idx, { enabled: checked })}
                    label={sb.label || `Badge #${idx + 1}`}
                  />
                </div>
                <OrderControls
                  index={idx}
                  length={draft.statement_badges.length}
                  onMoveUp={() =>
                    setDraft((prev) => ({
                      ...prev,
                      statement_badges: moveArrayItem(prev.statement_badges, idx, idx - 1),
                    }))
                  }
                  onMoveDown={() =>
                    setDraft((prev) => ({
                      ...prev,
                      statement_badges: moveArrayItem(prev.statement_badges, idx, idx + 1),
                    }))
                  }
                  onRemove={() =>
                    setDraft((prev) => ({
                      ...prev,
                      statement_badges: prev.statement_badges.filter((_, i) => i !== idx),
                    }))
                  }
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={sb.label}
                  onChange={(e) => updateStatementBadge(idx, { label: e.target.value })}
                  placeholder="Label badge"
                  className={`${inputClass} py-2 text-xs`}
                />
                <select
                  value={sb.icon_key}
                  onChange={(e) => updateStatementBadge(idx, { icon_key: e.target.value })}
                  className={`${inputClass} py-2 text-xs`}
                >
                  {PRESET_ICON_OPTIONS.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <ColorHexInput
                  label="Latar"
                  value={sb.bg}
                  fallback="#0061ff"
                  onChange={(hex) => updateStatementBadge(idx, { bg: hex })}
                />
                <ColorHexInput
                  label="Warna Ikon"
                  value={sb.color}
                  fallback="#ffffff"
                  onChange={(hex) => updateStatementBadge(idx, { color: hex })}
                />
              </div>
              <SiteImageUploadField
                label="Upload Logo Custom (Opsional)"
                value={sb.image_url}
                folder="logos"
                previewBg={sb.bg}
                onChange={(url) => updateStatementBadge(idx, { image_url: url })}
                notify={notify}
              />
            </div>
          ))}
        </div>
      </div>

      {/* 3. Tool Marquee Items */}
      <div className="rounded-3xl border border-[#101114]/10 bg-white p-6 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#101114]/8">
          <div>
            <h4 className="text-sm font-extrabold text-[#101114]">
              3. Marquee Tools (`#keahlian`)
            </h4>
            <p className="text-xs text-[#101114]/55">
              Daftar pill tools yang berjalan horizontal. Bisa diberi logo gambar custom per tool.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <ToggleSwitch
              checked={draft.tool_marquee_enabled}
              onChange={(checked) => setDraft({ ...draft, tool_marquee_enabled: checked })}
              label="Tampilkan Marquee"
            />
            <button
              type="button"
              onClick={() =>
                setDraft((prev) => ({
                  ...prev,
                  tool_marquee_items: [
                    ...prev.tool_marquee_items,
                    {
                      name: 'Tool Baru',
                      color: '#0061ff',
                      icon_key: '',
                      image_url: null,
                      enabled: true,
                    },
                  ],
                }))
              }
              className={btnSoft}
            >
              <Plus className="h-4 w-4" />
              Tambah Tool
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
          {draft.tool_marquee_items.map((tool, idx) => (
            <div
              key={`${idx}-${tool.name}`}
              className="rounded-2xl border border-[#101114]/10 bg-[#fbfbfc] p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <ToggleSwitch
                    checked={tool.enabled !== false}
                    onChange={(checked) => updateMarqueeItem(idx, { enabled: checked })}
                    label=""
                  />
                  <span className="inline-flex items-center gap-2 rounded-full border border-[#101114]/10 bg-white px-3 py-1 text-xs font-bold">
                    {tool.image_url ? (
                      <img src={tool.image_url} alt={tool.name} className="h-4 w-4 object-contain" />
                    ) : tool.icon_key ? (
                      renderPresetIcon(tool.icon_key, 'h-3.5 w-3.5')
                    ) : (
                      <i className="h-2.5 w-2.5 rounded-full" style={{ background: tool.color }} />
                    )}
                    {tool.name || '(tanpa nama)'}
                  </span>
                </div>
                <OrderControls
                  index={idx}
                  length={draft.tool_marquee_items.length}
                  onMoveUp={() =>
                    setDraft((prev) => ({
                      ...prev,
                      tool_marquee_items: moveArrayItem(prev.tool_marquee_items, idx, idx - 1),
                    }))
                  }
                  onMoveDown={() =>
                    setDraft((prev) => ({
                      ...prev,
                      tool_marquee_items: moveArrayItem(prev.tool_marquee_items, idx, idx + 1),
                    }))
                  }
                  onRemove={() =>
                    setDraft((prev) => ({
                      ...prev,
                      tool_marquee_items: prev.tool_marquee_items.filter((_, i) => i !== idx),
                    }))
                  }
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <Field label="Nama Tool">
                  <input
                    type="text"
                    value={tool.name}
                    onChange={(e) => updateMarqueeItem(idx, { name: e.target.value })}
                    className={`${inputClass} py-2 text-xs`}
                  />
                </Field>
                <div>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-[#101114]/55 mb-1">
                    Ikon Bawaan (Opsional)
                  </span>
                  <select
                    value={tool.icon_key || ''}
                    onChange={(e) => updateMarqueeItem(idx, { icon_key: e.target.value })}
                    className={`${inputClass} py-2 text-xs`}
                  >
                    <option value="">Titik Warna Saja (Default)</option>
                    {PRESET_ICON_OPTIONS.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <ColorHexInput
                  label="Warna Titik / Aksen"
                  value={tool.color}
                  fallback="#0061ff"
                  onChange={(hex) => updateMarqueeItem(idx, { color: hex })}
                />
              </div>

              <SiteImageUploadField
                label="Upload Logo Tool Custom (Opsional)"
                value={tool.image_url}
                folder="logos"
                onChange={(url) => updateMarqueeItem(idx, { image_url: url })}
                notify={notify}
              />
            </div>
          ))}
        </div>
      </div>

      {/* 4. Hero Bokeh Dots */}
      <div className="rounded-3xl border border-[#101114]/10 bg-white p-6 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#101114]/8">
          <div>
            <h4 className="text-sm font-extrabold text-[#101114]">
              4. Titik Bokeh Melayang di Hero
            </h4>
            <p className="text-xs text-[#101114]/55">
              Aksen lingkaran kecil yang mengambang di belakang konten Hero.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setDraft((prev) => ({
                ...prev,
                hero_bokeh_dots: [
                  ...prev.hero_bokeh_dots,
                  {
                    id: `bokeh-${Date.now()}`,
                    label: 'Titik Bokeh Baru',
                    l: '50%',
                    t: '18%',
                    s: 12,
                    c: '#0061ff',
                    d: 0.5,
                    enabled: true,
                    image_url: null,
                  },
                ],
              }))
            }
            className={btnSoft}
          >
            <Plus className="h-4 w-4" />
            Tambah Titik
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {draft.hero_bokeh_dots.map((dot, idx) => (
            <div
              key={dot.id || `dot-${idx}`}
              className="rounded-2xl border border-[#101114]/10 bg-[#fbfbfc] p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-4 w-4 rounded-full shrink-0"
                    style={{ background: dot.c }}
                  />
                  <ToggleSwitch
                    checked={dot.enabled !== false}
                    onChange={(checked) => updateBokeh(idx, { enabled: checked })}
                    label={dot.label || `Bokeh #${idx + 1}`}
                  />
                </div>
                <OrderControls
                  index={idx}
                  length={draft.hero_bokeh_dots.length}
                  onMoveUp={() =>
                    setDraft((prev) => ({
                      ...prev,
                      hero_bokeh_dots: moveArrayItem(prev.hero_bokeh_dots, idx, idx - 1),
                    }))
                  }
                  onMoveDown={() =>
                    setDraft((prev) => ({
                      ...prev,
                      hero_bokeh_dots: moveArrayItem(prev.hero_bokeh_dots, idx, idx + 1),
                    }))
                  }
                  onRemove={() =>
                    setDraft((prev) => ({
                      ...prev,
                      hero_bokeh_dots: prev.hero_bokeh_dots.filter((_, i) => i !== idx),
                    }))
                  }
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <Field label="Kiri (left)">
                  <input
                    type="text"
                    value={dot.l}
                    onChange={(e) => updateBokeh(idx, { l: e.target.value })}
                    placeholder="22%"
                    className={`${inputClass} py-1.5 text-xs font-mono`}
                  />
                </Field>
                <Field label="Atas (top)">
                  <input
                    type="text"
                    value={dot.t}
                    onChange={(e) => updateBokeh(idx, { t: e.target.value })}
                    placeholder="24%"
                    className={`${inputClass} py-1.5 text-xs font-mono`}
                  />
                </Field>
                <Field label="Ukuran (px)">
                  <input
                    type="number"
                    min="4"
                    max="64"
                    value={dot.s}
                    onChange={(e) => updateBokeh(idx, { s: Number(e.target.value) || 12 })}
                    className={`${inputClass} py-1.5 text-xs font-mono`}
                  />
                </Field>
                <Field label="Delay (d)">
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={dot.d}
                    onChange={(e) => updateBokeh(idx, { d: Number(e.target.value) || 0 })}
                    className={`${inputClass} py-1.5 text-xs font-mono`}
                  />
                </Field>
              </div>
              <ColorHexInput
                label="Warna Titik"
                value={dot.c}
                fallback="#0061ff"
                onChange={(hex) => updateBokeh(idx, { c: hex })}
              />
            </div>
          ))}
        </div>
      </div>

      {/* 5. Kinetic Ticker 2 (Lime Reverse Marquee) */}
      <div className="rounded-3xl border border-[#101114]/10 bg-white p-6 space-y-3 shadow-xs">
        <h4 className="text-sm font-extrabold text-[#101114]">
          5. Marquee Lime (Setelah Alur Kerja)
        </h4>
        <div className="flex flex-wrap gap-2">
          {draft.kinetic_ticker_2.map((item, idx) => (
            <span
              key={`${item}-${idx}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#c6f135] px-3 py-1.5 text-xs font-extrabold text-[#142006]"
            >
              {item}
              <button
                type="button"
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    kinetic_ticker_2: prev.kinetic_ticker_2.filter((_, i) => i !== idx),
                  }))
                }
                aria-label={`Hapus ${item}`}
                className="text-[#142006]/70 hover:text-[#142006] cursor-pointer"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          <input
            type="text"
            value={newTicker2}
            onChange={(e) => setNewTicker2(e.target.value)}
            placeholder="Tambah frasa marquee lime..."
            className={`${inputClass} max-w-xs py-2`}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && newTicker2.trim()) {
                e.preventDefault();
                setDraft((prev) => ({
                  ...prev,
                  kinetic_ticker_2: [...prev.kinetic_ticker_2, newTicker2.trim()],
                }));
                setNewTicker2('');
              }
            }}
          />
          <button
            type="button"
            onClick={() => {
              if (!newTicker2.trim()) return;
              setDraft((prev) => ({
                ...prev,
                kinetic_ticker_2: [...prev.kinetic_ticker_2, newTicker2.trim()],
              }));
              setNewTicker2('');
            }}
            className={btnSoft}
          >
            <Plus className="h-4 w-4" />
            Tambah
          </button>
        </div>
      </div>
    </div>
  );
}
