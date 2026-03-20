import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Loader2 } from "lucide-react";

const IMAGE_TAG_OPTIONS = [
  { value: 'nail_set', label: 'Nail set' },
  { value: 'nail_set_pastel', label: 'Nail set (pastel)' },
  { value: 'nail_set_dark', label: 'Nail set (dark)' },
  { value: 'nail_set_bold', label: 'Nail set (bold)' },
  { value: 'salon_interior', label: 'Salon interior' },
  { value: 'lifestyle', label: 'Lifestyle' },
  { value: 'product', label: 'Product' },
  { value: 'logo_or_ad', label: 'Logo / Ad' },
] as const;

const BRAND_VIBE_OPTIONS = [
  { id: 'clean_minimal', label: 'Clean & Minimal', description: 'Simple, uncluttered, modern' },
  { id: 'bold_striking', label: 'Bold & Striking', description: 'High contrast, impactful' },
  { id: 'soft_feminine', label: 'Soft & Feminine', description: 'Gentle, elegant, pastels' },
  { id: 'fun_playful', label: 'Fun & Playful', description: 'Vibrant, energetic, casual' },
  { id: 'premium_luxury', label: 'Premium & Luxury', description: 'Sophisticated, high-end' },
] as const;

const INDUSTRY_OPTIONS = [
  { id: 'nail_tech', label: 'Nail Technician' },
  { id: 'lash_tech', label: 'Lash Technician' },
  { id: 'brow_artist', label: 'Brow Artist' },
  { id: 'hair_stylist', label: 'Hair Stylist' },
  { id: 'aesthetician', label: 'Aesthetician' },
  { id: 'pmu_artist', label: 'Permanent Makeup Artist' },
  { id: 'other', label: 'Other' },
] as const;

