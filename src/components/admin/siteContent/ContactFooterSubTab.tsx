import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Info, MessageCircle, Plus, Sparkles } from 'lucide-react';
import {
  buildCasualWhatsappMessage,
  formatFooterCopyright,
  KEPERLUAN_OPTIONS,
  normalizeWaDigits,
  SAMPLE_WA_PREVIEW_VALUES,
  sanitizeNavOrAnchorHref,
  sanitizeSocialHref,
  WA_TEMPLATE_PLACEHOLDERS,
} from '../../../lib/contactBriefHelpers';
import { DEFAULT_EMAIL, formatWhatsappDisplay } from '../../../lib/cvSettings';
import { renderPresetIcon, SOCIAL_ICON_OPTIONS } from '../../../lib/iconRegistry';
import {
  resetSiteContent,
  saveSiteContent,
  type BriefOptionItem,
  type ContactBriefContent,
  type ContactBriefFieldLabels,
  type ContactSocialLinkItem,
  type FooterContent,
  type NavLinkItem,
} from '../../../lib/siteContent';
import type { SocialLinkRow } from '../../../lib/types';
import { btnSoft, Field, inputClass } from '../AdminUi';
import {
  ColorHexInput,
  moveArrayItem,
  OrderControls,
  SiteImageUploadField,
  SubTabActionBar,
  ToggleSwitch,
} from './SiteContentShared';

