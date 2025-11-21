import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Upload } from "lucide-react";

export default function BrandDNA() {
  const { currentWorkspace, refreshWorkspaces } = useWorkspace();
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const { toast } = useToast();

  // Manual setup state
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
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

  useEffect(() => {
    if (currentWorkspace) {
      loadExistingData();
    }
  }, [currentWorkspace]);

  const loadExistingData = async () => {
    if (!currentWorkspace) return;

    try {
      // Load brand assets
      const { data: assetsData } = await supabase
        .from('brand_assets')
        .select('*')
        .eq('workspace_id', currentWorkspace.id)
        .single();

      if (assetsData) {
        setColours(assetsData.colours || ['']);
        setFonts(assetsData.fonts || ['']);
      }

      // Load brand voice
      const { data: voiceData } = await supabase
        .from('brand_voice')
        .select('*')
        .eq('workspace_id', currentWorkspace.id)
        .single();

      if (voiceData) {
        setTone(voiceData.tone || '');
        setBio(voiceData.bio || '');
        setKeywords(voiceData.keywords || ['']);
        setAudience(voiceData.audience || '');
        setCompetitors(voiceData.competitors || ['']);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const handleManualSave = async () => {
    if (!currentWorkspace) return;

    try {
      setLoading(true);

      let logoUrl = null;

      // Upload logo if provided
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
        
        logoUrl = publicUrl;
      }

      // Upload additional images
      const imageUrls: string[] = [];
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
          imageUrls.push(publicUrl);
        }
      }

      // Upsert brand assets
      const { error: assetsError } = await supabase
        .from('brand_assets')
        .upsert({
          workspace_id: currentWorkspace.id,
          logo_url: logoUrl,
          images: imageUrls,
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

      const { data, error } = await supabase.functions.invoke('generate-brand-dna', {
        body: {
          workspace_id: currentWorkspace.id,
          website_url: websiteUrl || null,
          brand_description: brandDescription || null
        }
      });

      if (error) throw error;

      // Populate manual fields with AI-generated data
      if (data.colours) setColours(data.colours);
      if (data.fonts) setFonts(data.fonts);
      if (data.tone) setTone(data.tone);
      if (data.bio) setBio(data.bio);
      if (data.keywords) setKeywords(data.keywords);

      // Reload data from database to get uploaded images and logo
      await loadExistingData();
      await refreshWorkspaces();

      toast({
        title: "Success",
        description: "Brand DNA generated with AI - including logo and images"
      });
    } catch (error: any) {
      console.error('AI generation error:', error);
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

        <Tabs defaultValue="manual" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="manual">Manual Setup</TabsTrigger>
            <TabsTrigger value="ai">AI Setup</TabsTrigger>
          </TabsList>

          <TabsContent value="manual" className="space-y-6 mt-6">
            {/* Logo Upload */}
            <Card>
              <CardHeader>
                <CardTitle>Logo</CardTitle>
                <CardDescription>Upload your brand logo</CardDescription>
              </CardHeader>
              <CardContent>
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
                <CardDescription>Upload images that represent your brand</CardDescription>
              </CardHeader>
              <CardContent>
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
                <CardDescription>Add your brand color palette</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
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
              </CardContent>
            </Card>

            {/* Fonts */}
            <Card>
              <CardHeader>
                <CardTitle>Brand Fonts</CardTitle>
                <CardDescription>Specify your brand typography</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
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
              disabled={loading}
              size="lg"
              className="w-full"
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Brand DNA
            </Button>
          </TabsContent>

          <TabsContent value="ai" className="space-y-6 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>AI-Powered Brand DNA</CardTitle>
                <CardDescription>
                  Let AI extract your brand's DNA from your website or description
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="website">Website URL</Label>
                  <Input
                    id="website"
                    type="url"
                    placeholder="https://yourbrand.com"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                  />
                </div>

                <div className="text-center text-muted-foreground">OR</div>

                <div className="space-y-2">
                  <Label htmlFor="description">Brand Description</Label>
                  <Textarea
                    id="description"
                    placeholder="Describe your brand, what you do, your values, and style..."
                    value={brandDescription}
                    onChange={(e) => setBrandDescription(e.target.value)}
                    rows={6}
                  />
                </div>

                <Button
                  onClick={handleAISetup}
                  disabled={aiLoading || (!websiteUrl && !brandDescription)}
                  size="lg"
                  className="w-full"
                >
                  {aiLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Generate with AI
                </Button>

                <p className="text-xs text-muted-foreground text-center">
                  AI will analyze your input and extract colors, fonts, tone, keywords, and more
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
