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
import { buildWhatsappUrl, DEFAULT_EMAIL, formatWhatsappDisplay } from '../../lib/cvSettings';
import { safeEmailHref, safeUrl } from '../../lib/supabase';
import type { PortfolioBundle } from '../../lib/types';
import { EASE_SMOOTH, Reveal, SectionLabel } from './MotionPrimitives';

const SERVICE_OPTIONS = [
  '3D Modeling & Animasi',
  'Desain Grafis & Branding',
  'UI/UX Design (Figma)',
  'Video Editing & Motion Graphics',
  'Pengembangan Web / Portofolio',
  'Ilustrasi / Komik Strip',
  'Lainnya',
];

const PURPOSE_OPTIONS = [
  'Personal',
  'Akademik / Tugas',
  'Event / Organisasi',
  'UMKM / Brand / Komersial',
];

const DELIVERABLE_OPTIONS = [
  'Render Gambar / Turntable',
  'Poster / Konten Feed & Carousel',
  'Video 16:9 (Landscape)',
  'Video 9:16 (Reels/TikTok/Shorts)',
  'Prototype Figma',
  'Website Live',
  'File Sumber (.blend/.ai/.psd/.fig)',
  'Lainnya',
];

const BUDGET_OPTIONS = [
  '< Rp 250.000',
  'Rp 250.000 – Rp 500.000',
  'Rp 500.000 – Rp 1.500.000',
  'Rp 1.500.000 – Rp 3.000.000',
  '> Rp 3.000.000',
  'Belum pasti / Diskusi dulu',
];

const DEADLINE_OPTIONS = [
  'Mendesak (< 3 hari)',
  'Cepat (1 minggu)',
  'Normal (2–3 minggu)',
  'Fleksibel (1 bulan+)',
];

const COORDINATION_OPTIONS = [
  'Chat WA saja',
  'Butuh meeting online (Zoom/GMeet)',
  'Brief siap, langsung eksekusi',
];

