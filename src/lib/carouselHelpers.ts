export interface CarouselSlideRect {
  left: number;
  width: number;
}

export interface CarouselRangeInput {
  scrollLeft: number;
  clientWidth: number;
  scrollWidth: number;
  slides: CarouselSlideRect[];
  totalItems: number;
  tolerancePx?: number;
}

export interface CarouselRangeState {
  start: number;
  end: number;
  canPrev: boolean;
  canNext: boolean;
  activeIndex: number;
  label: string;
}

/**
 * Hitung indeks kartu yang sedang terlihat di kontainer carousel horizontal,
 * status tombol prev/next, serta label ringkas seperti "1–3 dari 9".
 */
export function computeCarouselRange({
  scrollLeft,
  clientWidth,
  scrollWidth,
  slides,
  totalItems,
  tolerancePx = 4,
}: CarouselRangeInput): CarouselRangeState {
  if (totalItems <= 0) {
    return {
      start: 0,
      end: 0,
      canPrev: false,
      canNext: false,
      activeIndex: 0,
      label: '0 dari 0',
    };
  }

  const safeScrollLeft = Math.max(0, scrollLeft);
  const maxScroll = Math.max(0, scrollWidth - clientWidth);
  const canPrev = safeScrollLeft > tolerancePx;
  const canNext = safeScrollLeft < maxScroll - tolerancePx;

  if (slides.length === 0 || clientWidth <= 0) {
    const label = totalItems === 1 ? '1 dari 1' : `1–${Math.min(1, totalItems)} dari ${totalItems}`;
    return {
      start: 1,
      end: Math.min(1, totalItems),
      canPrev,
      canNext,
      activeIndex: 0,
      label,
    };
  }

  const viewStart = safeScrollLeft;
  const viewEnd = safeScrollLeft + clientWidth;

  let firstVisible = -1;
  let lastVisible = -1;

  for (let i = 0; i < slides.length; i += 1) {
    const slide = slides[i];
    const sLeft = slide.left;
    const sRight = slide.left + slide.width;
    const visibleWidth = Math.min(sRight, viewEnd) - Math.max(sLeft, viewStart);
    // Anggap kartu "terlihat" bila minimal 55% lebarnya masuk area pandang
    const threshold = Math.max(1, slide.width * 0.55);
    if (visibleWidth >= threshold) {
      if (firstVisible === -1) firstVisible = i;
      lastVisible = i;
    }
  }

  // Fallback jika kartu sangat lebar / hanya sebagian kecil masuk viewport
  if (firstVisible === -1) {
    let closestIdx = 0;
    let closestDist = Number.POSITIVE_INFINITY;
    for (let i = 0; i < slides.length; i += 1) {
      const dist = Math.abs(slides[i].left - viewStart);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = i;
      }
    }
    firstVisible = closestIdx;
    lastVisible = closestIdx;
  }

  const clampedFirst = Math.max(0, Math.min(firstVisible, totalItems - 1));
  const clampedLast = Math.max(clampedFirst, Math.min(lastVisible, totalItems - 1));
  const start = clampedFirst + 1;
  const end = clampedLast + 1;
  const label = start === end ? `${start} dari ${totalItems}` : `${start}–${end} dari ${totalItems}`;

  return {
    start,
    end,
    canPrev,
    canNext,
    activeIndex: clampedFirst,
    label,
  };
}

/**
 * Hitung target scrollLeft berikutnya yang selalu terkunci di rentang [0, maxScroll].
 */
export function getNextScrollLeft({
  current,
  step,
  maxScroll,
  direction,
}: {
  current: number;
  step: number;
  maxScroll: number;
  direction: 'prev' | 'next';
}): number {
  const safeMax = Math.max(0, maxScroll);
  const safeStep = Math.max(1, step);
  const delta = direction === 'next' ? safeStep : -safeStep;
  const rawTarget = current + delta;
  return Math.max(0, Math.min(safeMax, rawTarget));
}
