import { useRef, useEffect } from "react";

interface TemplateLayout {
  canvasWidth: number;
  canvasHeight: number;
  backgroundStyle: string;
  backgroundColor: string;
  gradientColors?: string[];
  [key: string]: any;
}

interface TemplatePreviewProps {
  layout: TemplateLayout;
  className?: string;
}

export const TemplatePreview = ({ layout, className = "" }: TemplatePreviewProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Set canvas size
    canvas.width = layout.canvasWidth;
    canvas.height = layout.canvasHeight;

    // Draw background
    if (layout.backgroundStyle === "gradient" && layout.gradientColors) {
      const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
      layout.gradientColors.forEach((color, i) => {
        gradient.addColorStop(i / (layout.gradientColors!.length - 1), color);
      });
      ctx.fillStyle = gradient;
    } else {
      ctx.fillStyle = layout.backgroundColor || "#ffffff";
    }
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Helper function to draw placeholder box
    const drawPlaceholder = (slot: any, label: string, bgColor = "rgba(255, 255, 255, 0.3)") => {
      if (!slot) return;

      // Draw box
      ctx.fillStyle = bgColor;
      ctx.fillRect(slot.x, slot.y, slot.width, slot.height);

      // Draw border
      ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";
      ctx.lineWidth = 2;
      ctx.strokeRect(slot.x, slot.y, slot.width, slot.height);

      // Draw label
      ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
      ctx.font = "bold 16px Inter";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, slot.x + slot.width / 2, slot.y + slot.height / 2);
    };

    // Draw header bar if exists
    if (layout.headerBar) {
      ctx.fillStyle = layout.headerBar.backgroundColor;
      ctx.fillRect(
        layout.headerBar.x,
        layout.headerBar.y,
        layout.headerBar.width,
        layout.headerBar.height
      );
    }

    // Draw all layout slots with labels
    if (layout.mainImage) drawPlaceholder(layout.mainImage, "Main Image", "rgba(103, 126, 234, 0.2)");
    if (layout.secondaryImage) drawPlaceholder(layout.secondaryImage, "Image 2", "rgba(118, 75, 162, 0.2)");
    if (layout.tertiaryImage) drawPlaceholder(layout.tertiaryImage, "Image 3", "rgba(103, 126, 234, 0.15)");
    if (layout.logo) drawPlaceholder(layout.logo, "Logo", "rgba(255, 255, 255, 0.4)");
    if (layout.headline) drawPlaceholder(layout.headline, layout.headline.placeholder || "Headline", "rgba(0, 0, 0, 0.1)");
    if (layout.body) drawPlaceholder(layout.body, layout.body.placeholder || "Body Text", "rgba(0, 0, 0, 0.08)");
    if (layout.cta) drawPlaceholder(layout.cta, layout.cta.placeholder || "CTA", "rgba(103, 126, 234, 0.3)");
    if (layout.textOverlay) drawPlaceholder(layout.textOverlay, layout.textOverlay.placeholder || "Text", "rgba(255, 255, 255, 0.5)");
  }, [layout]);

  return (
    <canvas
      ref={canvasRef}
      className={`max-w-full h-auto ${className}`}
      style={{ aspectRatio: `${layout.canvasWidth} / ${layout.canvasHeight}` }}
    />
  );
};