export default function BrandDNA() {
  const { currentWorkspace, refreshWorkspaces } = useWorkspace();
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [mode, setMode] = useState<'manual' | 'ai'>('ai');
  const { toast } = useToast();

  // Brand settings (brand_settings table)
  const [brandVibe, setBrandVibe] = useState<string>('');
  const [primaryColor, setPrimaryColor] = useState('#4F46E5');
  const [secondaryColor, setSecondaryColor] = useState('#7C3AED');
  const [fontPreference, setFontPreference] = useState('');
  const [industry, setIndustry] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [instagramHandle, setInstagramHandle] = useState('');
  const [location, setLocation] = useState('');

  // Manual setup state
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [existingImageTags, setExistingImageTags] = useState<string[]>([]);
  const [colours, setColours] = useState<string[]>(['']);
  const [fonts, setFonts] = useState<string[]>(['']);
  const [tone, setTone] = useState('');
  const [bio, setBio] = useState('');
  const [keywords, setKeywords] = useState<string[]>(['']);
  const [audience, setAudience] = useState('');
  const [competitors, setCompetitors] = useState<string[]>(['']);

  // AI setup state
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [brandDescription, setBrandDescription] = useState('');

  // Load existing data when workspace changes
  useEffect(() => {
    if (currentWorkspace) {
      loadExistingData();
    }
  }, [currentWorkspace]);

  // Load fonts dynamically, cleaning up on unmount
  useEffect(() => {
    const addedLinks: HTMLLinkElement[] = [];
    if (fonts && fonts.length > 0) {
      fonts.forEach((font) => {
        if (font && !font.includes('system') && !document.querySelector(`link[href*="${encodeURIComponent(font)}"]`)) {
          const link = document.createElement('link');
          link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(font)}:wght@400;700&display=swap`;
          link.rel = 'stylesheet';
          document.head.appendChild(link);
          addedLinks.push(link);
        }
      });
    }
    return () => {
      addedLinks.forEach((link) => link.remove());
    };
  }, [fonts]);

  const loadExistingData = async () => {
    if (!currentWorkspace) return;

    try {
      // Load brand settings
      const { data: settingsData } = await supabase
        .from('brand_settings')
        .select('*')
        .eq('workspace_id', currentWorkspace.id)
        .maybeSingle();

      if (settingsData) {
        setBrandVibe(settingsData.brand_vibe || '');
        setPrimaryColor(settingsData.primary_colour || '#4F46E5');
        setSecondaryColor(settingsData.secondary_colour || '#7C3AED');
        setFontPreference(settingsData.font_family || '');
        setIndustry(settingsData.industry || '');
        setBusinessName(settingsData.business_name || '');
        setInstagramHandle(settingsData.instagram_handle || '');
        setLocation(settingsData.location || '');
      }

      // Load brand assets
      const { data: assetsData, error: assetsError } = await supabase
        .from('brand_assets')
        .select('*')
        .eq('workspace_id', currentWorkspace.id)
        .maybeSingle();

      if (assetsError) {
        // No existing brand assets found, will use defaults
      }

      if (assetsData) {
        setColours(assetsData.colours || ['']);
        setFonts(assetsData.fonts || ['']);
        setLogoUrl(assetsData.logo_url);
        setExistingImages(assetsData.images || []);
        setExistingImageTags((assetsData as { image_tags?: string[] }).image_tags || []);
        // Fallback primary/secondary from palette if not in brand_settings
        if (!settingsData?.primary_colour && (assetsData.colours || [])[0]) {
          setPrimaryColor((assetsData.colours as string[])[0]);
        }
        if (!settingsData?.secondary_colour && (assetsData.colours || [])[1]) {
          setSecondaryColor((assetsData.colours as string[])[1]);
        }
        if (!settingsData?.font_family && (assetsData.fonts || [])[0]) {
          setFontPreference((assetsData.fonts as string[])[0]);
        }
      }

      // Load brand voice
      const { data: voiceData, error: voiceError } = await supabase
        .from('brand_voice')
        .select('*')
        .eq('workspace_id', currentWorkspace.id)
        .maybeSingle();

      if (!voiceError && voiceData) {
        setTone(voiceData.tone || '');
        setBio(voiceData.bio || '');
        setKeywords(voiceData.keywords || ['']);
        setAudience(voiceData.audience || '');
        setCompetitors(voiceData.competitors || ['']);
      }
    } catch {
      // Error loading data - defaults will be used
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

      // Start with existing images and tags (preserve AI-generated)
      let finalImageUrls: string[] = [...existingImages];
      let finalImageTags: string[] = [...existingImageTags];

      // Upload additional images if provided, classify each with Vision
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

          // Classify the new image and append tag
          let tag = 'lifestyle';
          try {
            const { data: classifyData } = await supabase.functions.invoke('classify-image-tag', {
              body: { imageUrl: publicUrl },
            });
            if (classifyData?.tag) tag = classifyData.tag;
          } catch {
            // keep lifestyle
          }
          finalImageTags.push(tag);
        }
      }

      if (import.meta.env.DEV) {
        console.log('Saving brand assets:', {
          logo_url: finalLogoUrl,
          images_count: finalImageUrls.length,
          colours_count: colours.filter(c => c.trim()).length,
          fonts_count: fonts.filter(f => f.trim()).length
        });
      }

      // Upsert brand assets
      const { error: assetsError } = await supabase
        .from('brand_assets')
        .upsert({
          workspace_id: currentWorkspace.id,
          logo_url: finalLogoUrl,
          images: finalImageUrls,
          image_tags: finalImageTags,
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

      // Upsert brand_settings with new fields
      const { error: settingsError } = await supabase
        .from('brand_settings')
        .upsert({
          workspace_id: currentWorkspace.id,
          brand_name: businessName || currentWorkspace.name || 'Brand',
          brand_vibe: brandVibe || null,
          primary_colour: primaryColor || null,
          secondary_colour: secondaryColor || null,
          font_family: fontPreference || fonts[0] || null,
          industry: industry || null,
          business_name: businessName || null,
          instagram_handle: instagramHandle || null,
          location: location || null,
        }, { onConflict: 'workspace_id' });

      if (settingsError) throw settingsError;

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

  const handleTagChange = async (imageIndex: number, newTag: string) => {
    if (!currentWorkspace) return;
    const prevTag = existingImageTags[imageIndex] ?? 'lifestyle';
    const nextTags = [...existingImageTags];
    while (nextTags.length <= imageIndex) nextTags.push('lifestyle');
    nextTags[imageIndex] = newTag;
    setExistingImageTags(nextTags);
    const { error } = await supabase
      .from('brand_assets')
      .update({ image_tags: nextTags })
      .eq('workspace_id', currentWorkspace.id);
    if (error) {
      setExistingImageTags((prev) => {
        const reverted = [...prev];
        while (reverted.length <= imageIndex) reverted.push('lifestyle');
        reverted[imageIndex] = prevTag;
        return reverted;
      });
      toast({ title: "Error", description: "Failed to update tag", variant: "destructive" });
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
      if (import.meta.env.DEV) {
        console.log('=== Starting fresh Brand DNA generation ===');
        console.log('Website URL:', websiteUrl);
        console.log('Clearing existing UI state...');
      }
      
      setLogoUrl(null);
      setExistingImages([]);
      setColours(['']);
      setFonts(['']);
      setTone('');
      setBio('');
      setKeywords(['']);
      setAudience('');
      setCompetitors(['']);
      setBrandVibe('');
      setPrimaryColor('#4F46E5');
      setSecondaryColor('#7C3AED');
      setFontPreference('');
      setIndustry('');
      setBusinessName('');
      setInstagramHandle('');
      setLocation('');

      if (import.meta.env.DEV) {
        console.log('Calling generate-brand-dna edge function...');
      }
      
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

      // Log raw response for debugging (new fields: brand_vibe, business_name, instagram_handle, location, tone_of_voice, font_family)
      console.log('=== generate-brand-dna RAW RESPONSE ===', data);

      if (import.meta.env.DEV) {
        console.log('Edge function completed successfully');
        console.log('Generated data preview:', {
          colorsCount: data?.colours?.length || 0,
          fontsCount: data?.fonts?.length || 0,
          hasLogoUrl: !!data?.logo_url,
          imagesCount: data?.images?.length || 0,
          brand_vibe: data?.brand_vibe,
          business_name: data?.business_name,
          instagram_handle: data?.instagram_handle,
          location: data?.location,
          tone_of_voice: data?.tone_of_voice ?? data?.tone,
          font_family: data?.font_family,
          industry: data?.industry
        });
      }

      // Apply response directly to state so UI updates immediately (avoids timing issues with DB reload)
      if (data) {
        if (data.brand_vibe) setBrandVibe(data.brand_vibe);
        if (data.business_name) setBusinessName(data.business_name);
        if (data.instagram_handle) setInstagramHandle(data.instagram_handle);
        if (data.location) setLocation(data.location);
        if (data.industry) setIndustry(data.industry);
        if (data.font_family) setFontPreference(data.font_family);
        if (data.primary_colour) setPrimaryColor(data.primary_colour);
        if (data.secondary_colour) setSecondaryColor(data.secondary_colour);
        if (data.tone_of_voice || data.tone) setTone(data.tone_of_voice || data.tone);
      }

      // Wait a moment for database to fully update
      await new Promise(resolve => setTimeout(resolve, 500));
      
      if (import.meta.env.DEV) {
        console.log('Reloading fresh data from database...');
      }

      // Reload FRESH data from database (after backend has reset and populated it)
      await loadExistingData();
      await refreshWorkspaces();

      if (import.meta.env.DEV) {
        console.log('=== Brand DNA generation complete ===');
      }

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
      <div className="container max-w-4xl py-8">
        <h1 className="text-3xl font-bold mb-2">Brand DNA</h1>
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

        {/* Brand Assets Form */}
        <div className="space-y-6">
          {/* Brand Vibe (required) */}
          <Card>
            <CardHeader>
              <CardTitle>Brand Vibe</CardTitle>
              <CardDescription>Visual style for your creatives</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {BRAND_VIBE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setBrandVibe(opt.id)}
                    className={`p-4 rounded-lg border-2 text-left transition-all ${
                      brandVibe === opt.id
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <p className="font-medium">{opt.label}</p>
                    <p className="text-sm text-muted-foreground mt-1">{opt.description}</p>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Industry (required) */}
          <Card>
            <CardHeader>
              <CardTitle>Industry</CardTitle>
              <CardDescription>Your business type</CardDescription>
            </CardHeader>
            <CardContent>
              <Select value={industry || undefined} onValueChange={setIndustry}>
                <SelectTrigger>
                  <SelectValue placeholder="Select industry" />
                </SelectTrigger>
                <SelectContent>
                  {INDUSTRY_OPTIONS.map((opt) => (
                    <SelectItem key={opt.id} value={opt.id}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {/* Business Name */}
          <Card>
            <CardHeader>
              <CardTitle>Business Name</CardTitle>
              <CardDescription>Name shown on creatives (e.g. B Selfish Nails)</CardDescription>
            </CardHeader>
            <CardContent>
              <Input
                placeholder="B Selfish Nails"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
              />
            </CardContent>
          </Card>

          {/* Instagram Handle */}
          <Card>
            <CardHeader>
              <CardTitle>Instagram Handle</CardTitle>
              <CardDescription>Used on creatives (e.g. @bselfish)</CardDescription>
            </CardHeader>
            <CardContent>
              <Input
                placeholder="@bselfish"
                value={instagramHandle}
                onChange={(e) => setInstagramHandle(e.target.value)}
              />
            </CardContent>
          </Card>

          {/* Location */}
          <Card>
            <CardHeader>
              <CardTitle>Location</CardTitle>
              <CardDescription>City/area for copy (e.g. East London)</CardDescription>
            </CardHeader>
            <CardContent>
              <Input
                placeholder="East London"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </CardContent>
          </Card>

          {/* Primary & Secondary Brand Colours */}
          <Card>
            <CardHeader>
              <CardTitle>Brand Colours</CardTitle>
              <CardDescription>Primary and secondary colours for creatives</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Primary Brand Colour</Label>
                <div className="flex gap-2 items-center">
                  <Input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="h-10 w-14 cursor-pointer p-1"
                  />
                  <Input
                    type="text"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    placeholder="#4F46E5"
                    className="flex-1"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Secondary Brand Colour</Label>
                <div className="flex gap-2 items-center">
                  <Input
                    type="color"
                    value={secondaryColor}
                    onChange={(e) => setSecondaryColor(e.target.value)}
                    className="h-10 w-14 cursor-pointer p-1"
                  />
                  <Input
                    type="text"
                    value={secondaryColor}
                    onChange={(e) => setSecondaryColor(e.target.value)}
                    placeholder="#7C3AED"
                    className="flex-1"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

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
                    {existingImages.map((img, idx) => {
                      const tag = existingImageTags[idx] ?? 'lifestyle';
                      const isLogoOrAd = tag === 'logo_or_ad';
                      const tagLabel = IMAGE_TAG_OPTIONS.find((o) => o.value === tag)?.label ?? tag.replace(/_/g, ' ');
                      return (
                        <div
                          key={idx}
                          className={`rounded border overflow-hidden bg-muted/30 ${isLogoOrAd ? 'opacity-40' : ''}`}
                        >
                          <img src={img} alt={`Brand ${idx + 1}`} className="h-20 w-full object-cover" />
                          <div className="p-1 space-y-0.5">
                            <div className="flex items-center gap-1">
                              <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 shrink-0">
                                {tagLabel}
                              </Badge>
                              <Select value={tag} onValueChange={(v) => handleTagChange(idx, v)}>
                                <SelectTrigger className="h-5 text-[10px] px-1.5 py-0 flex-1 min-w-0 border-muted">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {IMAGE_TAG_OPTIONS.map((opt) => (
                                    <SelectItem key={opt.value} value={opt.value} className="text-xs">
                                      {opt.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            {isLogoOrAd && (
                              <span className="text-[9px] text-muted-foreground block">
                                won&apos;t be used in creatives
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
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

          {/* Font Preference & Brand Fonts */}
          <Card>
            <CardHeader>
              <CardTitle>Brand Fonts</CardTitle>
              <CardDescription>Primary font for creatives (first font) with preview</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Primary Font</Label>
                <Input
                  type="text"
                  placeholder="Font name (e.g., Inter, Roboto)"
                  value={fontPreference || (fonts[0] ?? '')}
                  onChange={(e) => {
                    const v = e.target.value;
                    setFontPreference(v);
                    if (fonts.length > 0) updateArrayField(0, v, setFonts);
                    else setFonts([v]);
                  }}
                />
                {(fontPreference || fonts[0]) && (
                  <div
                    className="p-3 border rounded-md mt-2"
                    style={{ fontFamily: (fontPreference || fonts[0]).trim() || 'inherit' }}
                  >
                    <p className="text-lg">The quick brown fox jumps over the lazy dog</p>
                    <p className="text-sm text-muted-foreground mt-1">{fontPreference || fonts[0]}</p>
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <Label>Additional Fonts</Label>
                {fonts.map((font, index) => (
                  <Input
                    key={index}
                    type="text"
                    placeholder="Font name (e.g., Inter, Roboto)"
                    value={font}
                    onChange={(e) => {
                      updateArrayField(index, e.target.value, setFonts);
                      if (index === 0) setFontPreference(e.target.value);
                    }}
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
      </div>
    </AppLayout>
  );
}
