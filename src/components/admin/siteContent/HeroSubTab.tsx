import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { PRESET_ICON_OPTIONS } from '../../../lib/iconRegistry';
import {
  resetSiteContent,
  saveSiteContent,
  type HeroContent,
  type HeroMetricCard,
  type HeroPillarCard,
} from '../../../lib/siteContent';
import { btnSoft, Field, inputClass } from '../AdminUi';
import {
  ColorHexInput,
  moveArrayItem,
  OrderControls,
  SubTabActionBar,
} from './SiteContentShared';

interface HeroSubTabProps {
  value: HeroContent;
  profileNickname: string;
  profileUniversity: string;
  onSaved: (next: HeroContent) => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function HeroSubTab({
  value,
  profileNickname,
  profileUniversity,
  onSaved,
  notify,
}: HeroSubTabProps) {
  const [draft, setDraft] = useState<HeroContent>(value);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [newRoleWord, setNewRoleWord] = useState('');
  const [newTickerWord, setNewTickerWord] = useState('');

  useEffect(() => {
    setDraft(value);
  }, [value]);

  const dirty = JSON.stringify(draft) !== JSON.stringify(value);

  async function handleSave() {
    setSaving(true);
    try {
      const saved = await saveSiteContent('hero', draft);
      onSaved(saved);
      notify('success', 'Konten Hero berhasil disimpan.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menyimpan Hero.');
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    setResetting(true);
    try {
      const def = await resetSiteContent('hero');
      setDraft(def);
      onSaved(def);
      notify('info', 'Konten Hero dikembalikan ke default.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal mereset Hero.');
    } finally {
      setResetting(false);
    }
  }

  function updatePillar(idx: number, patch: Partial<HeroPillarCard>) {
    setDraft((prev) => ({
      ...prev,
      pillar_cards: prev.pillar_cards.map((p, i) => (i === idx ? { ...p, ...patch } : p)),
    }));
  }

  function updateMetric(idx: number, patch: Partial<HeroMetricCard>) {
    setDraft((prev) => ({
      ...prev,
      metrics: prev.metrics.map((m, i) => (i === idx ? { ...m, ...patch } : m)),
    }));
  }

  return (
    <div className="space-y-5">
      <SubTabActionBar
        title="Hero & Statement"
        subtitle="Atur badge status, judul utama, subjudul & role bergantian, tombol CTA, 4 kartu pilar, statement, metrik, dan ticker utama."
        contentKey="hero"
        saving={saving}
        resetting={resetting}
        dirty={dirty}
        onSave={handleSave}
        onReset={handleReset}
      />

      {/* Eyebrow Badge & Headline */}
      <div className="rounded-3xl border border-[#101114]/10 bg-white p-6 space-y-4 shadow-xs">
        <h4 className="text-sm font-extrabold text-[#101114]">Badge Status &amp; Judul Utama</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Label Badge (kiri, ada titik hijau)">
            <input
              type="text"
              value={draft.status_label}
              onChange={(e) => setDraft({ ...draft, status_label: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Teks Badge (kanan)">
            <input
              type="text"
              value={draft.status_text}
              onChange={(e) => setDraft({ ...draft, status_text: e.target.value })}
              className={inputClass}
            />
          </Field>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field
            label="Awalan Baris 1"
            hint={`Otomatis diikuti nama panggilan (${profileNickname}.)`}
          >
            <input
              type="text"
              value={draft.greeting_prefix}
              onChange={(e) => setDraft({ ...draft, greeting_prefix: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field
            label="Override Baris 1 Penuh (opsional)"
            hint="Kosongkan agar otomatis mengikuti Awalan + nama panggilan dari Profil."
          >
            <input
              type="text"
              value={draft.headline_line1_override}
              onChange={(e) => setDraft({ ...draft, headline_line1_override: e.target.value })}
              placeholder={`${draft.greeting_prefix} ${profileNickname}.`}
              className={inputClass}
            />
          </Field>
          <Field label="Baris 2 (Teks Biasa)">
            <input
              type="text"
              value={draft.headline_line2_prefix}
              onChange={(e) => setDraft({ ...draft, headline_line2_prefix: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Baris 2 (Teks Highlight Biru)">
            <input
              type="text"
              value={draft.headline_highlight}
              onChange={(e) => setDraft({ ...draft, headline_highlight: e.target.value })}
              className={inputClass}
            />
          </Field>
        </div>
      </div>

      {/* Subtitle & Rotating Roles */}
      <div className="rounded-3xl border border-[#101114]/10 bg-white p-6 space-y-4 shadow-xs">
        <h4 className="text-sm font-extrabold text-[#101114]">Subjudul, Role Bergantian &amp; Meta</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Kata Penghubung Sebelum Pill Role">
            <input
              type="text"
              value={draft.subtitle_connector}
              onChange={(e) => setDraft({ ...draft, subtitle_connector: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field
            label="Awalan Info Kampus"
            hint={`Diikuti nama kampus dari Profil (${profileUniversity}).`}
          >
            <input
              type="text"
              value={draft.subtitle_university_prefix}
              onChange={(e) => setDraft({ ...draft, subtitle_university_prefix: e.target.value })}
              className={inputClass}
            />
          </Field>
        </div>
        <Field label="Akhiran Subjudul">
          <input
            type="text"
            value={draft.subtitle_suffix}
            onChange={(e) => setDraft({ ...draft, subtitle_suffix: e.target.value })}
            className={inputClass}
          />
        </Field>
        <Field label="Label Sertifikasi di Baris Meta Bawah CTA">
          <input
            type="text"
            value={draft.meta_certification_label}
            onChange={(e) => setDraft({ ...draft, meta_certification_label: e.target.value })}
            className={inputClass}
          />
        </Field>

        <div className="space-y-2">
          <span className="block text-xs font-bold uppercase tracking-wider text-[#101114]/60">
            Kata Role Bergantian (Pill Animasi)
          </span>
          <div className="flex flex-wrap gap-2">
            {draft.role_words.map((word, idx) => (
              <span
                key={`${word}-${idx}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#101114] px-3 py-1.5 text-xs font-bold text-[#c6f135]"
              >
                {word}
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      role_words: prev.role_words.filter((_, i) => i !== idx),
                    }))
                  }
                  aria-label={`Hapus ${word}`}
                  className="text-white/70 hover:text-white cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <input
              type="text"
              value={newRoleWord}
              onChange={(e) => setNewRoleWord(e.target.value)}
              placeholder="Tambah role baru (mis. Motion Designer)"
              className={`${inputClass} max-w-xs py-2`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && newRoleWord.trim()) {
                  e.preventDefault();
                  setDraft((prev) => ({
                    ...prev,
                    role_words: [...prev.role_words, newRoleWord.trim()],
                  }));
                  setNewRoleWord('');
                }
              }}
            />
            <button
              type="button"
              onClick={() => {
                if (!newRoleWord.trim()) return;
                setDraft((prev) => ({
                  ...prev,
                  role_words: [...prev.role_words, newRoleWord.trim()],
                }));
                setNewRoleWord('');
              }}
              className={btnSoft}
            >
              <Plus className="h-4 w-4" />
              Tambah
            </button>
          </div>
        </div>
      </div>

      {/* CTA Buttons */}
      <div className="rounded-3xl border border-[#101114]/10 bg-white p-6 space-y-4 shadow-xs">
        <h4 className="text-sm font-extrabold text-[#101114]">Tombol Call-to-Action (CTA)</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Label CTA Utama (Hitam)">
            <input
              type="text"
              value={draft.cta_primary_label}
              onChange={(e) => setDraft({ ...draft, cta_primary_label: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Tautan CTA Utama">
            <input
              type="text"
              value={draft.cta_primary_href}
              onChange={(e) => setDraft({ ...draft, cta_primary_href: e.target.value })}
              placeholder="#karya"
              className={`${inputClass} font-mono text-xs`}
            />
          </Field>
          <Field label="Label Tombol Unduh CV (Biru)">
            <input
              type="text"
              value={draft.cta_cv_label}
              onChange={(e) => setDraft({ ...draft, cta_cv_label: e.target.value })}
              className={inputClass}
            />
          </Field>
          <div className="hidden md:block" />
          <Field label="Label CTA Sekunder (Putih)">
            <input
              type="text"
              value={draft.cta_secondary_label}
              onChange={(e) => setDraft({ ...draft, cta_secondary_label: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Tautan CTA Sekunder">
            <input
              type="text"
              value={draft.cta_secondary_href}
              onChange={(e) => setDraft({ ...draft, cta_secondary_href: e.target.value })}
              placeholder="#kontak"
              className={`${inputClass} font-mono text-xs`}
            />
          </Field>
        </div>
      </div>

      {/* 4 Pillar Cards */}
      <div className="rounded-3xl border border-[#101114]/10 bg-white p-6 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-extrabold text-[#101114]">Kartu Pilar Hero</h4>
            <p className="text-xs text-[#101114]/55">
              Kartu kecil di bawah tombol CTA Hero (bisa edit, tambah, hapus, dan urutkan).
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setDraft((prev) => ({
                ...prev,
                pillar_cards: [
                  ...prev.pillar_cards,
                  {
                    id: `pillar-${Date.now()}`,
                    icon_key: 'sparkles',
                    title: 'Bidang Baru',
                    sub: 'Deskripsi singkat',
                    accent: '#0061ff',
                    tint: '#cfe5ff',
                    spot: 'rgba(0,97,255,0.16)',
                  },
                ],
              }))
            }
            className={btnSoft}
          >
            <Plus className="h-4 w-4" />
            Tambah Pilar
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {draft.pillar_cards.map((card, idx) => (
            <div
              key={card.id}
              className="rounded-2xl border border-[#101114]/10 bg-[#fbfbfc] p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#101114]/65">
                  Pilar #{idx + 1}
                </span>
                <OrderControls
                  index={idx}
                  length={draft.pillar_cards.length}
                  onMoveUp={() =>
                    setDraft((prev) => ({
                      ...prev,
                      pillar_cards: moveArrayItem(prev.pillar_cards, idx, idx - 1),
                    }))
                  }
                  onMoveDown={() =>
                    setDraft((prev) => ({
                      ...prev,
                      pillar_cards: moveArrayItem(prev.pillar_cards, idx, idx + 1),
                    }))
                  }
                  onRemove={() =>
                    setDraft((prev) => ({
                      ...prev,
                      pillar_cards: prev.pillar_cards.filter((_, i) => i !== idx),
                    }))
                  }
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={card.title}
                  placeholder="Judul"
                  onChange={(e) => updatePillar(idx, { title: e.target.value })}
                  className={`${inputClass} py-2`}
                />
                <input
                  type="text"
                  value={card.sub}
                  placeholder="Subteks"
                  onChange={(e) => updatePillar(idx, { sub: e.target.value })}
                  className={`${inputClass} py-2`}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-[#101114]/55 mb-1">
                    Ikon
                  </span>
                  <select
                    value={card.icon_key}
                    onChange={(e) => updatePillar(idx, { icon_key: e.target.value })}
                    className={`${inputClass} py-1.5 text-xs`}
                  >
                    {PRESET_ICON_OPTIONS.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <ColorHexInput
                  label="Aksen"
                  value={card.accent}
                  fallback="#0061ff"
                  onChange={(hex) => updatePillar(idx, { accent: hex })}
                />
                <ColorHexInput
                  label="Latar Ikon"
                  value={card.tint}
                  fallback="#cfe5ff"
                  onChange={(hex) => updatePillar(idx, { tint: hex })}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Statement */}
      <div className="rounded-3xl border border-[#101114]/10 bg-white p-6 space-y-4 shadow-xs">
        <h4 className="text-sm font-extrabold text-[#101114]">Kalimat Statement (Bawah Hero)</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <Field label="Teks setelah nama & ikon 1">
            <input
              type="text"
              value={draft.statement_prefix}
              onChange={(e) => setDraft({ ...draft, statement_prefix: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Teks setelah ikon 2">
            <input
              type="text"
              value={draft.statement_middle_1}
              onChange={(e) => setDraft({ ...draft, statement_middle_1: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Teks setelah ikon 3">
            <input
              type="text"
              value={draft.statement_middle_2}
              onChange={(e) => setDraft({ ...draft, statement_middle_2: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Teks setelah ikon 4">
            <input
              type="text"
              value={draft.statement_middle_3}
              onChange={(e) => setDraft({ ...draft, statement_middle_3: e.target.value })}
              className={inputClass}
            />
          </Field>
        </div>
        <Field label="Paragraf Deskripsi Statement">
          <textarea
            rows={3}
            value={draft.statement_desc}
            onChange={(e) => setDraft({ ...draft, statement_desc: e.target.value })}
            className={inputClass}
          />
        </Field>
      </div>

      {/* Metric Cards */}
      <div className="rounded-3xl border border-[#101114]/10 bg-white p-6 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-extrabold text-[#101114]">Kartu Statistik / Metrik</h4>
            <p className="text-xs text-[#101114]/55">
              Angka bisa otomatis menghitung jumlah Karya / Pencapaian dari Supabase atau memakai angka manual.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setDraft((prev) => ({
                ...prev,
                metrics: [
                  ...prev.metrics,
                  {
                    id: `metric-${Date.now()}`,
                    value_source: 'static',
                    static_value: 1,
                    suffix: '+',
                    title: 'Metrik Baru',
                    desc: 'Deskripsi singkat metrik.',
                    spot: 'rgba(0,97,255,0.12)',
                  },
                ],
              }))
            }
            className={btnSoft}
          >
            <Plus className="h-4 w-4" />
            Tambah Metrik
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {draft.metrics.map((m, idx) => (
            <div
              key={m.id}
              className="rounded-2xl border border-[#101114]/10 bg-[#fbfbfc] p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#101114]/65">
                  Metrik #{idx + 1}
                </span>
                <OrderControls
                  index={idx}
                  length={draft.metrics.length}
                  onMoveUp={() =>
                    setDraft((prev) => ({
                      ...prev,
                      metrics: moveArrayItem(prev.metrics, idx, idx - 1),
                    }))
                  }
                  onMoveDown={() =>
                    setDraft((prev) => ({
                      ...prev,
                      metrics: moveArrayItem(prev.metrics, idx, idx + 1),
                    }))
                  }
                  onRemove={() =>
                    setDraft((prev) => ({
                      ...prev,
                      metrics: prev.metrics.filter((_, i) => i !== idx),
                    }))
                  }
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <select
                  value={m.value_source}
                  onChange={(e) =>
                    updateMetric(idx, {
                      value_source: e.target.value as HeroMetricCard['value_source'],
                    })
                  }
                  className={`${inputClass} py-2 text-xs`}
                >
                  <option value="projects_count">Otomatis: Jumlah Karya</option>
                  <option value="achievements_count">Otomatis: Jumlah Pencapaian</option>
                  <option value="experiences_count">Otomatis: Jumlah Pengalaman</option>
                  <option value="tools_count">Otomatis: Jumlah Tools Unik</option>
                  <option value="static">Angka Manual</option>
                </select>
                <input
                  type="number"
                  value={m.static_value}
                  disabled={m.value_source !== 'static'}
                  onChange={(e) =>
                    updateMetric(idx, { static_value: Number(e.target.value) || 0 })
                  }
                  placeholder="Angka"
                  className={`${inputClass} py-2 disabled:opacity-50`}
                />
                <input
                  type="text"
                  value={m.suffix}
                  onChange={(e) => updateMetric(idx, { suffix: e.target.value })}
                  placeholder="Suffix (+)"
                  className={`${inputClass} py-2`}
                />
              </div>
              <input
                type="text"
                value={m.title}
                onChange={(e) => updateMetric(idx, { title: e.target.value })}
                placeholder="Judul metrik"
                className={`${inputClass} py-2`}
              />
              <textarea
                rows={2}
                value={m.desc}
                onChange={(e) => updateMetric(idx, { desc: e.target.value })}
                placeholder="Deskripsi metrik"
                className={`${inputClass} py-2 text-xs`}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Kinetic Ticker 1 */}
      <div className="rounded-3xl border border-[#101114]/10 bg-white p-6 space-y-3 shadow-xs">
        <h4 className="text-sm font-extrabold text-[#101114]">
          Teks Ticker / Marquee Hitam (Setelah Metrik)
        </h4>
        <div className="flex flex-wrap gap-2">
          {draft.kinetic_ticker_1.map((item, idx) => (
            <span
              key={`${item}-${idx}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#101114] px-3 py-1.5 text-xs font-bold text-white"
            >
              {item}
              <button
                type="button"
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    kinetic_ticker_1: prev.kinetic_ticker_1.filter((_, i) => i !== idx),
                  }))
                }
                aria-label={`Hapus ${item}`}
                className="text-white/70 hover:text-white cursor-pointer"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          <input
            type="text"
            value={newTickerWord}
            onChange={(e) => setNewTickerWord(e.target.value)}
            placeholder="Tambah frasa marquee..."
            className={`${inputClass} max-w-xs py-2`}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && newTickerWord.trim()) {
                e.preventDefault();
                setDraft((prev) => ({
                  ...prev,
                  kinetic_ticker_1: [...prev.kinetic_ticker_1, newTickerWord.trim()],
                }));
                setNewTickerWord('');
              }
            }}
          />
          <button
            type="button"
            onClick={() => {
              if (!newTickerWord.trim()) return;
              setDraft((prev) => ({
                ...prev,
                kinetic_ticker_1: [...prev.kinetic_ticker_1, newTickerWord.trim()],
              }));
              setNewTickerWord('');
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
