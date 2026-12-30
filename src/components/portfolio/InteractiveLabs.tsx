import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView } from 'framer-motion';
import { Pause, Play, SlidersHorizontal } from 'lucide-react';
import { TIMELINE_TRACKS, type TimelineClip } from '../../lib/portfolioContent';
import { useSiteContent } from '../../lib/SiteContentContext';
import { safeUrl } from '../../lib/supabase';
import { EASE_SMOOTH, Reveal, SectionLabel } from './MotionPrimitives';

export function ColorGradingLab() {
  const { content } = useSiteContent();
  const cfg = content.color_grading;

  const visiblePresets = useMemo(
    () => (cfg.presets || []).filter((p) => p.enabled !== false),
    [cfg.presets]
  );

  const [presetIdx, setPresetIdx] = useState(0);
  const [split, setSplit] = useState(52);
  const [isDragging, setIsDragging] = useState(false);
  const [brokenUrls, setBrokenUrls] = useState<Record<string, boolean>>({});
  const stageRef = useRef<HTMLDivElement | null>(null);
  const hasInteractedRef = useRef(false);
  const hasNudgedRef = useRef(false);
  const stageInView = useInView(stageRef, { once: true, amount: 0.35 });

  // Intipan otomatis satu kali saat masuk viewport agar slider langsung terlihat interaktif
  useEffect(() => {
    if (!stageInView || hasNudgedRef.current || hasInteractedRef.current) return;
    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    hasNudgedRef.current = true;
    let rafId = 0;
    const delayTimer = window.setTimeout(() => {
      if (hasInteractedRef.current) return;
      const start = performance.now();
      const duration = 1150;
      const step = (now: number) => {
        if (hasInteractedRef.current) return;
        const t = Math.min(1, (now - start) / duration);
        // Smooth wave: 52 -> 34 -> 52
        const offset = Math.sin(t * Math.PI) * -18;
        setSplit(52 + offset);
        if (t < 1) {
          rafId = requestAnimationFrame(step);
        } else {
          setSplit(52);
        }
      };
      rafId = requestAnimationFrame(step);
    }, 320);

    return () => {
      window.clearTimeout(delayTimer);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [stageInView]);

  if (cfg.enabled === false) {
    return null;
  }

  const safePresetIdx = visiblePresets.length > 0 ? Math.min(presetIdx, visiblePresets.length - 1) : 0;
  const preset = visiblePresets[safePresetIdx] || null;

  const beforeSrc = preset ? safeUrl(preset.beforeImage) : '';
  const afterSrc = preset ? safeUrl(preset.afterImage) : '';
  const showBeforePhoto = Boolean(beforeSrc && !brokenUrls[beforeSrc]);
  const showAfterPhoto = Boolean(afterSrc && !brokenUrls[afterSrc]);
  const beforeBadgeText = preset
    ? (preset.beforeBadge?.trim() || cfg.raw_badge_label || 'RAW / LOG')
    : (cfg.raw_badge_label || 'RAW / LOG');
  const scopeColor = preset ? (preset.scopeColor?.trim() || preset.color || '#0061ff') : '#0061ff';
  const showScope = Boolean(preset && preset.showScope !== false && Array.isArray(preset.scope) && preset.scope.length > 0);
  const sectionNum = cfg.section_num?.trim() || '1B';
  const sectionTag = cfg.section_tag?.trim() || 'Lab Color Grading';

  return (
    <section id="lab" className="mx-auto max-w-6xl px-5 sm:px-6 pt-12 sm:pt-14 lg:pt-16 scroll-mt-24">
      <SectionLabel num={sectionNum} tag={sectionTag} />
      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
        <Reveal className="lg:col-span-7" blur>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.08]">
            {cfg.heading_prefix}{' '}
            {cfg.heading_highlight ? (
              <span className="text-[#0061ff]">{cfg.heading_highlight}</span>
            ) : null}
          </h2>
        </Reveal>
        <Reveal className="lg:col-span-5" delay={0.08}>
          <p className="text-sm sm:text-base text-[#101114]/65 leading-relaxed">
            {cfg.description}
          </p>
        </Reveal>
      </div>

      {preset ? (
        <>
          {/* Preset Chips with layoutId */}
          <Reveal className="mt-7 flex flex-wrap gap-2" delay={0.1}>
            {visiblePresets.map((item, idx) => {
              const active = idx === safePresetIdx;
              return (
                <button
                  key={item.id || `preset-${idx}`}
                  type="button"
                  onClick={() => setPresetIdx(idx)}
                  className={`relative inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs sm:text-sm font-bold transition cursor-pointer ${
                    active
                      ? 'border-[#101114] text-white'
                      : 'border-[#101114]/12 bg-white text-[#101114]/75 hover:border-[#101114]/30'
                  }`}
                >
                  {active ? (
                    <motion.span
                      layoutId="gradingPresetPill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#101114]"
                    />
                  ) : null}
                  <span className="relative z-10 flex items-center gap-2">
                    <i className="h-2.5 w-2.5 rounded-full" style={{ background: item.color }} />
                    {item.label}
                  </span>
                </button>
              );
            })}
          </Reveal>

          <Reveal className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-5" delay={0.14} variant="flip">
            {/* Interactive Before/After Stage */}
            <div
              ref={stageRef}
              className="lg:col-span-8 relative aspect-[16/10] w-full overflow-hidden rounded-3xl border border-[#101114]/10 bg-[#151820] select-none shadow-sm"
            >
              {/* Graded / After Full Layer */}
              <div
                className="absolute inset-0 transition-all duration-300"
                style={showAfterPhoto ? undefined : { filter: preset.filter }}
              >
                {showAfterPhoto ? (
                  <img
                    src={afterSrc}
                    alt={`${preset.label} — sesudah`}
                    className="h-full w-full object-cover select-none pointer-events-none"
                    draggable={false}
                    onError={() =>
                      setBrokenUrls((prev) => (prev[afterSrc] ? prev : { ...prev, [afterSrc]: true }))
                    }
                  />
                ) : (
                  <ScenicLandscape />
                )}
              </div>

              {/* Un-graded / Before Layer Clipped to Left Side */}
              <div
                className="absolute inset-0"
                style={{
                  clipPath: `inset(0 ${100 - split}% 0 0)`,
                  ...(showBeforePhoto
                    ? {}
                    : { filter: 'saturate(0.32) contrast(0.76) brightness(1.06)' }),
                }}
              >
                {showBeforePhoto ? (
                  <img
                    src={beforeSrc}
                    alt={`${preset.label} — sebelum`}
                    className="h-full w-full object-cover select-none pointer-events-none"
                    draggable={false}
                    onError={() =>
                      setBrokenUrls((prev) => (prev[beforeSrc] ? prev : { ...prev, [beforeSrc]: true }))
                    }
                  />
                ) : (
                  <ScenicLandscape />
                )}
              </div>

              {/* Divider Line + Handle with Idle Pulse & Drag Scale */}
              <div
                className="pointer-events-none absolute inset-y-0 w-0.5 bg-white/95 shadow-[0_0_12px_rgba(0,0,0,0.45)]"
                style={{ left: `${split}%` }}
              >
                <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 grid h-10 w-10 place-items-center">
                  {!isDragging ? (
                    <span
                      aria-hidden="true"
                      className="handle-pulse-ring absolute inset-0 rounded-full border-2 border-white/80"
                    />
                  ) : null}
                  <motion.span
                    animate={{ scale: isDragging ? 1.18 : 1 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                    className="relative grid h-10 w-10 place-items-center rounded-full bg-white text-[#101114] shadow-lg"
                  >
                    <SlidersHorizontal className="h-4 w-4" />
                  </motion.span>
                </span>
              </div>

              {/* Corner Labels */}
              <AnimatePresence mode="wait">
                {beforeBadgeText ? (
                  <motion.span
                    key={`before-${beforeBadgeText}`}
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2, ease: EASE_SMOOTH }}
                    className="pointer-events-none absolute left-3 top-3 rounded-full bg-black/60 px-3 py-1 text-[10px] font-extrabold tracking-widest text-white backdrop-blur-xs"
                  >
                    {beforeBadgeText}
                  </motion.span>
                ) : null}
              </AnimatePresence>
              <AnimatePresence mode="wait">
                {preset.badge ? (
                  <motion.span
                    key={`after-${preset.id}-${preset.badge}`}
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2, ease: EASE_SMOOTH }}
                    className="pointer-events-none absolute right-3 top-3 rounded-full bg-white/90 px-3 py-1 text-[10px] font-extrabold tracking-widest text-[#101114] backdrop-blur-xs"
                  >
                    {preset.badge}
                  </motion.span>
                ) : null}
              </AnimatePresence>

              {/* Accessible Range Slider */}
              <input
                type="range"
                min={6}
                max={94}
                value={split}
                onPointerDown={() => {
                  hasInteractedRef.current = true;
                  setIsDragging(true);
                }}
                onPointerUp={() => setIsDragging(false)}
                onPointerCancel={() => setIsDragging(false)}
                onBlur={() => setIsDragging(false)}
                onChange={(e) => {
                  hasInteractedRef.current = true;
                  setSplit(Number(e.target.value));
                }}
                aria-label={
                  cfg.slider_aria_label || 'Geser perbandingan sebelum dan sesudah color grading'
                }
                className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0 touch-pan-y"
              />
            </div>

            {/* Info + Waveform Scope Panel */}
            <div className="lg:col-span-4 rounded-3xl border border-[#101114]/10 bg-white p-6 flex flex-col justify-between gap-5 shadow-xs">
              <div>
                <h3 className="text-lg font-extrabold tracking-tight">{preset.title}</h3>
                <p className="mt-2 text-xs sm:text-sm text-[#101114]/65 leading-relaxed">
                  {preset.desc}
                </p>
              </div>

              {/* Animated Scope Histogram */}
              {showScope ? (
                <div
                  aria-hidden="true"
                  className="flex h-20 items-end gap-1 rounded-2xl bg-[#101114] p-3"
                >
                  {preset.scope.map((h, i) => {
                    const clamped = Math.max(0, Math.min(100, Number.isFinite(h) ? h : 0));
                    return (
                      <motion.span
                        key={`${preset.id}-${i}`}
                        initial={{ height: '18%' }}
                        animate={{ height: `${clamped}%` }}
                        transition={{ duration: 0.45, delay: i * 0.012, ease: EASE_SMOOTH }}
                        className="flex-1 rounded-t-sm"
                        style={{
                          background: `linear-gradient(to top, ${scopeColor}, #c6f135)`,
                          opacity: 0.88,
                        }}
                      />
                    );
                  })}
                </div>
              ) : null}

              {Array.isArray(preset.metrics) && preset.metrics.length > 0 ? (
                <div className="grid grid-cols-2 gap-2.5">
                  {preset.metrics.map((m, mIdx) => (
                    <div
                      key={`${preset.id}-metric-${mIdx}`}
                      className="rounded-xl border border-[#101114]/8 bg-[#fbfbfc] px-3 py-2"
                    >
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-[#101114]/45">
                        {m.k}
                      </span>
                      <b className="text-xs font-extrabold text-[#101114]">{m.v}</b>
                    </div>
                  ))}
                </div>
              ) : null}

              {preset.tool ? (
                <p className="text-[11px] font-semibold text-[#101114]/55">{preset.tool}</p>
              ) : null}
            </div>
          </Reveal>
        </>
      ) : null}
    </section>
  );
}

