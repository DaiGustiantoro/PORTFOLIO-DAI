import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Layers, Wrench } from 'lucide-react';
import { DetailPageShell } from '../../components/portfolio/DetailPageShell';
import {
  EASE_SMOOTH,
  TiltSpotlightCard,
  VIEWPORT_ONCE,
} from '../../components/portfolio/MotionPrimitives';
import { DEFAULT_SKILL_CARDS } from '../../lib/siteContent';
import { useSiteContent } from '../../lib/SiteContentContext';
import { countUniqueTools, parseSkillItems } from '../../lib/statsHelpers';
import type { PortfolioBundle } from '../../lib/types';

interface ToolsDetailPageProps {
  bundle: PortfolioBundle;
  loading?: boolean;
}

export function ToolsDetailPage({ bundle, loading = false }: ToolsDetailPageProps) {
  const { content: siteContent } = useSiteContent();
  const workflowCfg = siteContent.workflow;

  const sortedGroups = useMemo(
    () => [...bundle.skills_grouped].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)),
    [bundle.skills_grouped]
  );

  const uniqueToolsCount = useMemo(
    () => countUniqueTools(sortedGroups),
    [sortedGroups]
  );

  const skillCards =
    workflowCfg.skill_cards && workflowCfg.skill_cards.length > 0
      ? workflowCfg.skill_cards
      : DEFAULT_SKILL_CARDS;

  return (
    <DetailPageShell
      bundle={bundle}
      activeRoute="/tools"
      sectionNum="04"
      sectionTag="Tools & Keahlian"
      titlePrefix="Perangkat kerja &"
      titleHighlight="keahlian yang benar-benar aku pakai."
      description="Daftar lengkap tools yang tersimpan per kategori di database, plus bidang keahlian beserta badge level dan bukti karya nyatanya — tanpa angka persentase."
      countBadge={`${uniqueToolsCount} Tools Unik`}
      loading={loading}
    >
      {/* Tools by Category from skills_grouped */}
      <section className="space-y-4">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#0061ff] text-white">
            <Wrench className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-xl font-extrabold tracking-tight">Daftar Tools per Kategori</h2>
            <p className="text-xs text-[#101114]/55">
              Dikelompokkan otomatis dari daftar keahlian & perangkat kerja yang terpakai.
            </p>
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
        ) : sortedGroups.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#101114]/15 bg-white p-10 text-center text-sm font-semibold text-[#101114]/55">
            Belum ada kategori tools yang ditampilkan.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
            {sortedGroups.map((grp, gIdx) => {
              const items = parseSkillItems(grp.items);
              const isOddLast =
                sortedGroups.length > 1 &&
                sortedGroups.length % 2 === 1 &&
                gIdx === sortedGroups.length - 1;
              return (
                <motion.div
                  key={grp.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={VIEWPORT_ONCE}
                  transition={{ duration: 0.4, delay: Math.min(gIdx, 4) * 0.06, ease: EASE_SMOOTH }}
                  className={`flex h-full flex-col rounded-3xl border border-[#101114]/10 bg-white p-5 sm:p-6 shadow-xs space-y-3 hover:-translate-y-0.5 hover:border-[#0061ff]/35 hover:shadow-md transition-all ${
                    isOddLast ? 'md:col-span-2' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-extrabold text-[#101114]">{grp.label}</h3>
                    <span className="rounded-full bg-[#f3f3f5] px-2.5 py-0.5 text-[11px] font-extrabold text-[#101114]/65 tabular-nums">
                      {items.length} item
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {items.map((item, idx) => (
                      <motion.span
                        key={`${grp.id}-${idx}`}
                        whileHover={{ y: -2, scale: 1.04 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                        className="rounded-full border border-[#101114]/10 bg-[#fbfbfc] px-3 py-1.5 text-xs font-bold text-[#101114]/80 hover:border-[#0061ff]/40 hover:text-[#0061ff] transition-colors cursor-default"
                      >
                        {item}
                      </motion.span>
                    ))}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>

      {/* Skill Cards (Level + Tools + Bukti Karya, NO percentage bars) */}
      <section className="mt-10 space-y-4">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#101114] text-[#c6f135]">
            <Layers className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-xl font-extrabold tracking-tight">
              {workflowCfg.skill_cards_title || 'Keahlian, Tools & Bukti Karya'}
            </h2>
            <p className="text-xs text-[#101114]/55">
              Fokus ke level peran, perangkat utama, dan bukti proyek nyata.
            </p>
          </div>
        </div>

        <div
          className={`grid grid-cols-1 gap-4 items-stretch ${
            skillCards.length === 1
              ? ''
              : skillCards.length === 2 || skillCards.length === 4
                ? 'md:grid-cols-2'
                : 'md:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {skillCards.map((card, cIdx) => {
            const accent = /^#[0-9a-fA-F]{6}$/.test((card.color || '').trim())
              ? card.color.trim()
              : '#0061ff';
            const toolChips = parseSkillItems(card.tools);
            const isFokus = card.tools_label === 'Fokus';
            return (
              <motion.div
                key={card.id || `${card.title}-${cIdx}`}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={VIEWPORT_ONCE}
                transition={{ duration: 0.42, delay: Math.min(cIdx, 5) * 0.05, ease: EASE_SMOOTH }}
                className="h-full"
              >
              <TiltSpotlightCard
                immediate
                maxTilt={4}
                spotlightColor={`${accent}20`}
                className="group w-full h-full rounded-3xl border border-[#101114]/10 bg-white p-5 sm:p-6 shadow-xs flex flex-col hover:border-[#0061ff]/35 transition-colors"
              >
                <div className="flex h-full flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ background: accent }}
                      />
                      <span
                        className="badge-shimmer rounded-full px-2.5 py-0.5 text-[11px] font-extrabold tracking-tight"
                        style={{
                          background: `${accent}18`,
                          color: accent,
                        }}
                      >
                        {card.badge}
                      </span>
                    </div>

                    <h3 className="text-base font-extrabold leading-snug text-[#101114]">
                      {card.title}
                    </h3>

                    <div className="space-y-1.5">
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#101114]/45">
                        {isFokus ? 'Fokus' : 'Tools'}
                      </div>
                      {isFokus ? (
                        <p className="text-xs font-semibold text-[#101114]/80 leading-relaxed">
                          {card.tools}
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {toolChips.map((tool, tIdx) => (
                            <motion.span
                              key={`${tool}-${tIdx}`}
                              whileHover={{ y: -2, scale: 1.04 }}
                              transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                              className="rounded-full border border-[#101114]/10 bg-[#fbfbfc] px-2.5 py-0.5 text-[11px] font-bold text-[#101114]/80 hover:border-[#0061ff]/35 hover:text-[#0061ff] transition-colors cursor-default"
                            >
                              {tool}
                            </motion.span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="border-t border-[#101114]/8 pt-3 space-y-1">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#101114]/45">
                      Bukti Karya
                    </div>
                    <p className="text-xs text-[#101114]/70 leading-relaxed">
                      {card.evidence}
                    </p>
                  </div>
                </div>
              </TiltSpotlightCard>
              </motion.div>
            );
          })}
        </div>
      </section>
    </DetailPageShell>
  );
}
