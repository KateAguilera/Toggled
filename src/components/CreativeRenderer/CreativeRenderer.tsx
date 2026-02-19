import { useState, useRef, useCallback, useMemo, useEffect } from "react";
import { CreativeTemplate, TemplateLayer } from "@/config/creativeTemplates";

interface Creative {
  id: string;
  layout_type: string;
  background_image_url: string | null;
  header_text: string | null;
  description_text: string | null;
  cta_text: string | null;
  content_text?: string | null;
  show_header: boolean;
  show_description: boolean;
  show_cta: boolean;
  show_logo: boolean;
  brand_logo_url: string | null;
  header_color: string | null;
  description_color: string | null;
  cta_text_color: string | null;
  cta_bg_color: string | null;
  header_font_size: number | null;
  description_font_size: number | null;
  cta_font_size: number | null;
  font_family: string | null;
}

// Position and size override for a layer
export interface LayerOverride {
  x: number;
  y: number;
  width?: number;
  height?: number;
}

// Map of layer ID to position/size override
export type LayerOverrides = Record<string, LayerOverride>;

interface CreativeRendererProps {
  creative: Creative;
  template: CreativeTemplate;
  brandLogoUrl?: string | null;
  className?: string;
  // Drag-and-drop props
  editable?: boolean;
  layerOverrides?: LayerOverrides;
  layerStyleOverrides?: Record<string, Partial<TemplateLayer>>;
  onLayerDragEnd?: (layerId: string, position: LayerOverride) => void;
  scale?: number; // Scale factor for accurate drag positioning
  // Inline text editing props
  onTextEdit?: (layerId: string, bind: string | null, newText: string) => void;
  textOverrides?: Record<string, string>;
}

/**
 * CreativeRenderer Component
 * 
 * Renders a creative using its template definition (JSON blueprint).
 * Maps template layers to absolutely positioned HTML/CSS elements.
 */
