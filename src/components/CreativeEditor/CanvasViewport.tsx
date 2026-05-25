import {
  useRef,
  useState,
  useEffect,
  useLayoutEffect,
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
  /** Whether panning (drag/trackpad/space) is enabled */
  panEnabled?: boolean;
  /** Flat frame: sharp corners, no shadow, shell-matched background (Creative Editor) */
  flatFrame?: boolean;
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
  panEnabled = true,
  flatFrame = false,
}: CanvasViewportProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });
  const hasInitializedZoom = useRef(false);

  // Transform-based panning state (replaces scroll-based approach)
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [isSpaceDown, setIsSpaceDown] = useState(false);
  const panStartRef = useRef({ x: 0, y: 0, offsetX: 0, offsetY: 0 });

  // If panning is disabled, keep the canvas locked and centered.
  useEffect(() => {
    if (!panEnabled) {
      setIsPanning(false);
      setIsSpaceDown(false);
      setPanOffset({ x: 0, y: 0 });
    }
  }, [panEnabled]);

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
    if (canvasWidth <= 0 || canvasHeight <= 0) return minZoom;

    const availableWidth = Math.max(0, viewportSize.width - fitPadding * 2);
    const availableHeight = Math.max(0, viewportSize.height - fitPadding * 2);
    if (availableWidth < 1 || availableHeight < 1) return minZoom;

    const fitZoom = Math.min(availableWidth / canvasWidth, availableHeight / canvasHeight, 1);

    if (!Number.isFinite(fitZoom) || fitZoom <= 0) return minZoom;

    return Math.max(fitZoom, minZoom);
  }, [viewportSize, canvasWidth, canvasHeight, fitPadding, minZoom]);

  // After layout, read real box size. ResizeObserver sometimes reports 0×0 for flex/grid
  // children before the parent has finished layout; that leaves zoom at 1 and translates
  // the canvas off-screen so the preview looks empty.
  useLayoutEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    hasInitializedZoom.current = false;

    const tryMeasure = (): boolean => {
      const { width, height } = el.getBoundingClientRect();
      if (width <= 0 || height <= 0) return false;
      if (canvasWidth <= 0 || canvasHeight <= 0) return false;

      const availableWidth = Math.max(0, width - fitPadding * 2);
      const availableHeight = Math.max(0, height - fitPadding * 2);
      if (availableWidth < 1 || availableHeight < 1) return false;

      const rawFit = Math.min(availableWidth / canvasWidth, availableHeight / canvasHeight, 1);
      const fitZoom = Number.isFinite(rawFit) && rawFit > 0 ? Math.max(rawFit, minZoom) : minZoom;

      setViewportSize((prev) =>
        Math.abs(prev.width - width) < 0.5 && Math.abs(prev.height - height) < 0.5
          ? prev
          : { width, height },
      );
      onFitZoomCalculated?.(fitZoom);
      if (!hasInitializedZoom.current) {
        onZoomChange(fitZoom);
        hasInitializedZoom.current = true;
      }
      return true;
    };

    let rafId = 0;
    const timer = setTimeout(() => {
      if (tryMeasure()) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        tryMeasure();
      });
    }, 100);
    return () => {
      clearTimeout(timer);
      if (rafId !== 0) cancelAnimationFrame(rafId);
    };
  }, [canvasWidth, canvasHeight, fitPadding, minZoom, onZoomChange, onFitZoomCalculated]);

  // Observe viewport size changes
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const cr = entry.contentRect;
      let width = cr.width;
      let height = cr.height;
      if (width === 0 || height === 0) {
        const br = entry.target.getBoundingClientRect();
        width = br.width;
        height = br.height;
      }
      if (width > 0 && height > 0) {
        setViewportSize({ width, height });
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
    if (!panEnabled) return;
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
  }, [panEnabled]);

  // Handle mouse wheel: pan only (zoom disabled)
  const handleWheel = useCallback(
    (e: WheelEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();

      // Disable Ctrl/Cmd + wheel (and pinch-induced wheel) zoom.
      // Keep preventDefault so the browser doesn’t zoom the page.
      if (e.ctrlKey || e.metaKey) {
        return;
      }

      if (!panEnabled) return;

      // Pan via transform (works regardless of overflow!)
      setPanOffset((prev) =>
        clampPanOffset({
          x: prev.x - e.deltaX,
          y: prev.y - e.deltaY,
        })
      );
    },
    [clampPanOffset, panEnabled]
  );

  // Handle pan start: Space + left-click OR middle mouse button
  const handleMouseDown = useCallback(
    (e: MouseEvent<HTMLDivElement>) => {
      if (!panEnabled) return;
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
    [isSpaceDown, panOffset, panEnabled]
  );

  const handleMouseMove = useCallback(
    (e: MouseEvent<HTMLDivElement>) => {
      if (!panEnabled) return;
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
    [isPanning, clampPanOffset, panEnabled]
  );

  const handleMouseUp = useCallback(() => {
    setIsPanning(false);
  }, []);

  return (
    <div
      ref={viewportRef}
      className={`canvas-viewport ${className} ${flatFrame ? "cep-flat-frame" : ""} ${isPanning ? "is-panning" : ""}`}
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        overflow: flatFrame ? "visible" : "hidden",
        cursor:
          panEnabled && (isPanning || isSpaceDown)
            ? (isPanning ? "grabbing" : "grab")
            : "default",
      }}
    >
      {/* Canvas wrapper - positioned via transform for panning */}
      <div
        className={`canvas-content${flatFrame ? " cep-canvas-artboard-shadow" : ""}`}
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: `${scaledWidth}px`,
          height: `${scaledHeight}px`,
          transform: `translate(${centerX + clampedPanOffset.x}px, ${centerY + clampedPanOffset.y}px)`,
          overflow: flatFrame ? "visible" : "hidden",
          ...(flatFrame ? { boxShadow: "var(--cep-creative-shadow)" } : {}),
        }}
      >
        {/* Scaled canvas content */}
        <div
          className={flatFrame ? "cep-canvas-artboard" : undefined}
          style={{
            width: `${canvasWidth}px`,
            height: `${canvasHeight}px`,
            transform: `scale(${zoom})`,
            transformOrigin: "top left",
            boxShadow: flatFrame
              ? "none"
              : "0 8px 32px rgba(0, 0, 0, 0.12), 0 2px 8px rgba(0, 0, 0, 0.08)",
            borderRadius: flatFrame ? 0 : "8px",
            overflow: flatFrame ? "hidden" : "hidden",
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