interface ContactFooterSubTabProps {
  contactValue: ContactBriefContent;
  footerValue: FooterContent;
  profileFullName: string;
  profileEmail: string;
  profileWhatsapp: string;
  profileLocation: string;
  profileMajor: string;
  profileUniversity: string;
  dbSocialLinks: SocialLinkRow[];
  onContactSaved: (next: ContactBriefContent) => void;
  onFooterSaved: (next: FooterContent) => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function guessIconKey(platform: string, url: string): string {
  const hay = `${platform} ${url}`.toLowerCase();
  if (hay.includes('instagram')) return 'instagram';
  if (hay.includes('linkedin')) return 'linkedin';
  if (hay.includes('github')) return 'github';
  if (hay.includes('youtube') || hay.includes('youtu.be')) return 'youtube';
  if (hay.includes('tiktok')) return 'tiktok';
  if (hay.includes('mailto:') || hay.includes('email')) return 'mail';
  if (hay.includes('wa.me') || hay.includes('whatsapp')) return 'whatsapp';
  return 'link';
}

function BriefOptionListEditor({
  title,
  hint,
  items,
  onChange,
  addLabel,
  placeholder,
}: {
  title: string;
  hint?: string;
  items: BriefOptionItem[];
  onChange: (next: BriefOptionItem[]) => void;
  addLabel: string;
  placeholder: string;
}) {
  return (
    <div className="space-y-3 rounded-2xl border border-[#101114]/10 bg-[#fbfbfc] p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h5 className="text-xs font-extrabold uppercase tracking-wider text-[#101114]">
            {title}
          </h5>
          {hint ? <p className="mt-0.5 text-[11px] text-[#101114]/55">{hint}</p> : null}
        </div>
        <button
          type="button"
          onClick={() =>
            onChange([...items, { id: makeId('opt'), label: '', enabled: true }])
          }
          className={btnSoft}
        >
          <Plus className="h-3.5 w-3.5" />
          {addLabel}
        </button>
      </div>

      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[#101114]/15 bg-white px-4 py-3 text-center text-xs text-[#101114]/50">
          Daftar kosong. Klik tombol tambah untuk menambahkan opsi.
        </p>
      ) : (
        <div className="space-y-2">
          {items.map((item, idx) => (
            <div
              key={item.id || `${idx}`}
              className={`flex flex-wrap items-center gap-2 rounded-xl border bg-white p-2.5 ${
                item.enabled === false ? 'border-[#101114]/10 opacity-65' : 'border-[#101114]/12'
              }`}
            >
              <span className="w-6 shrink-0 text-center text-[11px] font-bold text-[#101114]/45">
                {idx + 1}
              </span>
              <input
                type="text"
                value={item.label}
                placeholder={placeholder}
                onChange={(e) =>
                  onChange(
                    items.map((it, i) => (i === idx ? { ...it, label: e.target.value } : it))
                  )
                }
                className={`${inputClass} min-w-[160px] flex-1 py-1.5 text-xs`}
              />
              <ToggleSwitch
                checked={item.enabled !== false}
                onChange={(next) =>
                  onChange(items.map((it, i) => (i === idx ? { ...it, enabled: next } : it)))
                }
                label={item.enabled !== false ? 'Tampil' : 'Sembunyi'}
              />
              <OrderControls
                index={idx}
                length={items.length}
                onMoveUp={() => onChange(moveArrayItem(items, idx, idx - 1))}
                onMoveDown={() => onChange(moveArrayItem(items, idx, idx + 1))}
                onRemove={() => onChange(items.filter((_, i) => i !== idx))}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SocialLinksListEditor({
  items,
  onChange,
  notify,
  emptyHint,
}: {
  items: ContactSocialLinkItem[];
  onChange: (next: ContactSocialLinkItem[]) => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
  emptyHint: string;
}) {
  return (
    <div className="space-y-3">
      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[#101114]/15 bg-[#fbfbfc] px-4 py-4 text-center text-xs text-[#101114]/55">
          {emptyHint}
        </p>
      ) : (
        items.map((item, idx) => {
          const validHref = item.url.trim() ? sanitizeSocialHref(item.url) : '';
          const urlInvalid = item.url.trim().length > 0 && !validHref;
          return (
            <div
              key={item.id || `soc-${idx}`}
              className={`rounded-2xl border p-4 space-y-3 ${
                item.enabled === false
                  ? 'border-[#101114]/10 bg-[#f6f7f9] opacity-70'
                  : 'border-[#101114]/12 bg-[#fbfbfc]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-xl border border-[#101114]/10 bg-white text-[#101114]">
                    {item.image_url ? (
                      <img src={item.image_url} alt="" className="h-5 w-5 object-contain" />
                    ) : item.icon_key ? (
                      renderPresetIcon(item.icon_key, 'h-4 w-4')
                    ) : (
                      <span className="text-[10px] font-black">
                        {(item.platform || '?').slice(0, 2).toUpperCase()}
                      </span>
                    )}
                  </span>
                  <span className="text-xs font-extrabold truncate">
                    {item.platform || `Tautan ${idx + 1}`}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <ToggleSwitch
                    checked={item.enabled !== false}
                    onChange={(next) =>
                      onChange(items.map((it, i) => (i === idx ? { ...it, enabled: next } : it)))
                    }
                    label="Tampil"
                  />
                  <OrderControls
                    index={idx}
                    length={items.length}
                    onMoveUp={() => onChange(moveArrayItem(items, idx, idx - 1))}
                    onMoveDown={() => onChange(moveArrayItem(items, idx, idx + 1))}
                    onRemove={() => onChange(items.filter((_, i) => i !== idx))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Field label="Label / Platform">
                  <input
                    type="text"
                    value={item.platform}
                    placeholder="Instagram, LinkedIn, GitHub..."
                    onChange={(e) =>
                      onChange(
                        items.map((it, i) => (i === idx ? { ...it, platform: e.target.value } : it))
                      )
                    }
                    className={`${inputClass} py-2`}
                  />
                </Field>
                <Field label="Handle / Subteks (opsional)">
                  <input
                    type="text"
                    value={item.handle}
                    placeholder="@username"
                    onChange={(e) =>
                      onChange(
                        items.map((it, i) => (i === idx ? { ...it, handle: e.target.value } : it))
                      )
                    }
                    className={`${inputClass} py-2`}
                  />
                </Field>
                <Field label="Ikon Bawaan (Lucide)">
                  <select
                    value={item.icon_key}
                    onChange={(e) =>
                      onChange(
                        items.map((it, i) => (i === idx ? { ...it, icon_key: e.target.value } : it))
                      )
                    }
                    className={`${inputClass} py-2`}
                  >
                    {SOCIAL_ICON_OPTIONS.map((opt) => (
                      <option key={opt.key || 'none'} value={opt.key}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
                <Field label="URL / Email (divalidasi safeUrl / safeEmailHref)">
                  <input
                    type="text"
                    value={item.url}
                    placeholder="https://instagram.com/... atau mailto:nama@email.com"
                    onChange={(e) =>
                      onChange(
                        items.map((it, i) => (i === idx ? { ...it, url: e.target.value } : it))
                      )
                    }
                    className={`${inputClass} py-2 font-mono text-xs ${
                      urlInvalid ? 'border-[#c62828]' : ''
                    }`}
                  />
                  {urlInvalid ? (
                    <span className="mt-1 block text-[11px] font-semibold text-[#c62828]">
                      URL tidak aman atau tidak valid. Gunakan https://, http://, /path, atau mailto:.
                    </span>
                  ) : null}
                </Field>

                <SiteImageUploadField
                  label="Upload Ikon Gambar (Opsional)"
                  value={item.image_url}
                  folder="logos"
                  hint="PNG/WebP/JPG/GIF transparan (maks 5 MB). SVG mentah ditolak."
                  onChange={(url) =>
                    onChange(items.map((it, i) => (i === idx ? { ...it, image_url: url } : it)))
                  }
                  notify={notify}
                />
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}

export function ContactFooterSubTab({
  contactValue,
  footerValue,
  profileFullName,
  profileEmail,
  profileWhatsapp,
  profileLocation,
  profileMajor,
  profileUniversity,
  dbSocialLinks,
  onContactSaved,
  onFooterSaved,
  notify,
}: ContactFooterSubTabProps) {
  const [contactDraft, setContactDraft] = useState<ContactBriefContent>(contactValue);
  const [footerDraft, setFooterDraft] = useState<FooterContent>(footerValue);
  const [savingContact, setSavingContact] = useState(false);
  const [resettingContact, setResettingContact] = useState(false);
  const [savingFooter, setSavingFooter] = useState(false);
  const [resettingFooter, setResettingFooter] = useState(false);

  const [showExtraOptions, setShowExtraOptions] = useState(false);
  const [showFieldLabels, setShowFieldLabels] = useState(false);
  const [showModalLabels, setShowModalLabels] = useState(false);

  useEffect(() => {
    setContactDraft(contactValue);
  }, [contactValue]);

  useEffect(() => {
    setFooterDraft(footerValue);
  }, [footerValue]);

  const contactDirty = JSON.stringify(contactDraft) !== JSON.stringify(contactValue);
  const footerDirty = JSON.stringify(footerDraft) !== JSON.stringify(footerValue);

  const effectiveEmail = contactDraft.email_override.trim() || profileEmail.trim() || DEFAULT_EMAIL;
  const effectiveWaDisplay = formatWhatsappDisplay(
    contactDraft.whatsapp_override.trim() || profileWhatsapp
  );
  const effectiveWaDigits = normalizeWaDigits(effectiveWaDisplay);

  const sampleWaPreview = useMemo(() => {
    const activeKep = (contactDraft.keperluan_items || []).find(
      (i) => i.enabled !== false && i.label.trim()
    );
    return buildCasualWhatsappMessage({
      name: SAMPLE_WA_PREVIEW_VALUES.nama || 'Raka Pratama',
      org: 'Studio Karya',
      keperluan: activeKep?.label || KEPERLUAN_OPTIONS[2],
      message: 'kami lagi buka posisi magang UI/UX & multimedia buat periode semester depan',
    });
  }, [contactDraft.keperluan_items]);

  const copyrightPreview = useMemo(
    () =>
      formatFooterCopyright(footerDraft.copyright_template, {
        full_name: profileFullName,
        major: profileMajor,
        university: profileUniversity,
      }),
    [footerDraft.copyright_template, profileFullName, profileMajor, profileUniversity]
  );

  function updateFieldLabel<K extends keyof ContactBriefFieldLabels>(key: K, val: string) {
    setContactDraft((prev) => ({
      ...prev,
      field_labels: { ...prev.field_labels, [key]: val },
    }));
  }

  function syncOptionsAndSaveContact(): ContactBriefContent {
    return {
      ...contactDraft,
      service_options: contactDraft.service_items.filter((i) => i.enabled !== false).map((i) => i.label),
      purpose_options: contactDraft.purpose_items.filter((i) => i.enabled !== false).map((i) => i.label),
      keperluan_options: (contactDraft.keperluan_items || [])
        .filter((i) => i.enabled !== false && i.label.trim())
        .map((i) => i.label),
      deliverable_options: contactDraft.deliverable_items.filter((i) => i.enabled !== false).map((i) => i.label),
      budget_options: contactDraft.budget_items.filter((i) => i.enabled !== false).map((i) => i.label),
      deadline_options: contactDraft.deadline_items.filter((i) => i.enabled !== false).map((i) => i.label),
      coordination_options: contactDraft.coordination_items.filter((i) => i.enabled !== false).map((i) => i.label),
    };
  }

  async function handleSaveContact() {
    setSavingContact(true);
    try {
      const payload = syncOptionsAndSaveContact();
      const saved = await saveSiteContent('contact_brief', payload);
      setContactDraft(saved);
      onContactSaved(saved);
      notify('success', 'Konten Kontak & Hubungi Aku berhasil disimpan.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menyimpan Kontak & Hubungi Aku.');
    } finally {
      setSavingContact(false);
    }
  }

  async function handleResetContact() {
    setResettingContact(true);
    try {
      const def = await resetSiteContent('contact_brief');
      setContactDraft(def);
      onContactSaved(def);
      notify('info', 'Konten Kontak & Hubungi Aku dikembalikan ke default.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal mereset Kontak & Hubungi Aku.');
    } finally {
      setResettingContact(false);
    }
  }

  async function handleSaveFooter() {
    setSavingFooter(true);
    try {
      const saved = await saveSiteContent('footer', footerDraft);
      setFooterDraft(saved);
      onFooterSaved(saved);
      notify('success', 'Konten Footer berhasil disimpan.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menyimpan Footer.');
    } finally {
      setSavingFooter(false);
    }
  }

  async function handleResetFooter() {
    setResettingFooter(true);
    try {
      const def = await resetSiteContent('footer');
      setFooterDraft(def);
      onFooterSaved(def);
      notify('info', 'Konten Footer dikembalikan ke default.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal mereset Footer.');
    } finally {
      setResettingFooter(false);
    }
  }

  function copySocialsFromDb() {
    const mapped: ContactSocialLinkItem[] = dbSocialLinks.map((s) => ({
      id: makeId('soc'),
      platform: s.platform,
      handle: '',
      url: s.url,
      icon_key: guessIconKey(s.platform, s.url),
      image_url: null,
      enabled: true,
    }));
    setContactDraft((prev) => ({
      ...prev,
      use_custom_social_links: true,
      social_links: mapped,
    }));
    notify('info', `${mapped.length} tautan sosmed disalin dari tabel social_links.`);
  }

  function updateQuickLink(idx: number, patch: Partial<NavLinkItem>) {
    setFooterDraft((prev) => ({
      ...prev,
      quick_links: prev.quick_links.map((l, i) => (i === idx ? { ...l, ...patch } : l)),
    }));
  }

  return (
    <div className="space-y-10">
      {/* ==================== SECTION 1: CONTACT_BRIEF ==================== */}
      <div className="space-y-5">
        <SubTabActionBar
          title="Kontak & Form Hubungi Aku (WhatsApp)"
          subtitle="Kelola nomor/email override, status ketersediaan, pilihan Keperluan, label form WhatsApp, dan daftar link sosmed."
          contentKey="contact_brief"
          saving={savingContact}
          resetting={resettingContact}
          dirty={contactDirty}
          onSave={handleSaveContact}
          onReset={handleResetContact}
        />

        {/* Info note + Overrides */}
        <section className="rounded-2xl border border-[#101114]/10 bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-[#0061ff]/20 bg-[#eef4ff] px-4 py-3 text-xs text-[#003b9e]">
            <Info className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              Nomor WhatsApp, Email, dan Domisili utama otomatis mengikuti tab <b>Profil</b> (
              <span className="font-mono">{profileWhatsapp || '-'}</span> ·{' '}
              <span className="font-mono">{profileEmail || DEFAULT_EMAIL}</span> ·{' '}
              <span>{profileLocation || '-'}</span>). Isi kolom override di bawah hanya bila ingin memakai nilai berbeda di seksi Kontak.
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Field label="Override Nomor WhatsApp (opsional)">
              <input
                type="text"
                value={contactDraft.whatsapp_override}
                placeholder={`Default: ${profileWhatsapp || 'dari Profil'}`}
                onChange={(e) =>
                  setContactDraft((prev) => ({ ...prev, whatsapp_override: e.target.value }))
                }
                className={`${inputClass} py-2`}
              />
              <span className="mt-1 block text-[11px] text-[#101114]/55">
                Link WA aktif: <code className="font-mono">https://wa.me/{effectiveWaDigits}</code>
              </span>
            </Field>
            <Field label="Override Email (opsional)">
              <input
                type="email"
                value={contactDraft.email_override}
                placeholder={`Default: ${profileEmail || DEFAULT_EMAIL}`}
                onChange={(e) =>
                  setContactDraft((prev) => ({ ...prev, email_override: e.target.value }))
                }
                className={`${inputClass} py-2`}
              />
              <span className="mt-1 block text-[11px] text-[#101114]/55">
                Email aktif: <code className="font-mono">{effectiveEmail}</code>
              </span>
            </Field>
            <Field label="Override Domisili (opsional)">
              <input
                type="text"
                value={contactDraft.location_override}
                placeholder={`Default: ${profileLocation || 'dari Profil'}`}
                onChange={(e) =>
                  setContactDraft((prev) => ({ ...prev, location_override: e.target.value }))
                }
                className={`${inputClass} py-2`}
              />
            </Field>
          </div>

          <div className="border-t border-[#101114]/8 pt-4 grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div className="pb-1.5">
              <ToggleSwitch
                checked={contactDraft.show_availability_badge !== false}
                onChange={(next) =>
                  setContactDraft((prev) => ({ ...prev, show_availability_badge: next }))
                }
                label="Tampilkan Badge Status Ketersediaan"
                hint="Muncul di kartu Domisili & Status"
              />
            </div>
            <Field label="Teks Badge Ketersediaan">
              <input
                type="text"
                value={contactDraft.availability_badge}
                onChange={(e) =>
                  setContactDraft((prev) => ({ ...prev, availability_badge: e.target.value }))
                }
                className={`${inputClass} py-2`}
              />
            </Field>
            <ColorHexInput
              label="Warna Titik (Dot) Status"
              value={contactDraft.availability_dot_color || '#c6f135'}
              onChange={(hex) =>
                setContactDraft((prev) => ({ ...prev, availability_dot_color: hex }))
              }
              fallback="#c6f135"
            />
          </div>
        </section>

        {/* Direct Contact Card Labels */}
        <section className="rounded-2xl border border-[#101114]/10 bg-white p-5 shadow-xs space-y-4">
          <h4 className="text-sm font-extrabold">Label Kartu Kontak Langsung &amp; Header Form Hubungi Aku</h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Label Kartu Email">
              <input
                type="text"
                value={contactDraft.email_card_label}
                onChange={(e) =>
                  setContactDraft((prev) => ({ ...prev, email_card_label: e.target.value }))
                }
                className={`${inputClass} py-2`}
              />
            </Field>
            <Field label="Tombol Kirim Email">
              <input
                type="text"
                value={contactDraft.email_send_label}
                onChange={(e) =>
                  setContactDraft((prev) => ({ ...prev, email_send_label: e.target.value }))
                }
                className={`${inputClass} py-2`}
              />
            </Field>
            <Field label="Tombol Salin">
              <input
                type="text"
                value={contactDraft.copy_button_label}
                onChange={(e) =>
                  setContactDraft((prev) => ({ ...prev, copy_button_label: e.target.value }))
                }
                className={`${inputClass} py-2`}
              />
            </Field>
            <Field label="Label Kartu WhatsApp">
              <input
                type="text"
                value={contactDraft.whatsapp_card_label}
                onChange={(e) =>
                  setContactDraft((prev) => ({ ...prev, whatsapp_card_label: e.target.value }))
                }
                className={`${inputClass} py-2`}
              />
            </Field>
            <Field label="Tombol Chat Langsung WA">
              <input
                type="text"
                value={contactDraft.whatsapp_chat_label}
                onChange={(e) =>
                  setContactDraft((prev) => ({ ...prev, whatsapp_chat_label: e.target.value }))
                }
                className={`${inputClass} py-2`}
              />
            </Field>
            <Field label="Label Kartu Domisili & Status">
              <input
                type="text"
                value={contactDraft.location_card_label}
                onChange={(e) =>
                  setContactDraft((prev) => ({ ...prev, location_card_label: e.target.value }))
                }
                className={`${inputClass} py-2`}
              />
            </Field>
          </div>

          <div className="border-t border-[#101114]/8 pt-4 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Field label="Judul Kartu Form Hubungi Aku">
                <input
                  type="text"
                  value={contactDraft.builder_title}
                  onChange={(e) =>
                    setContactDraft((prev) => ({ ...prev, builder_title: e.target.value }))
                  }
                  className={`${inputClass} py-2`}
                />
              </Field>
              <Field label="Label Pratinjau & Badge">
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={contactDraft.preview_title}
                    placeholder="Live Preview..."
                    onChange={(e) =>
                      setContactDraft((prev) => ({ ...prev, preview_title: e.target.value }))
                    }
                    className={`${inputClass} col-span-2 py-2`}
                  />
                  <input
                    type="text"
                    value={contactDraft.preview_badge}
                    placeholder="Otomatis"
                    onChange={(e) =>
                      setContactDraft((prev) => ({ ...prev, preview_badge: e.target.value }))
                    }
                    className={`${inputClass} py-2`}
                  />
                </div>
              </Field>
            </div>
            <Field label="Subjudul Kartu Form Hubungi Aku">
              <textarea
                rows={2}
                value={contactDraft.builder_subtitle}
                onChange={(e) =>
                  setContactDraft((prev) => ({ ...prev, builder_subtitle: e.target.value }))
                }
                className={`${inputClass} py-2`}
              />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {([0, 1, 2] as const).map((i) => (
                <Field key={i} label={`Label Langkah ${i + 1}`}>
                  <input
                    type="text"
                    value={contactDraft.step_labels[i] || ''}
                    onChange={(e) =>
                      setContactDraft((prev) => {
                        const next: [string, string, string] = [
                          prev.step_labels[0] || '',
                          prev.step_labels[1] || '',
                          prev.step_labels[2] || '',
                        ];
                        next[i] = e.target.value;
                        return { ...prev, step_labels: next };
                      })
                    }
                    className={`${inputClass} py-2`}
                  />
                </Field>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Field label="Tombol Kirim ke WhatsApp">
                <input
                  type="text"
                  value={contactDraft.send_wa_label}
                  onChange={(e) =>
                    setContactDraft((prev) => ({ ...prev, send_wa_label: e.target.value }))
                  }
                  className={`${inputClass} py-2`}
                />
              </Field>
              <Field label="Tombol Kirim via Email">
                <input
                  type="text"
                  value={contactDraft.send_email_label}
                  onChange={(e) =>
                    setContactDraft((prev) => ({ ...prev, send_email_label: e.target.value }))
                  }
                  className={`${inputClass} py-2`}
                />
              </Field>
              <Field label="Tombol Salin Pesan">
                <input
                  type="text"
                  value={contactDraft.copy_brief_label}
                  onChange={(e) =>
                    setContactDraft((prev) => ({ ...prev, copy_brief_label: e.target.value }))
                  }
                  className={`${inputClass} py-2`}
                />
              </Field>
            </div>

            {/* Collapsible Form Field Labels & Placeholders */}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setShowFieldLabels((v) => !v)}
                className="inline-flex items-center gap-2 text-xs font-extrabold text-[#0061ff] hover:underline cursor-pointer"
              >
                {showFieldLabels ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                {showFieldLabels
                  ? 'Sembunyikan Label & Placeholder Field Form'
                  : 'Ubah Label, Placeholder & Pesan Error Setiap Field Form'}
              </button>
              {showFieldLabels ? (
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 rounded-2xl border border-[#101114]/10 bg-[#fbfbfc] p-4">
                  <Field label="Label Layanan">
                    <input type="text" value={contactDraft.field_labels.service_label} onChange={(e) => updateFieldLabel('service_label', e.target.value)} className={`${inputClass} py-1.5 text-xs`} />
                  </Field>
                  <Field label="Label Tujuan Proyek">
                    <input type="text" value={contactDraft.field_labels.purpose_label} onChange={(e) => updateFieldLabel('purpose_label', e.target.value)} className={`${inputClass} py-1.5 text-xs`} />
                  </Field>
                  <Field label="Label Output / Deliverable">
                    <input type="text" value={contactDraft.field_labels.deliverable_label} onChange={(e) => updateFieldLabel('deliverable_label', e.target.value)} className={`${inputClass} py-1.5 text-xs`} />
                  </Field>
                  <Field label="Label Volume / Durasi">
                    <input type="text" value={contactDraft.field_labels.volume_label} onChange={(e) => updateFieldLabel('volume_label', e.target.value)} className={`${inputClass} py-1.5 text-xs`} />
                  </Field>
                  <Field label="Placeholder Volume / Durasi">
                    <input type="text" value={contactDraft.field_labels.volume_placeholder} onChange={(e) => updateFieldLabel('volume_placeholder', e.target.value)} className={`${inputClass} py-1.5 text-xs`} />
                  </Field>
                  <Field label="Label Range Budget">
                    <input type="text" value={contactDraft.field_labels.budget_label} onChange={(e) => updateFieldLabel('budget_label', e.target.value)} className={`${inputClass} py-1.5 text-xs`} />
                  </Field>
                  <Field label="Placeholder Catatan Budget">
                    <input type="text" value={contactDraft.field_labels.budget_note_placeholder} onChange={(e) => updateFieldLabel('budget_note_placeholder', e.target.value)} className={`${inputClass} py-1.5 text-xs`} />
                  </Field>
                  <Field label="Label Target Waktu / Deadline">
                    <input type="text" value={contactDraft.field_labels.deadline_label} onChange={(e) => updateFieldLabel('deadline_label', e.target.value)} className={`${inputClass} py-1.5 text-xs`} />
                  </Field>
                  <Field label="Label Tanggal Target">
                    <input type="text" value={contactDraft.field_labels.target_date_label} onChange={(e) => updateFieldLabel('target_date_label', e.target.value)} className={`${inputClass} py-1.5 text-xs`} />
                  </Field>
                  <Field label="Label Nama Pengirim">
                    <input type="text" value={contactDraft.field_labels.sender_name_label} onChange={(e) => updateFieldLabel('sender_name_label', e.target.value)} className={`${inputClass} py-1.5 text-xs`} />
                  </Field>
                  <Field label="Placeholder Nama">
                    <input type="text" value={contactDraft.field_labels.sender_name_placeholder} onChange={(e) => updateFieldLabel('sender_name_placeholder', e.target.value)} className={`${inputClass} py-1.5 text-xs`} />
                  </Field>
                  <Field label="Label Brand / Instansi">
                    <input type="text" value={contactDraft.field_labels.brand_label} onChange={(e) => updateFieldLabel('brand_label', e.target.value)} className={`${inputClass} py-1.5 text-xs`} />
                  </Field>
                  <Field label="Placeholder Brand">
                    <input type="text" value={contactDraft.field_labels.brand_placeholder} onChange={(e) => updateFieldLabel('brand_placeholder', e.target.value)} className={`${inputClass} py-1.5 text-xs`} />
                  </Field>
                  <Field label="Label Kontak Balik">
                    <input type="text" value={contactDraft.field_labels.reply_contact_label} onChange={(e) => updateFieldLabel('reply_contact_label', e.target.value)} className={`${inputClass} py-1.5 text-xs`} />
                  </Field>
                  <Field label="Label Judul Proyek">
                    <input type="text" value={contactDraft.field_labels.project_title_label} onChange={(e) => updateFieldLabel('project_title_label', e.target.value)} className={`${inputClass} py-1.5 text-xs`} />
                  </Field>
                  <Field label="Placeholder Judul Proyek">
                    <input type="text" value={contactDraft.field_labels.project_title_placeholder} onChange={(e) => updateFieldLabel('project_title_placeholder', e.target.value)} className={`${inputClass} py-1.5 text-xs`} />
                  </Field>
                  <Field label="Label Detail Konsep">
                    <input type="text" value={contactDraft.field_labels.detail_label} onChange={(e) => updateFieldLabel('detail_label', e.target.value)} className={`${inputClass} py-1.5 text-xs`} />
                  </Field>
                  <Field label="Placeholder Detail Konsep">
                    <input type="text" value={contactDraft.field_labels.detail_placeholder} onChange={(e) => updateFieldLabel('detail_placeholder', e.target.value)} className={`${inputClass} py-1.5 text-xs`} />
                  </Field>
                  <Field label="Label Link Referensi">
                    <input type="text" value={contactDraft.field_labels.reference_label} onChange={(e) => updateFieldLabel('reference_label', e.target.value)} className={`${inputClass} py-1.5 text-xs`} />
                  </Field>
                  <Field label="Placeholder Link Referensi">
                    <input type="text" value={contactDraft.field_labels.reference_placeholder} onChange={(e) => updateFieldLabel('reference_placeholder', e.target.value)} className={`${inputClass} py-1.5 text-xs`} />
                  </Field>
                  <Field label="Tombol Sebelumnya / Lanjut">
                    <div className="grid grid-cols-2 gap-2">
                      <input type="text" value={contactDraft.field_labels.prev_button_label} onChange={(e) => updateFieldLabel('prev_button_label', e.target.value)} className={`${inputClass} py-1.5 text-xs`} />
                      <input type="text" value={contactDraft.field_labels.next_button_label} onChange={(e) => updateFieldLabel('next_button_label', e.target.value)} className={`${inputClass} py-1.5 text-xs`} />
                    </div>
                  </Field>
                  <Field label="Pesan Error Layanan Kosong">
                    <input type="text" value={contactDraft.field_labels.service_error} onChange={(e) => updateFieldLabel('service_error', e.target.value)} className={`${inputClass} py-1.5 text-xs`} />
                  </Field>
                  <Field label="Pesan Error Nama Kosong">
                    <input type="text" value={contactDraft.field_labels.sender_name_error} onChange={(e) => updateFieldLabel('sender_name_error', e.target.value)} className={`${inputClass} py-1.5 text-xs`} />
                  </Field>
                  <Field label="Pesan Error Judul Kosong">
                    <input type="text" value={contactDraft.field_labels.project_title_error} onChange={(e) => updateFieldLabel('project_title_error', e.target.value)} className={`${inputClass} py-1.5 text-xs`} />
                  </Field>
                </div>
              ) : null}
            </div>
          </div>
        </section>

        {/* Option Lists (Services, Budget + Toggle, Timeline + Collapsible Extras) */}
        <section className="rounded-2xl border border-[#101114]/10 bg-white p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-extrabold">Daftar Opsi Form Hubungi Aku</h4>
              <p className="text-xs text-[#101114]/55">
                Tambah, edit, hapus, sembunyikan, dan urutkan pilihan <b>Keperluan</b> yang tampil di form WhatsApp.
              </p>
            </div>
            <ToggleSwitch
              checked={contactDraft.show_budget_section !== false}
              onChange={(next) =>
                setContactDraft((prev) => ({ ...prev, show_budget_section: next }))
              }
              label="Tampilkan Bagian Budget"
              hint="Disimpan untuk kompatibilitas konfigurasi lama"
            />
          </div>

          <BriefOptionListEditor
            title="Opsi Keperluan (Form Hubungi Aku)"
            hint="Pilihan utama pada form WhatsApp ramah (mis. Proyek Freelance, Kolaborasi Kreatif / Lomba, Kesempatan Magang, Diskusi Umum / Kenalan)."
            items={contactDraft.keperluan_items || []}
            onChange={(next) => setContactDraft((prev) => ({ ...prev, keperluan_items: next }))}
            addLabel="Tambah Keperluan"
            placeholder="Contoh: Kesempatan Magang"
          />

          <BriefOptionListEditor
            title="Opsi Layanan / Kebutuhan (Legacy)"
            hint="Pilihan lama (dipertahankan untuk kompatibilitas data Supabase)."
            items={contactDraft.service_items}
            onChange={(next) => setContactDraft((prev) => ({ ...prev, service_items: next }))}
            addLabel="Tambah Layanan"
            placeholder="Contoh: 3D Modeling & Animasi"
          />

          <BriefOptionListEditor
            title="Opsi Rentang Anggaran / Budget"
            hint="Pilihan pada Langkah 2. Otomatis tersembunyi jika toggle 'Tampilkan Bagian Budget' dimatikan."
            items={contactDraft.budget_items}
            onChange={(next) => setContactDraft((prev) => ({ ...prev, budget_items: next }))}
            addLabel="Tambah Budget"
            placeholder="Contoh: Rp 500.000 – Rp 1.500.000"
          />

          <BriefOptionListEditor
            title="Opsi Timeline / Estimasi Waktu"
            hint="Pilihan target waktu / deadline pada Langkah 2."
            items={contactDraft.deadline_items}
            onChange={(next) => setContactDraft((prev) => ({ ...prev, deadline_items: next }))}
            addLabel="Tambah Timeline"
            placeholder="Contoh: Cepat (1 minggu)"
          />

          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowExtraOptions((v) => !v)}
              className="inline-flex items-center gap-2 text-xs font-extrabold text-[#0061ff] hover:underline cursor-pointer"
            >
              {showExtraOptions ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              {showExtraOptions
                ? 'Sembunyikan Opsi Tambahan (Tujuan, Deliverable, Koordinasi)'
                : 'Kelola Opsi Tambahan (Tujuan Proyek, Deliverable, Koordinasi)'}
            </button>
            {showExtraOptions ? (
              <div className="mt-3 space-y-3">
                <BriefOptionListEditor
                  title="Opsi Tujuan Proyek"
                  items={contactDraft.purpose_items}
                  onChange={(next) => setContactDraft((prev) => ({ ...prev, purpose_items: next }))}
                  addLabel="Tambah Tujuan"
                  placeholder="Contoh: UMKM / Brand / Komersial"
                />
                <BriefOptionListEditor
                  title="Opsi Jenis Output / Deliverable"
                  items={contactDraft.deliverable_items}
                  onChange={(next) =>
                    setContactDraft((prev) => ({ ...prev, deliverable_items: next }))
                  }
                  addLabel="Tambah Deliverable"
                  placeholder="Contoh: Video 9:16 (Reels/TikTok/Shorts)"
                />
                <BriefOptionListEditor
                  title="Opsi Preferensi Koordinasi"
                  items={contactDraft.coordination_items}
                  onChange={(next) =>
                    setContactDraft((prev) => ({ ...prev, coordination_items: next }))
                  }
                  addLabel="Tambah Koordinasi"
                  placeholder="Contoh: Chat WA saja"
                />
              </div>
            ) : null}
          </div>
        </section>

        {/* WhatsApp Message Template + Live Preview */}
        <section className="rounded-2xl border border-[#101114]/10 bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-[#0fbf5f]" />
            <div>
              <h4 className="text-sm font-extrabold">Template Pesan WhatsApp</h4>
              <p className="text-xs text-[#101114]/55">
                Gunakan placeholder seperti{' '}
                <code className="font-mono">{'{{nama}}'}</code>,{' '}
                <code className="font-mono">{'{{layanan}}'}</code>,{' '}
                <code className="font-mono">{'{{budget}}'}</code>,{' '}
                <code className="font-mono">{'{{timeline}}'}</code>,{' '}
                <code className="font-mono">{'{{detail}}'}</code>. Awali baris dengan{' '}
                <code className="font-mono">?key|</code> agar baris hanya muncul jika isinya tidak kosong.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {WA_TEMPLATE_PLACEHOLDERS.map((p) => (
              <span
                key={p.token}
                title={p.desc}
                className="rounded-full border border-[#101114]/10 bg-[#f6f7f9] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#101114]/75"
              >
                {p.token}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-3">
              <Field label="Kalimat Pembuka">
                <textarea
                  rows={2}
                  value={contactDraft.wa_opening}
                  onChange={(e) =>
                    setContactDraft((prev) => ({ ...prev, wa_opening: e.target.value }))
                  }
                  className={`${inputClass} py-2 font-mono text-xs`}
                />
              </Field>
              <Field label="Format Susunan Isi Pesan">
                <textarea
                  rows={10}
                  value={contactDraft.wa_body_template}
                  onChange={(e) =>
                    setContactDraft((prev) => ({ ...prev, wa_body_template: e.target.value }))
                  }
                  className={`${inputClass} py-2 font-mono text-xs leading-relaxed`}
                />
              </Field>
              <Field label="Kalimat Penutup">
                <textarea
                  rows={2}
                  value={contactDraft.wa_closing}
                  onChange={(e) =>
                    setContactDraft((prev) => ({ ...prev, wa_closing: e.target.value }))
                  }
                  className={`${inputClass} py-2 font-mono text-xs`}
                />
              </Field>
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-[#0fbf5f]/25 bg-[#f2fbf6] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0b6e37]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Pratinjau Langsung Pesan WA
                </span>
                <span className="rounded-full bg-[#0fbf5f]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#0b6e37]">
                  Contoh
                </span>
              </div>
              <pre className="whitespace-pre-wrap break-words rounded-xl border border-[#0fbf5f]/15 bg-white p-3.5 font-mono text-[11px] leading-relaxed text-[#101114]/85 max-h-96 overflow-y-auto">
                {sampleWaPreview || '(Template pesan masih kosong)'}
              </pre>
            </div>
          </div>
        </section>

        {/* Contact Social Links */}
        <section className="rounded-2xl border border-[#101114]/10 bg-white p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-extrabold">Daftar Link Kontak &amp; Media Sosial</h4>
              <p className="text-xs text-[#101114]/55">
                Saat ini tabel <code className="font-mono">social_links</code> memiliki{' '}
                <b>{dbSocialLinks.length}</b> tautan aktif. Aktifkan daftar kustom di bawah bila ingin mengatur handle, ikon Lucide, atau upload ikon gambar PNG/WebP/JPG.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {dbSocialLinks.length > 0 ? (
                <button type="button" onClick={copySocialsFromDb} className={btnSoft}>
                  Salin dari Tabel Sosmed
                </button>
              ) : null}
              <button
                type="button"
                onClick={() =>
                  setContactDraft((prev) => ({
                    ...prev,
                    use_custom_social_links: true,
                    social_links: [
                      ...prev.social_links,
                      {
                        id: makeId('soc'),
                        platform: '',
                        handle: '',
                        url: '',
                        icon_key: 'instagram',
                        image_url: null,
                        enabled: true,
                      },
                    ],
                  }))
                }
                className={btnSoft}
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Link
              </button>
            </div>
          </div>

          <ToggleSwitch
            checked={contactDraft.use_custom_social_links}
            onChange={(next) =>
              setContactDraft((prev) => ({ ...prev, use_custom_social_links: next }))
            }
            label="Gunakan daftar sosmed kustom di bawah (menimpa tampilan tabel social_links)"
            hint="Jika mati, halaman publik otomatis menampilkan tautan dari tabel social_links Supabase."
          />

          <SocialLinksListEditor
            items={contactDraft.social_links}
            onChange={(next) => setContactDraft((prev) => ({ ...prev, social_links: next }))}
            notify={notify}
            emptyHint='Belum ada tautan kustom. Klik "Salin dari Tabel Sosmed" atau "Tambah Link" untuk mulai mengatur.'
          />
        </section>
      </div>

      {/* ==================== SECTION 2: FOOTER ==================== */}
      <div className="space-y-5 pt-4 border-t border-[#101114]/10">
        <SubTabActionBar
          title="Footer & Label Modal"
          subtitle="Kelola brand & tagline footer, copyright, tautan cepat, link media sosial, tombol kembali ke atas, serta label modal."
          contentKey="footer"
          saving={savingFooter}
          resetting={resettingFooter}
          dirty={footerDirty}
          onSave={handleSaveFooter}
          onReset={handleResetFooter}
        />

        {/* Brand, Tagline & Copyright */}
        <section className="rounded-2xl border border-[#101114]/10 bg-white p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h4 className="text-sm font-extrabold">Brand, Tagline &amp; Copyright Footer</h4>
            <ToggleSwitch
              checked={footerDraft.follow_global_brand !== false}
              onChange={(next) =>
                setFooterDraft((prev) => ({ ...prev, follow_global_brand: next }))
              }
              label="Ikuti nama & logo dari Global & Navbar"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {footerDraft.follow_global_brand === false ? (
              <>
                <Field label="Nama Brand Footer (Custom)">
                  <input
                    type="text"
                    value={footerDraft.brand_name_override}
                    placeholder={`Default: ${profileFullName}`}
                    onChange={(e) =>
                      setFooterDraft((prev) => ({ ...prev, brand_name_override: e.target.value }))
                    }
                    className={`${inputClass} py-2`}
                  />
                </Field>
                <SiteImageUploadField
                  label="Logo Footer Custom (Opsional)"
                  value={footerDraft.logo_image_url}
                  folder="logos"
                  hint="JPG, PNG, WebP, atau GIF (maks 5 MB). SVG mentah ditolak."
                  onChange={(url) =>
                    setFooterDraft((prev) => ({ ...prev, logo_image_url: url }))
                  }
                  notify={notify}
                />
              </>
            ) : null}

            <Field label="Tagline Singkat di Bawah Brand (Opsional)">
              <input
                type="text"
                value={footerDraft.tagline}
                placeholder="Kosongkan jika tidak ingin menampilkan tagline"
                onChange={(e) =>
                  setFooterDraft((prev) => ({ ...prev, tagline: e.target.value }))
                }
                className={`${inputClass} py-2`}
              />
            </Field>

            <Field label="Catatan Kecil Tambahan di Baris Bawah (Opsional)">
              <input
                type="text"
                value={footerDraft.note_text}
                placeholder="Misal: Dibangun dengan rapi di Purwokerto."
                onChange={(e) =>
                  setFooterDraft((prev) => ({ ...prev, note_text: e.target.value }))
                }
                className={`${inputClass} py-2`}
              />
            </Field>
          </div>

          <Field label="Template Copyright">
            <input
              type="text"
              value={footerDraft.copyright_template}
              placeholder="© {year} {full_name} — {major} · {university}."
              onChange={(e) =>
                setFooterDraft((prev) => ({ ...prev, copyright_template: e.target.value }))
              }
              className={`${inputClass} py-2`}
            />
            <span className="mt-1 block text-[11px] text-[#101114]/55">
              Placeholder: <code className="font-mono">{'{year}'}</code>,{' '}
              <code className="font-mono">{'{full_name}'}</code>,{' '}
              <code className="font-mono">{'{major}'}</code>,{' '}
              <code className="font-mono">{'{university}'}</code>. Pratinjau:{' '}
              <b className="text-[#101114]">{copyrightPreview}</b>
            </span>
          </Field>

          <div className="border-t border-[#101114]/8 pt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            <div className="pb-1.5">
              <ToggleSwitch
                checked={footerDraft.show_admin_link !== false}
                onChange={(next) =>
                  setFooterDraft((prev) => ({ ...prev, show_admin_link: next }))
                }
                label="Tampilkan Tombol Admin"
              />
            </div>
            <Field label="Label Tombol Admin">
              <input
                type="text"
                value={footerDraft.admin_link_label}
                onChange={(e) =>
                  setFooterDraft((prev) => ({ ...prev, admin_link_label: e.target.value }))
                }
                className={`${inputClass} py-2`}
              />
            </Field>
            <div className="pb-1.5">
              <ToggleSwitch
                checked={footerDraft.show_back_to_top === true}
                onChange={(next) =>
                  setFooterDraft((prev) => ({ ...prev, show_back_to_top: next }))
                }
                label="Tampilkan Kembali ke Atas"
              />
            </div>
            <Field label="Label Kembali ke Atas">
              <input
                type="text"
                value={footerDraft.back_to_top_label}
                onChange={(e) =>
                  setFooterDraft((prev) => ({ ...prev, back_to_top_label: e.target.value }))
                }
                className={`${inputClass} py-2`}
              />
            </Field>
          </div>
        </section>

        {/* Footer Quick Links */}
        <section className="rounded-2xl border border-[#101114]/10 bg-white p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-extrabold">Tautan Cepat Footer</h4>
              <p className="text-xs text-[#101114]/55">
                Validasi URL menggunakan <code className="font-mono">safeUrl</code> (mendukung anchor{' '}
                <code className="font-mono">#seksi</code>, path relatif, https://, dan mailto:).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <ToggleSwitch
                checked={footerDraft.quick_links_follow_nav !== false}
                onChange={(next) =>
                  setFooterDraft((prev) => ({ ...prev, quick_links_follow_nav: next }))
                }
                label="Ikuti menu Global & Navbar"
              />
              {footerDraft.quick_links_follow_nav === false ? (
                <button
                  type="button"
                  onClick={() =>
                    setFooterDraft((prev) => ({
                      ...prev,
                      quick_links: [...prev.quick_links, { href: '#', label: '', enabled: true }],
                    }))
                  }
                  className={btnSoft}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Tambah Tautan
                </button>
              ) : null}
            </div>
          </div>

          {footerDraft.quick_links_follow_nav === false ? (
            footerDraft.quick_links.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#101114]/15 bg-[#fbfbfc] px-4 py-3 text-center text-xs text-[#101114]/50">
                Belum ada tautan cepat custom.
              </p>
            ) : (
              <div className="space-y-2">
                {footerDraft.quick_links.map((link, idx) => {
                  const invalid = link.href.trim().length > 0 && !sanitizeNavOrAnchorHref(link.href);
                  return (
                    <div
                      key={`fl-${idx}`}
                      className={`rounded-xl border p-2.5 bg-[#fbfbfc] flex flex-wrap items-center gap-2 ${
                        invalid ? 'border-[#c62828]/40' : 'border-[#101114]/12'
                      }`}
                    >
                      <input
                        type="text"
                        value={link.label}
                        placeholder="Label tautan"
                        onChange={(e) => updateQuickLink(idx, { label: e.target.value })}
                        className={`${inputClass} min-w-[130px] flex-1 py-1.5 text-xs`}
                      />
                      <input
                        type="text"
                        value={link.href}
                        placeholder="#karya atau https://..."
                        onChange={(e) => updateQuickLink(idx, { href: e.target.value })}
                        className={`${inputClass} min-w-[160px] flex-1 py-1.5 font-mono text-xs ${
                          invalid ? 'border-[#c62828]' : ''
                        }`}
                      />
                      <ToggleSwitch
                        checked={link.enabled !== false}
                        onChange={(next) => updateQuickLink(idx, { enabled: next })}
                        label="Tampil"
                      />
                      <OrderControls
                        index={idx}
                        length={footerDraft.quick_links.length}
                        onMoveUp={() =>
                          setFooterDraft((prev) => ({
                            ...prev,
                            quick_links: moveArrayItem(prev.quick_links, idx, idx - 1),
                          }))
                        }
                        onMoveDown={() =>
                          setFooterDraft((prev) => ({
                            ...prev,
                            quick_links: moveArrayItem(prev.quick_links, idx, idx + 1),
                          }))
                        }
                        onRemove={() =>
                          setFooterDraft((prev) => ({
                            ...prev,
                            quick_links: prev.quick_links.filter((_, i) => i !== idx),
                          }))
                        }
                      />
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            <p className="rounded-xl bg-[#fbfbfc] border border-[#101114]/8 px-4 py-3 text-xs text-[#101114]/60">
              Tautan cepat footer otomatis mengikuti daftar menu aktif dari sub-tab <b>Global &amp; Navbar</b>.
            </p>
          )}
        </section>

        {/* Footer Social Links */}
        <section className="rounded-2xl border border-[#101114]/10 bg-white p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-extrabold">Link Media Sosial Footer</h4>
              <p className="text-xs text-[#101114]/55">
                Aktifkan toggle agar tidak perlu mengisi ulang daftar media sosial dua kali.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <ToggleSwitch
                checked={footerDraft.social_links_follow_contact !== false}
                onChange={(next) =>
                  setFooterDraft((prev) => ({ ...prev, social_links_follow_contact: next }))
                }
                label="Ikuti daftar sosmed dari Kontak"
              />
              {footerDraft.social_links_follow_contact === false ? (
                <button
                  type="button"
                  onClick={() =>
                    setFooterDraft((prev) => ({
                      ...prev,
                      social_links: [
                        ...prev.social_links,
                        {
                          id: makeId('fsoc'),
                          platform: '',
                          handle: '',
                          url: '',
                          icon_key: 'instagram',
                          image_url: null,
                          enabled: true,
                        },
                      ],
                    }))
                  }
                  className={btnSoft}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Tambah Link
                </button>
              ) : null}
            </div>
          </div>

          {footerDraft.social_links_follow_contact === false ? (
            <SocialLinksListEditor
              items={footerDraft.social_links}
              onChange={(next) => setFooterDraft((prev) => ({ ...prev, social_links: next }))}
              notify={notify}
              emptyHint="Daftar sosmed footer kustom masih kosong. Tambahkan link baru di atas."
            />
          ) : (
            <p className="rounded-xl bg-[#fbfbfc] border border-[#101114]/8 px-4 py-3 text-xs text-[#101114]/60">
              Footer otomatis menampilkan daftar media sosial yang sama dengan seksi Kontak.
            </p>
          )}
        </section>

        {/* Collapsible Project & CV Modal Labels */}
        <section className="rounded-2xl border border-[#101114]/10 bg-white p-5 shadow-xs space-y-3">
          <button
            type="button"
            onClick={() => setShowModalLabels((v) => !v)}
            className="inline-flex items-center gap-2 text-xs font-extrabold text-[#0061ff] hover:underline cursor-pointer"
          >
            {showModalLabels ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            {showModalLabels
              ? 'Sembunyikan Label Modal Detail Karya & CV Formal'
              : 'Kelola Label Modal Detail Karya & Header Modal CV Formal'}
          </button>

          {showModalLabels ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <Field label="Tombol Lihat CV (Modal Karya)">
                <input
                  type="text"
                  value={footerDraft.project_modal_cv_label}
                  onChange={(e) =>
                    setFooterDraft((prev) => ({ ...prev, project_modal_cv_label: e.target.value }))
                  }
                  className={`${inputClass} py-2`}
                />
              </Field>
              <Field label="Tombol Buka Karya">
                <input
                  type="text"
                  value={footerDraft.project_modal_open_label}
                  onChange={(e) =>
                    setFooterDraft((prev) => ({ ...prev, project_modal_open_label: e.target.value }))
                  }
                  className={`${inputClass} py-2`}
                />
              </Field>
              <Field label="Tombol Tutup Modal Karya">
                <input
                  type="text"
                  value={footerDraft.project_modal_close_label}
                  onChange={(e) =>
                    setFooterDraft((prev) => ({ ...prev, project_modal_close_label: e.target.value }))
                  }
                  className={`${inputClass} py-2`}
                />
              </Field>
              <Field label="Judul Header Modal CV">
                <input
                  type="text"
                  value={footerDraft.cv_modal_title}
                  onChange={(e) =>
                    setFooterDraft((prev) => ({ ...prev, cv_modal_title: e.target.value }))
                  }
                  className={`${inputClass} py-2`}
                />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Subjudul Header Modal CV">
                  <input
                    type="text"
                    value={footerDraft.cv_modal_subtitle}
                    onChange={(e) =>
                      setFooterDraft((prev) => ({ ...prev, cv_modal_subtitle: e.target.value }))
                    }
                    className={`${inputClass} py-2`}
                  />
                </Field>
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
