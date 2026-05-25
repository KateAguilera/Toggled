import { useEffect, useRef, useState } from 'react';
import { Canvas, Image as FabricImage, Text as FabricText } from 'fabric';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Download, ExternalLink, RefreshCw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface CreativeEditorProps {
  creative: {
    id: string;
    headline: string;
    subheadline: string;
    body_copy?: string;
    cta_text?: string;
    layout_json: any;
    background_image_url: string;
    aspect_ratio?: string;
  };
  brandSettings: any;
  onSave: (updates: any) => Promise<void>;
  onExportToCanva?: () => void;
}

export function CreativeEditor({ creative, brandSettings, onSave, onExportToCanva }: CreativeEditorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fabricCanvasRef = useRef<any>(null);
  const headlineTextRef = useRef<any>(null);
  const subheadlineTextRef = useRef<any>(null);
  const logoRef = useRef<any>(null);
  
  const { toast } = useToast();
  
  const [headline, setHeadline] = useState(creative.headline || '');
  const [subheadline, setSubheadline] = useState(creative.subheadline || '');
  const [textSize, setTextSize] = useState(72);
  const [textAlign, setTextAlign] = useState<'left' | 'center' | 'right'>('left');
  const [textColor, setTextColor] = useState('#FFFFFF'); // Default to white for good contrast
  const [showLogo, setShowLogo] = useState(true);
  const [logoPosition, setLogoPosition] = useState<'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'>('bottom-right');
  const [isGeneratingBg, setIsGeneratingBg] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Initialize canvas
  useEffect(() => {
    if (!canvasRef.current) return;
    
    // Use brand primary color as fallback background
    const bgColor = brandSettings?.primary_colour || '#4F46E5';
    
    const canvas = new Canvas(canvasRef.current, {
      width: creative.layout_json.canvas.width,
      height: creative.layout_json.canvas.height,
      backgroundColor: bgColor
    });
    
    fabricCanvasRef.current = canvas;
    
    // Load layout from JSON
    loadLayout(canvas, creative);
    
    return () => {
      canvas.dispose();
    };
  }, []);

  // Update headline text when input changes
  useEffect(() => {
    if (headlineTextRef.current) {
      headlineTextRef.current.set('text', headline);
      fabricCanvasRef.current?.renderAll();
    }
  }, [headline]);

  // Update subheadline text when input changes
  useEffect(() => {
    if (subheadlineTextRef.current) {
      subheadlineTextRef.current.set('text', subheadline);
      fabricCanvasRef.current?.renderAll();
    }
  }, [subheadline]);

  // Update text size
  useEffect(() => {
    if (headlineTextRef.current) {
      headlineTextRef.current.set('fontSize', textSize);
      fabricCanvasRef.current?.renderAll();
    }
  }, [textSize]);

  // Update text color
  useEffect(() => {
    if (headlineTextRef.current && subheadlineTextRef.current) {
      headlineTextRef.current.set('fill', textColor);
      subheadlineTextRef.current.set('fill', textColor);
      fabricCanvasRef.current?.renderAll();
    }
  }, [textColor]);

  // Update text alignment
  useEffect(() => {
    if (headlineTextRef.current && subheadlineTextRef.current) {
      headlineTextRef.current.set('textAlign', textAlign);
      subheadlineTextRef.current.set('textAlign', textAlign);
      fabricCanvasRef.current?.renderAll();
    }
  }, [textAlign]);

  // Update logo visibility
  useEffect(() => {
    if (logoRef.current) {
      logoRef.current.set('visible', showLogo);
      fabricCanvasRef.current?.renderAll();
    }
  }, [showLogo]);

  // Update logo position
  useEffect(() => {
    if (logoRef.current && fabricCanvasRef.current) {
      const canvas = fabricCanvasRef.current;
      const logo = logoRef.current;
      const margin = 120;
      
      switch (logoPosition) {
        case 'top-left':
          logo.set({ left: margin, top: margin });
          break;
        case 'top-right':
          logo.set({ left: canvas.width! - logo.width! * logo.scaleX! - margin, top: margin });
          break;
        case 'bottom-left':
          logo.set({ left: margin, top: canvas.height! - logo.height! * logo.scaleY! - margin });
          break;
        case 'bottom-right':
          logo.set({ left: canvas.width! - logo.width! * logo.scaleX! - margin, top: canvas.height! - logo.height! * logo.scaleY! - margin });
          break;
      }
      canvas.renderAll();
    }
  }, [logoPosition]);

  const loadLayout = async (canvas: any, creative: any) => {
    // Load background image if available
    if (creative.background_image_url) {
      try {
        const img = await FabricImage.fromURL(creative.background_image_url, { crossOrigin: 'anonymous' });
        
        img.set({
          left: 0,
          top: 0,
          selectable: false,
          evented: false
        });
        
        // Scale to fit canvas
        const scaleX = canvas.width / img.width;
        const scaleY = canvas.height / img.height;
        img.set({ scaleX, scaleY });
        
        canvas.add(img);
        canvas.sendToBack(img);
        canvas.renderAll();
      } catch (error) {
        console.error('Failed to load background image:', error);
      }
    } else {
      if (import.meta.env.DEV) {
        console.log('No background image, using solid color background');
      }
    }

    // Find headline element in layout
    const headlineElement = creative.layout_json.elements.find((el: any) => el.id === 'headline');
    if (headlineElement) {
      const headlineText = new FabricText(creative.headline, {
        left: headlineElement.position.x,
        top: headlineElement.position.y,
        fontSize: headlineElement.style?.fontSize || 72,
        fontWeight: headlineElement.style?.fontWeight || 'bold',
        fill: headlineElement.style?.color || textColor,
        fontFamily: headlineElement.style?.fontFamily || brandSettings?.font_family || 'Inter',
        textAlign: headlineElement.style?.textAlign || 'left'
      });
      headlineTextRef.current = headlineText;
      canvas.add(headlineText);
    }

    // Find subheadline element in layout
    const subheadlineElement = creative.layout_json.elements.find((el: any) => el.id === 'subheadline');
    if (subheadlineElement) {
      const subheadlineText = new FabricText(creative.subheadline, {
        left: subheadlineElement.position.x,
        top: subheadlineElement.position.y,
        fontSize: subheadlineElement.style?.fontSize || 40,
        fontWeight: subheadlineElement.style?.fontWeight || 'normal',
        fill: subheadlineElement.style?.color || textColor,
        fontFamily: subheadlineElement.style?.fontFamily || brandSettings?.font_family || 'Inter',
        textAlign: subheadlineElement.style?.textAlign || 'left'
      });
      subheadlineTextRef.current = subheadlineText;
      canvas.add(subheadlineText);
    }

    // Add logo if available
    if (brandSettings?.logo_url && showLogo) {
      const logoElement = creative.layout_json.elements.find((el: any) => el.id === 'logo');
      if (logoElement) {
        try {
          const logo = await FabricImage.fromURL(brandSettings.logo_url, { crossOrigin: 'anonymous' });
          
          const targetWidth = logoElement.size?.width || 150;
          const targetHeight = logoElement.size?.height || 150;
          
          logo.set({
            left: logoElement.position.x,
            top: logoElement.position.y,
            scaleX: targetWidth / logo.width,
            scaleY: targetHeight / logo.height
          });
          
          logoRef.current = logo;
          canvas.add(logo);
          canvas.renderAll();
        } catch (error) {
          console.error('Failed to load logo:', error);
        }
      }
    }
  };

  const handleDownloadPNG = () => {
    if (!fabricCanvasRef.current) return;
    
    const dataURL = fabricCanvasRef.current.toDataURL({ 
      format: 'png', 
      quality: 1,
      multiplier: 2 // 2x resolution for better quality
    });
    
    const link = document.createElement('a');
    link.download = `creative-${creative.id}.png`;
    link.href = dataURL;
    link.click();
    
    toast({
      title: 'Downloaded',
      description: 'Your creative has been downloaded as PNG'
    });
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const updates = {
        headline,
        subheadline,
        layout_json: {
          ...creative.layout_json,
          // Update element styles with current values
          elements: creative.layout_json.elements.map((el: any) => {
            if (el.id === 'headline') {
              return {
                ...el,
                content: headline,
                style: { ...el.style, fontSize: textSize, color: textColor, textAlign }
              };
            }
            if (el.id === 'subheadline') {
              return {
                ...el,
                content: subheadline,
                style: { ...el.style, color: textColor, textAlign }
              };
            }
            return el;
          })
        }
      };
      
      await onSave(updates);
      
      toast({
        title: 'Saved',
        description: 'Your changes have been saved'
      });
    } catch (error: any) {
      toast({
        title: 'Save failed',
        description: error.message || 'Failed to save changes',
        variant: 'destructive'
      });
    } finally {
      setIsSaving(false);
    }
  };

  const brandColors = brandSettings?.colours || [brandSettings?.primary_colour, brandSettings?.secondary_colour].filter(Boolean);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-6">
      {/* Canvas */}
      <Card className="p-6 flex items-center justify-center bg-gray-50">
        <div className="relative">
          <canvas ref={canvasRef} className="shadow-lg" />
        </div>
      </Card>
      
      {/* Controls */}
      <Card className="p-6 space-y-6 overflow-y-auto max-h-[800px]">
        <div>
          <h3 className="text-lg font-semibold mb-4">Edit Creative</h3>
        </div>

        <div className="space-y-2">
          <Label htmlFor="headline">Headline</Label>
          <Input 
            id="headline"
            value={headline} 
            onChange={(e) => setHeadline(e.target.value)} 
            placeholder="Enter headline"
          />
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="subheadline">Subheadline</Label>
          <Input 
            id="subheadline"
            value={subheadline} 
            onChange={(e) => setSubheadline(e.target.value)} 
            placeholder="Enter subheadline"
          />
        </div>
        
        <div className="space-y-2">
          <Label>Text Size: {textSize}px</Label>
          <Slider 
            value={[textSize]} 
            onValueChange={([v]) => setTextSize(v)} 
            min={20} 
            max={120} 
            step={4}
          />
        </div>

        <div className="space-y-2">
          <Label>Text Alignment</Label>
          <div className="flex gap-2">
            {(['left', 'center', 'right'] as const).map((align) => (
              <Button
                key={align}
                variant={textAlign === align ? 'default' : 'outline'}
                size="sm"
                onClick={() => setTextAlign(align)}
                className="flex-1"
              >
                {align.charAt(0).toUpperCase() + align.slice(1)}
              </Button>
            ))}
          </div>
        </div>
        
        <div className="space-y-2">
          <Label>Text Color</Label>
          <div className="flex gap-2 flex-wrap">
            {brandColors.map((color: string) => (
              <button
                key={color}
                className="w-10 h-10 rounded border-2 transition-all hover:scale-110"
                style={{ 
                  backgroundColor: color, 
                  borderColor: textColor === color ? '#000' : 'transparent',
                  boxShadow: textColor === color ? '0 0 0 2px #fff, 0 0 0 4px #000' : 'none'
                }}
                onClick={() => setTextColor(color)}
                title={color}
              />
            ))}
          </div>
        </div>

        {brandSettings?.logo_url && (
          <>
            <div className="flex items-center justify-between">
              <Label htmlFor="show-logo">Show Logo</Label>
              <Switch
                id="show-logo"
                checked={showLogo}
                onCheckedChange={setShowLogo}
              />
            </div>

            {showLogo && (
              <div className="space-y-2">
                <Label>Logo Position</Label>
                <div className="grid grid-cols-2 gap-2">
                  {(['top-left', 'top-right', 'bottom-left', 'bottom-right'] as const).map((pos) => (
                    <Button
                      key={pos}
                      variant={logoPosition === pos ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setLogoPosition(pos)}
                    >
                      {pos.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
        
        <div className="pt-4 border-t space-y-3">
          <Button onClick={handleSave} className="w-full" disabled={isSaving}>
            {isSaving ? 'Saving...' : 'Save Changes'}
          </Button>

          <Button onClick={handleDownloadPNG} variant="outline" className="w-full">
            <Download className="w-4 h-4 mr-2" />
            Download PNG
          </Button>
          
          {onExportToCanva && (
            <Button onClick={onExportToCanva} variant="outline" className="w-full">
              <ExternalLink className="w-4 h-4 mr-2" />
              Open in Canva
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}

