import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { supabase } from "@/integrations/supabase/client";
import { getBrandKit, updateBrandKit } from "@/actions/brandKit";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { PageShell } from "@/components/PageShell";

export default function BrandDNA() {
  const { currentWorkspace, refreshWorkspaces } = useWorkspace();
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [mode, setMode] = useState<'manual' | 'ai'>('ai');
  const { toast } = useToast();

  // Manual setup state
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [colours, setColours] = useState<string[]>(['']);
  const [fonts, setFonts] = useState<string[]>(['']);
  const [tone, setTone] = useState('');
  const [bio, setBio] = useState('');
  const [keywords, setKeywords] = useState<string[]>(['']);
  const [audience, setAudience] = useState('');
  const [competitors, setCompetitors] = useState<string[]>(['']);

  // Brand Kit state (V1)
  const [brandKitSaving, setBrandKitSaving] = useState(false);
  const [brandHandle, setBrandHandle] = useState('');
  const [locationEnabled, setLocationEnabled] = useState(false);
  const [locationText, setLocationText] = useState('');
  const [bookingMethod, setBookingMethod] = useState('');
  const [bookingUrl, setBookingUrl] = useState('');
  const [servicesJson, setServicesJson] = useState('[]');
  const [vibe, setVibe] = useState('');

  // AI setup state
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [brandDescription, setBrandDescription] = useState('');

  // Load existing data when workspace changes
  useEffect(() => {
    if (currentWorkspace) {
      loadExistingData();
    }
  }, [currentWorkspace]);

  // Load fonts dynamically
  useEffect(() => {
    if (fonts && fonts.length > 0) {
      fonts.forEach((font) => {
        if (font && !font.includes('system') && !document.querySelector(`link[href*="${encodeURIComponent(font)}"]`)) {
          const link = document.createElement('link');
          link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(font)}:wght@400;700&display=swap`;
          link.rel = 'stylesheet';
          document.head.appendChild(link);
        }
      });
    }
  }, [fonts]);

  const loadExistingData = async () => {
    if (!currentWorkspace) return;

    try {
      console.log('Loading existing Brand DNA data for workspace:', currentWorkspace.id);
      
      // Load brand assets
      const { data: assetsData, error: assetsError } = await supabase
        .from('brand_assets')
        .select('*')
        .eq('workspace_id', currentWorkspace.id)
        .maybeSingle();

      if (assetsError) {
        console.log('No existing brand assets found or error:', assetsError);
      }

      if (assetsData) {
        console.log('Loaded brand assets:', {
          colorsCount: assetsData.colours?.length || 0,
          fontsCount: assetsData.fonts?.length || 0,
          hasLogo: !!assetsData.logo_url,
          imagesCount: assetsData.images?.length || 0
        });
        setColours(assetsData.colours || ['']);
        setFonts(assetsData.fonts || ['']);
        setLogoUrl(assetsData.logo_url);
        setExistingImages(assetsData.images || []);
      } else {
        console.log('No brand assets data returned');
      }

      // Load brand voice
      const { data: voiceData, error: voiceError } = await supabase
        .from('brand_voice')
        .select('*')
        .eq('workspace_id', currentWorkspace.id)
        .maybeSingle();

      if (voiceError) {
        console.log('No existing brand voice found or error:', voiceError);
      }

      if (voiceData) {
        console.log('Loaded brand voice:', {
          hasTone: !!voiceData.tone,
          hasBio: !!voiceData.bio,
          keywordsCount: voiceData.keywords?.length || 0,
          hasAudience: !!voiceData.audience
        });
        setTone(voiceData.tone || '');
        setBio(voiceData.bio || '');
        setKeywords(voiceData.keywords || ['']);
        setAudience(voiceData.audience || '');
        setCompetitors(voiceData.competitors || ['']);
      } else {
        console.log('No brand voice data returned');
      }

      const brandKit = await getBrandKit(currentWorkspace.id);
      if (brandKit) {
        setBrandHandle(brandKit.handle || '');
        setLocationEnabled(Boolean(brandKit.location_enabled));
        setLocationText(brandKit.location_text || '');
        setBookingMethod(brandKit.booking_method || '');
        setBookingUrl(brandKit.booking_url || '');
        setServicesJson(JSON.stringify(brandKit.services ?? [], null, 2));
        setVibe(brandKit.vibe || '');
      } else {
        setBrandHandle('');
        setLocationEnabled(false);
        setLocationText('');
        setBookingMethod('');
        setBookingUrl('');
        setServicesJson('[]');
        setVibe('');
      }
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const handleManualSave = async () => {
    if (!currentWorkspace) return;

    try {
      setLoading(true);

      // Start with existing logo URL (preserve AI-generated logo)
      let finalLogoUrl = logoUrl;

      // Upload logo if a new file is provided
      if (logoFile) {
        const fileExt = logoFile.name.split('.').pop();
        const fileName = `${currentWorkspace.id}/logo.${fileExt}`;
        
        const { error: uploadError } = await supabase.storage
          .from('brand-assets')
          .upload(fileName, logoFile, { upsert: true });

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('brand-assets')
          .getPublicUrl(fileName);
        
        finalLogoUrl = publicUrl;
      }

      // Start with existing images (preserve AI-generated images)
      let finalImageUrls: string[] = [...existingImages];

      // Upload additional images if provided
      for (const file of imageFiles) {
        const fileExt = file.name.split('.').pop();
        const fileName = `${currentWorkspace.id}/images/${Date.now()}-${Math.random()}.${fileExt}`;
        
        const { error: uploadError } = await supabase.storage
          .from('brand-assets')
          .upload(fileName, file);

        if (!uploadError) {
          const { data: { publicUrl } } = supabase.storage
            .from('brand-assets')
            .getPublicUrl(fileName);
          finalImageUrls.push(publicUrl);
        }
      }

      console.log('Saving brand assets:', {
        logo_url: finalLogoUrl,
        images_count: finalImageUrls.length,
        colours_count: colours.filter(c => c.trim()).length,
        fonts_count: fonts.filter(f => f.trim()).length
      });

      // Upsert brand assets
      const { error: assetsError } = await supabase
        .from('brand_assets')
        .upsert({
          workspace_id: currentWorkspace.id,
          logo_url: finalLogoUrl,
          images: finalImageUrls,
          colours: colours.filter(c => c.trim()),
          fonts: fonts.filter(f => f.trim())
        }, { onConflict: 'workspace_id' });

      if (assetsError) throw assetsError;

      // Upsert brand voice
      const { error: voiceError } = await supabase
        .from('brand_voice')
        .upsert({
          workspace_id: currentWorkspace.id,
          tone: tone || null,
          bio: bio || null,
          keywords: keywords.filter(k => k.trim()),
          audience: audience || null,
          competitors: competitors.filter(c => c.trim())
        }, { onConflict: 'workspace_id' });

      if (voiceError) throw voiceError;

      await refreshWorkspaces();

      // Clear file inputs after successful save
      setLogoFile(null);
      setImageFiles([]);

      // Reload data to reflect saved state
      await loadExistingData();

      toast({
        title: "Success",
        description: "Brand DNA saved successfully"
      });
    } catch (error: any) {
      console.error('Error saving:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to save Brand DNA",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const parseServicesJson = () => {
    if (!servicesJson.trim()) return [];
    try {
      const parsed = JSON.parse(servicesJson);
      if (parsed === null || typeof parsed !== "object") {
        throw new Error("Services JSON must be an object or array");
      }
      return parsed;
    } catch (error: any) {
      toast({
        title: "Invalid services JSON",
        description: error?.message || "Please provide valid JSON",
        variant: "destructive",
      });
      return null;
    }
  };

  const handleBrandKitSave = async () => {
    if (!currentWorkspace) return;

    const parsedServices = parseServicesJson();
    if (parsedServices === null) return;

    try {
      setBrandKitSaving(true);
      const saved = await updateBrandKit(currentWorkspace.id, {
        handle: brandHandle || null,
        location_enabled: locationEnabled,
        location_text: locationEnabled ? locationText || null : null,
        booking_method: bookingMethod || null,
        booking_url: bookingUrl || null,
        services: parsedServices,
        vibe: vibe || null,
      });

      if (saved) {
        setBrandHandle(saved.handle || "");
        setLocationEnabled(Boolean(saved.location_enabled));
        setLocationText(saved.location_text || "");
        setBookingMethod(saved.booking_method || "");
        setBookingUrl(saved.booking_url || "");
        setServicesJson(JSON.stringify(saved.services ?? [], null, 2));
        setVibe(saved.vibe || "");
      }

      toast({
        title: "Success",
        description: "Brand Kit saved successfully",
      });
    } catch (error: any) {
      console.error("Error saving Brand Kit:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to save Brand Kit",
        variant: "destructive",
      });
    } finally {
      setBrandKitSaving(false);
    }
  };

  const handleAISetup = async () => {
    if (!currentWorkspace || (!websiteUrl && !brandDescription)) {
      toast({
        title: "Error",
        description: "Please provide either a website URL or brand description",
        variant: "destructive"
      });
      return;
    }

    try {
      setAiLoading(true);

      // Clear all existing state before generating new data
      console.log('=== Starting fresh Brand DNA generation ===');
      console.log('Website URL:', websiteUrl);
      console.log('Clearing existing UI state...');
      
      setLogoUrl(null);
      setExistingImages([]);
      setColours(['']);
      setFonts(['']);
      setTone('');
      setBio('');
      setKeywords(['']);
      setAudience('');
      setCompetitors(['']);

      console.log('Calling generate-brand-dna edge function...');
      
      // Call edge function - it will handle database reset and fresh generation
      const { data, error } = await supabase.functions.invoke('generate-brand-dna', {
        body: {
          workspace_id: currentWorkspace.id,
          website_url: websiteUrl || null,
          brand_description: brandDescription || null
        }
      });

      if (error) {
        console.error('Edge function error:', error);
        throw error;
      }

      console.log('Edge function completed successfully');
      console.log('Generated data preview:', {
        colorsCount: data?.colours?.length || 0,
        fontsCount: data?.fonts?.length || 0,
        hasLogoUrl: !!data?.logo_url,
        imagesCount: data?.images?.length || 0
      });

      // Wait a moment for database to fully update
      await new Promise(resolve => setTimeout(resolve, 500));
      
      console.log('Reloading fresh data from database...');

      // Reload FRESH data from database (after backend has reset and populated it)
      await loadExistingData();
      await refreshWorkspaces();

      console.log('=== Brand DNA generation complete ===');

      toast({
        title: "Success",
        description: "Brand DNA generated with AI - all data has been refreshed"
      });
    } catch (error: any) {
      console.error('=== AI generation error ===', error);
      toast({
        title: "Error",
        description: error.message || "Failed to generate Brand DNA",
        variant: "destructive"
      });
    } finally {
      setAiLoading(false);
    }
  };

  const addArrayField = (setter: React.Dispatch<React.SetStateAction<string[]>>) => {
    setter(prev => [...prev, '']);
  };

  const updateArrayField = (index: number, value: string, setter: React.Dispatch<React.SetStateAction<string[]>>) => {
    setter(prev => prev.map((item, i) => i === index ? value : item));
  };

  return (
    <AppLayout>
      <PageShell variant="narrow">
        <h1 className="text-2xl font-heading font-bold">Brand DNA</h1>
        <p className="text-muted-foreground mb-8">
          Define your brand's identity and personality
        </p>

        {/* Mode Toggle */}
        <Card className="mb-8">
          <CardContent className="pt-6">
            <div className="flex gap-2 p-1 bg-muted rounded-lg w-fit">
              <Button
                variant={mode === 'manual' ? 'default' : 'ghost'}
                onClick={() => setMode('manual')}
                className="flex-1"
              >
                Manual Mode
              </Button>
              <Button
                variant={mode === 'ai' ? 'default' : 'ghost'}
                onClick={() => setMode('ai')}
                className="flex-1"
              >
                AI Mode
              </Button>
            </div>
            <p className="text-sm text-muted-foreground mt-3">
              {mode === 'manual' 
                ? 'Upload your own logo, images, colors, and define your brand manually'
                : 'Automatically extract brand colors, fonts, images, and voice from your website'
              }
            </p>
          </CardContent>
        </Card>

        {/* AI Generation Section - Only shown in AI mode */}
        {mode === 'ai' && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Generate with AI</CardTitle>
              <CardDescription>
                Enter your website URL to automatically extract brand DNA (colors, fonts, images, logo, tone)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex gap-2">
                  <Input
                    type="url"
                    placeholder="www.example.com"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    className="flex-1"
                  />
                  <Button 
                    onClick={handleAISetup}
                    disabled={aiLoading || !websiteUrl}
                  >
                    {aiLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      'Generate Brand DNA'
                    )}
                  </Button>
                </div>
                <div className="text-xs text-muted-foreground bg-muted p-3 rounded-md">
                  <strong>What AI will extract:</strong>
                  <ul className="list-disc list-inside mt-2 space-y-1">
                    <li>Brand logo (from header/nav)</li>
                    <li>Brand colors (from CSS and design)</li>
                    <li>Typography / Fonts (from styles)</li>
                    <li>Brand images (hero images, lifestyle photos - NOT logos)</li>
                    <li>Tone of voice (from website copy)</li>
                    <li>Target audience and keywords</li>
                  </ul>
                  <p className="mt-2"><strong>Note:</strong> Each generation completely overwrites previous data with fresh results.</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Manual Mode Notice */}
        {mode === 'manual' && (
          <Card className="mb-6 border-primary/20 bg-primary/5">
            <CardContent className="pt-6">
              <p className="text-sm font-medium">
                📝 Manual Mode Active
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Upload your brand assets below and click "Save Brand DNA" when ready.
                {logoUrl || existingImages.length > 0 ? ' You can keep AI-generated assets or replace them with your own.' : ''}
              </p>
            </CardContent>
          </Card>
        )}

        {/* Brand Kit (V1) */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Brand Kit (V1)</CardTitle>
            <CardDescription>
              Core business details used for campaign generation
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <p className="text-sm font-medium">Handle</p>
              <Input
                type="text"
                placeholder="@yourhandle"
                value={brandHandle}
                onChange={(e) => setBrandHandle(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">Vibe</p>
              <Select value={vibe} onValueChange={setVibe}>
                <SelectTrigger>
                  <SelectValue placeholder="Select vibe" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="clean">Clean</SelectItem>
                  <SelectItem value="luxury">Luxury</SelectItem>
                  <SelectItem value="girly">Girly</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <p className="text-sm font-medium">Booking method</p>
                <Input
                  type="text"
                  placeholder="e.g. DM, Call, Online"
                  value={bookingMethod}
                  onChange={(e) => setBookingMethod(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <p className="text-sm font-medium">Booking link</p>
                <Input
                  type="url"
                  placeholder="https://"
                  value={bookingUrl}
                  onChange={(e) => setBookingUrl(e.target.value)}
                />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Show location line</p>
                <p className="text-xs text-muted-foreground">
                  Include a location label in posts
                </p>
              </div>
              <Switch
                checked={locationEnabled}
                onCheckedChange={setLocationEnabled}
              />
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">Location text</p>
              <Input
                type="text"
                placeholder="e.g. New York, NY"
                value={locationText}
                onChange={(e) => setLocationText(e.target.value)}
                disabled={!locationEnabled}
              />
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">Services + prices (JSON)</p>
              <Textarea
                value={servicesJson}
                onChange={(e) => setServicesJson(e.target.value)}
                rows={5}
                placeholder='[{"name":"Consultation","price":"$50"}]'
              />
              <p className="text-xs text-muted-foreground">
                Example: <code>{`[{"name":"Consultation","price":"$50"}]`}</code>
              </p>
            </div>

            <Button
              onClick={handleBrandKitSave}
              disabled={brandKitSaving || !currentWorkspace}
              size="lg"
              className="w-full"
            >
              {brandKitSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Brand Kit
            </Button>
          </CardContent>
        </Card>

        {/* Brand Assets Form */}
        <div className="space-y-6">
          {/* Logo Upload */}
          <Card>
            <CardHeader>
              <CardTitle>Logo</CardTitle>
              <CardDescription>
                {mode === 'manual' 
                  ? 'Upload your brand logo' 
                  : 'AI-generated logo or upload your own to override'
                }
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {logoUrl && (
                <div className="mb-4">
                  <p className="text-sm text-muted-foreground mb-2">Current Logo:</p>
                  <img src={logoUrl} alt="Brand logo" className="max-h-24 object-contain" />
                </div>
              )}
              <Input
                type="file"
                accept="image/*"
                onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
              />
            </CardContent>
          </Card>

          {/* Brand Images */}
          <Card>
            <CardHeader>
              <CardTitle>Brand Images</CardTitle>
              <CardDescription>
                {mode === 'manual'
                  ? 'Upload lifestyle/hero images that represent your brand (NOT logos)'
                  : 'AI-extracted brand images (hero images, lifestyle photos - logos are separate above)'
                }
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {existingImages && existingImages.length > 0 && (
                <div className="mb-4">
                  <p className="text-sm text-muted-foreground mb-2">Current Images:</p>
                  <div className="grid grid-cols-3 gap-2">
                    {existingImages.map((img, idx) => (
                      <img key={idx} src={img} alt={`Brand ${idx + 1}`} className="h-24 w-full object-cover rounded" />
                    ))}
                  </div>
                </div>
              )}
              <Input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => setImageFiles(Array.from(e.target.files || []))}
              />
            </CardContent>
          </Card>

          {/* Colors */}
          <Card>
            <CardHeader>
              <CardTitle>Brand Colors</CardTitle>
              <CardDescription>
                {mode === 'manual'
                  ? 'Add your brand color palette (hex codes)'
                  : 'AI-extracted colors or add your own'
                }
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {colours.length > 0 && colours[0] && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {colours.map((color, index) => (
                    color && (
                      <div
                        key={index}
                        className="w-12 h-12 rounded-full border-2 border-border shadow-sm"
                        style={{ backgroundColor: color }}
                        title={color}
                      />
                    )
                  ))}
                </div>
              )}
              <div className="space-y-2">
                {colours.map((color, index) => (
                  <Input
                    key={index}
                    type="text"
                    placeholder="#000000 or rgb(0,0,0)"
                    value={color}
                    onChange={(e) => updateArrayField(index, e.target.value, setColours)}
                  />
                ))}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => addArrayField(setColours)}
                >
                  Add Color
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Fonts */}
          <Card>
            <CardHeader>
              <CardTitle>Brand Fonts</CardTitle>
              <CardDescription>Your brand typography</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {fonts.length > 0 && fonts[0] && (
                <div className="space-y-2 mb-4">
                  {fonts.map((font, index) => (
                    font && (
                      <div
                        key={index}
                        className="p-3 border rounded-md"
                        style={{ fontFamily: font }}
                      >
                        <p className="text-lg">The quick brown fox jumps over the lazy dog</p>
                        <p className="text-sm text-muted-foreground mt-1">{font}</p>
                      </div>
                    )
                  ))}
                </div>
              )}
              <div className="space-y-2">
                {fonts.map((font, index) => (
                  <Input
                    key={index}
                    type="text"
                    placeholder="Font name (e.g., Inter, Roboto)"
                    value={font}
                    onChange={(e) => updateArrayField(index, e.target.value, setFonts)}
                  />
                ))}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => addArrayField(setFonts)}
                >
                  Add Font
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Tone of Voice */}
          <Card>
            <CardHeader>
              <CardTitle>Tone of Voice</CardTitle>
              <CardDescription>Describe your brand's communication style</CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                placeholder="E.g., Professional, friendly, innovative..."
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                rows={3}
              />
            </CardContent>
          </Card>

          {/* Bio */}
          <Card>
            <CardHeader>
              <CardTitle>Brand Bio</CardTitle>
              <CardDescription>Short description of your brand</CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                placeholder="Tell us about your brand..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={4}
              />
            </CardContent>
          </Card>

          {/* Keywords */}
          <Card>
            <CardHeader>
              <CardTitle>Keywords</CardTitle>
              <CardDescription>Words that define your brand</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {keywords.map((keyword, index) => (
                <Input
                  key={index}
                  type="text"
                  placeholder="Keyword"
                  value={keyword}
                  onChange={(e) => updateArrayField(index, e.target.value, setKeywords)}
                />
              ))}
              <Button
                variant="outline"
                size="sm"
                onClick={() => addArrayField(setKeywords)}
              >
                Add Keyword
              </Button>
            </CardContent>
          </Card>

          {/* Target Audience */}
          <Card>
            <CardHeader>
              <CardTitle>Target Audience</CardTitle>
              <CardDescription>Who is your brand for?</CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                placeholder="Describe your target audience..."
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                rows={3}
              />
            </CardContent>
          </Card>

          {/* Competitors */}
          <Card>
            <CardHeader>
              <CardTitle>Competitors</CardTitle>
              <CardDescription>List your main competitors</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {competitors.map((competitor, index) => (
                <Input
                  key={index}
                  type="text"
                  placeholder="Competitor name"
                  value={competitor}
                  onChange={(e) => updateArrayField(index, e.target.value, setCompetitors)}
                />
              ))}
              <Button
                variant="outline"
                size="sm"
                onClick={() => addArrayField(setCompetitors)}
              >
                Add Competitor
              </Button>
            </CardContent>
          </Card>

          <Button
            onClick={handleManualSave}
            disabled={loading || (mode === 'ai' && aiLoading)}
            size="lg"
            className="w-full"
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Brand DNA
          </Button>
        </div>
      </PageShell>
    </AppLayout>
  );
}
