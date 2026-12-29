import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import {
  resetSiteContent,
  saveSiteContent,
  type AboutContent,
  type FaqContent,
  type FaqItem,
  type PrincipleItem,
  type SetupStripItem,
} from '../../../lib/siteContent';
import { arrayToLines, btnSoft, Field, inputClass, linesToArray } from '../AdminUi';
import {
  ColorHexInput,
  moveArrayItem,
  OrderControls,
  SectionHeaderFields,
  SiteImageUploadField,
  SubTabActionBar,
  ToggleSwitch,
} from './SiteContentShared';

interface AboutFaqSubTabProps {
  aboutValue: AboutContent;
  faqValue: FaqContent;
  onAboutSaved: (next: AboutContent) => void;
  onFaqSaved: (next: FaqContent) => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function AboutFaqSubTab({
  aboutValue,
  faqValue,
  onAboutSaved,
  onFaqSaved,
  notify,
}: AboutFaqSubTabProps) {
  const [aboutDraft, setAboutDraft] = useState<AboutContent>(aboutValue);
  const [faqDraft, setFaqDraft] = useState<FaqContent>(faqValue);
  const [savingAbout, setSavingAbout] = useState(false);
  const [resettingAbout, setResettingAbout] = useState(false);
  const [savingFaq, setSavingFaq] = useState(false);
  const [resettingFaq, setResettingFaq] = useState(false);

  useEffect(() => {
    setAboutDraft(aboutValue);
  }, [aboutValue]);

  useEffect(() => {
    setFaqDraft(faqValue);
  }, [faqValue]);

  const aboutDirty = JSON.stringify(aboutDraft) !== JSON.stringify(aboutValue);
  const faqDirty = JSON.stringify(faqDraft) !== JSON.stringify(faqValue);

  async function handleSaveAbout() {
    setSavingAbout(true);
    try {
      const saved = await saveSiteContent('about', aboutDraft);
      setAboutDraft(saved);
      onAboutSaved(saved);
      notify('success', 'Konten Tentang berhasil disimpan.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menyimpan Tentang.');
    } finally {
      setSavingAbout(false);
    }
  }

  async function handleResetAbout() {
    setResettingAbout(true);
    try {
      const def = await resetSiteContent('about');
      setAboutDraft(def);
      onAboutSaved(def);
      notify('info', 'Konten Tentang dikembalikan ke default.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal mereset Tentang.');
    } finally {
      setResettingAbout(false);
    }
  }

  async function handleSaveFaq() {
    setSavingFaq(true);
    try {
      const saved = await saveSiteContent('faq', faqDraft);
      setFaqDraft(saved);
      onFaqSaved(saved);
      notify('success', 'Konten FAQ berhasil disimpan.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menyimpan FAQ.');
    } finally {
      setSavingFaq(false);
    }
  }

  async function handleResetFaq() {
    setResettingFaq(true);
    try {
      const def = await resetSiteContent('faq');
      setFaqDraft(def);
      onFaqSaved(def);
      notify('info', 'Konten FAQ dikembalikan ke default.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal mereset FAQ.');
    } finally {
      setResettingFaq(false);
    }
  }

  function updateSetupStrip(idx: number, patch: Partial<SetupStripItem>) {
    setAboutDraft((prev) => ({
      ...prev,
      setup_strip: prev.setup_strip.map((st, i) => (i === idx ? { ...st, ...patch } : st)),
    }));
  }

  function updatePrinciple(idx: number, patch: Partial<PrincipleItem>) {
    setAboutDraft((prev) => ({
      ...prev,
      principles: prev.principles.map((pr, i) => (i === idx ? { ...pr, ...patch } : pr)),
    }));
  }

  function updateFaqItem(idx: number, patch: Partial<FaqItem>) {
    setFaqDraft((prev) => ({
      ...prev,
      items: prev.items.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    }));
  }

  return (
    <div className="space-y-8">
      {/* ==================== ABOUT ==================== */}
      <div className="space-y-5">
        <SubTabActionBar
          title="Tentang Saya"
          subtitle="Bio & identitas utama tetap bersumber dari tab Profil. Di sini atur header, paragraf tambahan, foto pendukung, fakta singkat, prinsip kerja, dan kartu ringkasan kepemimpinan."
          contentKey="about"
          saving={savingAbout}
          resetting={resettingAbout}
          dirty={aboutDirty}
          onSave={handleSaveAbout}
          onReset={handleResetAbout}
        />

        <div className="rounded-3xl border border-[#101114]/10 bg-white p-5 sm:p-6 shadow-xs space-y-5">
          <div className="rounded-2xl border border-[#0061ff]/20 bg-[#eef4ff] px-4 py-3 text-xs text-[#0044b3]">
            <b>Catatan:</b> Nama lengkap, NIM, program studi, kelas/semester, kampus, domisili, foto profil utama, dan ringkasan bio utama tetap diambil otomatis dari tab <b>Profil</b> agar tidak ada data ganda.
          </div>

          <SectionHeaderFields
            value={aboutDraft.header}
            onChange={(next) => setAboutDraft((prev) => ({ ...prev, header: next }))}
            showDescription={false}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-[#101114]/8 pt-4">
            <Field label="Label Tombol CV">
              <input
                type="text"
                value={aboutDraft.cv_button_label}
                onChange={(e) =>
                  setAboutDraft((prev) => ({ ...prev, cv_button_label: e.target.value }))
                }
                className={`${inputClass} py-2`}
              />
            </Field>
            <Field label="Label Tombol Salin Profil">
              <input
                type="text"
                value={aboutDraft.copy_profile_label}
                onChange={(e) =>
                  setAboutDraft((prev) => ({ ...prev, copy_profile_label: e.target.value }))
                }
                className={`${inputClass} py-2`}
              />
            </Field>
          </div>

          {/* Extra paragraphs */}
          <div className="border-t border-[#101114]/8 pt-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#101114]/60">
                Paragraf Cerita Tambahan ({(aboutDraft.extra_paragraphs || []).length})
              </span>
              <button
                type="button"
                onClick={() =>
                  setAboutDraft((prev) => ({
                    ...prev,
                    extra_paragraphs: [...(prev.extra_paragraphs || []), ''],
                  }))
                }
                className={btnSoft}
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Paragraf
              </button>
            </div>
            {(aboutDraft.extra_paragraphs || []).map((para, idx) => (
              <div key={`ep-${idx}`} className="flex items-start gap-2">
                <textarea
                  rows={2}
                  value={para}
                  onChange={(e) =>
                    setAboutDraft((prev) => ({
                      ...prev,
                      extra_paragraphs: prev.extra_paragraphs.map((p, i) =>
                        i === idx ? e.target.value : p
                      ),
                    }))
                  }
                  placeholder={`Paragraf tambahan ${idx + 1}...`}
                  className={`${inputClass} flex-1 py-2 text-sm`}
                />
                <OrderControls
                  index={idx}
                  length={aboutDraft.extra_paragraphs.length}
                  onMoveUp={() =>
                    setAboutDraft((prev) => ({
                      ...prev,
                      extra_paragraphs: moveArrayItem(prev.extra_paragraphs, idx, idx - 1),
                    }))
                  }
                  onMoveDown={() =>
                    setAboutDraft((prev) => ({
                      ...prev,
                      extra_paragraphs: moveArrayItem(prev.extra_paragraphs, idx, idx + 1),
                    }))
                  }
                  onRemove={() =>
                    setAboutDraft((prev) => ({
                      ...prev,
                      extra_paragraphs: prev.extra_paragraphs.filter((_, i) => i !== idx),
                    }))
                  }
                />
              </div>
            ))}
          </div>

          {/* Optional supporting photo */}
          <div className="border-t border-[#101114]/8 pt-4">
            <SiteImageUploadField
              label="Foto Pendukung Tentang Saya (Opsional)"
              value={aboutDraft.photo_url}
              folder="hero"
              previewAspect="wide"
              previewFit="cover"
              onChange={(url) => setAboutDraft((prev) => ({ ...prev, photo_url: url }))}
              notify={notify}
            />
          </div>
        </div>

        {/* Setup Strip (3 Highlight Cards) */}
        <div className="rounded-3xl border border-[#101114]/10 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-extrabold tracking-tight">
                Fakta Singkat / Setup Strip ({aboutDraft.setup_strip.length})
              </h4>
              <p className="text-xs text-[#101114]/55">
                Tiga kartu ringkas di bawah tombol CV pada seksi Tentang.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setAboutDraft((prev) => ({
                  ...prev,
                  setup_strip: [
                    ...prev.setup_strip,
                    { kicker: 'Info Baru', title: 'Judul Kartu', items: ['Poin 1'] },
                  ],
                }))
              }
              className={btnSoft}
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Kartu
            </button>
          </div>
          <div className="space-y-3">
            {aboutDraft.setup_strip.map((st, idx) => (
              <div
                key={`strip-${idx}`}
                className="rounded-2xl border border-[#101114]/10 bg-[#fbfbfc] p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#101114]/65">
                    Kartu #{idx + 1}
                  </span>
                  <OrderControls
                    index={idx}
                    length={aboutDraft.setup_strip.length}
                    onMoveUp={() =>
                      setAboutDraft((prev) => ({
                        ...prev,
                        setup_strip: moveArrayItem(prev.setup_strip, idx, idx - 1),
                      }))
                    }
                    onMoveDown={() =>
                      setAboutDraft((prev) => ({
                        ...prev,
                        setup_strip: moveArrayItem(prev.setup_strip, idx, idx + 1),
                      }))
                    }
                    onRemove={() =>
                      setAboutDraft((prev) => ({
                        ...prev,
                        setup_strip: prev.setup_strip.filter((_, i) => i !== idx),
                      }))
                    }
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={st.kicker}
                    onChange={(e) => updateSetupStrip(idx, { kicker: e.target.value })}
                    placeholder="Kicker (Fokus Akademik)"
                    className={`${inputClass} py-2 text-xs`}
                  />
                  <input
                    type="text"
                    value={st.title}
                    onChange={(e) => updateSetupStrip(idx, { title: e.target.value })}
                    placeholder="Judul Kartu"
                    className={`${inputClass} py-2 text-xs font-bold`}
                  />
                </div>
                <textarea
                  rows={2}
                  value={arrayToLines(st.items)}
                  onChange={(e) => updateSetupStrip(idx, { items: linesToArray(e.target.value) })}
                  placeholder="Satu poin per baris..."
                  className={`${inputClass} py-2 text-xs`}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Principles */}
        <div className="rounded-3xl border border-[#101114]/10 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-extrabold tracking-tight">
                Prinsip &amp; Nilai Kerja ({aboutDraft.principles.length})
              </h4>
              <p className="text-xs text-[#101114]/55">
                Tiga kartu kutipan prinsip kerja di bawah seksi Tentang.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setAboutDraft((prev) => ({
                  ...prev,
                  principles: [
                    ...prev.principles,
                    {
                      color: '#0061ff',
                      quote: '“Prinsip kerja baru...”',
                      title: `Prinsip ${String(prev.principles.length + 1).padStart(2, '0')}`,
                      sub: 'Ringkasan singkat',
                    },
                  ],
                }))
              }
              className={btnSoft}
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Prinsip
            </button>
          </div>
          <div className="space-y-3">
            {aboutDraft.principles.map((pr, idx) => (
              <div
                key={`pr-${idx}`}
                className="rounded-2xl border border-[#101114]/10 bg-[#fbfbfc] p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#101114]/65">
                    {pr.title || `Prinsip #${idx + 1}`}
                  </span>
                  <OrderControls
                    index={idx}
                    length={aboutDraft.principles.length}
                    onMoveUp={() =>
                      setAboutDraft((prev) => ({
                        ...prev,
                        principles: moveArrayItem(prev.principles, idx, idx - 1),
                      }))
                    }
                    onMoveDown={() =>
                      setAboutDraft((prev) => ({
                        ...prev,
                        principles: moveArrayItem(prev.principles, idx, idx + 1),
                      }))
                    }
                    onRemove={() =>
                      setAboutDraft((prev) => ({
                        ...prev,
                        principles: prev.principles.filter((_, i) => i !== idx),
                      }))
                    }
                  />
                </div>
                <textarea
                  rows={2}
                  value={pr.quote}
                  onChange={(e) => updatePrinciple(idx, { quote: e.target.value })}
                  className={`${inputClass} py-2 text-xs`}
                />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={pr.title}
                    onChange={(e) => updatePrinciple(idx, { title: e.target.value })}
                    placeholder="Prinsip 01"
                    className={`${inputClass} py-2 text-xs font-bold`}
                  />
                  <input
                    type="text"
                    value={pr.sub}
                    onChange={(e) => updatePrinciple(idx, { sub: e.target.value })}
                    placeholder="Sub-label"
                    className={`${inputClass} py-2 text-xs`}
                  />
                  <ColorHexInput
                    label="Warna Ikon"
                    value={pr.color}
                    fallback="#0061ff"
                    onChange={(hex) => updatePrinciple(idx, { color: hex })}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Leadership dark card in #pengalaman */}
        <div className="rounded-3xl border border-[#101114]/10 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div>
            <h4 className="text-sm font-extrabold tracking-tight">
              Kartu Gelap Kepemimpinan (Seksi 4 — Pengalaman)
            </h4>
            <p className="text-xs text-[#101114]/55">
              Mengatur ringkasan peran &amp; 3 badge tim (CC / TK / ED). Gunakan <code>{'{university}'}</code> bila ingin mengikuti nama kampus dari tab Profil.
            </p>
          </div>
          <div className="space-y-2.5">
            {aboutDraft.leadership_summary_items.map((item, idx) => (
              <div key={`ls-${idx}`} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="text"
                  value={item.k}
                  onChange={(e) =>
                    setAboutDraft((prev) => ({
                      ...prev,
                      leadership_summary_items: prev.leadership_summary_items.map((it, i) =>
                        i === idx ? { ...it, k: e.target.value } : it
                      ),
                    }))
                  }
                  className={`${inputClass} sm:col-span-4 py-1.5 text-xs font-bold uppercase`}
                />
                <input
                  type="text"
                  value={item.v}
                  onChange={(e) =>
                    setAboutDraft((prev) => ({
                      ...prev,
                      leadership_summary_items: prev.leadership_summary_items.map((it, i) =>
                        i === idx ? { ...it, v: e.target.value } : it
                      ),
                    }))
                  }
                  className={`${inputClass} sm:col-span-8 py-1.5 text-xs`}
                />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-[#101114]/8 pt-3">
            <Field label="Label Tim">
              <input
                type="text"
                value={aboutDraft.leadership_team_label}
                onChange={(e) =>
                  setAboutDraft((prev) => ({ ...prev, leadership_team_label: e.target.value }))
                }
                className={`${inputClass} py-2 text-xs`}
              />
            </Field>
            <Field label="Keterangan Tim">
              <input
                type="text"
                value={aboutDraft.leadership_team_caption}
                onChange={(e) =>
                  setAboutDraft((prev) => ({ ...prev, leadership_team_caption: e.target.value }))
                }
                className={`${inputClass} py-2 text-xs`}
              />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {aboutDraft.leadership_team_badges.map((bd, idx) => (
              <div key={`bd-${idx}`} className="rounded-xl border border-[#101114]/10 bg-[#fbfbfc] p-3 space-y-2">
                <input
                  type="text"
                  value={bd.t}
                  maxLength={4}
                  onChange={(e) =>
                    setAboutDraft((prev) => ({
                      ...prev,
                      leadership_team_badges: prev.leadership_team_badges.map((b, i) =>
                        i === idx ? { ...b, t: e.target.value } : b
                      ),
                    }))
                  }
                  className={`${inputClass} py-1.5 text-xs font-black`}
                />
                <ColorHexInput
                  label="Warna Badge"
                  value={bd.bg}
                  fallback="#c6f135"
                  onChange={(hex) =>
                    setAboutDraft((prev) => ({
                      ...prev,
                      leadership_team_badges: prev.leadership_team_badges.map((b, i) =>
                        i === idx ? { ...b, bg: hex } : b
                      ),
                    }))
                  }
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ==================== FAQ ==================== */}
      <div className="space-y-5 border-t border-[#101114]/12 pt-8">
        <SubTabActionBar
          title="FAQ"
          subtitle="Atur header dan daftar pertanyaan & jawaban pada seksi 7 FAQ."
          contentKey="faq"
          saving={savingFaq}
          resetting={resettingFaq}
          dirty={faqDirty}
          onSave={handleSaveFaq}
          onReset={handleResetFaq}
        />

        <div className="rounded-3xl border border-[#101114]/10 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <h4 className="text-sm font-extrabold tracking-tight">Header Seksi 7 — FAQ</h4>
          <SectionHeaderFields
            value={faqDraft.header}
            onChange={(next) => setFaqDraft((prev) => ({ ...prev, header: next }))}
          />
        </div>

        <div className="rounded-3xl border border-[#101114]/10 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-extrabold tracking-tight">
              Daftar FAQ ({faqDraft.items.length})
            </h4>
            <button
              type="button"
              onClick={() =>
                setFaqDraft((prev) => ({
                  ...prev,
                  items: [
                    ...prev.items,
                    { q: 'Pertanyaan baru?', a: 'Tulis jawaban singkat di sini.', enabled: true },
                  ],
                }))
              }
              className={btnSoft}
            >
              <Plus className="h-4 w-4" />
              Tambah FAQ
            </button>
          </div>

          {faqDraft.items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#101114]/15 bg-[#fbfbfc] p-6 text-center text-sm text-[#101114]/55">
              Belum ada item FAQ. Klik <b>Tambah FAQ</b> untuk menambahkan.
            </div>
          ) : (
            <div className="space-y-3">
              {faqDraft.items.map((item, idx) => {
                const isActive = item.enabled !== false;
                return (
                  <div
                    key={`faq-${idx}`}
                    className={`rounded-2xl border p-4 space-y-3 ${
                      isActive
                        ? 'border-[#101114]/12 bg-[#fbfbfc]'
                        : 'border-[#101114]/8 bg-[#f3f3f5]/70 opacity-80'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <ToggleSwitch
                        checked={isActive}
                        onChange={(next) => updateFaqItem(idx, { enabled: next })}
                        label={`FAQ #${idx + 1}${isActive ? '' : ' (Disembunyikan)'}`}
                      />
                      <OrderControls
                        index={idx}
                        length={faqDraft.items.length}
                        onMoveUp={() =>
                          setFaqDraft((prev) => ({
                            ...prev,
                            items: moveArrayItem(prev.items, idx, idx - 1),
                          }))
                        }
                        onMoveDown={() =>
                          setFaqDraft((prev) => ({
                            ...prev,
                            items: moveArrayItem(prev.items, idx, idx + 1),
                          }))
                        }
                        onRemove={() =>
                          setFaqDraft((prev) => ({
                            ...prev,
                            items: prev.items.filter((_, i) => i !== idx),
                          }))
                        }
                      />
                    </div>
                    <Field label="Pertanyaan">
                      <input
                        type="text"
                        value={item.q}
                        onChange={(e) => updateFaqItem(idx, { q: e.target.value })}
                        className={`${inputClass} py-2 font-bold`}
                      />
                    </Field>
                    <Field label="Jawaban">
                      <textarea
                        rows={2}
                        value={item.a}
                        onChange={(e) => updateFaqItem(idx, { a: e.target.value })}
                        className={`${inputClass} py-2 text-sm`}
                      />
                    </Field>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
