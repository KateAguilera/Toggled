import {
  useRef,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
  type WheelEvent,
  type MouseEvent,
} from "react";

interface CanvasViewportProps {
  /** Width of the canvas content in pixels */
  canvasWidth: number;
  /** Height of the canvas content in pixels */
  canvasHeight: number;
  /** Current zoom level (1 = 100%) */
  zoom: number;
  /** Callback when zoom changes */
  onZoomChange: (zoom: number) => void;
  /** Minimum zoom level */
  minZoom?: number;
  /** Maximum zoom level */
  maxZoom?: number;
  /** Padding around the canvas when auto-fitting (in pixels) */
  fitPadding?: number;
  /** The canvas content to render */
  children: ReactNode;
  /** Optional className for the viewport container */
  className?: string;
  /** Callback to get the computed fit-to-screen zoom value */
  onFitZoomCalculated?: (fitZoom: number) => void;
}

/**
 * CanvasViewport Component
 *
 * A Canva-style viewport that:
 * - Auto-fits the canvas to the available space on mount
 * - Centers the canvas in a neutral workspace background
 * - Supports zoom via mouse wheel (Ctrl/Cmd + scroll) or pinch
 * - Supports pan via wheel/trackpad, Space+drag, or middle-mouse drag
 * - Uses transform-based panning (no scroll overflow needed)
 */
export function CanvasViewport({
  canvasWidth,
  canvasHeight,
  zoom,
  onZoomChange,
  minZoom = 0.1,
  maxZoom = 3,
  fitPadding = 80,
  children,
  className = "",
  onFitZoomCalculated,
}: CanvasViewportProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });
  const hasInitializedZoom = useRef(false);

  // Transform-based panning state (replaces scroll-based approach)
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [isSpaceDown, setIsSpaceDown] = useState(false);
  const panStartRef = useRef({ x: 0, y: 0, offsetX: 0, offsetY: 0 });

  // Calculate scaled canvas dimensions
  const scaledWidth = canvasWidth * zoom;
  const scaledHeight = canvasHeight * zoom;

  // Center the canvas in the viewport
  const centerX = (viewportSize.width - scaledWidth) / 2;
  const centerY = (viewportSize.height - scaledHeight) / 2;

  // Clamp pan offset so at least some of the canvas stays visible
  const clampPanOffset = useCallback(
    (offset: { x: number; y: number }) => {
      // Minimum visible canvas pixels (keep at least this much on screen)
      const minVisible = 100;

      // Calculate bounds - ensure at least minVisible pixels remain in view
      const maxPanX = Math.max(0, viewportSize.width - minVisible - centerX);
      const minPanX = Math.min(0, minVisible - centerX - scaledWidth);
      const maxPanY = Math.max(0, viewportSize.height - minVisible - centerY);
      const minPanY = Math.min(0, minVisible - centerY - scaledHeight);

      return {
        x: Math.max(minPanX, Math.min(maxPanX, offset.x)),
        y: Math.max(minPanY, Math.min(maxPanY, offset.y)),
      };
    },
    [viewportSize, scaledWidth, scaledHeight, centerX, centerY]
  );

  // Apply clamping to current pan offset
  const clampedPanOffset = clampPanOffset(panOffset);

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

    return Math.max(fitZoom, minZoom);
  }, [viewportSize, canvasWidth, canvasHeight, fitPadding, minZoom]);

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

  // Auto-fit zoom on initial mount
  useEffect(() => {
    if (viewportSize.width > 0 && viewportSize.height > 0) {
      const fitZoom = calculateFitZoom();
      onFitZoomCalculated?.(fitZoom);

      if (!hasInitializedZoom.current) {
        onZoomChange(fitZoom);
        hasInitializedZoom.current = true;
      }
    }
  }, [viewportSize, canvasWidth, canvasHeight, calculateFitZoom, onZoomChange, onFitZoomCalculated]);

  // Track Space key for "hand tool" panning
  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== "Space") return;
      if (isTypingTarget(e.target)) return;
      e.preventDefault();
      setIsSpaceDown(true);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code !== "Space") return;
      setIsSpaceDown(false);
    };

    window.addEventListener("keydown", onKeyDown, { passive: false });
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  // Handle mouse wheel: Ctrl/Cmd + wheel = zoom, otherwise = pan
  const handleWheel = useCallback(
    (e: WheelEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();

      // Zoom with Ctrl/Cmd + wheel
      if (e.ctrlKey || e.metaKey) {
        const delta = -e.deltaY * 0.001;
        const newZoom = Math.min(Math.max(zoom + delta * zoom, minZoom), maxZoom);
        onZoomChange(newZoom);
        return;
      }

      // Pan via transform (works regardless of overflow!)
      setPanOffset((prev) =>
        clampPanOffset({
          x: prev.x - e.deltaX,
          y: prev.y - e.deltaY,
        })
      );
    },
    [zoom, minZoom, maxZoom, onZoomChange, clampPanOffset]
  );

  // Handle pan start: Space + left-click OR middle mouse button
  const handleMouseDown = useCallback(
    (e: MouseEvent<HTMLDivElement>) => {
      const isMiddleMouse = e.button === 1;
      const isSpaceLeftMouse = e.button === 0 && isSpaceDown;

      if (isMiddleMouse || isSpaceLeftMouse) {
        e.preventDefault();
        e.stopPropagation();
        setIsPanning(true);
        panStartRef.current = {
          x: e.clientX,
          y: e.clientY,
          offsetX: panOffset.x,
          offsetY: panOffset.y,
        };
      }
    },
    [isSpaceDown, panOffset]
  );

  const handleMouseMove = useCallback(
    (e: MouseEvent<HTMLDivElement>) => {
      if (!isPanning) return;

      const deltaX = e.clientX - panStartRef.current.x;
      const deltaY = e.clientY - panStartRef.current.y;

      setPanOffset(
        clampPanOffset({
          x: panStartRef.current.offsetX + deltaX,
          y: panStartRef.current.offsetY + deltaY,
        })
      );
    },
    [isPanning, clampPanOffset]
  );

  const handleMouseUp = useCallback(() => {
    setIsPanning(false);
  }, []);

  return (
    <div
      ref={viewportRef}
      className={`canvas-viewport ${className} ${isPanning ? "is-panning" : ""}`}
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        overflow: "hidden", // No scroll needed - we use transforms
        backgroundColor: "hsl(var(--muted) / 0.5)",
        cursor: isPanning ? "grabbing" : isSpaceDown ? "grab" : "default",
      }}
    >
      {/* Canvas wrapper - positioned via transform for panning */}
      <div
        className="canvas-content"
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: `${scaledWidth}px`,
          height: `${scaledHeight}px`,
          transform: `translate(${centerX + clampedPanOffset.x}px, ${centerY + clampedPanOffset.y}px)`,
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
