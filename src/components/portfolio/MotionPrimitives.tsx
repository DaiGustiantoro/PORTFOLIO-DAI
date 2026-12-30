import React, { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { ArrowUp } from 'lucide-react';

export const VIEWPORT_ONCE = { once: true, amount: 'some' as const };
export const EASE_SMOOTH: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const SPRING_BOUNCY = { type: 'spring' as const, stiffness: 360, damping: 20 };

export type RevealVariant = 'up' | 'left' | 'right' | 'pop' | 'flip' | 'tilt';

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  variant?: RevealVariant;
  blur?: boolean;
  style?: React.CSSProperties;
}

export function Reveal({
  children,
  className,
  delay = 0,
  variant = 'up',
  blur = false,
  style,
}: RevealProps) {
  const initialMap: Record<RevealVariant, Record<string, number | string>> = {
    up: { opacity: 0, y: 28, scale: 0.98 },
    left: { opacity: 0, x: -34, y: 8 },
    right: { opacity: 0, x: 34, y: 8 },
    pop: { opacity: 0, scale: 0.84, y: 18 },
    flip: { opacity: 0, rotateX: -22, y: 26, scale: 0.96 },
    tilt: { opacity: 0, rotate: -4, y: 26, scale: 0.92 },
  };

  return (
    <motion.div
      style={{ perspective: variant === 'flip' ? 900 : undefined, ...style }}
      initial={{
        ...initialMap[variant],
        filter: blur ? 'blur(10px)' : 'blur(0px)',
      }}
      whileInView={{
        opacity: 1,
        x: 0,
        y: 0,
        scale: 1,
        rotate: 0,
        rotateX: 0,
        filter: 'blur(0px)',
      }}
      viewport={VIEWPORT_ONCE}
      transition={
        variant === 'pop' || variant === 'tilt'
          ? { type: 'spring', stiffness: 260, damping: 20, delay }
          : { duration: 0.62, delay, ease: EASE_SMOOTH }
      }
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Kartu 3D Tilt + Radial Spotlight yang mengikuti posisi kursor
 */
interface TiltSpotlightCardProps {
  children: React.ReactNode;
  className?: string;
  spotlightColor?: string;
  maxTilt?: number;
  delay?: number;
  variant?: RevealVariant;
  immediate?: boolean;
  onClick?: () => void;
}

export function TiltSpotlightCard({
  children,
  className = '',
  spotlightColor = 'rgba(0, 97, 255, 0.14)',
  maxTilt = 8,
  delay = 0,
  variant = 'pop',
  immediate = false,
  onClick,
}: TiltSpotlightCardProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const spotX = useMotionValue(50);
  const spotY = useMotionValue(50);
  const spotAlpha = useMotionValue(0);

  const rotateY = useSpring(useTransform(mx, [0, 1], [-maxTilt, maxTilt]), {
    stiffness: 320,
    damping: 26,
  });
  const rotateX = useSpring(useTransform(my, [0, 1], [maxTilt, -maxTilt]), {
    stiffness: 320,
    damping: 26,
  });

  const spotlightBg = useMotionTemplate`radial-gradient(320px circle at ${spotX}% ${spotY}%, ${spotlightColor}, transparent 68%)`;

  const isFinePointerRef = useRef<boolean | null>(null);

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isFinePointerRef.current === null) {
      isFinePointerRef.current =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    }
    if (!isFinePointerRef.current) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    mx.set(px);
    my.set(py);
    spotX.set(px * 100);
    spotY.set(py * 100);
    spotAlpha.set(1);
  };

  const handleLeave = () => {
    mx.set(0.5);
    my.set(0.5);
    spotAlpha.set(0);
  };

  const initialMap: Record<RevealVariant, Record<string, number>> = {
    up: { opacity: 0, y: 26, scale: 0.97 },
    left: { opacity: 0, x: -30 },
    right: { opacity: 0, x: 30 },
    pop: { opacity: 0, y: 22, scale: 0.88 },
    flip: { opacity: 0, rotateX: -20, y: 24 },
    tilt: { opacity: 0, rotate: -3.5, y: 22, scale: 0.92 },
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      onClick={onClick}
      initial={immediate ? false : initialMap[variant]}
      whileInView={immediate ? undefined : { opacity: 1, x: 0, y: 0, scale: 1, rotate: 0, rotateX: 0 }}
      viewport={immediate ? undefined : VIEWPORT_ONCE}
      transition={immediate ? undefined : { type: 'spring', stiffness: 250, damping: 22, delay }}
      style={{
        rotateX,
        rotateY,
        transformPerspective: 1000,
        transformStyle: 'preserve-3d',
      }}
      whileTap={onClick ? { scale: 0.97 } : undefined}
      className={`relative overflow-hidden ${className}`}
    >
      <motion.div
        aria-hidden="true"
        style={{ background: spotlightBg, opacity: spotAlpha }}
        className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-300"
      />
      <div className="relative z-20 h-full">{children}</div>
    </motion.div>
  );
}

