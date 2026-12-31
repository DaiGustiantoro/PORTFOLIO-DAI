import { Box, Code2, Film, Layers, Palette, PenTool, Sparkles, Tv } from 'lucide-react';
import { getProjectCategoryStyle } from '../../lib/projectCategories';
import { safeUrl } from '../../lib/supabase';
import type { ProjectRow } from '../../lib/types';
import { ProjectCategoryIcon } from './ProjectCategoryBadge';

export function ProjectVisualCard({ project }: { project: ProjectRow }) {
  const imgUrl = safeUrl(project.image_url);
  if (imgUrl) {
    return (
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-[#101114]">
        <img
          src={imgUrl}
          alt={project.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />
      </div>
    );
  }

  return (
    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl">
      <div className="h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.04]">
        <ProjectArtworkFallback project={project} />
      </div>
    </div>
  );
}

function ProjectArtworkFallback({ project }: { project: ProjectRow }) {
  switch (project.id) {
    case 'rawalo-anyami':
      return (
        <div className="relative h-full w-full overflow-hidden bg-gradient-to-br from-[#2a190c] via-[#8a4714] to-[#e8a14d] p-4 flex flex-col justify-between text-white">
          <div className="flex items-center justify-between text-[10px] font-bold tracking-widest uppercase opacity-90">
            <span>LOG → WARM</span>
            <span className="rounded-full bg-white/20 px-2 py-0.5 backdrop-blur-xs">16:9</span>
          </div>
          <div className="grid grid-cols-5 gap-1.5 opacity-80">
            {['#d9934c', '#b96926', '#8d4816', '#5e2c0b', '#381906'].map((c) => (
              <span key={c} className="h-6 rounded-md border border-white/20" style={{ background: c }} />
            ))}
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold tracking-wide">WARM CRAFT GRADE</span>
            <Film className="h-4 w-4 opacity-90" />
          </div>
        </div>
      );
    case 'menggala-ranch':
      return (
        <div className="relative h-full w-full overflow-hidden bg-gradient-to-b from-[#4da3d4] via-[#7cc39d] to-[#1d5e37] p-4 flex flex-col justify-between text-white">
          <div className="flex items-center justify-between text-[10px] font-bold tracking-widest uppercase">
            <span>OUTDOOR</span>
            <span className="rounded-full bg-black/20 px-2 py-0.5">HSL GREEN</span>
          </div>
          <div className="relative h-14 overflow-hidden rounded-xl bg-gradient-to-t from-[#134226] via-[#2b7a4b] to-transparent border border-white/15">
            <div className="absolute -bottom-5 -left-4 h-16 w-40 rounded-full bg-[#0f341d]/90" />
            <div className="absolute -bottom-6 right-0 h-16 w-44 rounded-full bg-[#1a5632]/90" />
            <div className="absolute right-4 top-2 h-5 w-5 rounded-full bg-[#fff7c2] shadow-[0_0_24px_rgba(255,247,194,0.85)]" />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold tracking-wide">FRESH NATURE LOOK</span>
            <Sparkles className="h-4 w-4" />
          </div>
        </div>
      );
    case 'dokumenter-3d':
      return (
        <div className="relative h-full w-full overflow-hidden bg-gradient-to-br from-[#161529] via-[#342a7a] to-[#6c5cff] p-4 flex flex-col justify-between text-white">
          <div className="flex items-center justify-between text-[10px] font-bold tracking-widest uppercase">
            <span>BLENDER · 48 SHOTS</span>
            <span className="rounded-full bg-white/15 px-2 py-0.5">05:00</span>
          </div>
          <div className="flex items-center justify-center gap-3">
            <div className="h-14 w-14 rotate-12 rounded-xl border border-white/40 bg-white/10 backdrop-blur-xs grid place-items-center transition-transform duration-500 group-hover:rotate-0 group-hover:scale-110">
              <Box className="h-7 w-7 text-[#c6f135]" />
            </div>
            <div className="space-y-1">
              <div className="h-2 w-20 rounded-full bg-white/60" />
              <div className="h-2 w-14 rounded-full bg-white/30" />
              <div className="h-2 w-16 rounded-full bg-[#c6f135]/70" />
            </div>
          </div>
          <div className="text-[11px] font-bold text-white/85">Benteng Pendem &amp; Tugu Titik 0</div>
        </div>
      );
    case 'boardgame-banyumas':
      return (
        <div className="relative h-full w-full overflow-hidden bg-gradient-to-br from-[#231942] via-[#5e548e] to-[#ff6a00] p-4 flex flex-col justify-between text-white">
          <div className="flex items-center justify-between text-[10px] font-bold tracking-widest uppercase">
            <span>LOW-POLY · STL</span>
            <span className="rounded-full bg-white/20 px-2 py-0.5">3D PRINT</span>
          </div>
          <div className="flex items-end justify-center gap-4 pb-1">
            <span className="h-10 w-8 rounded-t-full bg-[#c6f135] shadow-md transition-transform duration-300 group-hover:-translate-y-1" />
            <span className="h-14 w-10 rounded-t-2xl bg-white shadow-lg transition-transform duration-300 group-hover:-translate-y-2" />
            <span className="h-8 w-8 rounded-full bg-[#ffd166] shadow-md transition-transform duration-300 group-hover:-translate-y-1" />
          </div>
          <div className="text-[11px] font-bold text-white/90">Ebeg · Lengger · Koin Historis</div>
        </div>
      );
    case 'intermedia-feed':
      return (
        <div className="relative h-full w-full overflow-hidden bg-gradient-to-br from-[#003ea8] via-[#0061ff] to-[#4aa3ff] p-4 flex flex-col justify-between text-white">
          <div className="flex items-center justify-between text-[10px] font-bold tracking-widest uppercase">
            <span>GRID SYSTEM</span>
            <span className="rounded-full bg-white/20 px-2 py-0.5">2025/2026</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {['bg-white/90', 'bg-[#c6f135]', 'bg-white/40', 'bg-[#101114]/80', 'bg-white/80', 'bg-[#ff6a00]'].map((bg, i) => (
              <div key={i} className={`h-7 rounded-md ${bg} transition-transform duration-300 group-hover:scale-[1.03]`} />
            ))}
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold">UKM INTERMEDIA</span>
            <Layers className="h-4 w-4" />
          </div>
        </div>
      );
    case 'poster-oprec':
      return (
        <div className="relative h-full w-full overflow-hidden bg-gradient-to-br from-[#101114] via-[#1c2230] to-[#0061ff] p-4 flex flex-col justify-between text-white">
          <div className="flex items-center justify-between text-[10px] font-bold tracking-widest uppercase">
            <span>CAMPAIGN</span>
            <span className="rounded-full bg-[#c6f135] text-[#142006] px-2 py-0.5">OPREC</span>
          </div>
          <div className="space-y-1">
            <div className="text-lg font-black leading-none tracking-tight">JOIN US.</div>
            <div className="text-[11px] font-semibold text-white/70">Poster · Carousel · Copywriting</div>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-widest text-[#c6f135]">2026/2027</span>
            <PenTool className="h-4 w-4" />
          </div>
        </div>
      );
    case 'iitc-branding':
      return (
        <div className="relative h-full w-full overflow-hidden bg-gradient-to-br from-[#0f172a] via-[#4c1d95] to-[#0bb5a0] p-4 flex flex-col justify-between text-white">
          <div className="flex items-center justify-between text-[10px] font-bold tracking-widest uppercase">
            <span>EVENT BRANDING</span>
            <span className="rounded-full bg-white/20 px-2 py-0.5">IITC 2025</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#c6f135] text-[#101114] font-black text-base transition-transform duration-300 group-hover:rotate-6">
              K.
            </span>
            <div>
              <div className="text-sm font-extrabold">Maskot &ldquo;Kala&rdquo;</div>
              <div className="text-[11px] text-white/75">Teaser &amp; Media Promosi</div>
            </div>
          </div>
          <div className="flex justify-end">
            <Palette className="h-4 w-4 opacity-85" />
          </div>
        </div>
      );
    case 'cyclops-endgame':
      return (
        <div className="relative h-full w-full overflow-hidden bg-gradient-to-br from-[#090d16] via-[#102a43] to-[#0fbf5f] p-4 flex flex-col justify-between text-white">
          <div className="flex items-center justify-between text-[10px] font-bold tracking-widest uppercase">
            <span>HTML5 3D GAME</span>
            <span className="rounded-full bg-[#ff3b30]/80 px-2 py-0.5">WAVE ∞</span>
          </div>
          <div className="relative flex items-center">
            <span className="h-8 w-8 rounded-full bg-[#c6f135] shadow-md z-10" />
            <span className="h-2.5 flex-1 bg-gradient-to-r from-[#ff3b30] via-[#ff9500] to-transparent rounded-full -ml-1 animate-pulse" />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold">OVERLOAD MODE</span>
            <Code2 className="h-4 w-4" />
          </div>
        </div>
      );
    case 'tiki-talks':
      return (
        <div className="relative h-full w-full overflow-hidden bg-gradient-to-br from-[#064e3b] via-[#0fbf5f] to-[#c6f135] p-4 flex flex-col justify-between text-[#0d1f14]">
          <div className="flex items-center justify-between text-[10px] font-extrabold tracking-widest uppercase">
            <span>SCRIPT &amp; RISET</span>
            <span className="rounded-full bg-[#101114] text-white px-2 py-0.5">ON AIR</span>
          </div>
          <div className="space-y-1">
            <div className="text-base font-black leading-tight">TIKI TALKS</div>
            <div className="text-[11px] font-bold opacity-80">Rekap · Statistik · Poin Debat</div>
          </div>
          <div className="flex justify-end">
            <Tv className="h-4 w-4" />
          </div>
        </div>
      );
    default: {
      const catStyle = getProjectCategoryStyle(project.category);
      return (
        <div
          className={`relative h-full w-full overflow-hidden bg-gradient-to-br ${catStyle.artworkGradient} p-4 flex flex-col justify-between text-white`}
        >
          <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-widest opacity-90">
            <span className="inline-flex items-center gap-1.5 truncate">
              <ProjectCategoryIcon iconKey={catStyle.iconKey} className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{project.category || 'Lainnya'}</span>
            </span>
          </div>
          <div className="text-base font-extrabold line-clamp-2">{project.title}</div>
          <span className="text-[11px] opacity-75">{project.year}</span>
        </div>
      );
    }
  }
}
