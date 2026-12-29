import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import type { GradingPreset } from '../../../lib/portfolioContent';
import {
  resetSiteContent,
  saveSiteContent,
  type ColorGradingContent,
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

interface ColorGradingSubTabProps {
  value: ColorGradingContent;
  onSaved: (next: ColorGradingContent) => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

function parseScopeText(raw: string): number[] {
  return raw
    .split(',')
    .map((part) => Number(part.trim()))
    .filter((num) => Number.isFinite(num))
    .map((num) => Math.max(0, Math.min(100, Math.round(num))));
}

function createNewPreset(index: number): GradingPreset {
  const id = `preset-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  return {
    id,
    label: `Preset Baru ${index + 1}`,
    color: '#0061ff',
    beforeBadge: 'RAW / LOG',
    badge: `GRADED · PRESET ${index + 1}`,
    beforeImage: null,
    afterImage: null,
    enabled: true,
    showScope: true,
    scopeColor: '#0061ff',
    title: `Preset Baru ${index + 1} — Nama Proyek`,
    desc: 'Jelaskan pendekatan warna, pencahayaan, atau proses teknis di balik perbandingan before & after ini.',
    tool: 'Workflow: Adobe Premiere Pro · Lumetri & Curves',
    filter: 'contrast(1.15) saturate(1.15) brightness(1.02)',
    metrics: [
      { k: 'Temperature', v: '+8 Warm' },
      { k: 'Contrast', v: '+20 Soft' },
      { k: 'Saturation', v: '115%' },
      { k: 'Shadows', v: 'Clean' },
    ],
    scope: [24, 42, 60, 74, 62, 78, 86, 68, 52, 66, 80, 72, 56, 44, 38, 50, 64, 54, 40, 28],
  };
}

export function ColorGradingSubTab({ value, onSaved, notify }: ColorGradingSubTabProps) {
  const [draft, setDraft] = useState<ColorGradingContent>(value);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [openId, setOpenId] = useState<string | null>(() => value.presets[0]?.id ?? null);
  const [scopeInputs, setScopeInputs] = useState<Record<string, string>>({});

  useEffect(() => {
    setDraft(value);
    const nextScopeMap: Record<string, string> = {};
    for (const p of value.presets) {
      nextScopeMap[p.id] = (p.scope || []).join(', ');
    }
    setScopeInputs(nextScopeMap);
  }, [value]);

  const dirty = JSON.stringify(draft) !== JSON.stringify(value);

  async function handleSave() {
    setSaving(true);
    try {
      const normalizedPresets = draft.presets.map((p) => {
        const rawScope = scopeInputs[p.id];
        const parsedScope =
          typeof rawScope === 'string' ? parseScopeText(rawScope) : (p.scope || []);
        return {
          ...p,
          scope: parsedScope,
          beforeImage: p.beforeImage?.trim() ? p.beforeImage.trim() : null,
          afterImage: p.afterImage?.trim() ? p.afterImage.trim() : null,
          scopeColor: p.scopeColor?.trim() || p.color,
        };
      });
      const payload: ColorGradingContent = {
        ...draft,
        presets: normalizedPresets,
      };
      const saved = await saveSiteContent('color_grading', payload);
      setDraft(saved);
      onSaved(saved);
      notify('success', 'Konten Lab Before/After berhasil disimpan.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menyimpan Lab Before/After.');
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    setResetting(true);
    try {
      const def = await resetSiteContent('color_grading');
      setDraft(def);
      const nextScopeMap: Record<string, string> = {};
      for (const p of def.presets) {
        nextScopeMap[p.id] = (p.scope || []).join(', ');
      }
      setScopeInputs(nextScopeMap);
      setOpenId(def.presets[0]?.id ?? null);
      onSaved(def);
      notify('info', 'Lab Before/After dikembalikan ke default.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal mereset Lab Before/After.');
    } finally {
      setResetting(false);
    }
  }

  function updatePreset(idx: number, patch: Partial<GradingPreset>) {
    setDraft((prev) => ({
      ...prev,
      presets: prev.presets.map((p, i) => (i === idx ? { ...p, ...patch } : p)),
    }));
  }

  function updateMetric(presetIdx: number, metricIdx: number, patch: { k?: string; v?: string }) {
    setDraft((prev) => ({
      ...prev,
      presets: prev.presets.map((p, i) => {
        if (i !== presetIdx) return p;
        return {
          ...p,
          metrics: (p.metrics || []).map((m, j) => (j === metricIdx ? { ...m, ...patch } : m)),
        };
      }),
    }));
  }

  function addMetric(presetIdx: number) {
    setDraft((prev) => ({
      ...prev,
      presets: prev.presets.map((p, i) =>
        i === presetIdx
          ? { ...p, metrics: [...(p.metrics || []), { k: 'Metric', v: 'Value' }] }
          : p
      ),
    }));
  }

  function removeMetric(presetIdx: number, metricIdx: number) {
    setDraft((prev) => ({
      ...prev,
      presets: prev.presets.map((p, i) =>
        i === presetIdx
          ? { ...p, metrics: (p.metrics || []).filter((_, j) => j !== metricIdx) }
          : p
      ),
    }));
  }

  function addPreset() {
    const nextPreset = createNewPreset(draft.presets.length);
    setDraft((prev) => ({ ...prev, presets: [...prev.presets, nextPreset] }));
    setScopeInputs((prev) => ({ ...prev, [nextPreset.id]: nextPreset.scope.join(', ') }));
    setOpenId(nextPreset.id);
  }

  function removePreset(idx: number) {
    const target = draft.presets[idx];
    setDraft((prev) => ({
      ...prev,
      presets: prev.presets.filter((_, i) => i !== idx),
    }));
    if (target && openId === target.id) {
      setOpenId(draft.presets[0]?.id ?? null);
    }
  }

  return (
    <div className="space-y-5">
      <SubTabActionBar
        title="Lab Before/After"
        subtitle="Kelola header seksi 1B Lab Color Grading, daftar preset, foto before/after, grafik histogram, metrik, dan teks workflow."
        contentKey="color_grading"
        saving={saving}
        resetting={resetting}
        dirty={dirty}
        onSave={handleSave}
        onReset={handleReset}
      />

      {/* Section Header */}
      <div className="rounded-3xl border border-[#101114]/10 bg-white p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#101114]/8 pb-4">
          <div>
            <h4 className="text-sm font-extrabold tracking-tight">Header Seksi 1B Lab Color Grading</h4>
            <p className="text-xs text-[#101114]/55">
              Mengatur teks pengantar dan visibilitas seluruh seksi Before/After di halaman publik.
            </p>
          </div>
          <ToggleSwitch
            checked={draft.enabled !== false}
            onChange={(next) => setDraft((prev) => ({ ...prev, enabled: next }))}
            label="Tampilkan Seksi 1B"
            hint="Nonaktifkan untuk menyembunyikan seluruh Lab Before/After"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Field label="Badge Nomor Seksi">
            <input
              type="text"
              value={draft.section_num}
              onChange={(e) => setDraft((prev) => ({ ...prev, section_num: e.target.value }))}
              placeholder="1B"
              className={inputClass}
            />
          </Field>
          <Field label="Label Seksi">
            <input
              type="text"
              value={draft.section_tag}
              onChange={(e) => setDraft((prev) => ({ ...prev, section_tag: e.target.value }))}
              placeholder="Lab Color Grading"
              className={inputClass}
            />
          </Field>
          <Field label="Fallback Badge Kiri" hint="Dipakai jika badge kiri preset kosong">
            <input
              type="text"
              value={draft.raw_badge_label}
              onChange={(e) => setDraft((prev) => ({ ...prev, raw_badge_label: e.target.value }))}
              placeholder="RAW / LOG"
              className={inputClass}
            />
          </Field>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Judul Utama (Teks Biasa)">
            <input
              type="text"
              value={draft.heading_prefix}
              onChange={(e) => setDraft((prev) => ({ ...prev, heading_prefix: e.target.value }))}
              placeholder="Geser & rasakan beda"
              className={inputClass}
            />
          </Field>
          <Field label="Judul Highlight (Biru)">
            <input
              type="text"
              value={draft.heading_highlight}
              onChange={(e) => setDraft((prev) => ({ ...prev, heading_highlight: e.target.value }))}
              placeholder="before & after."
              className={inputClass}
            />
          </Field>
        </div>

        <Field label="Subjudul / Deskripsi Kanan">
          <textarea
            rows={2}
            value={draft.description}
            onChange={(e) => setDraft((prev) => ({ ...prev, description: e.target.value }))}
            placeholder="Simulasi langsung pendekatan color grading untuk footage lapangan..."
            className={inputClass}
          />
        </Field>
      </div>

      {/* Presets List */}
      <div className="rounded-3xl border border-[#101114]/10 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-extrabold tracking-tight">
              Daftar Preset Before/After ({draft.presets.length})
            </h4>
            <p className="text-xs text-[#101114]/55">
              Kosongkan foto Before/After jika ingin memakai ilustrasi pemandangan SVG bawaan.
            </p>
          </div>
          <button type="button" onClick={addPreset} className={btnSoft}>
            <Plus className="h-4 w-4" />
            Tambah Preset
          </button>
        </div>

        {draft.presets.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#101114]/15 bg-[#fbfbfc] p-8 text-center text-sm text-[#101114]/55">
            Belum ada preset. Klik <b>Tambah Preset</b> untuk menambahkan perbandingan baru.
          </div>
        ) : (
          <div className="space-y-3">
            {draft.presets.map((preset, idx) => {
              const isOpen = openId === preset.id;
              const isVisible = preset.enabled !== false;
              const barColor = preset.scopeColor?.trim() || preset.color || '#0061ff';
              const rawScope =
                typeof scopeInputs[preset.id] === 'string'
                  ? scopeInputs[preset.id]
                  : (preset.scope || []).join(', ');
              const previewBars = parseScopeText(rawScope);

              return (
                <div
                  key={preset.id || `preset-${idx}`}
                  className={`rounded-2xl border transition ${
                    isVisible
                      ? 'border-[#101114]/12 bg-[#fbfbfc]'
                      : 'border-[#101114]/8 bg-[#f3f3f5]/70 opacity-80'
                  }`}
                >
                  {/* Preset Row Header */}
                  <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                    <button
                      type="button"
                      onClick={() => setOpenId(isOpen ? null : preset.id)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer"
                    >
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-full ring-2 ring-white shadow-xs"
                        style={{ background: preset.color || '#0061ff' }}
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-extrabold text-[#101114]">
                          {preset.label || `Preset ${idx + 1}`}
                        </span>
                        <span className="block truncate text-[11px] text-[#101114]/50">
                          {preset.title || 'Tanpa judul kartu'}
                          {!isVisible ? ' · Disembunyikan' : ''}
                          {preset.beforeImage || preset.afterImage ? ' · Foto Kustom' : ' · SVG Bawaan'}
                        </span>
                      </span>
                      <span className="ml-auto mr-2 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white text-[#101114]/65 border border-[#101114]/10">
                        {isOpen ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </span>
                    </button>

                    <OrderControls
                      index={idx}
                      length={draft.presets.length}
                      onMoveUp={() =>
                        setDraft((prev) => ({
                          ...prev,
                          presets: moveArrayItem(prev.presets, idx, idx - 1),
                        }))
                      }
                      onMoveDown={() =>
                        setDraft((prev) => ({
                          ...prev,
                          presets: moveArrayItem(prev.presets, idx, idx + 1),
                        }))
                      }
                      onRemove={() => removePreset(idx)}
                    />
                  </div>

                  {/* Preset Editor Body */}
                  {isOpen ? (
                    <div className="border-t border-[#101114]/10 bg-white rounded-b-2xl p-4 sm:p-5 space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <ToggleSwitch
                          checked={isVisible}
                          onChange={(next) => updatePreset(idx, { enabled: next })}
                          label="Tampilkan Preset Ini"
                          hint="Sembunyikan tanpa menghapus pengaturan"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Field label="Nama Tombol Preset">
                          <input
                            type="text"
                            value={preset.label}
                            onChange={(e) => updatePreset(idx, { label: e.target.value })}
                            placeholder="Warm Craft"
                            className={inputClass}
                          />
                        </Field>
                        <ColorHexInput
                          label="Warna Titik / Dot Preset"
                          value={preset.color}
                          fallback="#ff6a00"
                          onChange={(hex) => updatePreset(idx, { color: hex })}
                        />
                      </div>

                      {/* Before & After Image Uploads */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <div className="rounded-2xl border border-[#101114]/10 bg-[#fbfbfc] p-4 space-y-3">
                          <SiteImageUploadField
                            label="Foto Before (Kiri)"
                            value={preset.beforeImage}
                            folder="grading"
                            previewAspect="wide"
                            previewFit="cover"
                            onChange={(url) => updatePreset(idx, { beforeImage: url })}
                            notify={notify}
                          />
                          <Field label="Atau URL Foto Before (Opsional)" hint="Contoh: /images/raw.jpg atau https://...">
                            <input
                              type="text"
                              value={preset.beforeImage || ''}
                              onChange={(e) =>
                                updatePreset(idx, { beforeImage: e.target.value || null })
                              }
                              placeholder="/images/before.jpg"
                              className={`${inputClass} py-2 font-mono text-xs`}
                            />
                          </Field>
                        </div>

                        <div className="rounded-2xl border border-[#101114]/10 bg-[#fbfbfc] p-4 space-y-3">
                          <SiteImageUploadField
                            label="Foto After (Kanan)"
                            value={preset.afterImage}
                            folder="grading"
                            previewAspect="wide"
                            previewFit="cover"
                            onChange={(url) => updatePreset(idx, { afterImage: url })}
                            notify={notify}
                          />
                          <Field label="Atau URL Foto After (Opsional)" hint="Contoh: /images/graded.jpg atau https://...">
                            <input
                              type="text"
                              value={preset.afterImage || ''}
                              onChange={(e) =>
                                updatePreset(idx, { afterImage: e.target.value || null })
                              }
                              placeholder="/images/after.jpg"
                              className={`${inputClass} py-2 font-mono text-xs`}
                            />
                          </Field>
                        </div>
                      </div>

                      {/* Frame Badges */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Field label="Badge Kiri Atas Frame" hint="Default: RAW / LOG">
                          <input
                            type="text"
                            value={preset.beforeBadge ?? ''}
                            onChange={(e) => updatePreset(idx, { beforeBadge: e.target.value })}
                            placeholder={draft.raw_badge_label || 'RAW / LOG'}
                            className={inputClass}
                          />
                        </Field>
                        <Field label="Badge Kanan Atas Frame" hint="Contoh: GRADED · WARM CRAFT">
                          <input
                            type="text"
                            value={preset.badge}
                            onChange={(e) => updatePreset(idx, { badge: e.target.value })}
                            placeholder="GRADED · WARM CRAFT"
                            className={inputClass}
                          />
                        </Field>
                      </div>

                      {/* Right Card Copy */}
                      <div className="grid grid-cols-1 gap-4">
                        <Field label="Judul Kartu Kanan">
                          <input
                            type="text"
                            value={preset.title}
                            onChange={(e) => updatePreset(idx, { title: e.target.value })}
                            placeholder="Warm Craft — RAWALO ANYAMI"
                            className={inputClass}
                          />
                        </Field>
                        <Field label="Deskripsi Singkat">
                          <textarea
                            rows={2}
                            value={preset.desc}
                            onChange={(e) => updatePreset(idx, { desc: e.target.value })}
                            placeholder="Menghangatkan midtone kayu dan bahan alami..."
                            className={inputClass}
                          />
                        </Field>
                      </div>

                      {/* Histogram / Scope */}
                      <div className="rounded-2xl border border-[#101114]/10 bg-[#fbfbfc] p-4 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <ToggleSwitch
                            checked={preset.showScope !== false}
                            onChange={(next) => updatePreset(idx, { showScope: next })}
                            label="Tampilkan Grafik Histogram"
                            hint="Aktifkan/nonaktifkan bar scope di kartu kanan"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
                          <div className="sm:col-span-4">
                            <ColorHexInput
                              label="Warna Bar Grafik"
                              value={preset.scopeColor || preset.color || '#0061ff'}
                              fallback="#0061ff"
                              onChange={(hex) => updatePreset(idx, { scopeColor: hex })}
                            />
                          </div>
                          <div className="sm:col-span-8">
                            <Field
                              label="Nilai Tinggi Bar (0–100, pisahkan koma)"
                              hint="Contoh: 28, 44, 62, 78, 66, 84"
                            >
                              <input
                                type="text"
                                value={rawScope}
                                onChange={(e) => {
                                  const nextRaw = e.target.value;
                                  setScopeInputs((prev) => ({ ...prev, [preset.id]: nextRaw }));
                                  updatePreset(idx, { scope: parseScopeText(nextRaw) });
                                }}
                                placeholder="28, 44, 62, 78, 66, 84..."
                                className={`${inputClass} py-2 font-mono text-xs`}
                              />
                            </Field>
                          </div>
                        </div>

                        {preset.showScope !== false && previewBars.length > 0 ? (
                          <div
                            aria-hidden="true"
                            className="flex h-14 items-end gap-1 rounded-xl bg-[#101114] p-2.5"
                          >
                            {previewBars.map((h, bIdx) => (
                              <span
                                key={`preview-${preset.id}-${bIdx}`}
                                className="flex-1 rounded-t-xs"
                                style={{
                                  height: `${h}%`,
                                  background: `linear-gradient(to top, ${barColor}, #c6f135)`,
                                  opacity: 0.9,
                                }}
                              />
                            ))}
                          </div>
                        ) : null}
                      </div>

                      {/* Metric Cards */}
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="block text-xs font-bold uppercase tracking-wider text-[#101114]/60">
                              Kartu Metrik ({(preset.metrics || []).length})
                            </span>
                            <p className="text-[11px] text-[#101114]/50">
                              Label &amp; nilai bebas diubah (mis. Temperature → +18 Warm, atau RENDER ENGINE → Cycles).
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => addMetric(idx)}
                            className="inline-flex items-center gap-1 rounded-full bg-[#f3f3f5] px-3 py-1.5 text-xs font-bold text-[#101114] hover:bg-[#e7e8ec] cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Tambah Metrik
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {(preset.metrics || []).map((metric, mIdx) => (
                            <div
                              key={`${preset.id}-metric-${mIdx}`}
                              className="flex items-start gap-2 rounded-xl border border-[#101114]/10 bg-[#fbfbfc] p-3"
                            >
                              <div className="grid flex-1 grid-cols-1 gap-2">
                                <input
                                  type="text"
                                  value={metric.k}
                                  onChange={(e) =>
                                    updateMetric(idx, mIdx, { k: e.target.value })
                                  }
                                  placeholder="LABEL (mis. TEMPERATURE)"
                                  aria-label={`Label metrik ${mIdx + 1}`}
                                  className={`${inputClass} py-1.5 text-xs font-bold uppercase`}
                                />
                                <input
                                  type="text"
                                  value={metric.v}
                                  onChange={(e) =>
                                    updateMetric(idx, mIdx, { v: e.target.value })
                                  }
                                  placeholder="Nilai (mis. +18 Warm)"
                                  aria-label={`Nilai metrik ${mIdx + 1}`}
                                  className={`${inputClass} py-1.5 text-xs`}
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() => removeMetric(idx, mIdx)}
                                title="Hapus metrik"
                                aria-label="Hapus metrik"
                                className="mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-[#c62828]/20 bg-[#fff1f0] text-[#c62828] hover:bg-[#ffe1de] cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Workflow Row */}
                      <Field label="Baris Teks Workflow">
                        <input
                          type="text"
                          value={preset.tool}
                          onChange={(e) => updatePreset(idx, { tool: e.target.value })}
                          placeholder="Workflow: Adobe Premiere Pro · Lumetri & Curves"
                          className={inputClass}
                        />
                      </Field>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
