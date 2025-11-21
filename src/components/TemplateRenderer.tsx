import { useEffect, useRef } from "react";

interface TemplateRendererProps {
  layout: any;
  assets: {
    logoUrl?: string | null;
    mainImageUrl?: string | null;
    secondaryImageUrl?: string | null;
    tertiaryImageUrl?: string | null;
  };
  content: {
    headline?: string | null;
    body?: string | null;
    ctaText?: string | null;
  };
}

export function TemplateRenderer({ layout, assets, content }: TemplateRendererProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvasRef.current || !layout) return;
    renderTemplate();
  }, [layout, assets, content]);

  const loadImage = (src: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  };

  const renderTemplate = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Set canvas dimensions
    canvas.width = layout.canvasWidth;
    canvas.height = layout.canvasHeight;

    // Draw background
    if (layout.backgroundStyle === "solid") {
      ctx.fillStyle = layout.backgroundColor || "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else if (layout.backgroundStyle === "gradient" && layout.gradientColors?.length === 2) {
      const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      gradient.addColorStop(0, layout.gradientColors[0]);
      gradient.addColorStop(1, layout.gradientColors[1]);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else if (layout.backgroundColor) {
      ctx.fillStyle = layout.backgroundColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    // Draw images
    try {
      if (assets.mainImageUrl && layout.mainImage) {
        const img = await loadImage(assets.mainImageUrl);
        ctx.drawImage(
          img,
          layout.mainImage.x,
          layout.mainImage.y,
          layout.mainImage.width,
          layout.mainImage.height
        );
      }

      if (assets.secondaryImageUrl && layout.secondaryImage) {
        const img = await loadImage(assets.secondaryImageUrl);
        ctx.drawImage(
          img,
          layout.secondaryImage.x,
          layout.secondaryImage.y,
          layout.secondaryImage.width,
          layout.secondaryImage.height
        );
      }

      if (assets.tertiaryImageUrl && layout.tertiaryImage) {
        const img = await loadImage(assets.tertiaryImageUrl);
        ctx.drawImage(
          img,
          layout.tertiaryImage.x,
          layout.tertiaryImage.y,
          layout.tertiaryImage.width,
          layout.tertiaryImage.height
        );
      }

      if (assets.logoUrl && layout.logo) {
        const img = await loadImage(assets.logoUrl);
        ctx.drawImage(
          img,
          layout.logo.x,
          layout.logo.y,
          layout.logo.width,
          layout.logo.height
        );
      }
    } catch (error) {
      console.error("Error loading images:", error);
    }

    // Draw text elements
    if (content.headline && layout.headline) {
      ctx.fillStyle = layout.headline.color || "#000000";
      ctx.font = `${layout.headline.fontSize || 32}px ${layout.headline.fontFamily || "Arial"}`;
      ctx.textAlign = (layout.headline.textAlign || "left") as CanvasTextAlign;
      
      const lines = wrapText(ctx, content.headline, layout.headline.width || 400);
      lines.forEach((line, i) => {
        ctx.fillText(
          line,
          layout.headline.x,
          layout.headline.y + i * (layout.headline.fontSize || 32) * 1.2
        );
      });
    }

    if (content.body && layout.body) {
      ctx.fillStyle = layout.body.color || "#333333";
      ctx.font = `${layout.body.fontSize || 16}px ${layout.body.fontFamily || "Arial"}`;
      ctx.textAlign = (layout.body.textAlign || "left") as CanvasTextAlign;
      
      const lines = wrapText(ctx, content.body, layout.body.width || 400);
      lines.forEach((line, i) => {
        ctx.fillText(
          line,
          layout.body.x,
          layout.body.y + i * (layout.body.fontSize || 16) * 1.4
        );
      });
    }

    if (content.ctaText && layout.cta) {
      // Draw CTA button background
      ctx.fillStyle = layout.cta.backgroundColor || "#0066cc";
      ctx.fillRect(
        layout.cta.x,
        layout.cta.y,
        layout.cta.width || 150,
        layout.cta.height || 40
      );

      // Draw CTA text
      ctx.fillStyle = layout.cta.color || "#ffffff";
      ctx.font = `${layout.cta.fontSize || 18}px ${layout.cta.fontFamily || "Arial"}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(
        content.ctaText,
        layout.cta.x + (layout.cta.width || 150) / 2,
        layout.cta.y + (layout.cta.height || 40) / 2
      );
    }
  };

  const wrapText = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] => {
    const words = text.split(" ");
    const lines: string[] = [];
    let currentLine = words[0];

    for (let i = 1; i < words.length; i++) {
      const word = words[i];
      const width = ctx.measureText(currentLine + " " + word).width;
      if (width < maxWidth) {
        currentLine += " " + word;
      } else {
        lines.push(currentLine);
        currentLine = word;
      }
    }
    lines.push(currentLine);
    return lines;
  };

  return (
    <div className="w-full flex justify-center">
      <canvas
        ref={canvasRef}
        className="max-w-full h-auto border rounded-lg shadow-lg"
        style={{ maxHeight: "600px" }}
      />
    </div>
  );
}