function ScenicLandscape() {
  return (
    <svg viewBox="0 0 800 500" className="h-full w-full object-cover" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e3c72" />
          <stop offset="52%" stopColor="#e8944f" />
          <stop offset="100%" stopColor="#ffd78c" />
        </linearGradient>
        <linearGradient id="hillA" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2e6b43" />
          <stop offset="100%" stopColor="#132e1e" />
        </linearGradient>
        <linearGradient id="hillB" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1f4c34" />
          <stop offset="100%" stopColor="#0d1e15" />
        </linearGradient>
        <radialGradient id="sunGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff7cc" />
          <stop offset="45%" stopColor="#ffae4a" stopOpacity="0.78" />
          <stop offset="100%" stopColor="#ff6a00" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="800" height="500" fill="url(#skyG)" />
      <circle cx="560" cy="195" r="145" fill="url(#sunGlow)" />
      <circle cx="560" cy="195" r="38" fill="#fff5cc" />
      <path d="M0 315 Q190 215 410 295 T800 265 L800 500 L0 500 Z" fill="url(#hillA)" />
      <path d="M0 365 Q240 285 490 355 T800 325 L800 500 L0 500 Z" fill="url(#hillB)" />
      <path d="M0 425 Q300 375 610 425 T800 410 L800 500 L0 500 Z" fill="#0b1710" />
      <g fill="#f5e6c8" opacity="0.88">
        <rect x="200" y="315" width="76" height="44" rx="3" />
        <polygon points="190,317 238,284 286,317" fill="#7c3615" />
        <rect x="230" y="332" width="16" height="27" fill="#3a190a" />
      </g>
    </svg>
  );
}