/**
 * Tombol magnetik halus yang sedikit mengikuti kursor saat diarahkan
 */
export function MagneticWrap({
  children,
  strength = 0.24,
  className = '',
}: {
  children: React.ReactNode;
  strength?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 320, damping: 20 });
  const sy = useSpring(y, { stiffness: 320, damping: 20 });

  return (
    <motion.div
      ref={ref}
      style={{ x: sx, y: sy }}
      onMouseMove={(e) => {
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        x.set((e.clientX - (r.left + r.width / 2)) * strength);
        y.set((e.clientY - (r.top + r.height / 2)) * strength);
      }}
      onMouseLeave={() => {
        x.set(0);
        y.set(0);
      }}
      className={`inline-block ${className}`}
    >
      {children}
    </motion.div>
  );
}

/**
 * Elemen dekoratif mengambang yang ikut bergeser & berputar sesuai scroll
 */
export function ParallaxAccent({
  className,
  rangeY = [-30, 30],
  rangeRotate = [-14, 14],
  children,
}: {
  className?: string;
  rangeY?: [number, number];
  rangeRotate?: [number, number];
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], rangeY);
  const rotate = useTransform(scrollYProgress, [0, 1], rangeRotate);

  return (
    <motion.div ref={ref} style={{ y, rotate }} className={`pointer-events-none ${className || ''}`}>
      {children}
    </motion.div>
  );
}

/**
 * Aura cahaya lembut mengikuti kursor di dalam area Hero (desktop)
 */
export function CursorAura({ containerRef }: { containerRef: React.RefObject<HTMLElement | null> }) {
  const x = useMotionValue(-400);
  const y = useMotionValue(-400);
  const sx = useSpring(x, { stiffness: 140, damping: 24 });
  const sy = useSpring(y, { stiffness: 140, damping: 24 });
  const visible = useMotionValue(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const fine =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!fine) return;

    const onMove = (e: MouseEvent) => {
      const r = el.getBoundingClientRect();
      x.set(e.clientX - r.left);
      y.set(e.clientY - r.top);
      visible.set(1);
    };
    const onLeave = () => visible.set(0);

    el.addEventListener('mousemove', onMove);
    el.addEventListener('mouseleave', onLeave);
    return () => {
      el.removeEventListener('mousemove', onMove);
      el.removeEventListener('mouseleave', onLeave);
    };
  }, [containerRef, x, y, visible]);

  return (
    <motion.div
      aria-hidden="true"
      style={{
        x: sx,
        y: sy,
        opacity: visible,
        translateX: '-50%',
        translateY: '-50%',
      }}
      className="pointer-events-none absolute top-0 left-0 hidden lg:block h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(0,97,255,0.12)_0%,rgba(198,241,53,0.08)_38%,transparent_72%)] blur-2xl z-0"
    />
  );
}

interface WordRevealProps {
  text: string;
  className?: string;
  delayStart?: number;
  stagger?: number;
}

