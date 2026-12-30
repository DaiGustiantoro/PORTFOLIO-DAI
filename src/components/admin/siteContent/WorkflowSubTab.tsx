import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import { PRESET_ICON_OPTIONS, renderPresetIcon } from '../../../lib/iconRegistry';
import {
  resetSiteContent,
  saveSiteContent,
  type GradingLookBadge,
  type ServiceCardItem,
  type SkillCardItem,
  type WorkflowContent,
  type WorkflowStepItem,
} from '../../../lib/siteContent';
import { btnSoft, Field, inputClass } from '../AdminUi';
import {
  ColorHexInput,
  moveArrayItem,
  OrderControls,
  SectionHeaderFields,
  SiteImageUploadField,
  SubTabActionBar,
  ToggleSwitch,
} from './SiteContentShared';

interface WorkflowSubTabProps {
  value: WorkflowContent;
  onSaved: (next: WorkflowContent) => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function WorkflowSubTab({ value, onSaved, notify }: WorkflowSubTabProps) {
  const [draft, setDraft] = useState<WorkflowContent>(value);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [showAdvancedBento, setShowAdvancedBento] = useState(false);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  const dirty = JSON.stringify(draft) !== JSON.stringify(value);

  async function handleSave() {
    setSaving(true);
    try {
      const saved = await saveSiteContent('workflow', draft);
      setDraft(saved);
      onSaved(saved);
      notify('success', 'Konten Alur Kerja berhasil disimpan.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menyimpan Alur Kerja.');
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    setResetting(true);
    try {
      const def = await resetSiteContent('workflow');
      setDraft(def);
      onSaved(def);
      notify('info', 'Alur Kerja dikembalikan ke default.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal mereset Alur Kerja.');
    } finally {
      setResetting(false);
    }
  }

  function updateStep(idx: number, patch: Partial<WorkflowStepItem>) {
    setDraft((prev) => ({
      ...prev,
      steps: prev.steps.map((st, i) => (i === idx ? { ...st, ...patch } : st)),
    }));
  }

  function addStep() {
    const nextNum = String(draft.steps.length + 1).padStart(2, '0');
    setDraft((prev) => ({
      ...prev,
      steps: [
        ...prev.steps,
        {
          num: `STEP ${nextNum}`,
          color: '#0061ff',
          title: 'Langkah Baru',
          desc: 'Jelaskan aktivitas utama pada tahap ini.',
          output: 'Output Deliverable',
          icon_key: '',
          image_url: null,
          enabled: true,
        },
      ],
    }));
  }

  function removeStep(idx: number) {
    setDraft((prev) => ({
      ...prev,
      steps: prev.steps.filter((_, i) => i !== idx),
    }));
  }

  function updateLook(idx: number, patch: Partial<GradingLookBadge>) {
    setDraft((prev) => ({
      ...prev,
      grading_bento_looks: prev.grading_bento_looks.map((lk, i) =>
        i === idx ? { ...lk, ...patch } : lk
      ),
    }));
  }

  function updateSkillCard(idx: number, patch: Partial<SkillCardItem>) {
    setDraft((prev) => ({
      ...prev,
      skill_cards: (prev.skill_cards || []).map((c, i) => (i === idx ? { ...c, ...patch } : c)),
    }));
  }

  function addSkillCard() {
    const id = `skill-${Date.now()}`;
    setDraft((prev) => ({
      ...prev,
      skill_cards: [
        ...(prev.skill_cards || []),
        {
          id,
          title: 'Bidang Keahlian Baru',
          badge: 'Praktisi Aktif',
          tools_label: 'Tools',
          tools: '',
          evidence: '',
          color: '#0061ff',
        },
      ],
    }));
  }

  function removeSkillCard(idx: number) {
    setDraft((prev) => ({
      ...prev,
      skill_cards: (prev.skill_cards || []).filter((_, i) => i !== idx),
    }));
  }

  function updateService(idx: number, patch: Partial<ServiceCardItem>) {
    setDraft((prev) => ({
      ...prev,
      services: prev.services.map((s, i) => (i === idx ? { ...s, ...patch } : s)),
    }));
  }

  return (
    <div className="space-y-5">
      <SubTabActionBar
        title="Alur Kerja"
        subtitle="Atur header seksi 3 Alur Kerja, daftar langkah kerja, catatan/CTA bawah, serta kartu Bento Keahlian & Layanan 3B."
        contentKey="workflow"
        saving={saving}
        resetting={resetting}
        dirty={dirty}
        onSave={handleSave}
        onReset={handleReset}
      />

      {/* Section Header */}
      <div className="rounded-3xl border border-[#101114]/10 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <h4 className="text-sm font-extrabold tracking-tight">Header Seksi 3 — Alur Kerja</h4>
        <SectionHeaderFields
          value={draft.header}
          onChange={(next) => setDraft((prev) => ({ ...prev, header: next }))}
          showSuffix
        />
      </div>

      {/* Workflow Steps */}
      <div className="rounded-3xl border border-[#101114]/10 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-extrabold tracking-tight">
              Langkah Kerja ({draft.steps.length})
            </h4>
            <p className="text-xs text-[#101114]/55">
              Tambah, edit, sembunyikan, atau ubah urutan langkah. Ikon bawaan atau gambar kecil bersifat opsional.
            </p>
          </div>
          <button type="button" onClick={addStep} className={btnSoft}>
            <Plus className="h-4 w-4" />
            Tambah Langkah
          </button>
        </div>

        {draft.steps.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#101114]/15 bg-[#fbfbfc] p-6 text-center text-sm text-[#101114]/55">
            Belum ada langkah kerja. Klik <b>Tambah Langkah</b> untuk menambahkan.
          </div>
        ) : (
          <div className="space-y-4">
            {draft.steps.map((st, idx) => {
              const isActive = st.enabled !== false;
              return (
                <div
                  key={`step-${idx}`}
                  className={`rounded-2xl border p-4 sm:p-5 space-y-4 ${
                    isActive
                      ? 'border-[#101114]/12 bg-[#fbfbfc]'
                      : 'border-[#101114]/8 bg-[#f3f3f5]/70 opacity-80'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        className="grid h-8 w-8 place-items-center rounded-xl text-white"
                        style={{ background: st.color || '#0061ff' }}
                      >
                        {st.image_url ? (
                          <img
                            src={st.image_url}
                            alt=""
                            className="h-5 w-5 object-contain"
                          />
                        ) : st.icon_key ? (
                          renderPresetIcon(st.icon_key, 'h-4 w-4')
                        ) : (
                          <span className="text-[10px] font-black">{idx + 1}</span>
                        )}
                      </span>
                      <ToggleSwitch
                        checked={isActive}
                        onChange={(next) => updateStep(idx, { enabled: next })}
                        label={st.title || `Langkah ${idx + 1}`}
                      />
                    </div>
                    <OrderControls
                      index={idx}
                      length={draft.steps.length}
                      onMoveUp={() =>
                        setDraft((prev) => ({
                          ...prev,
                          steps: moveArrayItem(prev.steps, idx, idx - 1),
                        }))
                      }
                      onMoveDown={() =>
                        setDraft((prev) => ({
                          ...prev,
                          steps: moveArrayItem(prev.steps, idx, idx + 1),
                        }))
                      }
                      onRemove={() => removeStep(idx)}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <Field label="Kode / Nomor Langkah">
                      <input
                        type="text"
                        value={st.num}
                        onChange={(e) => updateStep(idx, { num: e.target.value })}
                        placeholder="STEP 01"
                        className={`${inputClass} py-2`}
                      />
                    </Field>
                    <Field label="Judul Langkah">
                      <input
                        type="text"
                        value={st.title}
                        onChange={(e) => updateStep(idx, { title: e.target.value })}
                        placeholder="Riset & Brief"
                        className={`${inputClass} py-2`}
                      />
                    </Field>
                    <ColorHexInput
                      label="Warna Titik / Aksen"
                      value={st.color}
                      fallback="#0061ff"
                      onChange={(hex) => updateStep(idx, { color: hex })}
                    />
                  </div>

                  <Field label="Deskripsi">
                    <textarea
                      rows={2}
                      value={st.desc}
                      onChange={(e) => updateStep(idx, { desc: e.target.value })}
                      className={`${inputClass} py-2`}
                    />
                  </Field>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Field label="Label Output / Deliverable">
                      <input
                        type="text"
                        value={st.output}
                        onChange={(e) => updateStep(idx, { output: e.target.value })}
                        placeholder="Angle & Moodboard"
                        className={`${inputClass} py-2`}
                      />
                    </Field>
                    <Field label="Ikon Preset (Opsional)">
                      <select
                        value={st.icon_key || ''}
                        onChange={(e) => updateStep(idx, { icon_key: e.target.value })}
                        className={`${inputClass} py-2`}
                      >
                        <option value="">Titik Berdenyut Bawaan</option>
                        {PRESET_ICON_OPTIONS.map((opt) => (
                          <option key={opt.key} value={opt.key}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </Field>
                  </div>

                  <SiteImageUploadField
                    label="Atau Upload Ikon Kustom Kecil (Opsional)"
                    value={st.image_url}
                    folder="logos"
                    onChange={(url) => updateStep(idx, { image_url: url })}
                    notify={notify}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Note & CTA */}
      <div className="rounded-3xl border border-[#101114]/10 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div>
          <h4 className="text-sm font-extrabold tracking-tight">
            Catatan / CTA Bawah Langkah Kerja (Opsional)
          </h4>
          <p className="text-xs text-[#101114]/55">
            Kosongkan jika tidak ingin menampilkan baris tambahan di bawah 4 kartu langkah kerja.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Field label="Catatan Singkat">
            <input
              type="text"
              value={draft.note_text}
              onChange={(e) => setDraft((prev) => ({ ...prev, note_text: e.target.value }))}
              placeholder="Contoh: Revisi minor gratis 2x"
              className={`${inputClass} py-2`}
            />
          </Field>
          <Field label="Label Tombol CTA">
            <input
              type="text"
              value={draft.cta_label}
              onChange={(e) => setDraft((prev) => ({ ...prev, cta_label: e.target.value }))}
              placeholder="Contoh: Mulai Diskusi →"
              className={`${inputClass} py-2`}
            />
          </Field>
          <Field label="Link Tujuan CTA">
            <input
              type="text"
              value={draft.cta_href}
              onChange={(e) => setDraft((prev) => ({ ...prev, cta_href: e.target.value }))}
              placeholder="#kontak"
              className={`${inputClass} py-2 font-mono text-xs`}
            />
          </Field>
        </div>
      </div>

      {/* Collapsible Advanced: Bento Keahlian & Layanan 3B */}
      <div className="rounded-3xl border border-[#101114]/10 bg-white shadow-xs overflow-hidden">
        <button
          type="button"
          onClick={() => setShowAdvancedBento((v) => !v)}
          className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left hover:bg-[#fbfbfc] cursor-pointer"
        >
          <div>
            <h4 className="text-sm font-extrabold tracking-tight">
              Pengaturan Kartu Bento Keahlian &amp; Layanan 3B
            </h4>
            <p className="text-xs text-[#101114]/55">
              Edit badge LOOK 01/02/03, kartu keahlian (Level, Tools/Fokus &amp; Bukti Karya), dan kartu Layanan 3B.
            </p>
          </div>
          {showAdvancedBento ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        {showAdvancedBento ? (
          <div className="border-t border-[#101114]/8 p-5 sm:p-6 space-y-6">
            {/* Grading Looks badges */}
            <div className="space-y-3">
              <span className="block text-xs font-bold uppercase tracking-wider text-[#101114]/60">
                Badge Look di Bento Color Grading (LOOK 01/02/03)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {draft.grading_bento_looks.map((look, idx) => (
                  <div key={`look-${idx}`} className="rounded-xl border border-[#101114]/10 bg-[#fbfbfc] p-3 space-y-2">
                    <input
                      type="text"
                      value={look.name}
                      onChange={(e) => updateLook(idx, { name: e.target.value })}
                      placeholder="SEGAR · OUTDOOR"
                      className={`${inputClass} py-1.5 text-xs font-bold`}
                    />
                    <input
                      type="text"
                      value={look.tag}
                      onChange={(e) => updateLook(idx, { tag: e.target.value })}
                      placeholder="LOOK 01"
                      className={`${inputClass} py-1.5 text-xs`}
                    />
                    <ColorHexInput
                      label="Warna Latar"
                      value={look.bg}
                      fallback="#0fbf5f"
                      onChange={(hex) => updateLook(idx, { bg: hex })}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Skill Cards (Level + Tools/Fokus + Bukti Karya — no percentage bars) */}
            <div className="space-y-3 border-t border-[#101114]/8 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="block text-xs font-bold uppercase tracking-wider text-[#101114]/60">
                    Kartu Keahlian ({(draft.skill_cards || []).length})
                  </span>
                  <p className="text-[11px] text-[#101114]/50">
                    Menampilkan bidang, badge level/peran, tools/fokus, dan bukti karya nyata (tanpa persentase).
                  </p>
                </div>
                <button type="button" onClick={addSkillCard} className={btnSoft}>
                  <Plus className="h-3.5 w-3.5" />
                  Tambah Kartu Keahlian
                </button>
              </div>

              <Field label="Judul Seksi Kartu Keahlian">
                <input
                  type="text"
                  value={draft.skill_cards_title || ''}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, skill_cards_title: e.target.value }))
                  }
                  placeholder="Keahlian, Tools & Bukti Karya"
                  className={`${inputClass} py-2 text-xs`}
                />
              </Field>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {(draft.skill_cards || []).map((card, idx) => (
                  <div
                    key={card.id || `skill-${idx}`}
                    className="rounded-2xl border border-[#101114]/10 bg-[#fbfbfc] p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold truncate">
                        {card.title || `Kartu ${idx + 1}`}
                      </span>
                      <OrderControls
                        index={idx}
                        length={(draft.skill_cards || []).length}
                        onMoveUp={() =>
                          setDraft((prev) => ({
                            ...prev,
                            skill_cards: moveArrayItem(prev.skill_cards || [], idx, idx - 1),
                          }))
                        }
                        onMoveDown={() =>
                          setDraft((prev) => ({
                            ...prev,
                            skill_cards: moveArrayItem(prev.skill_cards || [], idx, idx + 1),
                          }))
                        }
                        onRemove={() => removeSkillCard(idx)}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <Field label="Bidang Keahlian">
                        <input
                          type="text"
                          value={card.title}
                          onChange={(e) => updateSkillCard(idx, { title: e.target.value })}
                          className={`${inputClass} py-1.5 text-xs font-bold`}
                        />
                      </Field>
                      <Field label="Badge Level / Peran">
                        <input
                          type="text"
                          value={card.badge}
                          onChange={(e) => updateSkillCard(idx, { badge: e.target.value })}
                          placeholder="Tersertifikasi BNSP"
                          className={`${inputClass} py-1.5 text-xs`}
                        />
                      </Field>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <Field label="Jenis Label">
                        <select
                          value={card.tools_label === 'Fokus' ? 'Fokus' : 'Tools'}
                          onChange={(e) =>
                            updateSkillCard(idx, {
                              tools_label: e.target.value === 'Fokus' ? 'Fokus' : 'Tools',
                            })
                          }
                          className={`${inputClass} py-1.5 text-xs`}
                        >
                          <option value="Tools">Tools</option>
                          <option value="Fokus">Fokus</option>
                        </select>
                      </Field>
                      <div className="sm:col-span-2">
                        <ColorHexInput
                          label="Warna Aksen"
                          value={card.color || '#0061ff'}
                          fallback="#0061ff"
                          onChange={(hex) => updateSkillCard(idx, { color: hex })}
                        />
                      </div>
                    </div>

                    <Field label={card.tools_label === 'Fokus' ? 'Fokus Utama' : 'Tools (pisahkan koma)'}>
                      <input
                        type="text"
                        value={card.tools}
                        onChange={(e) => updateSkillCard(idx, { tools: e.target.value })}
                        placeholder="Blender, Figma, ..."
                        className={`${inputClass} py-1.5 text-xs`}
                      />
                    </Field>

                    <Field label="Bukti Karya Nyata">
                      <textarea
                        rows={2}
                        value={card.evidence}
                        onChange={(e) => updateSkillCard(idx, { evidence: e.target.value })}
                        className={`${inputClass} py-1.5 text-xs`}
                      />
                    </Field>
                  </div>
                ))}
              </div>
            </div>

            {/* Services 3B */}
            <div className="space-y-3 border-t border-[#101114]/8 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="block text-xs font-bold uppercase tracking-wider text-[#101114]/60">
                  Kartu Layanan 3B ({draft.services.length})
                </span>
                <Field label="Label CTA Layanan">
                  <input
                    type="text"
                    value={draft.services_cta_label}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, services_cta_label: e.target.value }))
                    }
                    className={`${inputClass} py-1.5 text-xs`}
                  />
                </Field>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {draft.services.map((sv, idx) => (
                  <div key={sv.id || `sv-${idx}`} className="rounded-xl border border-[#101114]/10 bg-[#fbfbfc] p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={sv.title}
                        onChange={(e) => updateService(idx, { title: e.target.value })}
                        className={`${inputClass} py-1.5 text-xs font-bold`}
                      />
                      <button
                        type="button"
                        aria-label="Hapus layanan"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            services: prev.services.filter((_, i) => i !== idx),
                          }))
                        }
                        className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-[#c62828]/20 bg-[#fff1f0] text-[#c62828] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={sv.desc}
                      onChange={(e) => updateService(idx, { desc: e.target.value })}
                      className={`${inputClass} py-1.5 text-xs`}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={sv.label}
                        onChange={(e) => updateService(idx, { label: e.target.value })}
                        placeholder="Badge (Populer)"
                        className={`${inputClass} py-1.5 text-xs`}
                      />
                      <input
                        type="text"
                        value={sv.eta}
                        onChange={(e) => updateService(idx, { eta: e.target.value })}
                        placeholder="3–6 Hari"
                        className={`${inputClass} py-1.5 text-xs`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