export function TimelineStudio() {
  const [playing, setPlaying] = useState(false);
  const [playhead, setPlayhead] = useState(22);
  const [selected, setSelected] = useState<{ track: string; clip: TimelineClip }>(() => ({
    track: TIMELINE_TRACKS[2].track,
    clip: TIMELINE_TRACKS[2].clips[0],
  }));

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setPlayhead((p) => (p >= 98 ? 0 : p + 0.5));
    }, 60);
    return () => window.clearInterval(id);
  }, [playing]);

  const totalSec = Math.round((playhead / 100) * 300);
  const mm = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const ss = String(totalSec % 60).padStart(2, '0');

  return (
    <Reveal
      className="mt-16 rounded-3xl border border-[#101114]/10 bg-[#101114] p-5 sm:p-7 text-white shadow-xl"
      variant="pop"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
        <div className="flex flex-wrap items-center gap-3">
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-2 rounded-full bg-[#c6f135] px-4 py-2 text-xs font-extrabold text-[#142006] cursor-pointer"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {playing ? 'Jeda Timeline' : 'Putar Timeline'}
          </motion.button>
          <span className="font-mono text-xs text-white/70">
            PLAYHEAD <b className="text-white">00:{mm}:{ss}</b> / 00:05:00
          </span>
        </div>
        <span className="text-xs font-medium text-white/55">
          Klik klip warna untuk bedah teknik di balik layar
        </span>
      </div>

      {/* Tracks */}
      <div className="relative mt-5 overflow-x-auto pb-2">
        <div className="min-w-[620px] relative space-y-2.5">
          {/* Playhead line */}
          <div
            className="pointer-events-none absolute inset-y-0 z-20 w-0.5 bg-[#c6f135] shadow-[0_0_12px_rgba(198,241,53,0.75)]"
            style={{ left: `calc(112px + (100% - 112px) * ${playhead / 100})` }}
          />
          {TIMELINE_TRACKS.map((row) => (
            <div key={row.track} className="flex items-center gap-3">
              <div className="w-[100px] shrink-0 text-[11px] font-bold text-white/60 truncate">
                {row.track}
              </div>
              <div className="relative h-9 flex-1 rounded-xl bg-white/5 border border-white/8 overflow-hidden">
                {row.clips.map((clip) => {
                  const isActive = selected.clip.id === clip.id;
                  return (
                    <motion.button
                      key={clip.id}
                      type="button"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setSelected({ track: row.track, clip })}
                      className={`absolute top-1 bottom-1 rounded-lg px-2.5 text-left text-[11px] font-bold text-white truncate cursor-pointer transition ${
                        isActive ? 'ring-2 ring-[#c6f135] ring-offset-1 ring-offset-[#101114]' : 'opacity-90 hover:opacity-100'
                      }`}
                      style={{
                        left: `${clip.start}%`,
                        width: `${clip.width}%`,
                        background: clip.bg,
                      }}
                    >
                      {clip.label}
                    </motion.button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Selected Clip Inspector */}
      <motion.div
        key={selected.clip.id}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="mt-5 rounded-2xl border border-white/10 bg-white/5 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div>
          <span className="text-[10px] font-extrabold tracking-widest uppercase text-[#c6f135]">
            {selected.track}
          </span>
          <h4 className="text-sm sm:text-base font-extrabold mt-0.5">{selected.clip.label}</h4>
          <p className="text-xs text-white/70 mt-1 max-w-2xl leading-relaxed">
            {selected.clip.desc}
          </p>
        </div>
        <div className="shrink-0 space-y-1 text-xs text-white/70 sm:text-right">
          <div>
            Software: <b className="text-white">{selected.clip.tool}</b>
          </div>
          <div>
            Durasi Blok: <b className="text-white font-mono">{selected.clip.dur}</b>
          </div>
        </div>
      </motion.div>
    </Reveal>
  );
}