interface ContactBriefSectionProps {
  bundle: PortfolioBundle;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function ContactBriefSection({ bundle, notify }: ContactBriefSectionProps) {
  const email = bundle.profile.email?.trim() || DEFAULT_EMAIL;
  const whatsappRaw = formatWhatsappDisplay(bundle.profile.whatsapp);
  const waDirectUrl = buildWhatsappUrl(whatsappRaw);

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

  const formattedBriefText = useMemo(() => {
    const lines: string[] = [
      `*BRIEF PROYEK BARU — ${projectTitle.trim() || 'Tanpa Judul'}*`,
      `────────────────────`,
      `*1. KEBUTUHAN & SCOPE*`,
      `• Layanan: ${resolvedServices.length ? resolvedServices.join(', ') : '-'}`,
      `• Tujuan: ${purpose || '-'}`,
      `• Output / Deliverable: ${resolvedDeliverables.length ? resolvedDeliverables.join(', ') : '-'}`,
      ...(volumeNote.trim() ? [`• Perkiraan Jumlah/Durasi: ${volumeNote.trim()}`] : []),
      ``,
      `*2. BUDGET & TIMELINE*`,
      `• Range Budget: ${budget || '-'}${budgetNote.trim() ? ` (${budgetNote.trim()})` : ''}`,
      `• Target Waktu: ${deadline || '-'}${targetDate ? ` · Target tanggal: ${targetDate}` : ''}`,
      `• Koordinasi: ${coordination || '-'}`,
      ``,
      `*3. DETAIL & KONTAK PENGIRIM*`,
      `• Nama: ${senderName.trim() || '-'}`,
      ...(brandName.trim() ? [`• Brand / Instansi: ${brandName.trim()}`] : []),
      ...(replyContact.trim() ? [`• Kontak Balik: ${replyContact.trim()}`] : []),
      `• Judul Proyek: ${projectTitle.trim() || '-'}`,
      ...(conceptDetail.trim() ? [`• Deskripsi Konsep:\n${conceptDetail.trim()}`] : []),
      ...(referenceLink.trim() ? [`• Link Referensi: ${referenceLink.trim()}`] : []),
      `────────────────────`,
      `Dikirim melalui Portofolio ${bundle.profile.full_name}`,
    ];
    return lines.join('\n');
  }, [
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
    senderName,
    brandName,
    replyContact,
    conceptDetail,
    referenceLink,
    bundle.profile.full_name,
  ]);

  const emailSubject = `Project Brief - ${projectTitle.trim() || 'Proyek Baru'} - ${senderName.trim() || 'Calon Klien'}`;
  const mailtoBriefHref = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(
    emailSubject
  )}&body=${encodeURIComponent(formattedBriefText.replace(/\*/g, ''))}`;
  const waBriefHref = buildWhatsappUrl(whatsappRaw, formattedBriefText);

  function validateForSend(): boolean {
    const nextErrors: Record<string, string> = {};
    if (services.length === 0) {
      nextErrors.services = 'Pilih minimal 1 layanan di Langkah 1.';
    }
    if (!senderName.trim()) {
      nextErrors.senderName = 'Nama lengkap atau panggilan wajib diisi.';
    }
    if (!projectTitle.trim()) {
      nextErrors.projectTitle = 'Judul singkat proyek wajib diisi.';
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
    { num: 1 as const, label: 'Kebutuhan & Scope' },
    { num: 2 as const, label: 'Budget & Timeline' },
    { num: 3 as const, label: 'Detail & Kontak' },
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
          <SectionLabel num="8" tag="Kontak & Pembuat Brief" dark />
          <Reveal blur>
            <h2 className="mt-5 text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.08] max-w-3xl">
              Punya acara, brand, atau proyek digital yang butuh{' '}
              <span className="text-[#c6f135]">sentuhan visual?</span>
            </h2>
          </Reveal>
          <Reveal delay={0.08}>
            <p className="mt-4 text-sm sm:text-base text-white/70 max-w-2xl leading-relaxed">
              Hubungi langsung lewat Email atau WhatsApp, atau susun ringkasan proyek terstruktur melalui Pembuat Brief 3 langkah di bawah ini.
            </p>
          </Reveal>

          {/* Direct Contact Cards Row */}
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Email Card */}
            <Reveal delay={0.08} variant="left" className="rounded-2xl border border-white/12 bg-white/6 p-5 flex flex-col justify-between gap-4 backdrop-blur-xs hover:border-[#c6f135]/40 transition-colors">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/60">
                  <Mail className="h-4 w-4 text-[#c6f135]" />
                  Email Langsung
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
                  Salin
                </button>
                <a
                  href={safeEmailHref(email)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-extrabold text-[#101114] hover:bg-[#c6f135] transition"
                >
                  <Send className="h-3.5 w-3.5" />
                  Kirim Email
                </a>
              </div>
            </Reveal>

            {/* WhatsApp Card */}
            <Reveal delay={0.14} variant="pop" className="rounded-2xl border border-white/12 bg-white/6 p-5 flex flex-col justify-between gap-4 backdrop-blur-xs hover:border-[#0fbf5f]/50 transition-colors">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/60">
                  <MessageCircle className="h-4 w-4 text-[#0fbf5f]" />
                  WhatsApp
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
                  Salin
                </button>
                <a
                  href={waDirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0fbf5f] px-3.5 py-2 text-xs font-extrabold text-white hover:brightness-110 transition"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Chat Langsung
                </a>
              </div>
            </Reveal>

            {/* Location & Socials */}
            <Reveal delay={0.2} variant="right" className="rounded-2xl border border-white/12 bg-white/6 p-5 flex flex-col justify-between gap-4 backdrop-blur-xs hover:border-[#0061ff]/50 transition-colors">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/60">
                  <MapPin className="h-4 w-4 text-[#0061ff]" />
                  Domisili &amp; Status
                </div>
                <div className="mt-2 text-sm font-extrabold">{bundle.profile.location}</div>
                <div className="mt-1.5 inline-flex items-center gap-2 text-xs text-[#c6f135] font-semibold">
                  <span className="status-dot-pulse h-2 w-2 rounded-full bg-[#c6f135]" />
                  Terbuka proyek &amp; kolaborasi
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {bundle.social_links.map((s) => {
                  const href = safeUrl(s.url);
                  if (!href) return null;
                  return (
                    <a
                      key={s.id}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/8 px-3 py-1.5 text-xs font-semibold text-white/90 hover:bg-white hover:text-[#101114] transition"
                    >
                      {s.platform}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  );
                })}
              </div>
            </Reveal>
          </div>

          {/* Interactive 3-Step Project Brief Builder */}
          <div className="mt-10 rounded-3xl bg-white text-[#101114] p-5 sm:p-8 shadow-2xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#101114]/10">
              <div>
                <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                  Pembuat Brief Proyek
                </h3>
                <p className="text-xs sm:text-sm text-[#101114]/60 mt-1">
                  Lengkapi 3 langkah singkat untuk menyusun pesan brief otomatis siap kirim ke WhatsApp atau Email.
                </p>
              </div>
              <div className="text-xs font-extrabold text-[#0061ff] bg-[#0061ff]/8 px-3.5 py-1.5 rounded-full self-start">
                Langkah {step} / 3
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
                          Layanan yang Dibutuhkan <span className="text-[#c62828]">*</span>{' '}
                          <span className="font-medium normal-case text-[#101114]/45">
                            (bisa pilih lebih dari satu)
                          </span>
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {SERVICE_OPTIONS.map((opt) => {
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
                        {services.includes('Lainnya') ? (
                          <input
                            type="text"
                            placeholder="Sebutkan layanan lainnya..."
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

                      <div>
                        <label className="block text-xs font-extrabold uppercase tracking-wider text-[#101114]/75 mb-2">
                          Tujuan Proyek
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {PURPOSE_OPTIONS.map((opt) => (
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

                      <div>
                        <label className="block text-xs font-extrabold uppercase tracking-wider text-[#101114]/75 mb-2">
                          Jenis Output / Deliverable{' '}
                          <span className="font-medium normal-case text-[#101114]/45">
                            (multi-select)
                          </span>
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {DELIVERABLE_OPTIONS.map((opt) => {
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
                            placeholder="Sebutkan output lainnya..."
                            value={otherDeliverable}
                            onChange={(e) => setOtherDeliverable(e.target.value)}
                            className="mt-2.5 w-full rounded-xl border border-[#101114]/15 bg-[#fbfbfc] px-3.5 py-2.5 text-sm outline-none focus:border-[#0061ff]"
                          />
                        ) : null}
                      </div>

                      <div>
                        <label
                          htmlFor="brief-volume"
                          className="block text-xs font-extrabold uppercase tracking-wider text-[#101114]/75 mb-2"
                        >
                          Perkiraan Jumlah / Durasi
                        </label>
                        <input
                          id="brief-volume"
                          type="text"
                          placeholder='Contoh: "5 slide carousel IG", "video 60 detik", "1 aset 3D"'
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
                      <div>
                        <label className="block text-xs font-extrabold uppercase tracking-wider text-[#101114]/75 mb-2">
                          Range Budget (Rupiah)
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {BUDGET_OPTIONS.map((opt) => (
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
                        <input
                          type="text"
                          placeholder="Catatan / angka budget spesifik (opsional)"
                          value={budgetNote}
                          onChange={(e) => setBudgetNote(e.target.value)}
                          className="mt-2.5 w-full rounded-xl border border-[#101114]/15 bg-[#fbfbfc] px-3.5 py-2.5 text-sm outline-none focus:border-[#0061ff]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-extrabold uppercase tracking-wider text-[#101114]/75 mb-2">
                          Target Waktu / Deadline
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {DEADLINE_OPTIONS.map((opt) => (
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
                        <div className="mt-3">
                          <label
                            htmlFor="brief-date"
                            className="block text-[11px] font-bold text-[#101114]/60 mb-1"
                          >
                            Tanggal Target Selesai (opsional)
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

                      <div>
                        <label className="block text-xs font-extrabold uppercase tracking-wider text-[#101114]/75 mb-2">
                          Preferensi Koordinasi
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {COORDINATION_OPTIONS.map((opt) => (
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
                            Nama Lengkap / Panggilan <span className="text-[#c62828]">*</span>
                          </label>
                          <input
                            id="brief-name"
                            type="text"
                            placeholder="Nama kamu"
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
                            Nama Brand / Instansi / Organisasi
                          </label>
                          <input
                            id="brief-brand"
                            type="text"
                            placeholder="Opsional"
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
                            Kontak Balik (WA / Email / IG)
                          </label>
                          <input
                            id="brief-reply"
                            type="text"
                            placeholder="Opsional"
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
                            Judul Singkat Proyek <span className="text-[#c62828]">*</span>
                          </label>
                          <input
                            id="brief-title"
                            type="text"
                            placeholder="Contoh: After Movie Seminar Nasional"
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
                          Deskripsi Detail Konsep
                        </label>
                        <textarea
                          id="brief-detail"
                          rows={4}
                          placeholder="Ceritakan tujuan, gaya visual, warna/nuansa, poin wajib yang harus ada, dan catatan khusus..."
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
                          Link Referensi (Opsional)
                        </label>
                        <input
                          id="brief-ref"
                          type="url"
                          placeholder="Google Drive, Pinterest, Instagram, YouTube, Figma, dll."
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
                    Sebelumnya
                  </button>
                  {step < 3 ? (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => setStep((s) => (s < 3 ? ((s + 1) as 1 | 2 | 3) : 3))}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#101114] px-5 py-2.5 text-xs sm:text-sm font-bold text-white cursor-pointer hover:bg-[#23252c] transition"
                    >
                      Lanjut
                      <ArrowRight className="h-4 w-4" />
                    </motion.button>
                  ) : (
                    <span className="text-xs font-bold text-[#0fbf5f]">
                      Siap dikirim di panel kanan →
                    </span>
                  )}
                </div>
              </div>

              {/* Live Preview Ringkasan Brief */}
              <div className="lg:col-span-5 rounded-2xl border border-[#101114]/10 bg-[#f6f7f9] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#101114]/70">
                    Live Preview Ringkasan Brief
                  </span>
                  <span className="rounded-full bg-[#c6f135] px-2.5 py-0.5 text-[10px] font-extrabold text-[#142006]">
                    Otomatis
                  </span>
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
                    Kirim Brief ke WhatsApp
                  </a>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <a
                      href={mailtoBriefHref}
                      onClick={handleSendEmail}
                      className="flex items-center justify-center gap-1.5 rounded-full bg-[#101114] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#23252c] transition"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      Kirim via Email
                    </a>
                    <button
                      type="button"
                      onClick={() => copyText(formattedBriefText.replace(/\*/g, ''), 'Ringkasan Brief')}
                      className="flex items-center justify-center gap-1.5 rounded-full border border-[#101114]/15 bg-white px-4 py-2.5 text-xs font-bold text-[#101114] hover:bg-[#f3f3f5] transition cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Salin Brief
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
