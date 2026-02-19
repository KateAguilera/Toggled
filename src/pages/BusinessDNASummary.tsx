import { useState, useEffect } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  ArrowLeft, 
  Link2, 
  Pencil, 
  Upload, 
  Sparkles,
  Check,
  X,
  Loader2
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface BrandData {
  brand_name: string;
  logo_url: string | null;
  summary: string | null;
  tone_of_voice: string | null;
  audience: string | null;
  primary_colour: string | null;
  secondary_colour: string | null;
  colours: string[];
  values: string[];
  website_url: string | null;
}

interface BrandAssets {
  logo_url: string | null;
  images: string[];
  colours: string[];
  fonts: string[];
}

interface BrandVoice {
  tone: string | null;
  bio: string | null;
  audience: string | null;
  keywords: string[];
}

interface BrandKit {
  handle: string | null;
  vibe: string | null;
  booking_method: string | null;
  booking_url: string | null;
  services: Array<{ name: string; price: string }>;
}

export default function BusinessDNASummary() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { currentWorkspace } = useWorkspace();
  const { toast } = useToast();
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [brandData, setBrandData] = useState<BrandData | null>(null);
  const [brandAssets, setBrandAssets] = useState<BrandAssets | null>(null);
  const [brandVoice, setBrandVoice] = useState<BrandVoice | null>(null);
  const [brandKit, setBrandKit] = useState<BrandKit | null>(null);
  
  // Editable fields
  const [editingField, setEditingField] = useState<string | null>(null);
  const [tagline, setTagline] = useState("");
  const [brandValues, setBrandValues] = useState<string[]>([]);
  const [brandAesthetic, setBrandAesthetic] = useState<string[]>([]);
  const [toneOfVoice, setToneOfVoice] = useState<string[]>([]);
  const [businessOverview, setBusinessOverview] = useState("");

  const wsId = workspaceId || currentWorkspace?.id;

  useEffect(() => {
    if (wsId) {
      loadBrandData();
    }
  }, [wsId]);

  const loadBrandData = async () => {
    if (!wsId) return;
    setLoading(true);
    
    try {
      // Load brand_settings
      const { data: settings } = await supabase
        .from('brand_settings')
        .select('*')
        .eq('workspace_id', wsId)
        .maybeSingle();
      
      if (settings) {
        setBrandData(settings as BrandData);
        setTagline(settings.summary || "");
        setBrandValues(settings.values || []);
        setBusinessOverview(settings.summary || "");
      }

      // Load brand_assets
      const { data: assets } = await supabase
        .from('brand_assets')
        .select('*')
        .eq('workspace_id', wsId)
        .maybeSingle();
      
      if (assets) {
        setBrandAssets(assets as BrandAssets);
      }

      // Load brand_voice
      const { data: voice } = await supabase
        .from('brand_voice')
        .select('*')
        .eq('workspace_id', wsId)
        .maybeSingle();
      
      if (voice) {
        setBrandVoice(voice as BrandVoice);
        setToneOfVoice(voice.tone ? voice.tone.split(',').map((t: string) => t.trim()) : []);
      }

      // Load brand_kit
      const { data: kit } = await supabase
        .from('brand_kit')
        .select('*')
        .eq('workspace_id', wsId)
        .maybeSingle();
      
      if (kit) {
        setBrandKit(kit as BrandKit);
      }

      // Load workspace for website_url
      const { data: workspace } = await supabase
        .from('workspaces')
        .select('website_url')
        .eq('id', wsId)
        .single();

      if (workspace && brandData) {
        setBrandData(prev => prev ? { ...prev, website_url: workspace.website_url } : null);
      }

    } catch (error) {
      console.error('Error loading brand data:', error);
      toast({
        title: "Error",
        description: "Failed to load brand data",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAndContinue = async () => {
    if (!wsId) return;
    setSaving(true);

    try {
      // Update brand_settings
      await supabase
        .from('brand_settings')
        .update({
          summary: tagline,
          values: brandValues,
        })
        .eq('workspace_id', wsId);

      // Update brand_voice
      await supabase
        .from('brand_voice')
        .upsert({
          workspace_id: wsId,
          tone: toneOfVoice.join(', '),
          bio: businessOverview,
        }, { onConflict: 'workspace_id' });

      toast({
        title: "Saved!",
        description: "Your Business DNA has been saved.",
      });

      // Navigate to dashboard or campaigns
      navigate(`/workspaces/${wsId}/home`);
    } catch (error) {
      console.error('Error saving:', error);
      toast({
        title: "Error",
        description: "Failed to save changes",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  const handleGoBack = () => {
    navigate(-1);
  };

  if (loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </AppLayout>
    );
  }

  const websiteUrl = brandData?.website_url || currentWorkspace?.website_url;
  const colors = brandAssets?.colours || brandData?.colours || [];
  const fonts = brandAssets?.fonts || [];
  const images = brandAssets?.images || [];

  return (
    <AppLayout>
      <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
        {/* Header */}
        <div className="border-b bg-background/80 backdrop-blur-sm sticky top-0 z-10">
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between" /* sticky nav – not PageShell */>
            <Button variant="ghost" onClick={handleGoBack} className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
          </div>
        </div>

        <PageShell className="py-12">
          {/* Title Section */}
          <div className="text-center mb-12">
            <div className="flex justify-center mb-4">
              <Sparkles className="h-8 w-8 text-primary" />
            </div>
            <h1 className="text-2xl font-heading font-bold text-foreground mb-4">
              Your Business DNA
            </h1>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Here is a snapshot of your business that we'll use to create social media campaigns.
              Feel free to edit this at anytime.
            </p>
          </div>

          {/* Main Content Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column */}
            <div className="lg:col-span-2 space-y-6">
              {/* Brand Name + Website */}
              <Card className="overflow-hidden">
                <CardContent className="p-6">
                  <div className="flex items-start gap-6">
                    {/* Logo */}
                    {brandAssets?.logo_url && (
                      <div className="w-24 h-24 rounded-xl overflow-hidden bg-muted flex-shrink-0">
                        <img 
                          src={brandAssets.logo_url} 
                          alt="Logo" 
                          className="w-full h-full object-contain"
                        />
                      </div>
                    )}
                    <div className="flex-1">
                      <h2 className="text-2xl font-bold text-foreground">
                        {brandData?.brand_name || currentWorkspace?.name || "Your Business"}
                      </h2>
                      {websiteUrl && (
                        <div className="flex items-center gap-2 mt-2 text-muted-foreground">
                          <Link2 className="h-4 w-4" />
                          <a 
                            href={websiteUrl} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-sm hover:text-primary transition-colors"
                          >
                            {websiteUrl}
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Fonts */}
              {fonts.length > 0 && (
                <Card>
                  <CardContent className="p-6">
                    <h3 className="text-sm font-medium text-muted-foreground mb-4">Fonts</h3>
                    <div className="flex flex-wrap gap-6">
                      {fonts.slice(0, 3).map((font, index) => (
                        <div key={index} className="text-center">
                          <p 
                            className="text-4xl font-bold mb-2" 
                            style={{ fontFamily: font }}
                          >
                            Aa
                          </p>
                          <p className="text-xs text-muted-foreground">{font}</p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Colors */}
              {colors.length > 0 && (
                <Card>
                  <CardContent className="p-6">
                    <h3 className="text-sm font-medium text-muted-foreground mb-4">Colors</h3>
                    <div className="flex flex-wrap gap-4">
                      {colors.slice(0, 5).map((color, index) => (
                        <div key={index} className="flex flex-col items-center gap-2">
                          <div 
                            className="w-16 h-16 rounded-full shadow-md border"
                            style={{ backgroundColor: color }}
                          />
                          <span className="text-xs text-muted-foreground">{color}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Tagline */}
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-medium text-muted-foreground">Tagline</h3>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8"
                      onClick={() => setEditingField(editingField === 'tagline' ? null : 'tagline')}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </div>
                  {editingField === 'tagline' ? (
                    <Textarea
                      value={tagline}
                      onChange={(e) => setTagline(e.target.value)}
                      className="min-h-[80px]"
                      placeholder="Your brand tagline..."
                    />
                  ) : (
                    <p className="text-lg italic text-primary">
                      {tagline || "Add a memorable tagline for your brand"}
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Brand Values */}
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-medium text-muted-foreground">Brand values</h3>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8"
                      onClick={() => setEditingField(editingField === 'values' ? null : 'values')}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {brandValues.map((value, index) => (
                      <Badge key={index} variant="secondary" className="text-sm py-1 px-3">
                        {value}
                        {editingField === 'values' && (
                          <X 
                            className="h-3 w-3 ml-2 cursor-pointer" 
                            onClick={() => setBrandValues(brandValues.filter((_, i) => i !== index))}
                          />
                        )}
                      </Badge>
                    ))}
                    {brandValues.length === 0 && (
                      <p className="text-muted-foreground text-sm">No brand values added yet</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Brand Aesthetic */}
              <Card>
                <CardContent className="p-6">
                  <h3 className="text-sm font-medium text-muted-foreground mb-4">Brand aesthetic</h3>
                  <div className="flex flex-wrap gap-2">
                    {brandKit?.vibe && (
                      <Badge variant="outline" className="text-sm py-1 px-3 capitalize">
                        {brandKit.vibe}
                      </Badge>
                    )}
                    {brandAesthetic.length === 0 && !brandKit?.vibe && (
                      <p className="text-muted-foreground text-sm">No aesthetic defined yet</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Brand Tone of Voice */}
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-medium text-muted-foreground">Brand tone of voice</h3>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8"
                      onClick={() => setEditingField(editingField === 'tone' ? null : 'tone')}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(brandData?.tone_of_voice || brandVoice?.tone || '').split(',').filter(Boolean).map((tone, index) => (
                      <Badge key={index} variant="secondary" className="text-sm py-1 px-3">
                        {tone.trim()}
                      </Badge>
                    ))}
                    {!brandData?.tone_of_voice && !brandVoice?.tone && (
                      <p className="text-muted-foreground text-sm">No tone of voice defined yet</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Business Overview */}
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-medium text-muted-foreground">Business overview</h3>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8"
                      onClick={() => setEditingField(editingField === 'overview' ? null : 'overview')}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </div>
                  {editingField === 'overview' ? (
                    <Textarea
                      value={businessOverview}
                      onChange={(e) => setBusinessOverview(e.target.value)}
                      className="min-h-[120px]"
                      placeholder="Describe your business..."
                    />
                  ) : (
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {businessOverview || brandVoice?.bio || brandData?.summary || "Add a description of your business"}
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Right Column - Images */}
            <div className="space-y-6">
              <Card className="sticky top-24">
                <CardContent className="p-6">
                  <h3 className="text-sm font-medium text-muted-foreground mb-4">Images</h3>
                  
                  {/* Action buttons */}
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    <Button variant="outline" size="sm" className="gap-2">
                      <Upload className="h-4 w-4" />
                      Upload images
                    </Button>
                    <Button variant="outline" size="sm" className="gap-2">
                      <Sparkles className="h-4 w-4" />
                      Generate images
                    </Button>
                  </div>

                  {/* Images grid */}
                  <ScrollArea className="h-[500px]">
                    <div className="grid grid-cols-2 gap-2">
                      {images.slice(0, 20).map((image, index) => (
                        <div 
                          key={index}
                          className="aspect-square rounded-lg overflow-hidden bg-muted relative group"
                        >
                          <img 
                            src={image} 
                            alt={`Brand image ${index + 1}`}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).style.display = 'none';
                            }}
                          />
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <Button variant="ghost" size="icon" className="text-white">
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                      {images.length === 0 && (
                        <div className="col-span-2 text-center py-12 text-muted-foreground">
                          <p className="text-sm">No images yet</p>
                          <p className="text-xs mt-1">Upload or generate images for your brand</p>
                        </div>
                      )}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Footer CTA */}
          <div className="mt-12 flex items-center justify-between border-t pt-6">
            <p className="text-sm text-muted-foreground">
              Next we'll use your Business DNA to generate social media campaigns
            </p>
            <Button 
              onClick={handleSaveAndContinue}
              disabled={saving}
              size="lg"
              className="gap-2 bg-[#C5D16B] hover:bg-[#b5c15b] text-black"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Check className="h-4 w-4" />
                  Looks good
                </>
              )}
            </Button>
          </div>
        </PageShell>
      </div>
    </AppLayout>
  );
}

