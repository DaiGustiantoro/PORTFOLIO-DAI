import React, { useEffect, useRef } from 'react';
import {
  Aperture,
  Camera,
  Clapperboard,
  Crop,
  Diamond,
  Scissors,
  SlidersHorizontal,
} from 'lucide-react';

interface ChipSpec {
  id: string;
  label: string;
  xPct: number;
  restY: number;
  depth: number;
  gradient: string;
  color: string;
  darkText?: boolean;
  icon: React.ReactNode;
}

const CHIPS: ChipSpec[] = [
  {
    id: 'dslr',
    label: 'Ikon Kamera DSLR interaktif',
    xPct: 0.058,
    restY: 268,
    depth: 18,
    gradient: 'linear-gradient(145deg,#ff852e,#e85600)',
    color: '#ff6a00',
    icon: <Camera className="h-7 w-7 pointer-events-none" />,
  },
  {
    id: 'aperture',
    label: 'Ikon Aperture Lensa interaktif',
    xPct: 0.14,
    restY: 132,
    depth: 26,
    gradient: 'linear-gradient(145deg,#2a2c36,#101116)',
    color: '#15161a',
    icon: <Aperture className="h-7 w-7 pointer-events-none" />,
  },
  {
    id: 'sliders',
    label: 'Ikon Color Grading Sliders interaktif',
    xPct: 0.105,
    restY: 416,
    depth: 13,
    gradient: 'linear-gradient(145deg,#23d673,#079e4d)',
    color: '#0fbf5f',
    icon: <SlidersHorizontal className="h-7 w-7 pointer-events-none" />,
  },
  {
    id: 'clapper',
    label: 'Ikon Film Clapperboard interaktif',
    xPct: 0.86,
    restY: 122,
    depth: 24,
    gradient: 'linear-gradient(145deg,#8577ff,#5341f0)',
    color: '#6c5cff',
    icon: <Clapperboard className="h-7 w-7 pointer-events-none" />,
  },
  {
    id: 'scissors',
    label: 'Ikon Editing Scissors interaktif',
    xPct: 0.93,
    restY: 244,
    depth: 20,
    gradient: 'linear-gradient(145deg,#1fd1ba,#068f7d)',
    color: '#0bb5a0',
    icon: <Scissors className="h-7 w-7 pointer-events-none" />,
  },
  {
    id: 'crop',
    label: 'Ikon Crop Komposisi interaktif',
    xPct: 0.945,
    restY: 382,
    depth: 15,
    gradient: 'linear-gradient(145deg,#2b7dff,#004ed1)',
    color: '#0061ff',
    icon: <Crop className="h-7 w-7 pointer-events-none" />,
  },
  {
    id: 'keyframe',
    label: 'Ikon Keyframe Motion interaktif',
    xPct: 0.885,
    restY: 476,
    depth: 11,
    gradient: 'linear-gradient(145deg,#d6ff4d,#a9dc00)',
    color: '#a8d80f',
    darkText: true,
    icon: <Diamond className="h-7 w-7 pointer-events-none" />,
  },
];

const SVG_NS = 'http://www.w3.org/2000/svg';

function softClamp(val: number, maxStretch: number) {
  // Kurva resistensi karet: makin jauh ditarik, makin terasa berat namun tetap lentur
  const s = Math.abs(val);
  if (s < 1) return val;
  return Math.sign(val) * (maxStretch * Math.tanh(s / maxStretch));
}

