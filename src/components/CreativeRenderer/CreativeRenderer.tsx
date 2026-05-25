import { useState, useRef, useCallback } from "react";
import { CreativeTemplate, TemplateLayer } from "@/config/creativeTemplates";
import { getTextColorForBackground, hexToRgba } from "@/lib/utils";

interface Creative {
  id: string;
  layout_type: string;
  background_image_url: string | null;
  image_a_url?: string | null;
  image_b_url?: string | null;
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
}: CreativeRendererProps) {

  // Selection state
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  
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

  const hasImageBackground =
    (typeof creative.background_image_url === 'string' && creative.background_image_url.trim() !== '') ||
    (typeof creative.image_a_url === 'string' && creative.image_a_url.trim() !== '') ||
    (typeof creative.image_b_url === 'string' && creative.image_b_url.trim() !== '');

  /**
   * Resolve a bind string to its value
   * e.g., "creative.header_text" → creative.header_text
   */
  const resolveBind = (bind: string | undefined): any => {
    if (!bind) return null;
    
    const parts = bind.split('.');
    if (parts[0] === 'creative') {
      return (creative as any)[parts[1]];
    }
    if (parts[0] === 'brand') {
      if (parts[1] === 'logo_url') {
        return brandLogoUrl || creative.brand_logo_url;
      }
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
      zIndex:
        isBeingDragged || isBeingResized
          ? 9999
          : layer.type === 'background'
            ? (layer.zIndex ?? 0)
            : Math.max(2, layer.zIndex ?? 0),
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

    // Background layer — use an <img> tag for reliable cross-origin loading,
    // falling back to a CSS background color when no image URL is available.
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
            background: !imageUrl ? fallbackBackground : (layer.fallbackBackgroundColor || '#1a1a2e'),
            overflow: 'hidden',
          }}
        >
          {imageUrl && (
            <img
              src={imageUrl}
              alt=""
              draggable={false}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
              }}
            />
          )}
        </div>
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

      // Resolve gradient from bound color (transparent top → semi-opaque brand bottom)
      let gradientFromBind: string | null = null;
      if (layer.gradientColorBind) {
        const boundColor = resolveBind(layer.gradientColorBind);
        if (boundColor) {
          const rgba = hexToRgba(boundColor, 0.85);
          if (rgba) {
            gradientFromBind = `linear-gradient(0deg, ${rgba} 0%, transparent 40%)`;
          }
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
      
      // Determine background: gradientColorBind > bound color > static gradient > fallback
      let finalBackground: string;
      if (gradientFromBind) {
        finalBackground = gradientFromBind;
      } else if (hasBoundColor) {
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
      // Support both dynamic binding and static text
      let text = layer.staticText || resolveBind(layer.bind);
      if (!text) return null;

      // Truncate text if specified
      if (layer.truncate && layer.maxChars) {
        text = text.substring(0, layer.maxChars);
      }

      // Text color priority: textColorBind (dynamic) > textColor (static fallback) > default
      // Over image backgrounds, ALL text (headline, subheading, CTA) is white; brand only on button bg/accents/logo. Solid uses luminance for header/description.
      let color = layer.textColor || '#101828'; // Start with static fallback or default
      if (layer.textColorBind) {
        const boundColor = resolveBind(layer.textColorBind);
        if (boundColor) {
          const isHeaderOrDescription = layer.textColorBind!.includes('header_color') || layer.textColorBind!.includes('description_color');
          const isAnyTextBind = isHeaderOrDescription || layer.textColorBind!.includes('cta_text_color');
          const backgroundType = hasImageBackground ? 'image' : 'solid';
          color = hasImageBackground && isAnyTextBind
            ? getTextColorForBackground(boundColor, 'image')
            : isHeaderOrDescription
              ? getTextColorForBackground(boundColor, backgroundType)
              : boundColor;
        }
      }
      
      // Smart text handling: reduce font size for long text (unless truncation is enabled)
      let adjustedFontSize = layer.fontSize || 16;
      let adjustedMaxWidth = layer.maxWidth;
      // If lineHeight > 10, treat it as pixels; otherwise as a multiplier
      let adjustedLineHeight: string | number = layer.lineHeight && layer.lineHeight > 10 
        ? `${layer.lineHeight}px` 
        : (layer.lineHeight || 1.2);
      
      if (!layer.truncate && typeof adjustedLineHeight === 'number') {
        const textLength = text.length;
        if (textLength > 80 && layer.fontSize && layer.fontSize > 24) {
          adjustedFontSize = layer.fontSize * 0.85;
          adjustedLineHeight = Math.max(adjustedLineHeight as number, 1.4);
        } else if (textLength > 50 && layer.fontSize && layer.fontSize > 18) {
          adjustedFontSize = layer.fontSize * 0.9;
          adjustedLineHeight = Math.max(adjustedLineHeight as number, 1.3);
        }
      }

      // Scale font when the layer is resized
      const baseWidth = layer.width ?? width;
      const baseHeight = layer.height ?? height;
      const scaleFactor = baseHeight ? Math.max(0.3, Math.min(height / baseHeight, 3)) : 1;

      const scaledFontSize = Math.max(6, Math.min(adjustedFontSize * scaleFactor, 400));

      let scaledLineHeight: string | number = adjustedLineHeight;
      if (typeof adjustedLineHeight === 'number') {
        scaledLineHeight = adjustedLineHeight * scaleFactor;
      } else if (typeof adjustedLineHeight === 'string' && adjustedLineHeight.endsWith('px')) {
        const pxVal = parseFloat(adjustedLineHeight.replace('px', ''));
        scaledLineHeight = `${Math.max(6, Math.min(pxVal * scaleFactor, 800))}px`;
      }

      const scaledLetterSpacing = layer.letterSpacing !== undefined
        ? `${layer.letterSpacing * scaleFactor}px`
        : undefined;

      const textOverImage = hasImageBackground && (layer.textColorBind?.includes('header_color') || layer.textColorBind?.includes('description_color') || layer.textColorBind?.includes('cta_text_color'));
      const isDescriptionOverImage = textOverImage && layer.textColorBind?.includes('description_color');
      const defaultTextShadow = textOverImage
        ? (isDescriptionOverImage ? '0px 1px 6px rgba(0,0,0,0.85)' : '0px 1px 4px rgba(0,0,0,0.6)')
        : (layer.staticText || layer.noTextShadow) ? undefined : '0 2px 8px rgba(0,0,0,0.3)';
      const textShadowValue = layer.textShadow ?? defaultTextShadow;
      const textStyle: React.CSSProperties = {
        ...commonStyles,
        fontSize: `${scaledFontSize}px`,
        fontWeight: layer.fontWeight,
        lineHeight: scaledLineHeight,
        letterSpacing: scaledLetterSpacing,
        textAlign: layer.textAlign,
        textTransform: layer.textTransform || undefined,
        color: color,
        maxWidth: adjustedMaxWidth ? `${adjustedMaxWidth}px` : undefined,
        fontFamily: layer.fontFamily || creative.font_family || 'Inter',
        textShadow: textShadowValue,
        display: layer.maxLines ? '-webkit-box' : 'flex',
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
      if (layer.maxLines) {
        textStyle.WebkitLineClamp = layer.maxLines;
        textStyle.WebkitBoxOrient = 'vertical';
        textStyle.overflow = 'hidden';
      }

      return wrapWithSelection(
        <div
          key={layer.id}
          style={textStyle}
          onMouseDown={canDrag ? (e) => handleMouseDown(e, layer) : undefined}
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
        boxShadow: layer.boxShadow ?? commonStyles.boxShadow,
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

      if (!imageUrl) {
        // Render a visible placeholder so the layout structure is always apparent
        return wrapWithSelection(
          <div
            key={layer.id}
            data-layer-id={layer.id}
            data-layer-type="image-placeholder"
            style={{
              ...commonStyles,
              background: 'linear-gradient(135deg, #2a2a3e 0%, #1a1a2e 100%)',
              borderRadius: layer.borderRadius ? `${layer.borderRadius}px` : undefined,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
            }}
            onMouseDown={canDrag ? (e) => handleMouseDown(e, layer) : undefined}
          >
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <polyline points="21 15 16 10 5 21" />
            </svg>
          </div>
        );
      }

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
        if (boundTextColor) textColor = hasImageBackground ? '#ffffff' : boundTextColor;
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
            textShadow: hasImageBackground ? '0px 1px 4px rgba(0,0,0,0.6)' : undefined,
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
    if (import.meta.env.DEV) {
      console.warn('[CreativeRenderer] UNHANDLED layer type:', layer.type, 'for layer:', layer.id);
    }
    return null;
  };

  const scrimElement = hasImageBackground ? (
    <div
      key="scrim"
      style={{
        position: 'absolute',
        inset: 0,
        background: 'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.35) 30%, rgba(0,0,0,0.5) 100%)',
        pointerEvents: 'none',
        zIndex: 1,
      }}
    />
  ) : null;

  let scrimInserted = false;
  const layerElements = template.layers.flatMap((layer) => {
    const el = renderLayer(layer);
    const insertScrim =
      layer.type === 'background' && hasImageBackground && !scrimInserted;
    if (insertScrim) {
      scrimInserted = true;
      return [el, scrimElement];
    }
    return [el];
  });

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
      {layerElements}
    </div>
  );
}

