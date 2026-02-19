import { useEffect, useRef, useState, type ReactNode } from 'react';

interface FitToViewportProps {
  /** Native (unscaled) width of the content */
  width: number;
  /** Native (unscaled) height of the content */
  height: number;
  /**
   * Safety margin factor subtracted from the computed scale so the content
   * doesn't sit edge-to-edge.  0.05 = 5 % breathing room on each axis.
   * @default 0.05
   */
  margin?: number;
  /**
   * Upper bound for the scale factor.  1 = never zoom in past native size.
   * @default 1
   */
  maxScale?: number;
  /** Called whenever the computed scale changes (useful for pointer-math). */
  onScaleChange?: (scale: number) => void;
  children: ReactNode;
  /** Extra className forwarded to the outer container. */
  className?: string;
}

/**
 * Measures its own content-box via ResizeObserver and scales a fixed-size
 * inner wrapper so it always fits — no overflow, no guesswork.
 *
 * Children are **not rendered** until the first measurement completes,
 * preventing the flash-of-full-size bug that causes the layout to blow out.
 */
export function FitToViewport({
  width,
  height,
  margin = 0.05,
  maxScale = 1,
  onScaleChange,
  children,
  className = '',
}: FitToViewportProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number | null>(null); // null = not yet measured

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const compute = () => {
      const cw = el.clientWidth;
      const ch = el.clientHeight;
      if (cw === 0 || ch === 0 || width === 0 || height === 0) return;
      const s = Math.min(cw / width, ch / height, maxScale) * (1 - margin);
      setScale(s);
      onScaleChange?.(s);
    };

    // Compute immediately in case the element already has a size
    compute();

    const observer = new ResizeObserver(() => compute());
    observer.observe(el);
    return () => observer.disconnect();
  }, [width, height, margin, maxScale, onScaleChange]);

  return (
    <div
      ref={containerRef}
      className={`absolute inset-0 overflow-hidden ${className}`}
    >
      {scale !== null && (
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            width,
            height,
            transform: `translate(-50%, -50%) scale(${scale})`,
            transformOrigin: 'center',
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
}
