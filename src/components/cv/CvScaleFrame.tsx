import React, { useEffect, useRef, useState } from 'react';

const SHEET_WIDTH_PX = 793.7; // 210mm @ 96dpi
const SHEET_HEIGHT_PX = 1122.52; // 297mm @ 96dpi

/**
 * Menyesuaikan skala lembar CV (210mm × 297mm) secara presisi agar pas dan terpusat
 * di layar HP, laptop, panel pratinjau admin, maupun modal zoom tanpa terpotong.
 * Saat dicetak PDF (@media print), skala otomatis kembali ke 1:1.
 */
export function CvScaleFrame({
  children,
  className = '',
  maxScale = 1,
}: {
  children: React.ReactNode;
  className?: string;
  maxScale?: number;
}) {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const el = outerRef.current;
    if (!el) return;

    const update = () => {
      const width = el.clientWidth;
      if (!width) return;
      const next = Math.min(maxScale, Math.max(0.28, width / SHEET_WIDTH_PX));
      setScale(next);
    };

    update();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => update());
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [maxScale]);

  const scaledWidth = Math.ceil(SHEET_WIDTH_PX * scale);
  const scaledHeight = Math.ceil(SHEET_HEIGHT_PX * scale);

  return (
    <div
      ref={outerRef}
      className={`cv-scale-frame w-full overflow-hidden ${className}`}
      style={{ height: `${scaledHeight}px` }}
    >
      <div
        className="cv-scale-box relative mx-auto"
        style={{ width: `${scaledWidth}px`, height: `${scaledHeight}px` }}
      >
        <div
          className="cv-scale-inner absolute top-0 left-0 origin-top-left"
          style={{
            width: `${SHEET_WIDTH_PX}px`,
            height: `${SHEET_HEIGHT_PX}px`,
            transform: `scale(${scale})`,
          }}
        >
          <div className="cv-scale-anchor" style={{ width: `${SHEET_WIDTH_PX}px` }}>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
