import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  computeCarouselRange,
  getNextScrollLeft,
  type CarouselRangeState,
} from '../../lib/carouselHelpers';

/**
 * Class lebar slide responsif:
 * - Mobile: ~84% (1 kartu penuh + intipan kartu berikutnya)
 * - Tablet (sm): 2 kartu sejajar dengan gap-4 (1rem)
 * - Desktop (lg): 3 kartu sejajar dengan gap-5 (1.25rem * 2 = 2.5rem)
 */
export const CAROUSEL_SLIDE_CLASS =
  'shrink-0 snap-start flex w-[84%] sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2.5rem)/3)]';

interface HorizontalCarouselProps {
  children: React.ReactNode;
  itemCount: number;
  label: string;
  /** Jika berubah (misal filter kategori), carousel kembali mulus ke awal */
  resetKey?: string | number;
  className?: string;
  /** Opsional: teks petunjuk geser untuk layar mobile */
  swipeHint?: string;
}

export function HorizontalCarousel({
  children,
  itemCount,
  label,
  resetKey,
  className = '',
  swipeHint = 'Geser untuk lihat lainnya',
}: HorizontalCarouselProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [range, setRange] = useState<CarouselRangeState>(() => ({
    start: itemCount > 0 ? 1 : 0,
    end: itemCount > 0 ? Math.min(3, itemCount) : 0,
    canPrev: false,
    canNext: itemCount > 1,
    activeIndex: 0,
    label:
      itemCount === 0
        ? '0 dari 0'
        : itemCount === 1
          ? '1 dari 1'
          : `1–${Math.min(3, itemCount)} dari ${itemCount}`,
  }));

  const measure = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const trackRect = el.getBoundingClientRect();
    const slideNodes = Array.from(el.children) as HTMLElement[];
    const slides = slideNodes.map((node) => {
      const r = node.getBoundingClientRect();
      return {
        left: r.left - trackRect.left + el.scrollLeft,
        width: r.width,
      };
    });
    const next = computeCarouselRange({
      scrollLeft: el.scrollLeft,
      clientWidth: el.clientWidth,
      scrollWidth: el.scrollWidth,
      slides,
      totalItems: itemCount,
    });
    setRange((prev) => {
      if (
        prev.start === next.start &&
        prev.end === next.end &&
        prev.canPrev === next.canPrev &&
        prev.canNext === next.canNext &&
        prev.activeIndex === next.activeIndex &&
        prev.label === next.label
      ) {
        return prev;
      }
      return next;
    });
  }, [itemCount]);

  // Reset ke awal saat filter/resetKey berubah
  useEffect(() => {
    const el = trackRef.current;
    if (el) {
      el.scrollTo({ left: 0, behavior: 'auto' });
    }
    const raf = window.requestAnimationFrame(measure);
    return () => window.cancelAnimationFrame(raf);
  }, [resetKey, measure]);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    measure();

    const onScroll = () => {
      measure();
    };
    el.addEventListener('scroll', onScroll, { passive: true });

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => measure());
      ro.observe(el);
    }
    window.addEventListener('resize', measure, { passive: true });

    return () => {
      el.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measure);
      if (ro) ro.disconnect();
    };
  }, [measure]);

  const scrollByDirection = (direction: 'prev' | 'next') => {
    const el = trackRef.current;
    if (!el) return;
    const firstSlide = el.children[0] as HTMLElement | undefined;
    const style = window.getComputedStyle(el);
    const gap = parseFloat(style.columnGap || style.gap || '16') || 16;
    const cardStep = firstSlide ? firstSlide.getBoundingClientRect().width + gap : el.clientWidth * 0.85;
    // Geser 1 kartu penuh agar terasa presisi dan konsisten di desktop, tablet, maupun HP
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const target = getNextScrollLeft({
      current: el.scrollLeft,
      step: cardStep,
      maxScroll,
      direction,
    });
    el.scrollTo({ left: target, behavior: 'smooth' });
  };

  const scrollToSlide = (idx: number) => {
    const el = trackRef.current;
    if (!el) return;
    const slide = el.children[idx] as HTMLElement | undefined;
    if (!slide) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const trackRect = el.getBoundingClientRect();
    const slideRect = slide.getBoundingClientRect();
    const rawTarget = slideRect.left - trackRect.left + el.scrollLeft;
    el.scrollTo({
      left: Math.max(0, Math.min(maxScroll, rawTarget)),
      behavior: 'smooth',
    });
  };

  const showControls = itemCount > 1 && (range.canPrev || range.canNext);

  return (
    <div className={className} role="region" aria-roledescription="carousel" aria-label={label}>
      {/* Horizontal Snap Track */}
      <div
        ref={trackRef}
        className="flex gap-4 sm:gap-4 lg:gap-5 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar pb-2 pt-1 -mx-1 px-1"
      >
        {children}
      </div>

      {/* Controls & Indicator Row */}
      {itemCount > 0 ? (
        <div className="mt-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex items-center rounded-full border border-[#101114]/10 bg-white px-3 py-1 text-[11px] font-extrabold text-[#101114]/75 tabular-nums whitespace-nowrap shadow-xs">
              {range.label}
            </span>

            {itemCount > 1 && itemCount <= 12 && showControls ? (
              <div className="hidden sm:flex items-center gap-1.5" aria-hidden="true">
                {Array.from({ length: itemCount }).map((_, idx) => {
                  const isVisible = idx >= range.start - 1 && idx <= range.end - 1;
                  return (
                    <motion.button
                      key={idx}
                      type="button"
                      tabIndex={-1}
                      whileTap={{ scale: 0.85 }}
                      onClick={() => scrollToSlide(idx)}
                      animate={{
                        width: isVisible ? 20 : 6,
                        backgroundColor: isVisible ? '#0061ff' : 'rgba(16,17,20,0.18)',
                      }}
                      transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                      className="h-1.5 rounded-full cursor-pointer hover:opacity-85"
                    />
                  );
                })}
              </div>
            ) : null}

            {range.canNext ? (
              <span className="sm:hidden text-[11px] font-semibold text-[#101114]/50 truncate">
                {swipeHint} →
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <motion.button
              type="button"
              whileHover={range.canPrev ? { scale: 1.08 } : undefined}
              whileTap={range.canPrev ? { scale: 0.9 } : undefined}
              transition={{ type: 'spring', stiffness: 420, damping: 22 }}
              onClick={() => scrollByDirection('prev')}
              disabled={!range.canPrev}
              aria-label="Geser sebelumnya"
              title="Geser sebelumnya"
              className="grid h-9 w-9 place-items-center rounded-full border border-[#101114]/12 bg-white text-[#101114] shadow-xs transition-colors hover:border-[#0061ff]/40 hover:text-[#0061ff] disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:border-[#101114]/12 disabled:hover:text-[#101114] cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </motion.button>
            <motion.button
              type="button"
              whileHover={range.canNext ? { scale: 1.08 } : undefined}
              whileTap={range.canNext ? { scale: 0.9 } : undefined}
              transition={{ type: 'spring', stiffness: 420, damping: 22 }}
              onClick={() => scrollByDirection('next')}
              disabled={!range.canNext}
              aria-label="Geser berikutnya"
              title="Geser berikutnya"
              className="grid h-9 w-9 place-items-center rounded-full border border-[#101114]/12 bg-white text-[#101114] shadow-xs transition-colors hover:border-[#0061ff]/40 hover:text-[#0061ff] disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:border-[#101114]/12 disabled:hover:text-[#101114] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </motion.button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