export function WordReveal({
  text,
  className,
  delayStart = 0.08,
  stagger = 0.055,
}: WordRevealProps) {
  const words = text.split(' ');
  return (
    <span className={className}>
      {words.map((word, idx) => (
        <motion.span
          key={`${word}-${idx}`}
          initial={{ opacity: 0, y: 26, rotate: -3, filter: 'blur(9px)', scale: 0.94 }}
          animate={{ opacity: 1, y: 0, rotate: 0, filter: 'blur(0px)', scale: 1 }}
          transition={{
            type: 'spring',
            stiffness: 240,
            damping: 20,
            delay: delayStart + idx * stagger,
          }}
          className="inline-block mr-[0.26em] last:mr-0"
        >
          {word}
        </motion.span>
      ))}
    </span>
  );
}

export function AnimatedCounter({
  target,
  suffix = '',
  ready = true,
}: {
  target: number;
  suffix?: string;
  ready?: boolean;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 'some' });
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!inView || !ready) return;
    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setValue(target);
      return;
    }
    let rafId = 0;
    const duration = 900;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(eased * target));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setValue(target);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [inView, ready, target]);

  return (
    <span ref={ref}>
      {value}
      {suffix}
    </span>
  );
}

/**
 * Garis progres scroll vertikal (scaleY) atau horizontal (scaleX) ringan berbasis GPU
 */
export function ScrollLine({
  targetRef,
  axis = 'y',
  className = '',
}: {
  targetRef: React.RefObject<HTMLElement | null>;
  axis?: 'x' | 'y';
  className?: string;
}) {
  const { scrollYProgress } = useScroll({
    target: targetRef,
    offset: ['start 85%', 'end 60%'],
  });
  const smooth = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <motion.span
      aria-hidden="true"
      style={axis === 'y' ? { scaleY: smooth } : { scaleX: smooth }}
      className={`${axis === 'y' ? 'origin-top' : 'origin-left'} ${className}`}
    />
  );
}

/**
 * Tombol mengambang Kembali ke Atas yang muncul setelah halaman digulir
 */
export function BackToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 480);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <AnimatePresence>
      {visible ? (
        <motion.button
          type="button"
          aria-label="Kembali ke atas"
          title="Kembali ke atas"
          initial={{ opacity: 0, y: 16, scale: 0.85 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.85 }}
          whileHover={{ y: -3, scale: 1.08 }}
          whileTap={{ scale: 0.92 }}
          transition={{ type: 'spring', stiffness: 360, damping: 22 }}
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="no-print fixed bottom-5 left-5 z-40 grid h-11 w-11 place-items-center rounded-full border border-[#101114]/15 bg-white/95 text-[#101114] shadow-[0_10px_28px_rgba(16,17,20,0.14)] backdrop-blur-md hover:border-[#0061ff] hover:text-[#0061ff] cursor-pointer"
        >
          <ArrowUp className="h-4 w-4" />
        </motion.button>
      ) : null}
    </AnimatePresence>
  );
}

export function SectionLabel({
  num,
  tag,
  center = false,
  dark = false,
}: {
  num: string;
  tag: string;
  center?: boolean;
  dark?: boolean;
}) {
  const dotColors = ['#0061ff', '#c6f135', '#6c5cff', '#ff6a00'];
  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.92 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={VIEWPORT_ONCE}
      transition={{ type: 'spring', stiffness: 280, damping: 20 }}
      className={`inline-flex items-center gap-2.5 ${center ? 'justify-center' : ''}`}
    >
      <span
        className={`inline-flex items-center gap-1.5 text-xs font-extrabold tracking-wide ${
          dark ? 'text-white/80' : 'text-[#101114]/80'
        }`}
      >
        <span>{num}</span>
        <span className="inline-flex items-center gap-1" aria-hidden="true">
          {dotColors.map((c, i) => (
            <motion.i
              key={c}
              animate={{ scale: [1, 1.45, 1] }}
              transition={{
                duration: 2.2,
                repeat: Infinity,
                delay: i * 0.28,
                ease: 'easeInOut',
              }}
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: c }}
            />
          ))}
        </span>
      </span>
      <span
        className={`rounded-full border px-3 py-1 text-[11px] font-bold ${
          dark
            ? 'border-white/15 bg-white/10 text-white'
            : 'border-[#101114]/10 bg-white text-[#101114]'
        }`}
      >
        {tag}
      </span>
    </motion.div>
  );
}
