import {
  useRef,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";

interface CanvasViewportProps {
  /** Width of the canvas content in pixels */
  canvasWidth: number;
  /** Height of the canvas content in pixels */
  canvasHeight: number;
  /** Padding around the canvas when auto-fitting (in pixels) */
  fitPadding?: number;
  /** The canvas content to render */
  children: ReactNode;
  /** Optional className for the viewport container */
  className?: string;
}

/**
 * CanvasViewport Component
 *
 * A simple viewport that auto-fits the canvas content to the available space,
 * centered in a neutral workspace background. No zoom or pan interaction.
 */
export function CanvasViewport({
  canvasWidth,
  canvasHeight,
  fitPadding = 80,
  children,
  className = "",
}: CanvasViewportProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });

  // Calculate the zoom level that fits the canvas in the viewport
  const calculateFitZoom = useCallback(() => {
    if (viewportSize.width === 0 || viewportSize.height === 0) return 1;

    const availableWidth = viewportSize.width - fitPadding * 2;
    const availableHeight = viewportSize.height - fitPadding * 2;

    const fitZoom = Math.min(
      availableWidth / canvasWidth,
      availableHeight / canvasHeight,
      1 // Don't zoom above 100% on auto-fit
    );

    return Math.max(fitZoom, 0.1);
  }, [viewportSize, canvasWidth, canvasHeight, fitPadding]);

  const zoom = calculateFitZoom();

  // Calculate scaled canvas dimensions
  const scaledWidth = canvasWidth * zoom;
  const scaledHeight = canvasHeight * zoom;

  // Center the canvas in the viewport
  const centerX = (viewportSize.width - scaledWidth) / 2;
  const centerY = (viewportSize.height - scaledHeight) / 2;

  // Observe viewport size changes
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        setViewportSize({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        });
      }
    });

    resizeObserver.observe(viewport);
    return () => resizeObserver.disconnect();
  }, []);

  return (
    <div
      ref={viewportRef}
      className={`canvas-viewport ${className}`}
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        overflow: "hidden",
        backgroundColor: "hsl(var(--muted) / 0.5)",
      }}
    >
      {/* Canvas wrapper - centered via transform */}
      <div
        className="canvas-content"
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: `${scaledWidth}px`,
          height: `${scaledHeight}px`,
          transform: `translate(${centerX}px, ${centerY}px)`,
          overflow: "hidden",
        }}
      >
        {/* Scaled canvas content */}
        <div
          style={{
            width: `${canvasWidth}px`,
            height: `${canvasHeight}px`,
            transform: `scale(${zoom})`,
            transformOrigin: "top left",
            boxShadow: "0 8px 32px rgba(0, 0, 0, 0.12), 0 2px 8px rgba(0, 0, 0, 0.08)",
            borderRadius: "8px",
            overflow: "hidden",
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
