import { useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Award, BookOpen, Briefcase, MapPin, Wrench } from 'lucide-react';
import { DetailPageShell } from '../../components/portfolio/DetailPageShell';
import {
  AnimatedCounter,
  EASE_SMOOTH,
  Reveal,
  ScrollLine,
  VIEWPORT_ONCE,
} from '../../components/portfolio/MotionPrimitives';
import { navigateTo } from '../../lib/router';
import type { PortfolioBundle } from '../../lib/types';

interface ExperienceDetailPageProps {
  bundle: PortfolioBundle;
  loading?: boolean;
}

export function ExperienceDetailPage({ bundle, loading = false }: ExperienceDetailPageProps) {
  const sortedExperiences = useMemo(
    () => [...bundle.experiences].sort((a, b) => a.sort_order - b.sort_order),
    [bundle.experiences]
  );

  const sortedEducation = useMemo(
    () => [...bundle.education].sort((a, b) => a.sort_order - b.sort_order),
    [bundle.education]
  );

  const expCount = sortedExperiences.length;
  const eduCount = sortedEducation.length;
  const expGridRef = useRef<HTMLDivElement | null>(null);

  return (
    <DetailPageShell
      bundle={bundle}
      activeRoute="/pengalaman"
      sectionNum="03"
      sectionTag="Pengalaman & Pendidikan"
      titlePrefix="Peran, organisasi &"
      titleHighlight="riwayat pendidikan aku."
      description="Ringkasan perjalanan aku memimpin tim kreatif, berkolaborasi di berbagai proyek, dan menempuh studi S1 Teknologi Informasi — dirapikan biar enak dibaca rekruter magang maupun klien."
      countBadge={`${expCount} Pengalaman · ${eduCount} Pendidikan`}
      loading={loading}
    >
      {/* Quick Summary Strip */}
      <Reveal variant="up" className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-[#101114]/10 bg-white p-4 shadow-xs hover:-translate-y-0.5 hover:border-[#0061ff]/35 transition-all">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#101114]/45">
            Total Pengalaman
          </span>
          <div className="mt-1 text-2xl sm:text-3xl font-black text-[#101114] tabular-nums">
            {loading ? (
              <span className="inline-block h-7 w-10 animate-pulse rounded-lg bg-[#101114]/10" />
            ) : (
              <AnimatedCounter target={expCount} ready={!loading} />
            )}
          </div>
        </div>
        <div className="rounded-2xl border border-[#101114]/10 bg-white p-4 shadow-xs hover:-translate-y-0.5 hover:border-[#0061ff]/35 transition-all">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#101114]/45">
            Pendidikan
          </span>
          <div className="mt-1 text-2xl sm:text-3xl font-black text-[#0061ff] tabular-nums">
            {loading ? (
              <span className="inline-block h-7 w-10 animate-pulse rounded-lg bg-[#101114]/10" />
            ) : (
              <AnimatedCounter target={eduCount} ready={!loading} />
            )}
          </div>
        </div>
        <div className="col-span-2 sm:col-span-1 rounded-2xl border border-[#101114]/10 bg-[#101114] text-white p-4 shadow-xs hover:-translate-y-0.5 transition-all">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-white/55">
            Domisili
          </span>
          <div className="mt-1 text-sm font-extrabold flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-[#c6f135] shrink-0" />
            <span className="truncate">{bundle.profile.location}</span>
          </div>
        </div>
      </Reveal>

      {/* Experiences Grid (Full-width balanced 2-column grid, zero dead side column) */}
      <section className="mt-8 space-y-4">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#0061ff] text-white">
            <Briefcase className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-xl font-extrabold tracking-tight">Pengalaman &amp; Kolaborasi</h2>
            <p className="text-xs text-[#101114]/55">Organisasi, kepemimpinan tim, dan proyek kolaborasi nyata.</p>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-36 animate-pulse rounded-3xl border border-[#101114]/8 bg-white p-6"
              />
            ))}
          </div>
        ) : expCount === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#101114]/15 bg-white p-8 text-center text-sm font-semibold text-[#101114]/55">
            Belum ada riwayat pengalaman yang ditampilkan.
          </div>
        ) : (
          <div ref={expGridRef} className="relative pl-4 sm:pl-5">
            <span
              aria-hidden="true"
              className="absolute left-1 top-2 bottom-2 w-[2px] rounded-full bg-[#101114]/8"
            />
            <ScrollLine
              targetRef={expGridRef}
              axis="y"
              className="absolute left-1 top-2 bottom-2 w-[2px] rounded-full bg-gradient-to-b from-[#0061ff] via-[#6c5cff] to-[#c6f135]"
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
              {sortedExperiences.map((ex, idx) => {
                const isOddLast = expCount % 2 === 1 && idx === expCount - 1;
                return (
                  <motion.article
                    key={ex.id}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={VIEWPORT_ONCE}
                    transition={{ duration: 0.42, delay: Math.min(idx, 5) * 0.05, ease: EASE_SMOOTH }}
                    className={`flex h-full flex-col rounded-3xl border border-[#101114]/10 bg-white p-5 sm:p-6 shadow-xs hover:-translate-y-0.5 hover:border-[#0061ff]/40 hover:shadow-md transition-all ${
                      isOddLast ? 'md:col-span-2' : ''
                    }`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-base sm:text-lg font-extrabold text-[#101114] leading-snug">
                          {ex.role}
                        </h3>
                        <p className="text-xs sm:text-sm font-semibold text-[#101114]/65 mt-0.5">
                          {ex.organization}
                          {ex.location ? ` · ${ex.location}` : ''}
                        </p>
                      </div>
                      <span className="self-start rounded-full bg-[#f3f3f5] px-3 py-1 text-[11px] font-extrabold text-[#101114]/75 shrink-0 whitespace-nowrap">
                        {ex.period}
                      </span>
                    </div>
                    {ex.bullets.length > 0 ? (
                      <ul className="mt-3.5 space-y-1.5 text-xs sm:text-sm text-[#101114]/72 leading-relaxed list-disc pl-5 flex-1">
                        {ex.bullets.map((b, bIdx) => (
                          <li key={bIdx}>{b}</li>
                        ))}
                      </ul>
                    ) : null}
                  </motion.article>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Education Section (Full-width row beneath experiences) */}
      <section className="mt-8 space-y-4">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#101114] text-[#c6f135]">
            <BookOpen className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-xl font-extrabold tracking-tight">Riwayat Pendidikan</h2>
            <p className="text-xs text-[#101114]/55">Latar belakang akademik yang mendukung kerja kreatif dan teknis.</p>
          </div>
        </div>

        {loading ? (
          <div className="h-28 animate-pulse rounded-3xl border border-[#101114]/8 bg-white p-6" />
        ) : eduCount === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#101114]/15 bg-white p-8 text-center text-sm font-semibold text-[#101114]/55">
            Belum ada riwayat pendidikan yang ditampilkan.
          </div>
        ) : (
          <div
            className={`grid grid-cols-1 gap-4 items-stretch ${
              eduCount > 1 ? 'md:grid-cols-2' : ''
            }`}
          >
            {sortedEducation.map((ed, idx) => {
              const isOddLast = eduCount > 1 && eduCount % 2 === 1 && idx === eduCount - 1;
              return (
                <article
                  key={ed.id}
                  className={`flex h-full flex-col rounded-3xl border border-[#0061ff]/20 bg-[#0061ff]/5 p-5 sm:p-6 ${
                    isOddLast ? 'md:col-span-2' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base sm:text-lg font-extrabold text-[#101114]">
                        {ed.institution}
                      </h3>
                      <p className="text-xs sm:text-sm font-semibold text-[#101114]/72 mt-0.5">
                        {ed.degree}
                        {ed.location ? ` · ${ed.location}` : ''}
                      </p>
                    </div>
                    <span className="rounded-full bg-white px-3 py-1 text-[11px] font-extrabold text-[#0061ff] shrink-0">
                      {ed.period}
                    </span>
                  </div>
                  {ed.details.length > 0 ? (
                    <ul className="mt-3.5 space-y-1.5 text-xs sm:text-sm text-[#101114]/72 leading-relaxed list-disc pl-5 flex-1">
                      {ed.details.map((d, dIdx) => (
                        <li key={dIdx}>{d}</li>
                      ))}
                    </ul>
                  ) : null}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Balanced Cross-links Row */}
      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <a
          href="/sertifikasi"
          onClick={(e) => {
            e.preventDefault();
            navigateTo('/sertifikasi');
          }}
          className="group flex items-center justify-between gap-3 rounded-2xl border border-[#101114]/10 bg-white p-4 shadow-xs hover:-translate-y-0.5 hover:border-[#0061ff]/40 hover:shadow-sm transition-all"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#0061ff]/10 text-[#0061ff]">
              <Award className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="text-sm font-extrabold text-[#101114] group-hover:text-[#0061ff] transition-colors truncate">
                Sertifikasi &amp; Prestasi
              </div>
              <div className="text-xs text-[#101114]/55 truncate">
                Validasi BNSP, Cisco &amp; penghargaan
              </div>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-[#0061ff] shrink-0 transition-transform group-hover:translate-x-1" />
        </a>

        <a
          href="/tools"
          onClick={(e) => {
            e.preventDefault();
            navigateTo('/tools');
          }}
          className="group flex items-center justify-between gap-3 rounded-2xl border border-[#101114]/10 bg-white p-4 shadow-xs hover:-translate-y-0.5 hover:border-[#0061ff]/40 hover:shadow-sm transition-all"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#101114] text-[#c6f135]">
              <Wrench className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="text-sm font-extrabold text-[#101114] group-hover:text-[#0061ff] transition-colors truncate">
                Tools &amp; Keahlian
              </div>
              <div className="text-xs text-[#101114]/55 truncate">
                Perangkat kerja &amp; bukti karya
              </div>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-[#0061ff] shrink-0 transition-transform group-hover:translate-x-1" />
        </a>
      </div>
    </DetailPageShell>
  );
}
