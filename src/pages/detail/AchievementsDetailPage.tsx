import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Award, ExternalLink, Trophy } from 'lucide-react';
import { DetailPageShell } from '../../components/portfolio/DetailPageShell';
import { TiltSpotlightCard } from '../../components/portfolio/MotionPrimitives';
import {
  extractYearSortKey,
  getPublishedAchievementsSorted,
  inferAchievementBadge,
} from '../../lib/statsHelpers';
import { safeUrl } from '../../lib/supabase';
import type { PortfolioBundle } from '../../lib/types';

interface AchievementsDetailPageProps {
  bundle: PortfolioBundle;
  loading?: boolean;
}

export function AchievementsDetailPage({
  bundle,
  loading = false,
}: AchievementsDetailPageProps) {
  const [activeCategory, setActiveCategory] = useState('__ALL__');
  const [activeYear, setActiveYear] = useState('__ALL__');

  // Hanya item berstatus Published yang pernah ditampilkan (Draft tetap disembunyikan).
  const published = useMemo(
    () => getPublishedAchievementsSorted(bundle.achievements),
    [bundle.achievements]
  );

  const categories = useMemo(() => {
    const unique = new Set<string>();
    for (const item of published) {
      unique.add(inferAchievementBadge(item.title));
    }
    return ['__ALL__', ...Array.from(unique)];
  }, [published]);

  const years = useMemo(() => {
    const unique = new Set<string>();
    for (const item of published) {
      const y = extractYearSortKey(item.year);
      if (y > 0) unique.add(String(y));
    }
    const sorted = Array.from(unique).sort((a, b) => Number(b) - Number(a));
    return sorted.length > 1 ? ['__ALL__', ...sorted] : [];
  }, [published]);

  const filtered = useMemo(() => {
    return published.filter((item) => {
      if (activeCategory !== '__ALL__' && inferAchievementBadge(item.title) !== activeCategory) {
        return false;
      }
      if (activeYear !== '__ALL__') {
        const y = extractYearSortKey(item.year);
        if (String(y) !== activeYear) return false;
      }
      return true;
    });
  }, [published, activeCategory, activeYear]);

  return (
    <DetailPageShell
      bundle={bundle}
      activeRoute="/sertifikasi"
      sectionNum="02"
      sectionTag="Sertifikasi & Pencapaian"
      titlePrefix="Validasi kompetensi &"
      titleHighlight="prestasi yang pernah diraih."
      description="Daftar lengkap sertifikasi resmi, kredensial digital, dan penghargaan kompetisi yang sudah dipublikasikan. Urutan terbaru tampil paling atas biar kamu gampang mengeceknya."
      countBadge={`${published.length} Pencapaian`}
      loading={loading}
    >
      {/* Filters */}
      {!loading && (categories.length > 2 || years.length > 0) ? (
        <div className="rounded-3xl border border-[#101114]/10 bg-white p-4 sm:p-5 shadow-xs space-y-3">
          {categories.length > 2 ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#101114]/45 mr-1">
                Kategori
              </span>
              {categories.map((cat) => {
                const isAll = cat === '__ALL__';
                const active = activeCategory === cat;
                const count = isAll
                  ? published.length
                  : published.filter((i) => inferAchievementBadge(i.title) === cat).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`relative inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition-colors cursor-pointer ${
                      active
                        ? 'border-[#101114] text-white'
                        : 'border-[#101114]/12 bg-[#fbfbfc] text-[#101114]/75 hover:border-[#101114]/35'
                    }`}
                  >
                    {active ? (
                      <motion.span
                        layoutId="achDetailCatPill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-[#101114]"
                      />
                    ) : null}
                    <span className="relative z-10">{isAll ? 'Semua' : cat}</span>
                    <span
                      className={`relative z-10 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums ${
                        active ? 'bg-white/20 text-white' : 'bg-[#e9eaee] text-[#101114]/65'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : null}

          {years.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#101114]/45 mr-1">
                Tahun
              </span>
              {years.map((yr) => {
                const isAll = yr === '__ALL__';
                const active = activeYear === yr;
                return (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => setActiveYear(yr)}
                    className={`relative rounded-full border px-3 py-1 text-xs font-bold transition-colors cursor-pointer tabular-nums ${
                      active
                        ? 'border-[#0061ff] text-white'
                        : 'border-[#101114]/12 bg-[#fbfbfc] text-[#101114]/75 hover:border-[#0061ff]/40'
                    }`}
                  >
                    {active ? (
                      <motion.span
                        layoutId="achDetailYearPill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-[#0061ff]"
                      />
                    ) : null}
                    <span className="relative z-10">{isAll ? 'Semua Tahun' : yr}</span>
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Cards */}
      {loading ? (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-44 animate-pulse rounded-3xl border border-[#101114]/8 bg-white p-6"
            >
              <div className="flex justify-between">
                <div className="h-11 w-11 rounded-2xl bg-[#101114]/10" />
                <div className="h-5 w-24 rounded-full bg-[#101114]/8" />
              </div>
              <div className="mt-4 h-5 w-2/3 rounded-full bg-[#101114]/10" />
              <div className="mt-2 h-3 w-full rounded-full bg-[#101114]/8" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-dashed border-[#101114]/15 bg-white p-12 text-center space-y-2">
          <p className="text-sm font-bold text-[#101114]/75">
            Belum ada pencapaian yang cocok dengan filter ini.
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveCategory('__ALL__');
              setActiveYear('__ALL__');
            }}
            className="text-xs font-extrabold text-[#0061ff] hover:underline cursor-pointer"
          >
            Tampilkan semua pencapaian
          </button>
        </div>
      ) : (
        <motion.div layout className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
          <AnimatePresence mode="popLayout">
          {filtered.map((ac, idx) => {
            const badge = inferAchievementBadge(ac.title);
            const color =
              badge === 'Sertifikasi Nasional'
                ? '#0061ff'
                : badge === 'Penghargaan Kompetisi'
                  ? '#ff6a00'
                  : '#0bb5a0';
            const srcUrl = safeUrl(ac.source_url);
            const isOddLast = filtered.length > 1 && filtered.length % 2 === 1 && idx === filtered.length - 1;
            return (
              <motion.div
                key={ac.id}
                layout
                initial={{ opacity: 0, scale: 0.96, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.28, delay: Math.min(idx, 5) * 0.04 }}
                className={isOddLast ? 'md:col-span-2 h-full' : 'h-full'}
              >
                <TiltSpotlightCard
                  immediate
                  maxTilt={4}
                  spotlightColor="rgba(0,97,255,0.1)"
                  className="w-full h-full rounded-3xl border border-[#101114]/10 bg-white p-6 shadow-xs"
                >
                <div className="flex h-full flex-col gap-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-white"
                      style={{ background: color }}
                    >
                      {badge === 'Penghargaan Kompetisi' ? (
                        <Trophy className="h-5 w-5" />
                      ) : (
                        <Award className="h-5 w-5" />
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="rounded-full bg-[#f3f3f5] px-2.5 py-0.5 text-[10px] font-extrabold text-[#101114]/75">
                        {badge}
                      </span>
                      <span className="text-xs font-bold text-[#101114]/45">{ac.year}</span>
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col min-w-0">
                    <h2 className="text-base sm:text-lg font-extrabold leading-snug">{ac.title}</h2>
                    <div className="text-xs font-semibold text-[#101114]/60 mt-1">{ac.issuer}</div>
                    <p className="mt-2.5 text-xs sm:text-sm text-[#101114]/70 leading-relaxed flex-1">
                      {ac.description}
                    </p>
                    {srcUrl ? (
                      <a
                        href={srcUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-4 pt-3 border-t border-[#101114]/8 inline-flex items-center gap-1.5 text-xs font-bold text-[#0061ff] hover:underline"
                      >
                        Lihat bukti / sumber
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : null}
                  </div>
                </div>
                </TiltSpotlightCard>
              </motion.div>
            );
          })}
          </AnimatePresence>
        </motion.div>
      )}
    </DetailPageShell>
  );
}
