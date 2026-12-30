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
  RotateCcw,
  Send,
  Sparkles,
} from 'lucide-react';
import {
  buildCleanWhatsappHref,
  buildFullContactWhatsappMessage,
  buildGmailComposeHref,
  buildMailtoHref,
  getActiveBriefOptions,
  isMobileDevice,
  KEPERLUAN_OPTIONS,
  sanitizePublicContactCopy,
  sanitizeSocialHref,
} from '../../lib/contactBriefHelpers';
import { DEFAULT_EMAIL, formatWhatsappDisplay } from '../../lib/cvSettings';
import { renderPresetIcon } from '../../lib/iconRegistry';
import { useSiteContent } from '../../lib/SiteContentContext';
import { safeUrl } from '../../lib/supabase';
import type { PortfolioBundle } from '../../lib/types';
import { EASE_SMOOTH, Reveal, SectionLabel } from './MotionPrimitives';

interface ContactBriefSectionProps {
  bundle: PortfolioBundle;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

const DEFAULT_SERVICES = [
  '3D Modeling & Animasi',
  'Desain Grafis & Branding',
  'UI/UX Design (Figma)',
  'Video Editing & Motion Graphics',
  'Pengembangan Web / Portofolio',
  'Ilustrasi / Komik Strip',
  'Lainnya',
];

const DEFAULT_PURPOSES = [
  'Personal',
  'Akademik / Tugas',
  'Event / Organisasi',
  'UMKM / Brand / Komersial',
];

const DEFAULT_DELIVERABLES = [
  'Render Gambar / Turntable',
  'Poster / Konten Feed & Carousel',
  'Video 16:9 (Landscape)',
  'Video 9:16 (Reels/TikTok/Shorts)',
  'Prototype Figma',
  'Website Live',
  'File Sumber (.blend/.ai/.psd/.fig)',
  'Lainnya',
];

const DEFAULT_BUDGETS = [
  '< Rp 250.000',
  'Rp 250.000 – Rp 500.000',
  'Rp 500.000 – Rp 1.500.000',
  'Rp 1.500.000 – Rp 3.000.000',
  '> Rp 3.000.000',
  'Belum pasti / Diskusi dulu',
];

const DEFAULT_DEADLINES = [
  'Mendesak (< 3 hari)',
  'Cepat (1 minggu)',
  'Normal (2–3 minggu)',
  'Fleksibel (1 bulan+)',
];

const DEFAULT_COORDINATIONS = [
  'Chat WA saja',
  'Butuh meeting online (Zoom/GMeet)',
  'Konsep siap, langsung eksekusi',
];

const FREELANCE_OPTION = KEPERLUAN_OPTIONS[0]; // 'Proyek Freelance'

function toggleArrayItem(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

function isOtherLabel(label: string): boolean {
  return label.trim().toLowerCase() === 'lainnya';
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

  const keperluanOptions = useMemo(() => {
    const active = getActiveBriefOptions(cfg.keperluan_items, cfg.keperluan_options).map(
      (o) => sanitizePublicContactCopy(o.label, o.label)
    );
    return active.length > 0 ? active : [...KEPERLUAN_OPTIONS];
  }, [cfg.keperluan_items, cfg.keperluan_options]);

  const serviceOptions = useMemo(() => {
    const active = getActiveBriefOptions(cfg.service_items, cfg.service_options).map(
      (o) => o.label
    );
    return active.length > 0 ? active : DEFAULT_SERVICES;
  }, [cfg.service_items, cfg.service_options]);

  const purposeOptions = useMemo(() => {
    const active = getActiveBriefOptions(cfg.purpose_items, cfg.purpose_options).map(
      (o) => o.label
    );
    return active.length > 0 ? active : DEFAULT_PURPOSES;
  }, [cfg.purpose_items, cfg.purpose_options]);

  const deliverableOptions = useMemo(() => {
    const active = getActiveBriefOptions(cfg.deliverable_items, cfg.deliverable_options).map(
      (o) => o.label
    );
    return active.length > 0 ? active : DEFAULT_DELIVERABLES;
  }, [cfg.deliverable_items, cfg.deliverable_options]);

  const budgetOptions = useMemo(() => {
    const active = getActiveBriefOptions(cfg.budget_items, cfg.budget_options).map(
      (o) => o.label
    );
    return active.length > 0 ? active : DEFAULT_BUDGETS;
  }, [cfg.budget_items, cfg.budget_options]);

  const deadlineOptions = useMemo(() => {
    const active = getActiveBriefOptions(cfg.deadline_items, cfg.deadline_options).map(
      (o) => o.label
    );
    return active.length > 0 ? active : DEFAULT_DEADLINES;
  }, [cfg.deadline_items, cfg.deadline_options]);

  const coordinationOptions = useMemo(() => {
    const active = getActiveBriefOptions(cfg.coordination_items, cfg.coordination_options).map(
      (o) => sanitizePublicContactCopy(o.label, o.label)
    );
    return active.length > 0 ? active : DEFAULT_COORDINATIONS;
  }, [cfg.coordination_items, cfg.coordination_options]);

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

  const showAvailabilityBadge =
    cfg.show_availability_badge !== false && Boolean(cfg.availability_badge?.trim());
  const dotColor = /^#[0-9a-fA-F]{6}$/.test((cfg.availability_dot_color || '').trim())
    ? cfg.availability_dot_color.trim()
    : '#c6f135';
  const showBudgetSection = cfg.show_budget_section !== false;

  const stepLabels: [string, string, string] = [
    sanitizePublicContactCopy(cfg.step_labels?.[0], 'Kebutuhan & Scope'),
    sanitizePublicContactCopy(cfg.step_labels?.[1], 'Budget & Timeline'),
    sanitizePublicContactCopy(cfg.step_labels?.[2], 'Detail & Kontak'),
  ];

  // Full 3-step Hubungi Aku form state (all original fields restored)
  const [currentStep, setCurrentStep] = useState<0 | 1 | 2>(0);
  const [keperluan, setKeperluan] = useState<string>(FREELANCE_OPTION);
  const [services, setServices] = useState<string[]>([]);
  const [serviceOther, setServiceOther] = useState('');
  const [projectPurpose, setProjectPurpose] = useState('');
  const [deliverables, setDeliverables] = useState<string[]>([]);
  const [deliverableOther, setDeliverableOther] = useState('');
  const [volume, setVolume] = useState('');

  const [budget, setBudget] = useState('');
  const [budgetNote, setBudgetNote] = useState('');
  const [deadline, setDeadline] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [coordination, setCoordination] = useState('');

  const [senderName, setSenderName] = useState('');
  const [orgName, setOrgName] = useState('');
  const [replyContact, setReplyContact] = useState('');
  const [projectTitle, setProjectTitle] = useState('');
  const [detail, setDetail] = useState('');
  const [reference, setReference] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const selectedKeperluan = keperluanOptions.includes(keperluan)
    ? keperluan
    : keperluanOptions[0] || FREELANCE_OPTION;
  const isFreelance =
    selectedKeperluan.trim().toLowerCase() === FREELANCE_OPTION.toLowerCase();

  const resolvedServices = useMemo(
    () =>
      services
        .map((item) => {
          if (isOtherLabel(item)) {
            return serviceOther.trim() ? `Lainnya (${serviceOther.trim()})` : 'Lainnya';
          }
          return item;
        })
        .filter(Boolean),
    [services, serviceOther]
  );

  const resolvedDeliverables = useMemo(
    () =>
      deliverables
        .map((item) => {
          if (isOtherLabel(item)) {
            return deliverableOther.trim()
              ? `Lainnya (${deliverableOther.trim()})`
              : 'Lainnya';
          }
          return item;
        })
        .filter(Boolean),
    [deliverables, deliverableOther]
  );

  const hasAnyOtherService = services.some(isOtherLabel);
  const hasAnyOtherDeliverable = deliverables.some(isOtherLabel);

  const hasAnyInput = Boolean(
    services.length > 0 ||
      serviceOther.trim() ||
      projectPurpose ||
      deliverables.length > 0 ||
      deliverableOther.trim() ||
      volume.trim() ||
      budget ||
      budgetNote.trim() ||
      deadline ||
      targetDate ||
      coordination ||
      senderName.trim() ||
      orgName.trim() ||
      replyContact.trim() ||
      projectTitle.trim() ||
      detail.trim() ||
      reference.trim()
  );

  const ownerDisplayName = bundle.profile.nickname?.trim() || bundle.profile.full_name?.trim() || "Da'i";

  const formattedMessage = useMemo(
    () =>
      buildFullContactWhatsappMessage({
        keperluan: selectedKeperluan,
        isFreelance,
        opening: cfg.wa_opening,
        bodyTemplate: cfg.wa_body_template,
        closing: cfg.wa_closing,
        includeBudget: showBudgetSection,
        values: {
          keperluan: selectedKeperluan,
          nama: senderName,
          brand: orgName,
          kontak_balik: replyContact,
          judul_proyek: projectTitle,
          layanan: resolvedServices.join(', '),
          tujuan: projectPurpose,
          deliverable: resolvedDeliverables.join(', '),
          volume,
          budget,
          catatan_budget: budgetNote,
          timeline: deadline,
          tanggal_target: targetDate,
          koordinasi: coordination,
          detail,
          referensi: reference,
          nama_pemilik: isFreelance
            ? bundle.profile.full_name?.trim() || ownerDisplayName
            : ownerDisplayName,
        },
      }),
    [
      selectedKeperluan,
      isFreelance,
      cfg.wa_opening,
      cfg.wa_body_template,
      cfg.wa_closing,
      showBudgetSection,
      senderName,
      orgName,
      replyContact,
      projectTitle,
      resolvedServices,
      projectPurpose,
      resolvedDeliverables,
      volume,
      budget,
      budgetNote,
      deadline,
      targetDate,
      coordination,
      detail,
      reference,
      bundle.profile.full_name,
      ownerDisplayName,
    ]
  );

  const isMobile = useMemo(() => isMobileDevice(), []);
  const emailSubject = projectTitle.trim()
    ? `${selectedKeperluan} — ${projectTitle.trim()}`
    : `${selectedKeperluan} — ${senderName.trim() || "Halo Da'i"}`;
  const mailtoHref = buildMailtoHref(email, emailSubject, formattedMessage);
  const gmailHref = buildGmailComposeHref(email, emailSubject, formattedMessage);
  const primaryEmailHref = isMobile ? mailtoHref || gmailHref : gmailHref || mailtoHref;

  const directEmailSubject = "Halo Da'i — Pesan dari Portofolio";
  const directMailtoHref = buildMailtoHref(email, directEmailSubject);
  const directGmailHref = buildGmailComposeHref(email, directEmailSubject);
  const directPrimaryEmailHref = isMobile
    ? directMailtoHref || directGmailHref
    : directGmailHref || directMailtoHref;

  const waHref = buildCleanWhatsappHref(whatsappRaw, formattedMessage);

  function clearError(key: string) {
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  }

  function handleSelectKeperluan(next: string) {
    setKeperluan(next);
    const nextIsFreelance = next.trim().toLowerCase() === FREELANCE_OPTION.toLowerCase();
    if (!nextIsFreelance) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy.services;
        delete copy.projectTitle;
        return copy;
      });
    } else {
      clearError('detail');
    }
  }

  function validateForSend(): boolean {
    const nextErrors: Record<string, string> = {};

    if (isFreelance) {
      const hasValidService =
        services.length > 0 &&
        (!hasAnyOtherService || services.length > 1 || serviceOther.trim().length > 0);
      if (!hasValidService) {
        nextErrors.services = sanitizePublicContactCopy(
          labels.service_error,
          'Pilih minimal 1 layanan dulu ya.'
        );
      }
      if (!projectTitle.trim()) {
        nextErrors.projectTitle = sanitizePublicContactCopy(
          labels.project_title_error,
          'Isi judul singkat proyek kamu dulu ya.'
        );
      }
    } else if (!detail.trim()) {
      nextErrors.detail = 'Tulis pesan singkat atau kebutuhanmu dulu ya.';
    }

    if (!senderName.trim()) {
      nextErrors.senderName = sanitizePublicContactCopy(
        labels.sender_name_error,
        'Isi nama kamu dulu ya.'
      );
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.services) {
        setCurrentStep(0);
      } else if (nextErrors.senderName || nextErrors.projectTitle || nextErrors.detail) {
        setCurrentStep(2);
      }
      return false;
    }
    return true;
  }

  function handleSendWhatsapp(e: React.MouseEvent<HTMLAnchorElement>) {
    if (!validateForSend()) {
      e.preventDefault();
      notify(
        'error',
        isFreelance
          ? 'Lengkapi layanan, nama kamu, dan judul proyek dulu sebelum kirim ke WhatsApp.'
          : 'Isi nama kamu dan pesan singkatmu dulu sebelum kirim ke WhatsApp.'
      );
    }
  }

  function handleSendEmail(e: React.MouseEvent<HTMLAnchorElement>) {
    if (!validateForSend()) {
      e.preventDefault();
      notify(
        'error',
        isFreelance
          ? 'Lengkapi layanan, nama kamu, dan judul proyek dulu sebelum kirim lewat email.'
          : 'Isi nama kamu dan pesan singkatmu dulu sebelum kirim lewat email.'
      );
    }
  }

  function handleResetForm() {
    setServices([]);
    setServiceOther('');
    setProjectPurpose('');
    setDeliverables([]);
    setDeliverableOther('');
    setVolume('');
    setBudget('');
    setBudgetNote('');
    setDeadline('');
    setTargetDate('');
    setCoordination('');
    setSenderName('');
    setOrgName('');
    setReplyContact('');
    setProjectTitle('');
    setDetail('');
    setReference('');
    setErrors({});
    setCurrentStep(0);
    notify('info', 'Isian form sudah dikosongkan.');
  }

  async function copyText(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      notify('success', `${label} berhasil disalin ke clipboard.`);
    } catch {
      notify('error', `Gagal menyalin ${label}. Kamu bisa salin manual ya.`);
    }
  }

  const builderTitle = sanitizePublicContactCopy(cfg.builder_title, 'Hubungi Aku');
  const builderSubtitle = sanitizePublicContactCopy(
    cfg.builder_subtitle,
    'Isi detail sesuai kebutuhanmu buat nyusun pesan otomatis yang siap dikirim ke WhatsApp atau disalin.'
  );
  const copyMessageLabel = sanitizePublicContactCopy(cfg.copy_brief_label, 'Salin Pesan');
  const stepBadgePrefix = sanitizePublicContactCopy(labels.step_badge_prefix, 'Langkah');

  const stepFilledCounts: [number, number, number] = [
    1 +
      (services.length > 0 ? 1 : 0) +
      (projectPurpose ? 1 : 0) +
      (deliverables.length > 0 ? 1 : 0) +
      (volume.trim() ? 1 : 0),
    (budget ? 1 : 0) +
      (budgetNote.trim() ? 1 : 0) +
      (deadline ? 1 : 0) +
      (targetDate ? 1 : 0) +
      (coordination ? 1 : 0),
    (senderName.trim() ? 1 : 0) +
      (orgName.trim() ? 1 : 0) +
      (replyContact.trim() ? 1 : 0) +
      (projectTitle.trim() ? 1 : 0) +
      (detail.trim() ? 1 : 0) +
      (reference.trim() ? 1 : 0),
  ];

  // Ensure purpose label on field #3 never accidentally says "Keperluan"
  const rawTujuanLabel = sanitizePublicContactCopy(labels.purpose_label, 'Tujuan Proyek');
  const tujuanFieldLabel =
    rawTujuanLabel.trim().toLowerCase() === 'keperluan' ? 'Tujuan Proyek' : rawTujuanLabel;

  return (
    <section id="kontak" className="mx-auto max-w-6xl px-5 sm:px-6 pt-12 sm:pt-14 lg:pt-16 pb-10 scroll-mt-24">
      <div className="rounded-[2.2rem] bg-[#101114] text-white p-6 sm:p-10 lg:p-11 shadow-[0_28px_70px_rgba(16,17,20,0.18)] overflow-x-clip relative">
        {/* Ambient Glows clipped separately so sticky children work */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[2.2rem]">
          <div className="ambient-orb-1 absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#0061ff]/25 blur-3xl" />
          <div className="ambient-orb-2 absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-[#c6f135]/15 blur-3xl" />
        </div>

        <div className="relative z-10">
          <SectionLabel
            num={kontakHeader.num || '8'}
            tag={sanitizePublicContactCopy(kontakHeader.tag, 'Hubungi Aku')}
            dark
          />
          <Reveal blur>
            <h2 className="mt-5 text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.08] max-w-3xl">
              {sanitizePublicContactCopy(kontakHeader.heading_prefix)}{' '}
              {kontakHeader.heading_highlight ? (
                <span className="text-[#c6f135]">
                  {sanitizePublicContactCopy(kontakHeader.heading_highlight)}
                </span>
              ) : null}
            </h2>
          </Reveal>
          <Reveal delay={0.08}>
            <p className="mt-4 text-sm sm:text-base text-white/70 max-w-2xl leading-relaxed">
              {sanitizePublicContactCopy(kontakHeader.description)}
            </p>
          </Reveal>

          {/* Direct Contact Cards Row */}
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Email Card */}
            <Reveal
              delay={0.08}
              variant="left"
              className="rounded-2xl border border-white/12 bg-white/6 p-5 flex flex-col justify-between gap-4 backdrop-blur-xs hover:border-[#c6f135]/40 transition-colors"
            >
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/60">
                  <Mail className="h-4 w-4 text-[#c6f135]" />
                  {cfg.email_card_label || 'Email Langsung'}
                </div>
                <div className="mt-2 text-sm sm:text-base font-extrabold break-all">{email}</div>
              </div>
              <div className="space-y-2">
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
                    href={directPrimaryEmailHref}
                    target={isMobile ? undefined : '_blank'}
                    rel={isMobile ? undefined : 'noopener noreferrer'}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-extrabold text-[#101114] hover:bg-[#c6f135] transition"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {cfg.email_send_label || 'Kirim Email'}
                  </a>
                </div>
                <a
                  href={isMobile ? directGmailHref : directMailtoHref}
                  target={isMobile ? '_blank' : undefined}
                  rel={isMobile ? 'noopener noreferrer' : undefined}
                  className="inline-flex w-fit items-center gap-1 text-[11px] font-medium text-white/55 underline decoration-white/25 underline-offset-2 hover:text-[#c6f135] hover:decoration-[#c6f135]/60 transition-colors"
                >
                  {isMobile ? 'Buka di Gmail Web' : 'Buka di aplikasi email lain'}
                </a>
              </div>
            </Reveal>

            {/* WhatsApp Card */}
            <Reveal
              delay={0.14}
              variant="pop"
              className="rounded-2xl border border-white/12 bg-white/6 p-5 flex flex-col justify-between gap-4 backdrop-blur-xs hover:border-[#0fbf5f]/50 transition-colors"
            >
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
            <Reveal
              delay={0.2}
              variant="right"
              className="rounded-2xl border border-white/12 bg-white/6 p-5 flex flex-col justify-between gap-4 backdrop-blur-xs hover:border-[#0061ff]/50 transition-colors"
            >
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/60">
                  <MapPin className="h-4 w-4 text-[#0061ff]" />
                  {cfg.location_card_label || 'Domisili & Status'}
                </div>
                <div className="mt-2 text-sm font-extrabold">{locationText}</div>
                {showAvailabilityBadge ? (
                  <div
                    className="mt-1.5 inline-flex items-center gap-2 text-xs font-semibold"
                    style={{ color: dotColor }}
                  >
                    <span
                      className="status-dot-pulse h-2 w-2 rounded-full"
                      style={{ background: dotColor }}
                    />
                    {sanitizePublicContactCopy(cfg.availability_badge)}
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

          {/* Full 3-Step Hubungi Aku Form */}
          <div className="mt-10 rounded-3xl bg-white text-[#101114] p-5 sm:p-8 shadow-2xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-[#101114]/10">
              <div>
                <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                  {builderTitle}
                </h3>
                <p className="text-xs sm:text-sm text-[#101114]/60 mt-1">
                  {builderSubtitle}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                {hasAnyInput ? (
                  <button
                    type="button"
                    onClick={handleResetForm}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full border border-[#101114]/15 bg-[#fbfbfc] px-3 py-1.5 text-xs font-bold text-[#101114]/70 hover:text-[#101114] hover:border-[#101114]/35 transition cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Kosongkan
                  </button>
                ) : null}
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full bg-[#0fbf5f]/12 px-3.5 py-1.5 text-xs font-extrabold text-[#0b6e37]">
                  <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                  Langsung ke WhatsApp
                </span>
              </div>
            </div>

            {/* 3-Step Interactive Stepper */}
            <div
              role="tablist"
              aria-label="Langkah form Hubungi Aku"
              className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-2.5"
            >
              {([0, 1, 2] as const).map((idx) => {
                const active = currentStep === idx;
                const hasError =
                  (idx === 0 && Boolean(errors.services)) ||
                  (idx === 2 &&
                    Boolean(errors.senderName || errors.projectTitle || errors.detail));
                const filled = stepFilledCounts[idx];
                return (
                  <button
                    key={idx}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCurrentStep(idx)}
                    className={`relative flex items-center gap-3 rounded-2xl border px-3.5 py-3 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-[#101114] text-white shadow-sm'
                        : hasError
                          ? 'border-[#c62828]/60 bg-[#fff5f5] text-[#c62828]'
                          : 'border-[#101114]/12 bg-[#fbfbfc] text-[#101114]/75 hover:border-[#101114]/35'
                    }`}
                  >
                    {active ? (
                      <motion.span
                        layoutId="contactStepActiveBg"
                        transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                        className="absolute inset-0 rounded-2xl bg-[#101114]"
                      />
                    ) : null}
                    <span
                      className={`relative z-10 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                        active
                          ? 'bg-[#c6f135] text-[#142006]'
                          : hasError
                            ? 'bg-[#c62828] text-white'
                            : filled > 0
                              ? 'bg-[#0fbf5f]/15 text-[#0b6e37]'
                              : 'bg-[#101114]/8 text-[#101114]/70'
                      }`}
                    >
                      {!active && !hasError && filled > 0 ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        idx + 1
                      )}
                    </span>
                    <div className="relative z-10 min-w-0 flex-1">
                      <div
                        className={`text-[10px] font-bold uppercase tracking-wider ${
                          active ? 'text-white/60' : 'text-[#101114]/45'
                        }`}
                      >
                        {stepBadgePrefix} {idx + 1}
                      </div>
                      <div className="truncate text-xs sm:text-[13px] font-extrabold">
                        {stepLabels[idx]}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left: Step Form Content */}
              <div className="lg:col-span-7 space-y-5">
                <AnimatePresence mode="wait" initial={false}>
                {/* STEP 1: Kebutuhan & Scope */}
                {currentStep === 0 ? (
                  <motion.div
                    key="contact-step-0"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    transition={{ duration: 0.22, ease: EASE_SMOOTH }}
                    className="space-y-5"
                  >
                    {/* 1. Keperluan (Default: Proyek Freelance) */}
                    <fieldset>
                      <legend className="block text-xs font-extrabold uppercase tracking-wider text-[#101114]/75 mb-2">
                        Keperluan <span className="text-[#c62828]">*</span>
                      </legend>
                      <div className="flex flex-wrap gap-2">
                        {keperluanOptions.map((opt) => {
                          const active = selectedKeperluan === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              onClick={() => handleSelectKeperluan(opt)}
                              className={`relative rounded-full border px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                                active
                                  ? 'border-[#101114] text-white shadow-xs'
                                  : 'border-[#101114]/15 bg-[#fbfbfc] text-[#101114]/80 hover:border-[#101114]/40'
                              }`}
                            >
                              {active ? (
                                <motion.span
                                  layoutId="contactKeperluanPill"
                                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                                  className="absolute inset-0 rounded-full bg-[#101114]"
                                />
                              ) : null}
                              <span className="relative z-10">{opt}</span>
                            </button>
                          );
                        })}
                      </div>
                      <AnimatePresence initial={false}>
                        {!isFreelance ? (
                          <motion.p
                            key="relaxed-mode-hint"
                            initial={{ opacity: 0, height: 0, marginTop: 0 }}
                            animate={{ opacity: 1, height: 'auto', marginTop: 8 }}
                            exit={{ opacity: 0, height: 0, marginTop: 0 }}
                            transition={{ duration: 0.22, ease: EASE_SMOOTH }}
                            className="overflow-hidden text-xs text-[#0044b3] bg-[#eef4ff] border border-[#0061ff]/15 rounded-xl px-3 py-2"
                          >
                            Mode santai aktif: layanan, judul proyek, dan budget jadi opsional. Kamu bisa langsung isi yang relevan atau lompat ke Langkah 3.
                          </motion.p>
                        ) : null}
                      </AnimatePresence>
                    </fieldset>

                    {/* 2. Layanan yang Dibutuhkan (multi-select + Lainnya) */}
                    <fieldset>
                      <legend className="flex flex-wrap items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#101114]/75 mb-2">
                        <span>
                          {sanitizePublicContactCopy(
                            labels.service_label,
                            'Layanan yang Dibutuhkan'
                          )}
                          {isFreelance ? <span className="text-[#c62828]"> *</span> : null}
                        </span>
                        <span className="normal-case font-semibold text-[#101114]/45">
                          {isFreelance
                            ? sanitizePublicContactCopy(
                                labels.service_hint,
                                '(bisa pilih lebih dari satu)'
                              )
                            : '(opsional)'}
                        </span>
                      </legend>
                      <div className="flex flex-wrap gap-2">
                        {serviceOptions.map((opt) => {
                          const active = services.includes(opt);
                          return (
                            <button
                              key={opt}
                              type="button"
                              aria-pressed={active}
                              onClick={() => {
                                setServices((prev) => toggleArrayItem(prev, opt));
                                clearError('services');
                              }}
                              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                                active
                                  ? 'border-[#0061ff] bg-[#0061ff] text-white shadow-xs'
                                  : 'border-[#101114]/15 bg-[#fbfbfc] text-[#101114]/80 hover:border-[#0061ff]/50'
                              }`}
                            >
                              {active ? <Check className="h-3.5 w-3.5" /> : null}
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      <AnimatePresence initial={false}>
                        {hasAnyOtherService ? (
                          <motion.input
                            key="other-service-input"
                            initial={{ opacity: 0, y: -6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{ duration: 0.18, ease: EASE_SMOOTH }}
                            type="text"
                            value={serviceOther}
                            onChange={(e) => {
                              setServiceOther(e.target.value);
                              clearError('services');
                            }}
                            placeholder={sanitizePublicContactCopy(
                              labels.service_other_placeholder,
                              'Sebutin layanan lainnya...'
                            )}
                            className="mt-2.5 w-full rounded-xl border border-[#101114]/15 bg-[#fbfbfc] px-3.5 py-2.5 text-sm outline-none focus:border-[#0061ff] focus:ring-2 focus:ring-[#0061ff]/15 transition"
                          />
                        ) : null}
                      </AnimatePresence>
                      {errors.services ? (
                        <p className="mt-1.5 text-xs font-bold text-[#c62828]">
                          {errors.services}
                        </p>
                      ) : null}
                    </fieldset>

                    {/* 3. Tujuan Proyek (single-select, toggleable) */}
                    <fieldset>
                      <legend className="flex flex-wrap items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#101114]/75 mb-2">
                        <span>{tujuanFieldLabel}</span>
                        <span className="normal-case font-semibold text-[#101114]/45">
                          (opsional)
                        </span>
                      </legend>
                      <div className="flex flex-wrap gap-2">
                        {purposeOptions.map((opt) => {
                          const active = projectPurpose === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              aria-pressed={active}
                              onClick={() => setProjectPurpose((prev) => (prev === opt ? '' : opt))}
                              className={`rounded-full border px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                                active
                                  ? 'border-[#101114] bg-[#c6f135] text-[#142006]'
                                  : 'border-[#101114]/15 bg-[#fbfbfc] text-[#101114]/80 hover:border-[#101114]/40'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>

                    {/* 4. Jenis Output / Deliverable (multi-select + Lainnya) */}
                    <fieldset>
                      <legend className="flex flex-wrap items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#101114]/75 mb-2">
                        <span>
                          {sanitizePublicContactCopy(
                            labels.deliverable_label,
                            'Jenis Output / Deliverable'
                          )}
                        </span>
                        <span className="normal-case font-semibold text-[#101114]/45">
                          {sanitizePublicContactCopy(labels.deliverable_hint, '(bisa pilih banyak)')}
                        </span>
                      </legend>
                      <div className="flex flex-wrap gap-2">
                        {deliverableOptions.map((opt) => {
                          const active = deliverables.includes(opt);
                          return (
                            <button
                              key={opt}
                              type="button"
                              aria-pressed={active}
                              onClick={() => setDeliverables((prev) => toggleArrayItem(prev, opt))}
                              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                                active
                                  ? 'border-[#0061ff] bg-[#eef4ff] text-[#0044b3]'
                                  : 'border-[#101114]/15 bg-[#fbfbfc] text-[#101114]/80 hover:border-[#0061ff]/40'
                              }`}
                            >
                              {active ? <Check className="h-3.5 w-3.5" /> : null}
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      <AnimatePresence initial={false}>
                        {hasAnyOtherDeliverable ? (
                          <motion.input
                            key="other-deliverable-input"
                            initial={{ opacity: 0, y: -6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{ duration: 0.18, ease: EASE_SMOOTH }}
                            type="text"
                            value={deliverableOther}
                            onChange={(e) => setDeliverableOther(e.target.value)}
                            placeholder={sanitizePublicContactCopy(
                              labels.deliverable_other_placeholder,
                              'Sebutin output lainnya...'
                            )}
                            className="mt-2.5 w-full rounded-xl border border-[#101114]/15 bg-[#fbfbfc] px-3.5 py-2.5 text-sm outline-none focus:border-[#0061ff] focus:ring-2 focus:ring-[#0061ff]/15 transition"
                          />
                        ) : null}
                      </AnimatePresence>
                    </fieldset>

                    {/* 5. Perkiraan Jumlah / Durasi */}
                    <div>
                      <label
                        htmlFor="contact-volume"
                        className="block text-xs font-extrabold uppercase tracking-wider text-[#101114]/75 mb-1.5"
                      >
                        {sanitizePublicContactCopy(labels.volume_label, 'Perkiraan Jumlah / Durasi')}{' '}
                        <span className="normal-case font-semibold text-[#101114]/45">
                          (opsional)
                        </span>
                      </label>
                      <input
                        id="contact-volume"
                        type="text"
                        value={volume}
                        onChange={(e) => setVolume(e.target.value)}
                        placeholder={sanitizePublicContactCopy(
                          labels.volume_placeholder,
                          'Contoh: 5 slide carousel IG, video 60 detik, atau 1 aset 3D'
                        )}
                        className="w-full rounded-xl border border-[#101114]/15 bg-[#fbfbfc] px-3.5 py-2.5 text-sm outline-none focus:border-[#0061ff] focus:ring-2 focus:ring-[#0061ff]/15 transition"
                      />
                    </div>
                  </motion.div>
                ) : currentStep === 1 ? (
                  <motion.div
                    key="contact-step-1"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    transition={{ duration: 0.22, ease: EASE_SMOOTH }}
                    className="space-y-5"
                  >
                    {!isFreelance ? (
                      <p className="text-xs text-[#0044b3] bg-[#eef4ff] border border-[#0061ff]/15 rounded-xl px-3.5 py-2.5">
                        Opsional buat keperluan non-proyek — isi aja yang memang relevan buat obrolan kita.
                      </p>
                    ) : null}

                    {/* 6 & 7. Range Budget + Catatan Budget */}
                    {showBudgetSection ? (
                      <div className="space-y-3">
                        <fieldset>
                          <legend className="flex flex-wrap items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#101114]/75 mb-2">
                            <span>
                              {sanitizePublicContactCopy(
                                labels.budget_label,
                                'Range Budget (Rupiah)'
                              )}
                            </span>
                            <span className="normal-case font-semibold text-[#101114]/45">
                              (opsional)
                            </span>
                          </legend>
                          <div className="flex flex-wrap gap-2">
                            {budgetOptions.map((opt) => {
                              const active = budget === opt;
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  aria-pressed={active}
                                  onClick={() => setBudget((prev) => (prev === opt ? '' : opt))}
                                  className={`rounded-full border px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                                    active
                                      ? 'border-[#101114] bg-[#c6f135] text-[#142006]'
                                      : 'border-[#101114]/15 bg-[#fbfbfc] text-[#101114]/80 hover:border-[#101114]/40'
                                  }`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                        </fieldset>

                        <input
                          id="contact-budget-note"
                          type="text"
                          value={budgetNote}
                          onChange={(e) => setBudgetNote(e.target.value)}
                          placeholder={sanitizePublicContactCopy(
                            labels.budget_note_placeholder,
                            'Catatan / angka budget spesifik (opsional)'
                          )}
                          className="w-full rounded-xl border border-[#101114]/15 bg-[#fbfbfc] px-3.5 py-2.5 text-sm outline-none focus:border-[#0061ff]"
                        />
                      </div>
                    ) : null}

                    {/* 8. Target Waktu / Deadline */}
                    <fieldset>
                      <legend className="flex flex-wrap items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#101114]/75 mb-2">
                        <span>
                          {sanitizePublicContactCopy(
                            labels.deadline_label,
                            'Target Waktu / Deadline'
                          )}
                        </span>
                        <span className="normal-case font-semibold text-[#101114]/45">
                          (opsional)
                        </span>
                      </legend>
                      <div className="flex flex-wrap gap-2">
                        {deadlineOptions.map((opt) => {
                          const active = deadline === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              aria-pressed={active}
                              onClick={() => setDeadline((prev) => (prev === opt ? '' : opt))}
                              className={`rounded-full border px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                                active
                                  ? 'border-[#0061ff] bg-[#0061ff] text-white'
                                  : 'border-[#101114]/15 bg-[#fbfbfc] text-[#101114]/80 hover:border-[#0061ff]/40'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>

                    {/* 9. Tanggal Target Selesai */}
                    <div>
                      <label
                        htmlFor="contact-target-date"
                        className="block text-xs font-extrabold uppercase tracking-wider text-[#101114]/75 mb-1.5"
                      >
                        {sanitizePublicContactCopy(
                          labels.target_date_label,
                          'Tanggal Target Selesai (opsional)'
                        )}
                      </label>
                      <input
                        id="contact-target-date"
                        type="date"
                        value={targetDate}
                        onChange={(e) => setTargetDate(e.target.value)}
                        className="w-full sm:w-auto min-w-[220px] rounded-xl border border-[#101114]/15 bg-[#fbfbfc] px-3.5 py-2.5 text-sm outline-none focus:border-[#0061ff]"
                      />
                    </div>

                    {/* 10. Preferensi Koordinasi */}
                    <fieldset>
                      <legend className="flex flex-wrap items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#101114]/75 mb-2">
                        <span>
                          {sanitizePublicContactCopy(
                            labels.coordination_label,
                            'Preferensi Koordinasi'
                          )}
                        </span>
                        <span className="normal-case font-semibold text-[#101114]/45">
                          (opsional)
                        </span>
                      </legend>
                      <div className="flex flex-wrap gap-2">
                        {coordinationOptions.map((opt) => {
                          const active = coordination === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              aria-pressed={active}
                              onClick={() => setCoordination((prev) => (prev === opt ? '' : opt))}
                              className={`rounded-full border px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                                active
                                  ? 'border-[#101114] bg-[#101114] text-white'
                                  : 'border-[#101114]/15 bg-[#fbfbfc] text-[#101114]/80 hover:border-[#101114]/40'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>
                  </motion.div>
                ) : (
                  <motion.div
                    key="contact-step-2"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    transition={{ duration: 0.22, ease: EASE_SMOOTH }}
                    className="space-y-4"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* 11. Nama kamu */}
                      <div>
                        <label
                          htmlFor="contact-name"
                          className="block text-xs font-extrabold uppercase tracking-wider text-[#101114]/75 mb-1.5"
                        >
                          {sanitizePublicContactCopy(labels.sender_name_label, 'Nama kamu')}{' '}
                          <span className="text-[#c62828]">*</span>
                        </label>
                        <input
                          id="contact-name"
                          type="text"
                          placeholder={sanitizePublicContactCopy(
                            labels.sender_name_placeholder,
                            'Contoh: Raka Pratama'
                          )}
                          value={senderName}
                          onChange={(e) => {
                            setSenderName(e.target.value);
                            clearError('senderName');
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

                      {/* 12. Asal instansi / tim (opsional) */}
                      <div>
                        <label
                          htmlFor="contact-org"
                          className="block text-xs font-extrabold uppercase tracking-wider text-[#101114]/75 mb-1.5"
                        >
                          {sanitizePublicContactCopy(
                            labels.brand_label,
                            'Asal instansi / tim (opsional)'
                          )}
                        </label>
                        <input
                          id="contact-org"
                          type="text"
                          placeholder={sanitizePublicContactCopy(
                            labels.brand_placeholder,
                            'Contoh: Studio / Perusahaan / Komunitas'
                          )}
                          value={orgName}
                          onChange={(e) => setOrgName(e.target.value)}
                          className="w-full rounded-xl border border-[#101114]/15 bg-[#fbfbfc] px-3.5 py-2.5 text-sm outline-none focus:border-[#0061ff]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* 13. Kontak Balik (WA / Email / IG) */}
                      <div>
                        <label
                          htmlFor="contact-reply"
                          className="block text-xs font-extrabold uppercase tracking-wider text-[#101114]/75 mb-1.5"
                        >
                          {sanitizePublicContactCopy(
                            labels.reply_contact_label,
                            'Kontak Balik (WA / Email / IG)'
                          )}
                        </label>
                        <input
                          id="contact-reply"
                          type="text"
                          placeholder={sanitizePublicContactCopy(
                            labels.reply_contact_placeholder,
                            'Opsional — mis. @akunig atau email'
                          )}
                          value={replyContact}
                          onChange={(e) => setReplyContact(e.target.value)}
                          className="w-full rounded-xl border border-[#101114]/15 bg-[#fbfbfc] px-3.5 py-2.5 text-sm outline-none focus:border-[#0061ff]"
                        />
                      </div>

                      {/* 14. Judul Singkat Proyek / Topik */}
                      <div>
                        <label
                          htmlFor="contact-title"
                          className="block text-xs font-extrabold uppercase tracking-wider text-[#101114]/75 mb-1.5"
                        >
                          {isFreelance
                            ? sanitizePublicContactCopy(
                                labels.project_title_label,
                                'Judul Singkat Proyek'
                              )
                            : 'Topik Singkat (opsional)'}
                          {isFreelance ? <span className="text-[#c62828]"> *</span> : null}
                        </label>
                        <input
                          id="contact-title"
                          type="text"
                          placeholder={
                            isFreelance
                              ? sanitizePublicContactCopy(
                                  labels.project_title_placeholder,
                                  'Contoh: After Movie Seminar Nasional'
                                )
                              : 'Contoh: Info magang desain / ajakan lomba'
                          }
                          value={projectTitle}
                          onChange={(e) => {
                            setProjectTitle(e.target.value);
                            clearError('projectTitle');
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

                    {/* 15. Detail Konsep / Kebutuhan */}
                    <div>
                      <label
                        htmlFor="contact-message"
                        className="block text-xs font-extrabold uppercase tracking-wider text-[#101114]/75 mb-1.5"
                      >
                        {isFreelance
                          ? 'Ceritain detail konsep / kebutuhanmu'
                          : sanitizePublicContactCopy(labels.detail_label, 'Ceritain singkat aja')}
                        {!isFreelance ? (
                          <span className="text-[#c62828]"> *</span>
                        ) : (
                          <span className="normal-case font-semibold text-[#101114]/45">
                            {' '}
                            (opsional, tapi ngebantu banget)
                          </span>
                        )}
                      </label>
                      <textarea
                        id="contact-message"
                        rows={4}
                        placeholder={
                          isFreelance
                            ? 'Ceritain nuansa visual, target audiens, durasi/ukuran, atau hal penting yang pengin ditonjolin...'
                            : sanitizePublicContactCopy(
                                labels.detail_placeholder,
                                'Misal info posisi magang, ide kolaborasi, atau topik yang pengin kita obrolin...'
                              )
                        }
                        value={detail}
                        onChange={(e) => {
                          setDetail(e.target.value);
                          clearError('detail');
                        }}
                        className={`w-full rounded-xl border bg-[#fbfbfc] px-3.5 py-2.5 text-sm outline-none focus:border-[#0061ff] ${
                          errors.detail ? 'border-[#c62828]' : 'border-[#101114]/15'
                        }`}
                      />
                      {errors.detail ? (
                        <p className="mt-1 text-xs font-bold text-[#c62828]">{errors.detail}</p>
                      ) : null}
                    </div>

                    {/* 16. Link Referensi (Opsional) */}
                    <div>
                      <label
                        htmlFor="contact-reference"
                        className="block text-xs font-extrabold uppercase tracking-wider text-[#101114]/75 mb-1.5"
                      >
                        {sanitizePublicContactCopy(
                          labels.reference_label,
                          'Link Referensi (Opsional)'
                        )}
                      </label>
                      <input
                        id="contact-reference"
                        type="url"
                        value={reference}
                        onChange={(e) => setReference(e.target.value)}
                        placeholder={sanitizePublicContactCopy(
                          labels.reference_placeholder,
                          'Google Drive, Pinterest, Instagram, YouTube, Figma, dll.'
                        )}
                        className="w-full rounded-xl border border-[#101114]/15 bg-[#fbfbfc] px-3.5 py-2.5 text-sm outline-none focus:border-[#0061ff]"
                      />
                    </div>
                  </motion.div>
                )}
                </AnimatePresence>

                {/* Step Navigation Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#101114]/10">
                  <button
                    type="button"
                    disabled={currentStep === 0}
                    onClick={() => setCurrentStep((prev) => (prev > 0 ? ((prev - 1) as 0 | 1 | 2) : 0))}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold transition ${
                      currentStep === 0
                        ? 'border-[#101114]/8 text-[#101114]/30 cursor-not-allowed'
                        : 'border-[#101114]/15 bg-white text-[#101114] hover:border-[#101114]/40 cursor-pointer'
                    }`}
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    {sanitizePublicContactCopy(labels.prev_button_label, 'Sebelumnya')}
                  </button>

                  <span className="text-[11px] font-bold text-[#101114]/45">
                    {stepBadgePrefix} {currentStep + 1} / 3
                  </span>

                  {currentStep < 2 ? (
                    <button
                      type="button"
                      onClick={() => setCurrentStep((prev) => (prev < 2 ? ((prev + 1) as 0 | 1 | 2) : 2))}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#101114] px-5 py-2 text-xs font-extrabold text-white hover:bg-[#0061ff] transition cursor-pointer"
                    >
                      {sanitizePublicContactCopy(labels.next_button_label, 'Lanjut')}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  ) : (
                    <span className="text-xs font-extrabold text-[#0b6e37]">
                      {sanitizePublicContactCopy(
                        labels.ready_hint_label,
                        'Siap dikirim di panel kanan →'
                      )}
                    </span>
                  )}
                </div>
              </div>

              {/* Right: Live WhatsApp Preview & Actions */}
              <div className="lg:col-span-5 lg:sticky lg:top-24 rounded-2xl border border-[#101114]/10 bg-[#f6f7f9] p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#101114]/70">
                    <Sparkles className="h-3.5 w-3.5 text-[#0fbf5f]" />
                    {sanitizePublicContactCopy(cfg.preview_title, 'Pratinjau Pesan WhatsApp')}
                  </span>
                  {cfg.preview_badge ? (
                    <span className="rounded-full bg-[#c6f135] px-2.5 py-0.5 text-[10px] font-extrabold text-[#142006]">
                      {cfg.preview_badge}
                    </span>
                  ) : null}
                </div>

                <div
                  data-testid="wa-live-preview"
                  className="max-h-72 overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-[#101114]/8 bg-white p-4 text-xs sm:text-[13px] leading-relaxed text-[#101114]/85"
                >
                  {formattedMessage}
                </div>

                <div className="space-y-2.5">
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleSendWhatsapp}
                    className="group flex w-full items-center justify-center gap-2 rounded-full bg-[#0fbf5f] px-5 py-3 text-sm font-extrabold text-white shadow-sm hover:brightness-105 hover:-translate-y-0.5 active:scale-[0.97] transition-all"
                  >
                    <Send className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    {sanitizePublicContactCopy(cfg.send_wa_label, 'Kirim via WhatsApp')}
                  </a>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <a
                      href={primaryEmailHref}
                      target={isMobile ? undefined : '_blank'}
                      rel={isMobile ? undefined : 'noopener noreferrer'}
                      onClick={handleSendEmail}
                      className="flex items-center justify-center gap-1.5 rounded-full bg-[#101114] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#23252c] transition"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      {sanitizePublicContactCopy(cfg.send_email_label, 'Kirim via Email')}
                    </a>
                    <button
                      type="button"
                      onClick={() => copyText(formattedMessage, 'Pesan')}
                      className="flex items-center justify-center gap-1.5 rounded-full border border-[#101114]/15 bg-white px-4 py-2.5 text-xs font-bold text-[#101114] hover:bg-[#f3f3f5] transition cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      {copyMessageLabel}
                    </button>
                  </div>

                  <div className="text-center">
                    <a
                      href={isMobile ? gmailHref : mailtoHref}
                      target={isMobile ? '_blank' : undefined}
                      rel={isMobile ? 'noopener noreferrer' : undefined}
                      onClick={handleSendEmail}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#101114]/55 underline decoration-[#101114]/20 underline-offset-2 hover:text-[#0061ff] hover:decoration-[#0061ff]/50 transition-colors"
                    >
                      {isMobile ? 'Buka di Gmail Web' : 'Buka di aplikasi email lain'}
                    </a>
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
