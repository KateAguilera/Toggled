import { useEffect, useRef, useState } from 'react';
import { Canvas, Image as FabricImage, Object as FabricObject } from 'fabric';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, Layers, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface Layer {
  id: string;
  type: string;
  url: string;
  bbox: { x: number; y: number; width: number; height: number };
  zIndex: number;
  fabricObject?: FabricObject;
  metadata?: {
    label?: string;
    confidence?: number;
  };
}

interface LayeredEditorProps {
  creative: {
    id: string;
    layers: Layer[];
    canvas_width: number;
    canvas_height: number;
    segmentation_status: string;
  };
  brandSettings: any;
  onSave?: (updates: any) => Promise<void>;
}

export function LayeredEditor({ creative, brandSettings, onSave }: LayeredEditorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fabricCanvasRef = useRef<Canvas | null>(null);
  const [layers, setLayers] = useState<Layer[]>(creative.layers || []);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [layerVisibility, setLayerVisibility] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = new Canvas(canvasRef.current, {
      width: creative.canvas_width,
      height: creative.canvas_height,
      backgroundColor: '#f5f5f5'
    });

    fabricCanvasRef.current = canvas;
    loadLayers(canvas, layers);

    // Selection handler
    canvas.on('selection:created', (e: any) => {
      const obj = e.selected?.[0];
      const layer = layers.find(l => l.fabricObject === obj);
      if (layer) setSelectedLayerId(layer.id);
    });

    canvas.on('selection:cleared', () => {
      setSelectedLayerId(null);
    });

    return () => canvas.dispose();
  }, []);

  const loadLayers = async (canvas: Canvas, layersToLoad: Layer[]) => {
    setLoading(true);
    
    try {
      // Sort by zIndex
      const sortedLayers = [...layersToLoad].sort((a, b) => a.zIndex - b.zIndex);

      for (const layer of sortedLayers) {
        try {
          const img = await FabricImage.fromURL(layer.url, {
            crossOrigin: 'anonymous'
          });

          img.set({
            left: layer.bbox.x,
            top: layer.bbox.y,
            selectable: true,
            hasControls: true,
            hasBorders: true
          });

          // Store reference
          layer.fabricObject = img;
          canvas.add(img);
          
          // Initialize visibility
          setLayerVisibility(prev => ({ ...prev, [layer.id]: true }));

        } catch (error) {
          console.error(`Failed to load layer ${layer.id}:`, error);
          toast({
            title: 'Layer Load Error',
            description: `Failed to load ${layer.metadata?.label || layer.id}`,
            variant: 'destructive'
          });
        }
      }

      canvas.renderAll();
    } finally {
      setLoading(false);
    }
  };

  const toggleLayerVisibility = (layerId: string) => {
    const layer = layers.find(l => l.id === layerId);
    if (!layer || !layer.fabricObject) return;

    const newVisibility = !layerVisibility[layerId];
    layer.fabricObject.visible = newVisibility;
    setLayerVisibility(prev => ({ ...prev, [layerId]: newVisibility }));
    fabricCanvasRef.current?.renderAll();
  };

  const moveLayerUp = (layerId: string) => {
    const layer = layers.find(l => l.id === layerId);
    if (!layer || !layer.fabricObject) return;
    
    fabricCanvasRef.current?.bringForward(layer.fabricObject);
    fabricCanvasRef.current?.renderAll();
  };

  const moveLayerDown = (layerId: string) => {
    const layer = layers.find(l => l.id === layerId);
    if (!layer || !layer.fabricObject) return;
    
    fabricCanvasRef.current?.sendBackwards(layer.fabricObject);
    fabricCanvasRef.current?.renderAll();
  };

  const handleDownload = () => {
    if (!fabricCanvasRef.current) return;

    try {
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
        title: 'Downloaded!',
        description: 'Your creative has been downloaded as PNG.'
      });
    } catch (error) {
      console.error('Download error:', error);
      toast({
        title: 'Download Failed',
        description: 'Failed to download the creative.',
        variant: 'destructive'
      });
    }
  };

  const getLayerTypeColor = (type: string) => {
    switch (type) {
      case 'background':
        return 'bg-accent/20 text-foreground';
      case 'person':
        return 'bg-accent/30 text-foreground';
      case 'object':
        return 'bg-muted text-foreground';
      case 'text_area':
        return 'bg-accent/15 text-foreground';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  if (creative.segmentation_status === 'processing') {
    return (
      <Card className="p-6">
        <div className="flex flex-col items-center justify-center py-12">
          <Loader2 className="w-12 h-12 animate-spin text-accent mb-4" />
          <h3 className="text-lg font-semibold mb-2">Processing Image Layers</h3>
          <p className="text-sm text-muted-foreground">
            AI is extracting editable elements from your image...
          </p>
        </div>
      </Card>
    );
  }

  if (creative.segmentation_status === 'failed') {
    return (
      <Card className="p-6">
        <div className="flex flex-col items-center justify-center py-12">
          <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
            <span className="text-2xl">⚠️</span>
          </div>
          <h3 className="text-lg font-semibold mb-2">Segmentation Failed</h3>
          <p className="text-sm text-muted-foreground">
            Unable to extract layers from the image. The original image is available as a single layer.
          </p>
        </div>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-[1fr_300px] gap-6">
      {/* Canvas */}
      <Card className="p-6">
        <div className="mb-4">
          <h3 className="text-lg font-semibold">Edit Elements</h3>
          <p className="text-sm text-muted-foreground">
            Drag, resize, or reposition each element
          </p>
        </div>
        
        {loading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        )}
        
        <div className={`border rounded-lg overflow-hidden inline-block ${loading ? 'hidden' : ''}`}>
          <canvas ref={canvasRef} />
        </div>
        
        <div className="mt-4 flex gap-2">
          <Button onClick={handleDownload} className="flex-1" disabled={loading}>
            <Download className="w-4 h-4 mr-2" />
            Download PNG
          </Button>
        </div>
      </Card>

      {/* Layers Panel */}
      <Card className="p-4">
        <div className="flex items-center gap-2 mb-4">
          <Layers className="w-4 h-4" />
          <h4 className="font-semibold">Layers</h4>
          <span className="text-xs text-muted-foreground">({layers.length})</span>
        </div>
        
        {layers.length === 0 ? (
          <div className="text-sm text-muted-foreground text-center py-8">
            No layers available
          </div>
        ) : (
          <div className="space-y-2">
            {[...layers].reverse().map((layer) => (
              <div
                key={layer.id}
                className={`p-3 border rounded-lg transition-all ${
                  selectedLayerId === layer.id ? 'border-primary bg-primary/5' : 'border-border'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium truncate">
                        {layer.metadata?.label || layer.type.replace('_', ' ')}
                      </span>
                      <span className={`text-xs px-2 py-0.5 rounded ${getLayerTypeColor(layer.type)}`}>
                        {layer.type}
                      </span>
                    </div>
                    {layer.metadata?.confidence && (
                      <span className="text-xs text-muted-foreground">
                        {Math.round(layer.metadata.confidence * 100)}% confidence
                      </span>
                    )}
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => toggleLayerVisibility(layer.id)}
                    className="shrink-0"
                  >
                    {layerVisibility[layer.id] ? (
                      <Eye className="w-3 h-3" />
                    ) : (
                      <EyeOff className="w-3 h-3" />
                    )}
                  </Button>
                </div>
                <div className="flex gap-1">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => moveLayerUp(layer.id)}
                    className="flex-1 text-xs"
                  >
                    ↑ Forward
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => moveLayerDown(layer.id)}
                    className="flex-1 text-xs"
                  >
                    ↓ Back
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}




