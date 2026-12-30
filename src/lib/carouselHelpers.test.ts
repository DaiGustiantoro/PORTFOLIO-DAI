import assert from 'node:assert/strict';
import test from 'node:test';
import { computeCarouselRange, getNextScrollLeft } from './carouselHelpers';

const buildSlides = (count: number, width: number, gap: number) =>
  Array.from({ length: count }, (_, idx) => ({
    left: idx * (width + gap),
    width,
  }));

test('computeCarouselRange handles empty list cleanly', () => {
  const result = computeCarouselRange({
    scrollLeft: 0,
    clientWidth: 1000,
    scrollWidth: 0,
    slides: [],
    totalItems: 0,
  });
  assert.deepEqual(result, {
    start: 0,
    end: 0,
    canPrev: false,
    canNext: false,
    activeIndex: 0,
    label: '0 dari 0',
  });
});

test('computeCarouselRange handles single item with arrows disabled', () => {
  const slides = buildSlides(1, 320, 20);
  const result = computeCarouselRange({
    scrollLeft: 0,
    clientWidth: 1000,
    scrollWidth: 320,
    slides,
    totalItems: 1,
  });
  assert.equal(result.canPrev, false);
  assert.equal(result.canNext, false);
  assert.equal(result.label, '1 dari 1');
});

test('computeCarouselRange computes desktop 3-up start, middle, and end', () => {
  const slides = buildSlides(9, 360, 20); // stride = 380, totalWidth = 8*380 + 360 = 3400
  const clientWidth = 1120; // 3 * 360 + 2 * 20 = 1120
  const scrollWidth = 3400;

  const atStart = computeCarouselRange({ scrollLeft: 0, clientWidth, scrollWidth, slides, totalItems: 9 });
  assert.equal(atStart.canPrev, false);
  assert.equal(atStart.canNext, true);
  assert.equal(atStart.label, '1–3 dari 9');
  assert.equal(atStart.activeIndex, 0);

  const atMiddle = computeCarouselRange({ scrollLeft: 1140, clientWidth, scrollWidth, slides, totalItems: 9 });
  assert.equal(atMiddle.canPrev, true);
  assert.equal(atMiddle.canNext, true);
  assert.equal(atMiddle.label, '4–6 dari 9');
  assert.equal(atMiddle.activeIndex, 3);

  const atEnd = computeCarouselRange({ scrollLeft: 2280, clientWidth, scrollWidth, slides, totalItems: 9 });
  assert.equal(atEnd.canPrev, true);
  assert.equal(atEnd.canNext, false);
  assert.equal(atEnd.label, '7–9 dari 9');
  assert.equal(atEnd.activeIndex, 6);
});

test('computeCarouselRange handles mobile 1 card with peek of next card', () => {
  const slides = buildSlides(6, 300, 16); // stride = 316, scrollWidth = 5*316 + 300 = 1880
  const clientWidth = 350; // shows 1 full card + 34px peek of next card
  const scrollWidth = 1880;

  const atStart = computeCarouselRange({ scrollLeft: 0, clientWidth, scrollWidth, slides, totalItems: 6 });
  assert.equal(atStart.start, 1);
  assert.equal(atStart.end, 1);
  assert.equal(atStart.label, '1 dari 6');
  assert.equal(atStart.canPrev, false);
  assert.equal(atStart.canNext, true);

  const afterSwipe = computeCarouselRange({ scrollLeft: 316, clientWidth, scrollWidth, slides, totalItems: 6 });
  assert.equal(afterSwipe.label, '2 dari 6');
  assert.equal(afterSwipe.canPrev, true);
  assert.equal(afterSwipe.canNext, true);
});

test('computeCarouselRange respects boundary tolerance pixels', () => {
  const slides = buildSlides(4, 360, 20); // scrollWidth = 1500
  const clientWidth = 1120;
  const maxScroll = 380;

  const nearStart = computeCarouselRange({ scrollLeft: 3, clientWidth, scrollWidth: 1500, slides, totalItems: 4 });
  assert.equal(nearStart.canPrev, false);
  assert.equal(nearStart.canNext, true);

  const nearEnd = computeCarouselRange({
    scrollLeft: maxScroll - 3,
    clientWidth,
    scrollWidth: 1500,
    slides,
    totalItems: 4,
  });
  assert.equal(nearEnd.canPrev, true);
  assert.equal(nearEnd.canNext, false);
});

test('getNextScrollLeft clamps properly within bounds', () => {
  assert.equal(getNextScrollLeft({ current: 0, step: 380, maxScroll: 1000, direction: 'prev' }), 0);
  assert.equal(getNextScrollLeft({ current: 200, step: 380, maxScroll: 1000, direction: 'prev' }), 0);
  assert.equal(getNextScrollLeft({ current: 200, step: 380, maxScroll: 1000, direction: 'next' }), 580);
  assert.equal(getNextScrollLeft({ current: 800, step: 380, maxScroll: 1000, direction: 'next' }), 1000);
  assert.equal(getNextScrollLeft({ current: 0, step: 380, maxScroll: 0, direction: 'next' }), 0);
});
