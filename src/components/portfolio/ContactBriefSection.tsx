import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Send,
} from 'lucide-react';
import {
  buildCleanWhatsappHref,
  getActiveBriefOptions,
  renderWhatsappBriefMessage,
  sanitizeSocialHref,
} from '../../lib/contactBriefHelpers';
import { DEFAULT_EMAIL, formatWhatsappDisplay } from '../../lib/cvSettings';
import { renderPresetIcon } from '../../lib/iconRegistry';
import { useSiteContent } from '../../lib/SiteContentContext';
import { safeEmailHref, safeUrl } from '../../lib/supabase';
import type { PortfolioBundle } from '../../lib/types';
import { EASE_SMOOTH, Reveal, SectionLabel } from './MotionPrimitives';

interface ContactBriefSectionProps {
  bundle: PortfolioBundle;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function ContactBriefSection({ bundle, notify }: ContactBriefSectionProps) {
  const { content: siteContent } = useSiteContent();
  const kontakHeader = siteContent.section_headers.kontak;
  const cfg = siteContent.contact_brief;
  const labels = cfg.field_labels;

  const email =
    cfg.email_override?.trim() || bundle.profile.email?.trim() || DEFAULT_EMAIL;
  const whatsappRaw = formatWhatsappDisplay(
    cfg.whatsapp_override?.trim() || bundle.profile.whatsapp
  );
  const locationText =
    cfg.location_override?.trim() || bundle.profile.location;
  const waDirectUrl = buildCleanWhatsappHref(whatsappRaw);

  const serviceOptions = useMemo(
    () => getActiveBriefOptions(cfg.service_items, cfg.service_options).map((o) => o.label),
    [cfg.service_items, cfg.service_options]
  );
  const purposeOptions = useMemo(
    () => getActiveBriefOptions(cfg.purpose_items, cfg.purpose_options).map((o) => o.label),
    [cfg.purpose_items, cfg.purpose_options]
  );
  const deliverableOptions = useMemo(
    () => getActiveBriefOptions(cfg.deliverable_items, cfg.deliverable_options).map((o) => o.label),
    [cfg.deliverable_items, cfg.deliverable_options]
  );
  const budgetOptions = useMemo(
    () => getActiveBriefOptions(cfg.budget_items, cfg.budget_options).map((o) => o.label),
    [cfg.budget_items, cfg.budget_options]
  );
  const deadlineOptions = useMemo(
    () => getActiveBriefOptions(cfg.deadline_items, cfg.deadline_options).map((o) => o.label),
    [cfg.deadline_items, cfg.deadline_options]
  );
  const coordinationOptions = useMemo(
    () => getActiveBriefOptions(cfg.coordination_items, cfg.coordination_options).map((o) => o.label),
    [cfg.coordination_items, cfg.coordination_options]
  );

  const renderedSocialLinks = useMemo(() => {
    if (cfg.use_custom_social_links) {
      return (cfg.social_links || [])
        .filter((s) => s.enabled !== false)
        .map((s) => ({
          id: s.id,
          platform: s.platform,
          handle: s.handle,
          href: sanitizeSocialHref(s.url),
          iconKey: s.icon_key,
          imageUrl: safeUrl(s.image_url),
        }))
        .filter((s) => Boolean(s.href && s.platform.trim()));
    }
    return (bundle.social_links || [])
      .map((s) => ({
        id: s.id,
        platform: s.platform,
        handle: '',
        href: sanitizeSocialHref(s.url),
        iconKey: '',
        imageUrl: '',
      }))
      .filter((s) => Boolean(s.href && s.platform.trim()));
  }, [cfg.use_custom_social_links, cfg.social_links, bundle.social_links]);

  const showBudgetSection = cfg.show_budget_section !== false;
  const showAvailabilityBadge =
    cfg.show_availability_badge !== false && Boolean(cfg.availability_badge?.trim());
  const dotColor = /^#[0-9a-fA-F]{6}$/.test((cfg.availability_dot_color || '').trim())
    ? cfg.availability_dot_color.trim()
    : '#c6f135';

  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1 — Kebutuhan & Scope
  const [services, setServices] = useState<string[]>([]);
  const [otherService, setOtherService] = useState('');
  const [purpose, setPurpose] = useState('');
  const [deliverables, setDeliverables] = useState<string[]>([]);
  const [otherDeliverable, setOtherDeliverable] = useState('');
  const [volumeNote, setVolumeNote] = useState('');

  // Step 2 — Budget & Timeline
  const [budget, setBudget] = useState('');
  const [budgetNote, setBudgetNote] = useState('');
  const [deadline, setDeadline] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [coordination, setCoordination] = useState('');

  // Step 3 — Detail & Kontak Pengirim
  const [senderName, setSenderName] = useState('');
  const [brandName, setBrandName] = useState('');
  const [replyContact, setReplyContact] = useState('');
  const [projectTitle, setProjectTitle] = useState('');
  const [conceptDetail, setConceptDetail] = useState('');
  const [referenceLink, setReferenceLink] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});

  function toggleMulti(
    list: string[],
    value: string,
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) {
    setter(list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);
  }

  const resolvedServices = useMemo(() => {
    return services.map((s) =>
      s === 'Lainnya' && otherService.trim() ? `Lainnya (${otherService.trim()})` : s
    );
  }, [services, otherService]);

  const resolvedDeliverables = useMemo(() => {
    return deliverables.map((d) =>
      d === 'Lainnya' && otherDeliverable.trim() ? `Lainnya (${otherDeliverable.trim()})` : d
    );
  }, [deliverables, otherDeliverable]);

  const formattedBriefText = useMemo(
    () =>
      renderWhatsappBriefMessage({
        opening: cfg.wa_opening,
        bodyTemplate: cfg.wa_body_template,
        closing: cfg.wa_closing,
        includeBudget: showBudgetSection,
        values: {
          nama: senderName,
          brand: brandName,
          kontak_balik: replyContact,
          judul_proyek: projectTitle,
          layanan: resolvedServices.join(', '),
          tujuan: purpose,
          deliverable: resolvedDeliverables.join(', '),
          volume: volumeNote,
          budget,
          catatan_budget: budgetNote,
          timeline: deadline,
          tanggal_target: targetDate,
          koordinasi: coordination,
          detail: conceptDetail,
          referensi: referenceLink,
          nama_pemilik: bundle.profile.full_name,
        },
      }),
    [
      cfg.wa_opening,
      cfg.wa_body_template,
      cfg.wa_closing,
      showBudgetSection,
      senderName,
      brandName,
      replyContact,
      projectTitle,
      resolvedServices,
      purpose,
      resolvedDeliverables,
      volumeNote,
      budget,
      budgetNote,
      deadline,
      targetDate,
      coordination,
      conceptDetail,
      referenceLink,
      bundle.profile.full_name,
    ]
  );

  const emailSubject = `Project Brief - ${projectTitle.trim() || 'Proyek Baru'} - ${senderName.trim() || 'Calon Klien'}`;
  const mailtoBriefHref = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(
    emailSubject
  )}&body=${encodeURIComponent(formattedBriefText.replace(/\*/g, ''))}`;
  const waBriefHref = buildCleanWhatsappHref(whatsappRaw, formattedBriefText);

  function validateForSend(): boolean {
    const nextErrors: Record<string, string> = {};
    if (serviceOptions.length > 0 && services.length === 0) {
      nextErrors.services = labels.service_error || 'Pilih minimal 1 layanan di Langkah 1.';
    }
    if (!senderName.trim()) {
      nextErrors.senderName =
        labels.sender_name_error || 'Nama lengkap atau panggilan wajib diisi.';
    }
    if (!projectTitle.trim()) {
      nextErrors.projectTitle =
        labels.project_title_error || 'Judul singkat proyek wajib diisi.';
    }
    setErrors(nextErrors);

    if (nextErrors.services) {
      setStep(1);
    } else if (nextErrors.senderName || nextErrors.projectTitle) {
      setStep(3);
    }
    return Object.keys(nextErrors).length === 0;
  }

  function handleSendWhatsapp(e: React.MouseEvent<HTMLAnchorElement>) {
    if (!validateForSend()) {
      e.preventDefault();
      notify('error', 'Lengkapi minimal 1 layanan, nama, dan judul proyek terlebih dahulu.');
    }
  }

  function handleSendEmail(e: React.MouseEvent<HTMLAnchorElement>) {
    if (!validateForSend()) {
      e.preventDefault();
      notify('error', 'Lengkapi minimal 1 layanan, nama, dan judul proyek terlebih dahulu.');
    }
  }

  async function copyText(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      notify('success', `${label} berhasil disalin ke clipboard.`);
    } catch {
      notify('error', `Gagal menyalin ${label}. Silakan salin manual.`);
    }
  }

  const stepMeta = [
    { num: 1 as const, label: cfg.step_labels[0] || 'Kebutuhan & Scope' },
    { num: 2 as const, label: cfg.step_labels[1] || 'Budget & Timeline' },
    { num: 3 as const, label: cfg.step_labels[2] || 'Detail & Kontak' },
  ];

  const progressPct = (step / 3) * 100;

  return (
    <section id="kontak" className="mx-auto max-w-6xl px-5 sm:px-6 pt-24 sm:pt-28 pb-16 scroll-mt-24">
      <div className="rounded-[2.2rem] bg-[#101114] text-white p-6 sm:p-10 lg:p-12 shadow-[0_28px_70px_rgba(16,17,20,0.18)] overflow-hidden relative">
        {/* Ambient Glows */}
        <div
          aria-hidden="true"
          className="ambient-orb-1 pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#0061ff]/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="ambient-orb-2 pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-[#c6f135]/15 blur-3xl"
        />

        <div className="relative z-10">
          <SectionLabel
            num={kontakHeader.num || '8'}
            tag={kontakHeader.tag || 'Kontak & Pembuat Brief'}
            dark
          />
          <Reveal blur>
            <h2 className="mt-5 text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.08] max-w-3xl">
              {kontakHeader.heading_prefix}{' '}
              {kontakHeader.heading_highlight ? (
                <span className="text-[#c6f135]">{kontakHeader.heading_highlight}</span>
              ) : null}
            </h2>
          </Reveal>
          <Reveal delay={0.08}>
            <p className="mt-4 text-sm sm:text-base text-white/70 max-w-2xl leading-relaxed">
              {kontakHeader.description}
            </p>
          </Reveal>

          {/* Direct Contact Cards Row */}
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Email Card */}
            <Reveal delay={0.08} variant="left" className="rounded-2xl border border-white/12 bg-white/6 p-5 flex flex-col justify-between gap-4 backdrop-blur-xs hover:border-[#c6f135]/40 transition-colors">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/60">
                  <Mail className="h-4 w-4 text-[#c6f135]" />
                  {cfg.email_card_label || 'Email Langsung'}
                </div>
                <div className="mt-2 text-sm sm:text-base font-extrabold break-all">{email}</div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => copyText(email, 'Email')}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/18 transition cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {cfg.copy_button_label || 'Salin'}
                </button>
                <a
                  href={safeEmailHref(email)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-extrabold text-[#101114] hover:bg-[#c6f135] transition"
                >
                  <Send className="h-3.5 w-3.5" />
                  {cfg.email_send_label || 'Kirim Email'}
                </a>
              </div>
            </Reveal>

            {/* WhatsApp Card */}
            <Reveal delay={0.14} variant="pop" className="rounded-2xl border border-white/12 bg-white/6 p-5 flex flex-col justify-between gap-4 backdrop-blur-xs hover:border-[#0fbf5f]/50 transition-colors">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/60">
                  <MessageCircle className="h-4 w-4 text-[#0fbf5f]" />
                  {cfg.whatsapp_card_label || 'WhatsApp'}
                </div>
                <div className="mt-2 text-sm sm:text-base font-extrabold tracking-wide">
                  {whatsappRaw}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => copyText(whatsappRaw, 'Nomor WhatsApp')}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/18 transition cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {cfg.copy_button_label || 'Salin'}
                </button>
                <a
                  href={waDirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0fbf5f] px-3.5 py-2 text-xs font-extrabold text-white hover:brightness-110 transition"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  {cfg.whatsapp_chat_label || 'Chat Langsung'}
                </a>
              </div>
            </Reveal>

            {/* Location & Socials */}
            <Reveal delay={0.2} variant="right" className="rounded-2xl border border-white/12 bg-white/6 p-5 flex flex-col justify-between gap-4 backdrop-blur-xs hover:border-[#0061ff]/50 transition-colors">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/60">
                  <MapPin className="h-4 w-4 text-[#0061ff]" />
                  {cfg.location_card_label || 'Domisili & Status'}
                </div>
                <div className="mt-2 text-sm font-extrabold">{locationText}</div>
                {showAvailabilityBadge ? (
                  <div className="mt-1.5 inline-flex items-center gap-2 text-xs font-semibold" style={{ color: dotColor }}>
                    <span
                      className="status-dot-pulse h-2 w-2 rounded-full"
                      style={{ background: dotColor }}
                    />
                    {cfg.availability_badge}
                  </div>
                ) : null}
              </div>
              {renderedSocialLinks.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {renderedSocialLinks.map((s) => (
                    <a
                      key={s.id}
                      href={s.href}
                      target={s.href.startsWith('mailto:') ? undefined : '_blank'}
                      rel={s.href.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
                      title={s.handle ? `${s.platform} (${s.handle})` : s.platform}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-3 py-1.5 text-xs font-semibold text-white/90 hover:bg-white hover:text-[#101114] transition"
                    >
                      {s.imageUrl ? (
                        <img src={s.imageUrl} alt="" className="h-3.5 w-3.5 object-contain" />
                      ) : s.iconKey ? (
                        renderPresetIcon(s.iconKey, 'h-3.5 w-3.5')
                      ) : null}
                      <span>{s.platform}</span>
                      {s.handle ? (
                        <span className="opacity-65 text-[11px]">{s.handle}</span>
                      ) : null}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ))}
                </div>
              ) : null}
            </Reveal>
          </div>

          {/* Interactive 3-Step Project Brief Builder */}
          <div className="mt-10 rounded-3xl bg-white text-[#101114] p-5 sm:p-8 shadow-2xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#101114]/10">
              <div>
                <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                  {cfg.builder_title || 'Pembuat Brief Proyek'}
                </h3>
                <p className="text-xs sm:text-sm text-[#101114]/60 mt-1">
                  {cfg.builder_subtitle}
                </p>
              </div>
              <div className="text-xs font-extrabold text-[#0061ff] bg-[#0061ff]/8 px-3.5 py-1.5 rounded-full self-start">
                {labels.step_badge_prefix || 'Langkah'} {step} / 3
              </div>
            </div>

            {/* Step Progress Indicator */}
            <div className="mt-5">
              <div className="grid grid-cols-3 gap-2">
                {stepMeta.map((s) => {
                  const active = step === s.num;
                  const done = step > s.num;
                  return (
                    <button
                      key={s.num}
                      type="button"
                      onClick={() => setStep(s.num)}
                      className={`relative rounded-xl border px-2.5 sm:px-4 py-2.5 text-left transition cursor-pointer ${
                        active
                          ? 'border-[#101114] bg-[#101114] text-white'
                          : done
                            ? 'border-[#0fbf5f]/40 bg-[#0fbf5f]/10 text-[#0d4726]'
                            : 'border-[#101114]/10 bg-[#fbfbfc] text-[#101114]/65 hover:border-[#101114]/25'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-[11px] font-extrabold">
                        <span
                          className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] ${
                            active
                              ? 'bg-[#c6f135] text-[#142006]'
                              : done
                                ? 'bg-[#0fbf5f] text-white'
                                : 'bg-[#101114]/10 text-[#101114]'
                          }`}
                        >
                          {done ? <Check className="h-3 w-3" /> : s.num}
                        </span>
                        <span className="truncate">{s.label}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#101114]/8">
                <motion.div
                  className="h-full rounded-full bg-[#0061ff]"
                  animate={{ width: `${progressPct}%` }}
                  transition={{ duration: 0.35, ease: EASE_SMOOTH }}
                />
              </div>
            </div>

            {/* Form + Live Preview */}
            <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Stepper Body */}
              <div className="lg:col-span-7">
                <AnimatePresence mode="wait">
                  {step === 1 ? (
                    <motion.div
                      key="step-1"
                      initial={{ opacity: 0, x: -16 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 16 }}
                      transition={{ duration: 0.24, ease: EASE_SMOOTH }}
                      className="space-y-5"
                    >
                      <div>
                        <label className="block text-xs font-extrabold uppercase tracking-wider text-[#101114]/75 mb-2">
                          {labels.service_label} <span className="text-[#c62828]">*</span>{' '}
                          <span className="font-medium normal-case text-[#101114]/45">
                            {labels.service_hint}
                          </span>
                        </label>
                        {serviceOptions.length === 0 ? (
                          <p className="rounded-xl border border-dashed border-[#101114]/15 bg-[#fbfbfc] px-3.5 py-2.5 text-xs text-[#101114]/55">
                            {labels.empty_options_text}
                          </p>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            {serviceOptions.map((opt) => {
                              const selected = services.includes(opt);
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() => {
                                    toggleMulti(services, opt, setServices);
                                    if (errors.services) setErrors((p) => ({ ...p, services: '' }));
                                  }}
                                  className={`rounded-full border px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                                    selected
                                      ? 'border-[#101114] bg-[#101114] text-white'
                                      : 'border-[#101114]/15 bg-[#fbfbfc] text-[#101114]/80 hover:border-[#101114]/40'
                                  }`}
                                >
                                  {selected ? '✓ ' : ''}
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                        )}
                        {services.includes('Lainnya') ? (
                          <input
                            type="text"
                            placeholder={labels.service_other_placeholder}
                            value={otherService}
                            onChange={(e) => setOtherService(e.target.value)}
                            className="mt-2.5 w-full rounded-xl border border-[#101114]/15 bg-[#fbfbfc] px-3.5 py-2.5 text-sm outline-none focus:border-[#0061ff]"
                          />
                        ) : null}
                        {errors.services ? (
                          <p className="mt-1.5 text-xs font-bold text-[#c62828]">
                            {errors.services}
                          </p>
                        ) : null}
                      </div>

                      {purposeOptions.length > 0 ? (
                        <div>
                          <label className="block text-xs font-extrabold uppercase tracking-wider text-[#101114]/75 mb-2">
                            {labels.purpose_label}
                          </label>
                          <div className="flex flex-wrap gap-2">
                            {purposeOptions.map((opt) => (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => setPurpose(opt)}
                                className={`rounded-full border px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                                  purpose === opt
                                    ? 'border-[#0061ff] bg-[#0061ff] text-white'
                                    : 'border-[#101114]/15 bg-[#fbfbfc] text-[#101114]/80 hover:border-[#101114]/40'
                                }`}
                              >
                                {opt}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : null}

                      {deliverableOptions.length > 0 ? (
                        <div>
                          <label className="block text-xs font-extrabold uppercase tracking-wider text-[#101114]/75 mb-2">
                            {labels.deliverable_label}{' '}
                            <span className="font-medium normal-case text-[#101114]/45">
                              {labels.deliverable_hint}
                            </span>
                          </label>
                          <div className="flex flex-wrap gap-2">
                            {deliverableOptions.map((opt) => {
                              const selected = deliverables.includes(opt);
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() => toggleMulti(deliverables, opt, setDeliverables)}
                                  className={`rounded-full border px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                                    selected
                                      ? 'border-[#6c5cff] bg-[#6c5cff] text-white'
                                      : 'border-[#101114]/15 bg-[#fbfbfc] text-[#101114]/80 hover:border-[#101114]/40'
                                  }`}
                                >
                                  {selected ? '✓ ' : ''}
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                          {deliverables.includes('Lainnya') ? (
                            <input
                              type="text"
                              placeholder={labels.deliverable_other_placeholder}
                              value={otherDeliverable}
                              onChange={(e) => setOtherDeliverable(e.target.value)}
                              className="mt-2.5 w-full rounded-xl border border-[#101114]/15 bg-[#fbfbfc] px-3.5 py-2.5 text-sm outline-none focus:border-[#0061ff]"
                            />
                          ) : null}
                        </div>
                      ) : null}

                      <div>
                        <label
                          htmlFor="brief-volume"
                          className="block text-xs font-extrabold uppercase tracking-wider text-[#101114]/75 mb-2"
                        >
                          {labels.volume_label}
                        </label>
                        <input
                          id="brief-volume"
                          type="text"
                          placeholder={labels.volume_placeholder}
                          value={volumeNote}
                          onChange={(e) => setVolumeNote(e.target.value)}
                          className="w-full rounded-xl border border-[#101114]/15 bg-[#fbfbfc] px-3.5 py-2.5 text-sm outline-none focus:border-[#0061ff]"
                        />
                      </div>
                    </motion.div>
                  ) : null}

                  {step === 2 ? (
                    <motion.div
                      key="step-2"
                      initial={{ opacity: 0, x: -16 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 16 }}
                      transition={{ duration: 0.24, ease: EASE_SMOOTH }}
                      className="space-y-5"
                    >
                      {showBudgetSection ? (
                        <div>
                          <label className="block text-xs font-extrabold uppercase tracking-wider text-[#101114]/75 mb-2">
                            {labels.budget_label}
                          </label>
                          {budgetOptions.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                              {budgetOptions.map((opt) => (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() => setBudget(opt)}
                                  className={`rounded-full border px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                                    budget === opt
                                      ? 'border-[#101114] bg-[#101114] text-white'
                                      : 'border-[#101114]/15 bg-[#fbfbfc] text-[#101114]/80 hover:border-[#101114]/40'
                                  }`}
                                >
                                  {opt}
                                </button>
                              ))}
                            </div>
                          ) : null}
                          <input
                            type="text"
                            placeholder={labels.budget_note_placeholder}
                            value={budgetNote}
                            onChange={(e) => setBudgetNote(e.target.value)}
                            className="mt-2.5 w-full rounded-xl border border-[#101114]/15 bg-[#fbfbfc] px-3.5 py-2.5 text-sm outline-none focus:border-[#0061ff]"
                          />
                        </div>
                      ) : null}

                      <div>
                        <label className="block text-xs font-extrabold uppercase tracking-wider text-[#101114]/75 mb-2">
                          {labels.deadline_label}
                        </label>
                        {deadlineOptions.length > 0 ? (
                          <div className="flex flex-wrap gap-2">
                            {deadlineOptions.map((opt) => (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => setDeadline(opt)}
                                className={`rounded-full border px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                                  deadline === opt
                                    ? 'border-[#0061ff] bg-[#0061ff] text-white'
                                    : 'border-[#101114]/15 bg-[#fbfbfc] text-[#101114]/80 hover:border-[#101114]/40'
                                }`}
                              >
                                {opt}
                              </button>
                            ))}
                          </div>
                        ) : null}
                        <div className="mt-3">
                          <label
                            htmlFor="brief-date"
                            className="block text-[11px] font-bold text-[#101114]/60 mb-1"
                          >
                            {labels.target_date_label}
                          </label>
                          <input
                            id="brief-date"
                            type="date"
                            value={targetDate}
                            onChange={(e) => setTargetDate(e.target.value)}
                            className="rounded-xl border border-[#101114]/15 bg-[#fbfbfc] px-3.5 py-2 text-sm outline-none focus:border-[#0061ff]"
                          />
                        </div>
                      </div>

                      {coordinationOptions.length > 0 ? (
                        <div>
                          <label className="block text-xs font-extrabold uppercase tracking-wider text-[#101114]/75 mb-2">
                            {labels.coordination_label}
                          </label>
                          <div className="flex flex-wrap gap-2">
                            {coordinationOptions.map((opt) => (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => setCoordination(opt)}
                                className={`rounded-full border px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                                  coordination === opt
                                    ? 'border-[#0fbf5f] bg-[#0fbf5f] text-white'
                                    : 'border-[#101114]/15 bg-[#fbfbfc] text-[#101114]/80 hover:border-[#101114]/40'
                                }`}
                              >
                                {opt}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </motion.div>
                  ) : null}

                  {step === 3 ? (
                    <motion.div
                      key="step-3"
                      initial={{ opacity: 0, x: -16 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 16 }}
                      transition={{ duration: 0.24, ease: EASE_SMOOTH }}
                      className="space-y-4"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label
                            htmlFor="brief-name"
                            className="block text-xs font-extrabold uppercase tracking-wider text-[#101114]/75 mb-1.5"
                          >
                            {labels.sender_name_label} <span className="text-[#c62828]">*</span>
                          </label>
                          <input
                            id="brief-name"
                            type="text"
                            placeholder={labels.sender_name_placeholder}
                            value={senderName}
                            onChange={(e) => {
                              setSenderName(e.target.value);
                              if (errors.senderName) setErrors((p) => ({ ...p, senderName: '' }));
                            }}
                            className={`w-full rounded-xl border bg-[#fbfbfc] px-3.5 py-2.5 text-sm outline-none focus:border-[#0061ff] ${
                              errors.senderName ? 'border-[#c62828]' : 'border-[#101114]/15'
                            }`}
                          />
                          {errors.senderName ? (
                            <p className="mt-1 text-xs font-bold text-[#c62828]">
                              {errors.senderName}
                            </p>
                          ) : null}
                        </div>

                        <div>
                          <label
                            htmlFor="brief-brand"
                            className="block text-xs font-extrabold uppercase tracking-wider text-[#101114]/75 mb-1.5"
                          >
                            {labels.brand_label}
                          </label>
                          <input
                            id="brief-brand"
                            type="text"
                            placeholder={labels.brand_placeholder}
                            value={brandName}
                            onChange={(e) => setBrandName(e.target.value)}
                            className="w-full rounded-xl border border-[#101114]/15 bg-[#fbfbfc] px-3.5 py-2.5 text-sm outline-none focus:border-[#0061ff]"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label
                            htmlFor="brief-reply"
                            className="block text-xs font-extrabold uppercase tracking-wider text-[#101114]/75 mb-1.5"
                          >
                            {labels.reply_contact_label}
                          </label>
                          <input
                            id="brief-reply"
                            type="text"
                            placeholder={labels.reply_contact_placeholder}
                            value={replyContact}
                            onChange={(e) => setReplyContact(e.target.value)}
                            className="w-full rounded-xl border border-[#101114]/15 bg-[#fbfbfc] px-3.5 py-2.5 text-sm outline-none focus:border-[#0061ff]"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="brief-title"
                            className="block text-xs font-extrabold uppercase tracking-wider text-[#101114]/75 mb-1.5"
                          >
                            {labels.project_title_label} <span className="text-[#c62828]">*</span>
                          </label>
                          <input
                            id="brief-title"
                            type="text"
                            placeholder={labels.project_title_placeholder}
                            value={projectTitle}
                            onChange={(e) => {
                              setProjectTitle(e.target.value);
                              if (errors.projectTitle)
                                setErrors((p) => ({ ...p, projectTitle: '' }));
                            }}
                            className={`w-full rounded-xl border bg-[#fbfbfc] px-3.5 py-2.5 text-sm outline-none focus:border-[#0061ff] ${
                              errors.projectTitle ? 'border-[#c62828]' : 'border-[#101114]/15'
                            }`}
                          />
                          {errors.projectTitle ? (
                            <p className="mt-1 text-xs font-bold text-[#c62828]">
                              {errors.projectTitle}
                            </p>
                          ) : null}
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="brief-detail"
                          className="block text-xs font-extrabold uppercase tracking-wider text-[#101114]/75 mb-1.5"
                        >
                          {labels.detail_label}
                        </label>
                        <textarea
                          id="brief-detail"
                          rows={4}
                          placeholder={labels.detail_placeholder}
                          value={conceptDetail}
                          onChange={(e) => setConceptDetail(e.target.value)}
                          className="w-full rounded-xl border border-[#101114]/15 bg-[#fbfbfc] px-3.5 py-2.5 text-sm outline-none focus:border-[#0061ff]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="brief-ref"
                          className="block text-xs font-extrabold uppercase tracking-wider text-[#101114]/75 mb-1.5"
                        >
                          {labels.reference_label}
                        </label>
                        <input
                          id="brief-ref"
                          type="url"
                          placeholder={labels.reference_placeholder}
                          value={referenceLink}
                          onChange={(e) => setReferenceLink(e.target.value)}
                          className="w-full rounded-xl border border-[#101114]/15 bg-[#fbfbfc] px-3.5 py-2.5 text-sm outline-none focus:border-[#0061ff]"
                        />
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>

                {/* Step Navigation Buttons */}
                <div className="mt-6 flex items-center justify-between gap-3 pt-4 border-t border-[#101114]/10">
                  <button
                    type="button"
                    onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3) : 1))}
                    disabled={step === 1}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#101114]/15 px-4 py-2 text-xs sm:text-sm font-bold text-[#101114] disabled:opacity-40 cursor-pointer hover:bg-[#f3f3f5] transition"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    {labels.prev_button_label || 'Sebelumnya'}
                  </button>
                  {step < 3 ? (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => setStep((s) => (s < 3 ? ((s + 1) as 1 | 2 | 3) : 3))}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#101114] px-5 py-2.5 text-xs sm:text-sm font-bold text-white cursor-pointer hover:bg-[#23252c] transition"
                    >
                      {labels.next_button_label || 'Lanjut'}
                      <ArrowRight className="h-4 w-4" />
                    </motion.button>
                  ) : (
                    <span className="text-xs font-bold text-[#0fbf5f]">
                      {labels.ready_hint_label || 'Siap dikirim di panel kanan →'}
                    </span>
                  )}
                </div>
              </div>

              {/* Live Preview Ringkasan Brief */}
              <div className="lg:col-span-5 rounded-2xl border border-[#101114]/10 bg-[#f6f7f9] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#101114]/70">
                    {cfg.preview_title || 'Live Preview Ringkasan Brief'}
                  </span>
                  {cfg.preview_badge ? (
                    <span className="rounded-full bg-[#c6f135] px-2.5 py-0.5 text-[10px] font-extrabold text-[#142006]">
                      {cfg.preview_badge}
                    </span>
                  ) : null}
                </div>

                <pre className="whitespace-pre-wrap break-words font-mono text-[11px] leading-relaxed text-[#101114]/85 rounded-xl border border-[#101114]/8 bg-white p-4 max-h-80 overflow-y-auto">
                  {formattedBriefText}
                </pre>

                <div className="space-y-2.5">
                  <a
                    href={waBriefHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleSendWhatsapp}
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-[#0fbf5f] px-5 py-3 text-sm font-extrabold text-white shadow-sm hover:brightness-105 active:scale-[0.98] transition"
                  >
                    <MessageCircle className="h-4 w-4" />
                    {cfg.send_wa_label || 'Kirim Brief ke WhatsApp'}
                  </a>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <a
                      href={mailtoBriefHref}
                      onClick={handleSendEmail}
                      className="flex items-center justify-center gap-1.5 rounded-full bg-[#101114] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#23252c] transition"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      {cfg.send_email_label || 'Kirim via Email'}
                    </a>
                    <button
                      type="button"
                      onClick={() => copyText(formattedBriefText.replace(/\*/g, ''), 'Ringkasan Brief')}
                      className="flex items-center justify-center gap-1.5 rounded-full border border-[#101114]/15 bg-white px-4 py-2.5 text-xs font-bold text-[#101114] hover:bg-[#f3f3f5] transition cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      {cfg.copy_brief_label || 'Salin Brief'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