function spawnParticleBurst(container: HTMLElement, x: number, y: number, color: string, count = 12) {
  const palette = [color, '#c6f135', '#0061ff', '#ff6a00', '#6c5cff'];
  for (let i = 0; i < count; i++) {
    const p = document.createElement('span');
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
    const dist = 42 + Math.random() * 58;
    const size = 5 + Math.random() * 5;
    p.style.position = 'absolute';
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    p.style.width = `${size}px`;
    p.style.height = `${size}px`;
    p.style.borderRadius = i % 2 === 0 ? '999px' : '2px';
    p.style.background = palette[i % palette.length];
    p.style.pointerEvents = 'none';
    p.style.zIndex = '30';
    p.style.transform = 'translate(-50%, -50%) scale(1)';
    p.style.opacity = '1';
    container.appendChild(p);

    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist - 12;
    const anim = p.animate(
      [
        { transform: 'translate(-50%, -50%) scale(1) rotate(0deg)', opacity: 1 },
        {
          transform: `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px)) scale(0.15) rotate(${Math.round(Math.random() * 220)}deg)`,
          opacity: 0,
        },
      ],
      { duration: 560 + Math.random() * 220, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' }
    );
    anim.onfinish = () => p.remove();
  }
}

interface SpringState {
  spec: ChipSpec;
  wrapEl: HTMLDivElement;
  chipEl: HTMLButtonElement;
  pathEl: SVGPathElement;
  dotEl: SVGCircleElement;
  phase: number;
  anchorX: number;
  restX: number;
  restY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  dragging: boolean;
  pointerId: number | null;
  grabDx: number;
  grabDy: number;
  initialized: boolean;
}

/**
 * Port 1:1 fisika tali karet elastis dari versi sebelumnya:
 * - softClamp (tanh) resistensi karet alami
 * - Pegas teredam 2D (overshoot & bounce)
 * - Rotasi pendulum & squash-and-stretch dinamis
 * - Tali Bezier melengkung bergetar & menipis saat ditarik kencang
 * - Ripple ring & percikan partikel saat dilepas
 * - Murni ikon tanpa teks label
 */
export function HangingChips({ heroRef }: { heroRef: React.RefObject<HTMLElement | null> }) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const burstRef = useRef<HTMLDivElement | null>(null);
  const wrapRefs = useRef<(HTMLDivElement | null)[]>([]);
  const chipRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const heroEl = heroRef.current;
    const svgEl = svgRef.current;
    const burstEl = burstRef.current;
    if (!heroEl || !svgEl || !burstEl) return;

    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: fine)').matches;

    const items: SpringState[] = [];
    const cleanups: (() => void)[] = [];

    let pTargetX = 0;
    let pTargetY = 0;
    let pCurX = 0;
    let pCurY = 0;
    let physicsTime = 0;
    let lastFrameTs = 0;
    let rafId: number | null = null;

    const triggerRipple = (x: number, y: number, color: string) => {
      if (prefersReduced) return;
      const c = document.createElementNS(SVG_NS, 'circle');
      c.setAttribute('cx', x.toFixed(1));
      c.setAttribute('cy', y.toFixed(1));
      c.setAttribute('r', '30');
      c.setAttribute('fill', 'none');
      c.setAttribute('stroke', color);
      c.setAttribute('stroke-width', '2.5');
      svgEl.appendChild(c);
      const anim = c.animate(
        [
          { opacity: 0.78, transform: 'scale(1)' },
          { opacity: 0, transform: 'scale(2.6)' },
        ],
        { duration: 600, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' }
      );
      c.style.transformOrigin = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
      anim.onfinish = () => c.remove();
    };

    const renderSprings = (dt: number) => {
      const scrollShift = Math.min(window.scrollY || 0, 600) * 0.09;
      pCurX += (pTargetX - pCurX) * 0.08;
      pCurY += (pTargetY - pCurY) * 0.08;
      physicsTime += dt;

      for (const item of items) {
        const swayX = prefersReduced ? 0 : Math.sin(physicsTime * 1.18 + item.phase) * 6;
        const swayY = prefersReduced ? 0 : Math.cos(physicsTime * 0.94 + item.phase) * 4;
        const parX = finePointer && !prefersReduced ? pCurX * item.spec.depth : 0;
        const parY =
          finePointer && !prefersReduced
            ? pCurY * item.spec.depth * 0.5 + scrollShift * (item.spec.depth / 18)
            : 0;

        const eqX = item.restX + swayX + parX;
        const eqY = item.restY + swayY + parY;

        if (!item.dragging) {
          const k = 92;
          const damp = 6.0;
          const ax = (eqX - item.x) * k - item.vx * damp;
          const ay = (eqY - item.y) * k - item.vy * damp;
          item.vx += ax * dt;
          item.vy += ay * dt;
          item.x += item.vx * dt;
          item.y += item.vy * dt;

          const angleFromCord =
            Math.atan2(item.x - item.anchorX, Math.max(40, item.y)) * (180 / Math.PI) * 0.72;
          const targetRot =
            -angleFromCord + (prefersReduced ? 0 : Math.sin(physicsTime * 1.18 + item.phase) * 3.2);
          const arot = (targetRot - item.rot) * 65 - item.vrot * 5.2;
          item.vrot += arot * dt;
          item.rot += item.vrot * dt;
        } else {
          const pullAngle =
            Math.atan2(item.x - item.anchorX, Math.max(40, item.y)) * (180 / Math.PI) * 0.85;
          item.rot += (-pullAngle - item.rot) * 0.28;
        }

        const stretchDist = Math.hypot(item.x - item.anchorX, item.y - item.restY);
        const speed = Math.hypot(item.vx, item.vy);
        const tension = Math.min(1, stretchDist / 220);
        const scaleY = 1 + (item.dragging ? tension * 0.16 : Math.min(0.18, speed * 0.0002));
        const scaleX = 1 / Math.sqrt(scaleY);

        item.wrapEl.style.transform = `translate3d(${(item.x - 31).toFixed(2)}px,${(item.y - 31).toFixed(2)}px,0)`;
        item.chipEl.style.transform = `rotate(${item.rot.toFixed(2)}deg) scale(${scaleX.toFixed(3)},${scaleY.toFixed(3)})`;

        // Tali karet Bezier melengkung bergetar sesuai kecepatan & ketegangan
        const midX = (item.anchorX + item.x) * 0.5;
        const midY = item.y * 0.5;
        const bow = item.dragging ? 0 : Math.max(-28, Math.min(28, -item.vx * 0.032));
        const cpX = midX + bow;
        const cpY = midY + (item.dragging ? 0 : Math.max(-16, Math.min(16, -item.vy * 0.018)));
        item.pathEl.setAttribute(
          'd',
          `M ${item.anchorX.toFixed(1)} 0 Q ${cpX.toFixed(1)} ${cpY.toFixed(1)} ${item.x.toFixed(1)} ${(item.y - 30).toFixed(1)}`
        );
        const strokeW = Math.max(1.1, 2.0 - tension * 0.85);
        item.pathEl.setAttribute('stroke-width', strokeW.toFixed(2));
        if (item.dragging || stretchDist > 34) {
          item.pathEl.setAttribute('stroke', item.spec.color);
          item.pathEl.setAttribute('stroke-opacity', '0.92');
        } else {
          item.pathEl.setAttribute('stroke', '#101114');
          item.pathEl.setAttribute('stroke-opacity', '0.18');
        }
      }
    };

    const updateAnchors = () => {
      const hw = heroEl.clientWidth || window.innerWidth || 1440;
      const hh = heroEl.clientHeight || 860;
      svgEl.setAttribute('viewBox', `0 0 ${hw} ${hh}`);
      for (const item of items) {
        item.anchorX = Math.max(46, Math.min(hw - 46, hw * item.spec.xPct));
        item.restX = item.anchorX;
        item.restY = item.spec.restY;
        item.dotEl.setAttribute('cx', item.anchorX.toFixed(1));
        item.dotEl.setAttribute('cy', '3');
        if (!item.initialized || !item.dragging) {
          item.x = item.restX;
          item.y = item.restY;
          item.vx = 0;
          item.vy = 0;
          item.rot = 0;
          item.vrot = 0;
          item.initialized = true;
        }
      }
      renderSprings(0);
    };

    const loop = (ts: number) => {
      if (window.innerWidth < 1024 || prefersReduced) {
        rafId = null;
        return;
      }
      if (!lastFrameTs) lastFrameTs = ts;
      const dt = Math.min(0.032, Math.max(0.004, (ts - lastFrameTs) / 1000));
      lastFrameTs = ts;
      renderSprings(dt);
      rafId = requestAnimationFrame(loop);
    };

    const startPhysics = () => {
      if (rafId !== null || prefersReduced) return;
      lastFrameTs = 0;
      rafId = requestAnimationFrame(loop);
    };

    // Buat SVG cords + anchor dots & bind event tiap chip
    svgEl.innerHTML = '';
    CHIPS.forEach((spec, idx) => {
      const wrapEl = wrapRefs.current[idx];
      const chipEl = chipRefs.current[idx];
      if (!wrapEl || !chipEl) return;

      const pathEl = document.createElementNS(SVG_NS, 'path');
      pathEl.setAttribute('fill', 'none');
      pathEl.setAttribute('stroke', '#101114');
      pathEl.setAttribute('stroke-opacity', '0.18');
      pathEl.setAttribute('stroke-width', '2');
      pathEl.setAttribute('stroke-linecap', 'round');

      const dotEl = document.createElementNS(SVG_NS, 'circle');
      dotEl.setAttribute('r', '3.5');
      dotEl.setAttribute('fill', spec.color);
      dotEl.setAttribute('opacity', '0.75');

      svgEl.appendChild(pathEl);
      svgEl.appendChild(dotEl);

      const item: SpringState = {
        spec,
        wrapEl,
        chipEl,
        pathEl,
        dotEl,
        phase: idx * 1.17,
        anchorX: 0,
        restX: 0,
        restY: spec.restY,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        rot: 0,
        vrot: 0,
        dragging: false,
        pointerId: null,
        grabDx: 0,
        grabDy: 0,
        initialized: false,
      };
      items.push(item);

      const onPointerDown = (e: PointerEvent) => {
        if (window.innerWidth < 1024) return;
        e.preventDefault();
        e.stopPropagation();
        item.dragging = true;
        item.pointerId = e.pointerId;
        wrapEl.style.zIndex = '28';
        chipEl.style.cursor = 'grabbing';
        const hr = heroEl.getBoundingClientRect();
        item.grabDx = item.x - (e.clientX - hr.left);
        item.grabDy = item.y - (e.clientY - hr.top);
        try {
          chipEl.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
        startPhysics();
      };

      const onPointerMove = (e: PointerEvent) => {
        if (!item.dragging || e.pointerId !== item.pointerId) return;
        const hr = heroEl.getBoundingClientRect();
        const rawX = e.clientX - hr.left + item.grabDx - item.restX;
        const rawY = e.clientY - hr.top + item.grabDy - item.restY;
        const targetX = item.restX + softClamp(rawX, 240);
        const targetY = item.restY + softClamp(rawY, 260);
        item.vx = (targetX - item.x) * 18;
        item.vy = (targetY - item.y) * 18;
        item.x = targetX;
        item.y = targetY;
        startPhysics();
      };

      const releaseDrag = (e?: PointerEvent) => {
        if (!item.dragging) return;
        if (e && item.pointerId !== null && e.pointerId !== item.pointerId) return;
        item.dragging = false;
        item.pointerId = null;
        wrapEl.style.zIndex = '18';
        chipEl.style.cursor = 'grab';
        const dist = Math.hypot(item.x - item.restX, item.y - item.restY);
        const snapGain = 6.8;
        item.vx = (item.restX - item.x) * snapGain;
        item.vy = (item.restY - item.y) * snapGain;
        item.vrot = (item.x - item.restX) * 0.28;
        if (dist > 30) {
          triggerRipple(item.x, item.y, item.spec.color);
          spawnParticleBurst(burstEl, item.x, item.y, item.spec.color, 12);
        }
        startPhysics();
      };

      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          item.vy += 680;
          item.vx += (idx % 2 === 0 ? 1 : -1) * 280;
          item.vrot += (idx % 2 === 0 ? 1 : -1) * 140;
          triggerRipple(item.x, item.y, item.spec.color);
          spawnParticleBurst(burstEl, item.x, item.y, item.spec.color, 10);
          startPhysics();
        }
      };

      chipEl.addEventListener('pointerdown', onPointerDown);
      chipEl.addEventListener('pointermove', onPointerMove);
      chipEl.addEventListener('pointerup', releaseDrag);
      chipEl.addEventListener('pointercancel', releaseDrag);
      chipEl.addEventListener('keydown', onKeyDown);

      cleanups.push(() => {
        chipEl.removeEventListener('pointerdown', onPointerDown);
        chipEl.removeEventListener('pointermove', onPointerMove);
        chipEl.removeEventListener('pointerup', releaseDrag);
        chipEl.removeEventListener('pointercancel', releaseDrag);
        chipEl.removeEventListener('keydown', onKeyDown);
      });
    });

    const onHeroMouseMove = (e: MouseEvent) => {
      if (window.innerWidth < 1024 || prefersReduced) return;
      const rect = heroEl.getBoundingClientRect();
      pTargetX = (e.clientX - rect.left) / rect.width - 0.5;
      pTargetY = (e.clientY - rect.top) / rect.height - 0.5;
    };
    const onHeroMouseLeave = () => {
      pTargetX = 0;
      pTargetY = 0;
    };

    heroEl.addEventListener('mousemove', onHeroMouseMove);
    heroEl.addEventListener('mouseleave', onHeroMouseLeave);
    window.addEventListener('resize', updateAnchors, { passive: true });

    updateAnchors();
    startPhysics();

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      heroEl.removeEventListener('mousemove', onHeroMouseMove);
      heroEl.removeEventListener('mouseleave', onHeroMouseLeave);
      window.removeEventListener('resize', updateAnchors);
      cleanups.forEach((fn) => fn());
    };
  }, [heroRef]);

  return (
    <div
      aria-hidden="false"
      className="pointer-events-none absolute inset-0 hidden lg:block overflow-hidden z-10"
    >
      {/* Layer tali karet SVG dinamis + anchor dots + ripple */}
      <svg
        ref={svgRef}
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        aria-hidden="true"
      />
      {/* Layer percikan partikel saat tali karet dilepas */}
      <div ref={burstRef} className="pointer-events-none absolute inset-0 overflow-hidden" />

      {/* 7 Logo Editing & Fotografi (murni ikon elastis tanpa teks!) */}
      {CHIPS.map((spec, idx) => (
        <div
          key={spec.id}
          ref={(el) => {
            wrapRefs.current[idx] = el;
          }}
          className="pointer-events-none absolute left-0 top-0 z-[18] will-change-transform"
        >
          <button
            ref={(el) => {
              chipRefs.current[idx] = el;
            }}
            type="button"
            aria-label={spec.label}
            className={`group pointer-events-auto relative grid h-[62px] w-[62px] place-items-center rounded-[20px] shadow-[0_16px_34px_rgba(16,17,20,0.2),inset_0_1px_0_rgba(255,255,255,0.45)] cursor-grab transition-[box-shadow] duration-200 hover:shadow-[0_22px_42px_rgba(16,17,20,0.28)] touch-none select-none will-change-transform ${
              spec.darkText ? 'text-[#16240a]' : 'text-white'
            }`}
            style={{ background: spec.gradient }}
          >
            <span className="transition-transform duration-300 ease-out group-hover:scale-115 group-hover:-rotate-12">
              {spec.icon}
            </span>
          </button>
        </div>
      ))}
    </div>
  );
}