export function CreativeRenderer({ 
  creative, 
  template, 
  brandLogoUrl,
  className = "",
  editable = false,
  layerOverrides = {},
  layerStyleOverrides = {},
  onLayerDragEnd,
  scale = 1,
  onTextEdit,
  textOverrides,
}: CreativeRendererProps) {

  // Selection state
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  
  // Inline text editing state
  const [editingLayerId, setEditingLayerId] = useState<string | null>(null);
  const editingTextRef = useRef<HTMLDivElement | null>(null);
  
  // Drag state
  const [dragState, setDragState] = useState<{
    layerId: string;
    startX: number;
    startY: number;
    initialLayerX: number;
    initialLayerY: number;
  } | null>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number } | null>(null);
  
  // Resize state
  const [resizeState, setResizeState] = useState<{
    layerId: string;
    handle: 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'e' | 'w';
    startX: number;
    startY: number;
    initialWidth: number;
    initialHeight: number;
    initialX: number;
    initialY: number;
  } | null>(null);
  const [resizeOffset, setResizeOffset] = useState<{ 
    deltaWidth: number; 
    deltaHeight: number;
    deltaX: number;
    deltaY: number;
  } | null>(null);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const measureCtx = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    return canvas.getContext('2d');
  }, []);

  const buildFontString = (
    fontSize: number,
    fontFamily: string,
    fontWeight?: number | string,
    fontStyle?: string,
  ) => {
    const weight = fontWeight ? String(fontWeight) : '400';
    const style = fontStyle ? String(fontStyle) : 'normal';
    return `${style} ${weight} ${fontSize}px ${fontFamily}`;
  };

  const measureTextWidth = (
    text: string,
    fontSize: number,
    fontFamily: string,
    fontWeight?: number | string,
    fontStyle?: string,
    letterSpacing?: number,
  ) => {
    if (!measureCtx) return text.length * fontSize * 0.6;
    measureCtx.font = buildFontString(fontSize, fontFamily, fontWeight, fontStyle);
    const baseWidth = measureCtx.measureText(text).width;
    if (!letterSpacing) return baseWidth;
    return baseWidth + Math.max(0, text.length - 1) * letterSpacing;
  };

  const wrapTextToWidth = (
    text: string,
    maxWidth: number,
    fontSize: number,
    fontFamily: string,
    fontWeight?: number | string,
    fontStyle?: string,
    letterSpacing?: number,
  ) => {
    const paragraphs = String(text ?? '').split('\n');
    const lines: string[] = [];

    const pushLine = (line: string) => {
      if (line.length) lines.push(line);
    };

    paragraphs.forEach((paragraph, idx) => {
      const words = paragraph.split(/\s+/).filter(Boolean);
      let line = '';
      words.forEach((word) => {
        const next = line ? `${line} ${word}` : word;
        const width = measureTextWidth(next, fontSize, fontFamily, fontWeight, fontStyle, letterSpacing);
        if (width <= maxWidth || !line) {
          line = next;
          return;
        }
        pushLine(line);
        line = word;
      });
      if (line) pushLine(line);
    });

    return lines;
  };

  const computeLineHeightPx = (fontSize: number, lineHeight?: number) => {
    if (!lineHeight) return fontSize * 1.2;
    if (lineHeight > 10) return lineHeight;
    return lineHeight * fontSize;
  };

  const fitTextToBox = (params: {
    text: string;
    boxWidth: number;
    boxHeight: number;
    fontFamily: string;
    fontWeight?: number | string;
    fontStyle?: string;
    letterSpacing?: number;
    lineHeight?: number;
    minFontSize: number;
    maxFontSize: number;
    maxLines?: number;
  }) => {
    const {
      text,
      boxWidth,
      boxHeight,
      fontFamily,
      fontWeight,
      fontStyle,
      letterSpacing,
      lineHeight,
      minFontSize,
      maxFontSize,
      maxLines,
    } = params;

    let low = Math.floor(minFontSize);
    let high = Math.floor(maxFontSize);
    let bestFontSize = low;
    let bestLines = wrapTextToWidth(text, boxWidth, bestFontSize, fontFamily, fontWeight, fontStyle, letterSpacing);

    const fitsAt = (size: number) => {
      const lines = wrapTextToWidth(text, boxWidth, size, fontFamily, fontWeight, fontStyle, letterSpacing);
      const lineHeightPx = computeLineHeightPx(size, lineHeight);
      const height = lines.length * lineHeightPx;
      const tooManyLines = maxLines ? lines.length > maxLines : false;
      return { fits: height <= boxHeight && !tooManyLines, lines, lineHeightPx };
    };

    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      const result = fitsAt(mid);
      if (result.fits) {
        bestFontSize = mid;
        bestLines = result.lines;
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }

    const finalLineHeight = computeLineHeightPx(bestFontSize, lineHeight);
    return { fontSize: bestFontSize, lines: bestLines, lineHeightPx: finalLineHeight };
  };

  // Check if a layer is draggable (not background layers)
  const isDraggable = (layer: TemplateLayer): boolean => {
    if (!editable) return false;
    // Don't allow dragging background layers
    if (layer.type === 'background') return false;
    if (layer.id === 'bg' || layer.id.includes('bg') || layer.id.includes('gradient')) return false;
    return true;
  };

  // Handle mouse down on a draggable layer
  const handleMouseDown = useCallback((e: React.MouseEvent, layer: TemplateLayer) => {
    if (!isDraggable(layer)) return;
    e.preventDefault();
    e.stopPropagation();

    // Select the layer
    setSelectedLayerId(layer.id);

    const override = layerOverrides[layer.id];
    const currentX = override ? override.x : (layer.x || 0);
    const currentY = override ? override.y : (layer.y || 0);

    setDragState({
      layerId: layer.id,
      startX: e.clientX,
      startY: e.clientY,
      initialLayerX: currentX,
      initialLayerY: currentY,
    });
    setDragOffset({ x: 0, y: 0 });
  }, [layerOverrides, editable]);

  // Handle resize start
  const handleResizeStart = useCallback((
    e: React.MouseEvent, 
    layer: TemplateLayer, 
    handle: 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'e' | 'w'
  ) => {
    e.preventDefault();
    e.stopPropagation();

    const override = layerOverrides[layer.id];
    const currentWidth = override?.width ?? layer.width ?? 100;
    const currentHeight = override?.height ?? layer.height ?? 100;
    const currentX = override?.x ?? layer.x ?? 0;
    const currentY = override?.y ?? layer.y ?? 0;

    setResizeState({
      layerId: layer.id,
      handle,
      startX: e.clientX,
      startY: e.clientY,
      initialWidth: currentWidth,
      initialHeight: currentHeight,
      initialX: currentX,
      initialY: currentY,
    });
    setResizeOffset({ deltaWidth: 0, deltaHeight: 0, deltaX: 0, deltaY: 0 });
  }, [layerOverrides]);

  // Handle mouse move during drag or resize
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    // Handle drag
    if (dragState) {
      e.preventDefault();
      const deltaX = (e.clientX - dragState.startX) / scale;
      const deltaY = (e.clientY - dragState.startY) / scale;
      setDragOffset({ x: deltaX, y: deltaY });
      return;
    }
    
    // Handle resize
    if (resizeState) {
      e.preventDefault();
      const deltaX = (e.clientX - resizeState.startX) / scale;
      const deltaY = (e.clientY - resizeState.startY) / scale;
      
      let newDeltaWidth = 0;
      let newDeltaHeight = 0;
      let newDeltaX = 0;
      let newDeltaY = 0;
      
      // Calculate resize based on handle
      switch (resizeState.handle) {
        case 'se':
          newDeltaWidth = deltaX;
          newDeltaHeight = deltaY;
          break;
        case 'sw':
          newDeltaWidth = -deltaX;
          newDeltaHeight = deltaY;
          newDeltaX = deltaX;
          break;
        case 'ne':
          newDeltaWidth = deltaX;
          newDeltaHeight = -deltaY;
          newDeltaY = deltaY;
          break;
        case 'nw':
          newDeltaWidth = -deltaX;
          newDeltaHeight = -deltaY;
          newDeltaX = deltaX;
          newDeltaY = deltaY;
          break;
        case 'e':
          newDeltaWidth = deltaX;
          break;
        case 'w':
          newDeltaWidth = -deltaX;
          newDeltaX = deltaX;
          break;
        case 's':
          newDeltaHeight = deltaY;
          break;
        case 'n':
          newDeltaHeight = -deltaY;
          newDeltaY = deltaY;
          break;
      }
      
      setResizeOffset({ 
        deltaWidth: newDeltaWidth, 
        deltaHeight: newDeltaHeight,
        deltaX: newDeltaX,
        deltaY: newDeltaY,
      });
    }
  }, [dragState, resizeState, scale]);

  // Handle mouse up to end drag or resize
  const handleMouseUp = useCallback((e: React.MouseEvent) => {
    // Handle drag end
    if (dragState && dragOffset) {
      e.preventDefault();
      const newX = dragState.initialLayerX + dragOffset.x;
      const newY = dragState.initialLayerY + dragOffset.y;

      // Call the callback with the new position
      if (onLayerDragEnd) {
        onLayerDragEnd(dragState.layerId, { x: Math.round(newX), y: Math.round(newY) });
      }

      setDragState(null);
      setDragOffset(null);
      return;
    }
    
    // Handle resize end
    if (resizeState && resizeOffset) {
      e.preventDefault();
      const newWidth = Math.max(20, resizeState.initialWidth + resizeOffset.deltaWidth);
      const newHeight = Math.max(20, resizeState.initialHeight + resizeOffset.deltaHeight);
      const newX = resizeState.initialX + resizeOffset.deltaX;
      const newY = resizeState.initialY + resizeOffset.deltaY;

      // Call the callback with the new size and position
      if (onLayerDragEnd) {
        onLayerDragEnd(resizeState.layerId, { 
          x: Math.round(newX), 
          y: Math.round(newY),
          width: Math.round(newWidth),
          height: Math.round(newHeight),
        });
      }

      setResizeState(null);
      setResizeOffset(null);
      return;
    }
    
    setDragState(null);
    setDragOffset(null);
    setResizeState(null);
    setResizeOffset(null);
  }, [dragState, dragOffset, resizeState, resizeOffset, onLayerDragEnd]);

  // Handle mouse leave to cancel drag/resize
  const handleMouseLeave = useCallback(() => {
    if (dragState) {
      setDragState(null);
      setDragOffset(null);
    }
    if (resizeState) {
      setResizeState(null);
      setResizeOffset(null);
    }
  }, [dragState, resizeState]);

  // Handle click on container to deselect
  const handleContainerClick = useCallback((e: React.MouseEvent) => {
    // Only deselect if clicking directly on the container (not on a layer)
    if (e.target === e.currentTarget) {
      setSelectedLayerId(null);
    }
  }, []);

  // Finish inline text editing and fire callback
  const finishTextEdit = useCallback((layerId: string, bind: string | undefined | null) => {
    const el = editingTextRef.current;
    if (!el) {
      setEditingLayerId(null);
      return;
    }
    const newText = el.innerText?.trim() ?? '';
    setEditingLayerId(null);
    editingTextRef.current = null;
    if (onTextEdit) {
      onTextEdit(layerId, bind ?? null, newText);
    }
  }, [onTextEdit]);

  // Start inline text editing on a layer
  const startTextEdit = useCallback((layerId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setEditingLayerId(layerId);
  }, []);

  // When entering edit mode, focus the contentEditable element and select all text
  useEffect(() => {
    if (!editingLayerId) return;
    // Wait one frame for the ref to attach and contentEditable to render
    const raf = requestAnimationFrame(() => {
      const el = editingTextRef.current;
      if (!el) return;
      el.focus();
      // Select all text so the user can immediately start typing to replace
      const selection = window.getSelection();
      if (selection) {
        const range = document.createRange();
        range.selectNodeContents(el);
        selection.removeAllRanges();
        selection.addRange(range);
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [editingLayerId]);

  // Render selection box with resize handles
  const renderSelectionBox = (layer: TemplateLayer, posX: number, posY: number, width: number, height: number) => {
    if (!editable || selectedLayerId !== layer.id) return null;
    
    const handleSize = 10;
    const handleStyle: React.CSSProperties = {
      position: 'absolute',
      width: `${handleSize}px`,
      height: `${handleSize}px`,
      backgroundColor: '#3b82f6',
      border: '2px solid white',
      borderRadius: '2px',
      zIndex: 10000,
    };

    return (
      <>
        {/* Selection border */}
        <div
          style={{
            position: 'absolute',
            left: `${posX - 2}px`,
            top: `${posY - 2}px`,
            width: `${width + 4}px`,
            height: `${height + 4}px`,
            border: '2px solid #3b82f6',
            borderRadius: '4px',
            pointerEvents: 'none',
            zIndex: 9998,
          }}
        />
        
        {/* Corner handles */}
        <div
          style={{ ...handleStyle, left: `${posX - handleSize/2}px`, top: `${posY - handleSize/2}px`, cursor: 'nw-resize' }}
          onMouseDown={(e) => handleResizeStart(e, layer, 'nw')}
        />
        <div
          style={{ ...handleStyle, left: `${posX + width - handleSize/2}px`, top: `${posY - handleSize/2}px`, cursor: 'ne-resize' }}
          onMouseDown={(e) => handleResizeStart(e, layer, 'ne')}
        />
        <div
          style={{ ...handleStyle, left: `${posX - handleSize/2}px`, top: `${posY + height - handleSize/2}px`, cursor: 'sw-resize' }}
          onMouseDown={(e) => handleResizeStart(e, layer, 'sw')}
        />
        <div
          style={{ ...handleStyle, left: `${posX + width - handleSize/2}px`, top: `${posY + height - handleSize/2}px`, cursor: 'se-resize' }}
          onMouseDown={(e) => handleResizeStart(e, layer, 'se')}
        />
        
        {/* Edge handles */}
        <div
          style={{ ...handleStyle, left: `${posX + width/2 - handleSize/2}px`, top: `${posY - handleSize/2}px`, cursor: 'n-resize' }}
          onMouseDown={(e) => handleResizeStart(e, layer, 'n')}
        />
        <div
          style={{ ...handleStyle, left: `${posX + width/2 - handleSize/2}px`, top: `${posY + height - handleSize/2}px`, cursor: 's-resize' }}
          onMouseDown={(e) => handleResizeStart(e, layer, 's')}
        />
        <div
          style={{ ...handleStyle, left: `${posX - handleSize/2}px`, top: `${posY + height/2 - handleSize/2}px`, cursor: 'w-resize' }}
          onMouseDown={(e) => handleResizeStart(e, layer, 'w')}
        />
        <div
          style={{ ...handleStyle, left: `${posX + width - handleSize/2}px`, top: `${posY + height/2 - handleSize/2}px`, cursor: 'e-resize' }}
          onMouseDown={(e) => handleResizeStart(e, layer, 'e')}
        />
      </>
    );
  };

  /**
   * Resolve a bind string to its value
   * e.g., "creative.header_text" → creative.header_text
   */
  const resolveBind = (bind: string | undefined): any => {
    if (!bind) return null;

    const parts = bind.split('.');
    const root = parts[0];
    const path = parts.slice(1);

    const getByPath = (obj: any, keys: string[]) =>
      keys.reduce((acc, key) => (acc == null ? null : acc[key]), obj);

    if (root === 'creative') {
      return path.length ? getByPath(creative as any, path) : null;
    }
    if (root === 'brand') {
      if (path[0] === 'logo_url') {
        return brandLogoUrl || creative.brand_logo_url;
      }
      return null;
    }
    return null;
  };

  /**
   * Check if a layer should be shown based on its showIfBind
   */
  const shouldShowLayer = (layer: TemplateLayer): boolean => {
    if (!layer.showIfBind) return true;
    const value = resolveBind(layer.showIfBind);
    return Boolean(value);
  };

  /**
   * Render a single layer
   */
  const renderLayer = (layer: TemplateLayer) => {
    // Apply style overrides (non-positional)
    const styleOverride = layerStyleOverrides?.[layer.id] || {};
    const mergedLayer: TemplateLayer = { ...layer, ...styleOverride };
    layer = mergedLayer;

    // Check visibility
    if (!shouldShowLayer(layer)) {
      return null;
    }

    // Calculate position with overrides and drag offset
    const override = layerOverrides[layer.id];
    let posX = override?.x ?? layer.x ?? 0;
    let posY = override?.y ?? layer.y ?? 0;
    let width = override?.width ?? layer.width ?? 100;
    let height = override?.height ?? layer.height ?? 100;

    // Apply drag offset if this layer is being dragged
    if (dragState && dragState.layerId === layer.id && dragOffset) {
      posX = dragState.initialLayerX + dragOffset.x;
      posY = dragState.initialLayerY + dragOffset.y;
    }

    // Apply resize offset if this layer is being resized
    const isBeingResized = resizeState?.layerId === layer.id;
    if (isBeingResized && resizeOffset) {
      width = Math.max(20, resizeState.initialWidth + resizeOffset.deltaWidth);
      height = Math.max(20, resizeState.initialHeight + resizeOffset.deltaHeight);
      posX = resizeState.initialX + resizeOffset.deltaX;
      posY = resizeState.initialY + resizeOffset.deltaY;
    }

    const isBeingDragged = dragState?.layerId === layer.id;
    const isSelected = selectedLayerId === layer.id;
    const canDrag = isDraggable(layer);

    const commonStyles: React.CSSProperties = {
      position: 'absolute',
      left: `${posX}px`,
      top: `${posY}px`,
      width: `${width}px`,
      height: `${height}px`,
      zIndex: isBeingDragged || isBeingResized ? 9999 : layer.zIndex,
      opacity: layer.opacity !== undefined ? layer.opacity : 1,
      transform: layer.rotation !== undefined ? `rotate(${layer.rotation}deg)` : undefined,
      cursor: canDrag ? (isBeingDragged ? 'grabbing' : 'grab') : undefined,
      boxShadow: isBeingDragged || isBeingResized ? '0 8px 32px rgba(0,0,0,0.3)' : undefined,
      transition: (isBeingDragged || isBeingResized) ? 'none' : 'box-shadow 0.2s ease',
      userSelect: canDrag ? 'none' : undefined,
    };

    // Helper to wrap layer content with selection box
    const wrapWithSelection = (content: React.ReactNode) => {
      if (!canDrag) return content;
      return (
        <>
          {content}
          {renderSelectionBox(layer, posX, posY, width, height)}
        </>
      );
    };

    // Background layer
    if (layer.type === 'background') {
      const imageUrl = resolveBind(layer.bind);
      
      // Use fallbackBackgroundColor / backgroundColor from layer or template-based smart fallback
      let fallbackBackground = layer.fallbackBackgroundColor || layer.backgroundColor || '#f0f0f0';
      if (!layer.fallbackBackgroundColor && !imageUrl) {
        if (template.id.includes('teaser')) {
          fallbackBackground = 'linear-gradient(135deg, #fef5f8 0%, #f9e8ed 100%)';
        } else if (template.id.includes('offer')) {
          fallbackBackground = 'linear-gradient(135deg, #fff0f5 0%, #ffe4ec 100%)';
        } else if (template.id.includes('lastcall')) {
          fallbackBackground = 'linear-gradient(135deg, #f5f0f8 0%, #ede4f0 100%)';
        }
      }
      
      return (
        <div
          key={layer.id}
          style={{
            ...commonStyles,
            backgroundImage: imageUrl ? `url(${imageUrl})` : undefined,
            background: imageUrl ? undefined : fallbackBackground,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
      );
    }

    // Shape layer
    if (layer.type === 'shape') {
      // Resolve background color with proper fallback
      let bgColor = layer.backgroundColor;
      let hasBoundColor = false;
      if (layer.backgroundColorBind) {
        const boundColor = resolveBind(layer.backgroundColorBind);
        if (boundColor) {
          bgColor = boundColor;
          hasBoundColor = true; // Brand color was explicitly set
        }
      }
      
      // Resolve border color with proper fallback
      let borderColor = layer.borderColor;
      if (layer.borderColorBind) {
        const boundBorderColor = resolveBind(layer.borderColorBind);
        if (boundBorderColor) {
          borderColor = boundBorderColor;
        } else {
          // If borderColorBind was set but resolved to null, use bgColor
          borderColor = bgColor;
        }
      }
      
      // Use bgColor for border if no explicit border color
      const finalBorderColor = borderColor || bgColor;
      
      // Determine background: bound color overrides gradient, otherwise use gradient or fallback
      let finalBackground: string;
      if (hasBoundColor) {
        // Brand color is set - use it instead of gradient
        finalBackground = bgColor || 'transparent';
      } else {
        // No brand color - use gradient if available, otherwise fallback color
        finalBackground = layer.backgroundGradient || bgColor || 'transparent';
      }
      
      const shapeStyle: React.CSSProperties = {
        ...commonStyles,
        background: finalBackground,
        borderRadius: layer.borderRadius ? `${layer.borderRadius}px` : undefined,
        border: layer.borderWidth 
          ? `${layer.borderWidth}px solid ${finalBorderColor || 'transparent'}`
          : undefined,
        boxShadow: layer.boxShadow,
        // Force visibility
        display: 'block',
        boxSizing: 'border-box',
      };
      
      return wrapWithSelection(
        <div
          key={layer.id}
          data-layer-id={layer.id}
          data-layer-type="shape"
          style={shapeStyle}
          onMouseDown={canDrag ? (e) => handleMouseDown(e, layer) : undefined}
        />
      );
    }

    // Text layer
    if (layer.type === 'text') {
      // Priority: textOverrides (per-layer) > bind (dynamic) > staticText (fallback)
      let text = textOverrides?.[layer.id] ?? resolveBind(layer.bind) ?? layer.staticText;
      if (!text) return null;
      text = String(text);

      // Truncate text if specified
      if (layer.truncate && layer.maxChars) {
        text = text.substring(0, layer.maxChars);
      }

      // Text color priority: textColorBind (dynamic) > textColor (static fallback) > default
      let color = layer.textColor || '#101828'; // Start with static fallback or default
      if (layer.textColorBind) {
        const boundColor = resolveBind(layer.textColorBind);
        if (boundColor) {
          color = boundColor; // Only override if bound color exists
        }
      }
      
      // Smart text handling: reduce font size for long text (unless truncation is enabled)
      let adjustedFontSize = layer.fontSize || 16;
      let adjustedMaxWidth = layer.maxWidth;
      // If lineHeight > 10, treat it as pixels; otherwise as a multiplier
      let adjustedLineHeight: string | number = layer.lineHeight && layer.lineHeight > 10 
        ? `${layer.lineHeight}px` 
        : (layer.lineHeight || 1.2);

      const fontFamily = layer.fontFamily || creative.font_family || 'Inter';
      const letterSpacing = layer.letterSpacing || 0;
      const fitEnabled =
        (layer.minFontSize !== undefined || layer.maxFontSize !== undefined || layer.maxLines !== undefined) &&
        width > 0 &&
        height > 0;

      if (!fitEnabled && !layer.truncate && typeof adjustedLineHeight === 'number') {
        const textLength = text.length;
        if (textLength > 80 && layer.fontSize && layer.fontSize > 24) {
          adjustedFontSize = layer.fontSize * 0.85;
          adjustedLineHeight = Math.max(adjustedLineHeight as number, 1.4);
        } else if (textLength > 50 && layer.fontSize && layer.fontSize > 18) {
          adjustedFontSize = layer.fontSize * 0.9;
          adjustedLineHeight = Math.max(adjustedLineHeight as number, 1.3);
        }
      }

      let scaledFontSize = adjustedFontSize;
      let scaledLineHeight: string | number = adjustedLineHeight;
      let scaledLetterSpacing = layer.letterSpacing !== undefined
        ? `${layer.letterSpacing}px`
        : undefined;

      if (fitEnabled) {
        const minFontSize = layer.minFontSize ?? Math.min(adjustedFontSize, 12);
        const maxFontSize = layer.maxFontSize ?? adjustedFontSize;
        const fitResult = fitTextToBox({
          text,
          boxWidth: width,
          boxHeight: height,
          fontFamily,
          fontWeight: layer.fontWeight,
          fontStyle: layer.fontStyle,
          letterSpacing,
          lineHeight: layer.lineHeight,
          minFontSize,
          maxFontSize,
          maxLines: layer.maxLines,
        });
        scaledFontSize = fitResult.fontSize;
        scaledLineHeight = `${fitResult.lineHeightPx}px`;
        text = fitResult.lines.join('\n');
      } else {
        // Scale font when the layer is resized
        const baseHeight = layer.height ?? height;
        const scaleFactor = baseHeight ? Math.max(0.3, Math.min(height / baseHeight, 3)) : 1;

        scaledFontSize = Math.max(6, Math.min(adjustedFontSize * scaleFactor, 400));

        if (typeof adjustedLineHeight === 'number') {
          scaledLineHeight = adjustedLineHeight * scaleFactor;
        } else if (typeof adjustedLineHeight === 'string' && adjustedLineHeight.endsWith('px')) {
          const pxVal = parseFloat(adjustedLineHeight.replace('px', ''));
          scaledLineHeight = `${Math.max(6, Math.min(pxVal * scaleFactor, 800))}px`;
        }

        scaledLetterSpacing = layer.letterSpacing !== undefined
          ? `${layer.letterSpacing * scaleFactor}px`
          : undefined;
      }

      const textStyle: React.CSSProperties = {
        ...commonStyles,
        fontSize: `${scaledFontSize}px`,
        fontWeight: layer.fontWeight,
        fontStyle: layer.fontStyle,
        lineHeight: scaledLineHeight,
        letterSpacing: scaledLetterSpacing,
        textAlign: layer.textAlign,
        textTransform: layer.textTransform || undefined,
        color: color,
        maxWidth: adjustedMaxWidth ? `${adjustedMaxWidth}px` : undefined,
        fontFamily: fontFamily,
        textShadow: (layer.staticText || layer.noTextShadow) ? undefined : '0 2px 8px rgba(0,0,0,0.3)',
        whiteSpace: fitEnabled ? 'pre-wrap' : undefined,
        display: (layer.maxLines && !fitEnabled) ? '-webkit-box' : 'flex',
        alignItems: layer.verticalAlign === 'center' ? 'center' : 
                   layer.verticalAlign === 'bottom' ? 'flex-end' : 'flex-start',
        justifyContent: layer.horizontalAlign === 'center' ? 'center' : 
                       layer.horizontalAlign === 'right' ? 'flex-end' : 'flex-start',
        padding: layer.paddingX || layer.paddingY 
          ? `${layer.paddingY || 0}px ${layer.paddingX || 0}px` 
          : undefined,
        wordWrap: 'break-word',
        overflowWrap: 'break-word',
      };

      // Add maxLines support (line clamping)
      if (layer.maxLines && !fitEnabled) {
        textStyle.WebkitLineClamp = layer.maxLines;
        textStyle.WebkitBoxOrient = 'vertical';
        textStyle.overflow = 'hidden';
      }

      const isEditing = editingLayerId === layer.id;
      const canInlineEdit = layer.editable !== false && !!onTextEdit;

      if (isEditing) {
        // Remove textShadow in edit mode so cursor is visible
        textStyle.textShadow = 'none';
        // Add edit-mode visual indicator
        textStyle.outline = '2px solid rgba(59,130,246,0.6)';
        textStyle.outlineOffset = '2px';
        textStyle.borderRadius = '2px';
        textStyle.cursor = 'text';
        // Disable line clamping while editing
        textStyle.display = 'flex';
        textStyle.WebkitLineClamp = undefined;
        textStyle.WebkitBoxOrient = undefined;
        textStyle.overflow = undefined;
      } else if (canInlineEdit) {
        textStyle.cursor = 'pointer';
      }

      return wrapWithSelection(
        <div
          key={layer.id}
          ref={isEditing ? (el) => { editingTextRef.current = el; } : undefined}
          style={textStyle}
          contentEditable={isEditing}
          suppressContentEditableWarning={isEditing}
          onClick={canInlineEdit && !isEditing ? (e) => startTextEdit(layer.id, e) : undefined}
          onBlur={isEditing ? () => finishTextEdit(layer.id, layer.bind) : undefined}
          onKeyDown={isEditing ? (e) => {
            if (e.key === 'Escape') {
              e.preventDefault();
              finishTextEdit(layer.id, layer.bind);
            }
          } : undefined}
          onMouseDown={canDrag && !isEditing ? (e) => handleMouseDown(e, layer) : undefined}
        >
          {text}
        </div>
      );
    }

    // Logo layer (treated like image but uses brand/creative logo fallback)
    if (layer.type === 'logo') {
      const logoUrl = resolveBind(layer.bind) || brandLogoUrl || (creative as any).brand_logo_url;

      const logoStyles: React.CSSProperties = {
        ...commonStyles,
        objectFit: layer.objectFit || 'contain',
        borderRadius: layer.borderRadius ? `${layer.borderRadius}px` : undefined,
        opacity: layer.opacity !== undefined ? layer.opacity : 0.9,
        backgroundColor: logoUrl ? undefined : '#eee',
        color: '#444',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '12px',
        fontWeight: 600,
      };

      const content = logoUrl ? (
        <img
          key={layer.id}
          src={logoUrl}
          alt="Logo"
          draggable={false}
          style={logoStyles}
          onMouseDown={canDrag ? (e) => handleMouseDown(e, layer) : undefined}
          onError={(e) => {
            // Fallback to placeholder if the logo fails to load
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
        />
      ) : (
        <div
          key={layer.id}
          style={logoStyles}
          onMouseDown={canDrag ? (e) => handleMouseDown(e, layer) : undefined}
        >
          Logo
        </div>
      );

      return wrapWithSelection(content);
    }

    // Image layer (supports both static and dynamic images)
    if (layer.type === 'image') {
      const imageUrl = layer.staticImageUrl || (layer as any).imageUrl || resolveBind(layer.bind);
      if (!imageUrl) return null;

      return wrapWithSelection(
        <img
          key={layer.id}
          src={imageUrl}
          alt="Creative image"
          draggable={false}
          style={{
            ...commonStyles,
            objectFit: layer.objectFit || 'cover',
            borderRadius: layer.borderRadius ? `${layer.borderRadius}px` : undefined,
          }}
          onMouseDown={canDrag ? (e) => handleMouseDown(e, layer) : undefined}
        />
      );
    }

    // SVG layer (decorative)
    if (layer.type === 'svg') {
      const imageUrl = layer.staticImageUrl || (layer as any).imageUrl || resolveBind(layer.bind);
      if (!imageUrl) return null;

      return wrapWithSelection(
        <img
          key={layer.id}
          src={imageUrl}
          alt="Decorative SVG"
          draggable={false}
          style={{
            ...commonStyles,
            objectFit: layer.objectFit || 'contain',
            borderRadius: layer.borderRadius ? `${layer.borderRadius}px` : undefined,
          }}
          onMouseDown={canDrag ? (e) => handleMouseDown(e, layer) : undefined}
        />
      );
    }

    // SVG layer (decorative vector assets)
    if (layer.type === 'svg') {
      const svgUrl = layer.staticImageUrl || (layer as any).imageUrl;
      if (!svgUrl) return null;

      return wrapWithSelection(
        <img
          key={layer.id}
          src={svgUrl}
          alt="Decorative SVG"
          draggable={false}
          style={{
            ...commonStyles,
            objectFit: layer.objectFit || 'contain',
            borderRadius: layer.borderRadius ? `${layer.borderRadius}px` : undefined,
          }}
          onMouseDown={canDrag ? (e) => handleMouseDown(e, layer) : undefined}
        />
      );
    }

    // SVG layer (decorative overlays)
    if (layer.type === 'svg') {
      const imageUrl = layer.staticImageUrl || (layer as any).imageUrl;
      if (imageUrl) {
        return wrapWithSelection(
          <img
            key={layer.id}
            src={imageUrl}
            alt="SVG layer"
            draggable={false}
            style={{
              ...commonStyles,
              objectFit: layer.objectFit || 'contain',
              borderRadius: layer.borderRadius ? `${layer.borderRadius}px` : undefined,
            }}
            onMouseDown={canDrag ? (e) => handleMouseDown(e, layer) : undefined}
          />
        );
      }

      if (layer.svgContent) {
        return wrapWithSelection(
          <div
            key={layer.id}
            style={{
              ...commonStyles,
              pointerEvents: 'none',
            }}
            dangerouslySetInnerHTML={{ __html: layer.svgContent }}
          />
        );
      }

      return null;
    }

    // Button layer
    if (layer.type === 'button') {
      const text = resolveBind(layer.bind);
      if (!text) return null;

      // Resolve colors with proper fallbacks
      let bgColor = layer.backgroundColor || '#000000';
      if (layer.backgroundColorBind) {
        const boundBgColor = resolveBind(layer.backgroundColorBind);
        if (boundBgColor) bgColor = boundBgColor;
      }
      
      let textColor = layer.textColor || '#FFFFFF';
      if (layer.textColorBind) {
        const boundTextColor = resolveBind(layer.textColorBind);
        if (boundTextColor) textColor = boundTextColor;
      }

      return wrapWithSelection(
        <div
          key={layer.id}
          style={{
            ...commonStyles,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: bgColor,
            color: textColor,
            fontSize: layer.fontSize ? `${layer.fontSize}px` : '16px',
            fontWeight: layer.fontWeight || 600,
            lineHeight: layer.lineHeight || 1,
            letterSpacing: layer.letterSpacing ? `${layer.letterSpacing}px` : '0.5px',
            borderRadius: layer.borderRadius ? `${layer.borderRadius}px` : '8px',
            padding: `${layer.paddingY || 12}px ${layer.paddingX || 24}px`,
            fontFamily: creative.font_family || 'Inter',
            boxShadow: (isBeingDragged || isBeingResized) ? '0 8px 32px rgba(0,0,0,0.3)' : '0 4px 16px rgba(0,0,0,0.15)',
            transition: (isBeingDragged || isBeingResized) ? 'none' : 'all 0.2s ease',
            textTransform: 'uppercase' as const,
          }}
          onMouseDown={canDrag ? (e) => handleMouseDown(e, layer) : undefined}
        >
          {text}
        </div>
      );
    }

    // Logo layer
    if (layer.type === 'logo') {
      const logoUrl = resolveBind(layer.bind) || brandLogoUrl || creative.brand_logo_url;

      if (!logoUrl) {
        return null; // No logo URL available
      }

      return wrapWithSelection(
        <img
          key={layer.id}
          src={logoUrl}
          alt="Brand logo"
          draggable={false}
          style={{
            ...commonStyles,
            objectFit: 'contain',
            filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.3))',
          }}
          onMouseDown={canDrag ? (e) => handleMouseDown(e, layer) : undefined}
        />
      );
    }

    // Fallback: log unhandled layer types
    console.warn('[CreativeRenderer] UNHANDLED layer type:', layer.type, 'for layer:', layer.id);
    return null;
  };

  return (
    <div
      ref={containerRef}
      className={`overflow-hidden ${className}`}
      style={{
        position: 'relative',
        width: `${template.canvasWidth}px`,
        height: `${template.canvasHeight}px`,
        backgroundColor: 'transparent', // Transparent - layers handle their own backgrounds
      }}
      onMouseMove={editable ? handleMouseMove : undefined}
      onMouseUp={editable ? handleMouseUp : undefined}
      onMouseLeave={editable ? handleMouseLeave : undefined}
      onClick={editable ? handleContainerClick : undefined}
    >
      {template.layers.map(layer => renderLayer(layer))}
    </div>
  );
}

