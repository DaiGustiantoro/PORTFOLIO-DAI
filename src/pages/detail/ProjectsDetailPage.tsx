import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Search, X } from 'lucide-react';
import { DetailPageShell } from '../../components/portfolio/DetailPageShell';
import { TiltSpotlightCard } from '../../components/portfolio/MotionPrimitives';
import { ProjectCategoryBadge } from '../../components/portfolio/ProjectCategoryBadge';
import { ProjectDetailModal } from '../../components/portfolio/ProjectDetailModal';
import { ProjectVisualCard } from '../../components/portfolio/ProjectVisualCard';
import { collectProjectCategories, isSameCategory } from '../../lib/projectCategories';
import type { PortfolioBundle, ProjectRow } from '../../lib/types';

interface ProjectsDetailPageProps {
  bundle: PortfolioBundle;
  loading?: boolean;
}

export function ProjectsDetailPage({ bundle, loading = false }: ProjectsDetailPageProps) {
  const [activeCategory, setActiveCategory] = useState('__ALL__');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProject, setSelectedProject] = useState<ProjectRow | null>(null);

  const sortedProjects = useMemo(
    () => [...bundle.projects].sort((a, b) => a.sort_order - b.sort_order),
    [bundle.projects]
  );

  const categories = useMemo(
    () => ['__ALL__', ...collectProjectCategories(sortedProjects)],
    [sortedProjects]
  );

  const effectiveCategory = categories.includes(activeCategory) ? activeCategory : '__ALL__';

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedProjects.filter((p) => {
      if (effectiveCategory !== '__ALL__' && !isSameCategory(p.category, effectiveCategory)) {
        return false;
      }
      if (!q) return true;
      const haystack = `${p.title} ${p.summary} ${p.category} ${p.role} ${p.client} ${p.tools} ${p.year}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [sortedProjects, effectiveCategory, searchQuery]);

  return (
    <DetailPageShell
      bundle={bundle}
      activeRoute="/proyek"
      sectionNum="01"
      sectionTag="Katalog Proyek"
      titlePrefix="Semua proyek &"
      titleHighlight="karya yang pernah aku garap."
      description="Kumpulan lengkap karya lintas disiplin — dari video, color grading, 3D modeling, desain grafis, sampai web interaktif. Klik kartu mana saja buat lihat detail proses & tools-nya."
      countBadge={`${sortedProjects.length} Proyek`}
      loading={loading}
    >
      {/* Search + Category Filter */}
      <div className="rounded-3xl border border-[#101114]/10 bg-white p-4 sm:p-5 shadow-xs space-y-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#101114]/40" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari karya, tools, atau klien..."
            className="w-full rounded-2xl border border-[#101114]/12 bg-[#fbfbfc] pl-11 pr-10 py-2.5 text-sm font-medium text-[#101114] placeholder:text-[#101114]/40 focus:border-[#0061ff] focus:bg-white focus:outline-none transition"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Hapus pencarian"
              className="absolute right-3 top-1/2 -translate-y-1/2 grid h-6 w-6 place-items-center rounded-full bg-[#101114]/8 text-[#101114]/65 hover:bg-[#101114]/15 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => {
            const isAll = cat === '__ALL__';
            const label = isAll ? 'Semua' : cat;
            const count = isAll
              ? sortedProjects.length
              : sortedProjects.filter((p) => isSameCategory(p.category, cat)).length;
            const active = effectiveCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`relative inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? 'border-[#101114] text-white'
                    : 'border-[#101114]/12 bg-[#fbfbfc] text-[#101114]/75 hover:border-[#101114]/35'
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="projectsDetailCatPill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#101114]"
                  />
                ) : null}
                <span className="relative z-10">{label}</span>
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
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-80 animate-pulse rounded-3xl border border-[#101114]/8 bg-white p-4"
            >
              <div className="h-44 rounded-2xl bg-[#101114]/8" />
              <div className="mt-4 h-4 w-24 rounded-full bg-[#101114]/8" />
              <div className="mt-3 h-5 w-3/4 rounded-full bg-[#101114]/10" />
              <div className="mt-2 h-3 w-full rounded-full bg-[#101114]/8" />
            </div>
          ))}
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-dashed border-[#101114]/15 bg-white p-12 text-center space-y-2">
          <p className="text-sm font-bold text-[#101114]/75">
            Belum ada proyek yang cocok dengan filter atau kata kunci kamu.
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveCategory('__ALL__');
              setSearchQuery('');
            }}
            className="text-xs font-extrabold text-[#0061ff] hover:underline cursor-pointer"
          >
            Reset filter & tampilkan semua
          </button>
        </div>
      ) : (
        <motion.div layout className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <AnimatePresence mode="popLayout">
          {filteredProjects.map((project, idx) => (
            <motion.div
              key={project.id}
              layout
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.28, delay: Math.min(idx, 5) * 0.03 }}
              className="h-full"
            >
            <TiltSpotlightCard
              immediate
              maxTilt={5}
              spotlightColor="rgba(0, 97, 255, 0.12)"
              onClick={() => setSelectedProject(project)}
              className="group w-full h-full cursor-pointer rounded-3xl border border-[#101114]/10 bg-white p-4 shadow-xs hover:border-[#0061ff]/40 transition-colors"
            >
              <div className="flex h-full flex-col">
                <ProjectVisualCard project={project} />
                <div className="mt-3.5 flex items-center justify-between gap-2 text-[11px] font-bold">
                  <ProjectCategoryBadge category={project.category} />
                  <span className="text-[#101114]/45 shrink-0">{project.year}</span>
                </div>
                <h2 className="mt-2 text-base font-extrabold tracking-tight group-hover:text-[#0061ff] transition-colors">
                  {project.title}
                </h2>
                <p className="mt-1.5 text-xs text-[#101114]/60 leading-relaxed line-clamp-2 flex-1">
                  {project.summary}
                </p>
                <div className="mt-3.5 flex items-center justify-between border-t border-[#101114]/8 pt-3 text-xs font-bold text-[#101114]/75">
                  <span className="truncate">{project.role}</span>
                  <span className="inline-flex items-center gap-1 text-[#0061ff] shrink-0">
                    Detail
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </div>
            </TiltSpotlightCard>
            </motion.div>
          ))}
          </AnimatePresence>
        </motion.div>
      )}

      <ProjectDetailModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />
    </DetailPageShell>
  );
}
