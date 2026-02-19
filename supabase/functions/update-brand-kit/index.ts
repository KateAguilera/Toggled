import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const cleanString = (value?: string | null) => (typeof value === "string" ? value.trim() : "");
const toBoolean = (value: unknown) => value === true || value === "true" || value === 1 || value === "1";

const parseServices = (value: unknown) => {
  if (value === null || value === undefined || value === "") return [];
  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch {
      throw new Error("services must be valid JSON");
    }
  }
  if (Array.isArray(value) || typeof value === "object") {
    return value;
  }
  return [];
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Missing authorization header");

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Not authenticated");

    const body = await req.json();
    const workspaceId = cleanString(body?.workspace_id);
    if (!workspaceId) throw new Error("workspace_id is required");

    const { data: workspace, error: workspaceError } = await supabase
      .from("workspaces")
      .select("id, owner_id")
      .eq("id", workspaceId)
      .eq("owner_id", user.id)
      .single();

    if (workspaceError || !workspace) {
      throw new Error("Workspace not found or you do not have access");
    }

    const handle = cleanString(body?.handle) || null;
    const locationEnabled = toBoolean(body?.location_enabled);
    const locationText = cleanString(body?.location_text) || null;
    const bookingMethod = cleanString(body?.booking_method) || null;
    const bookingUrl = cleanString(body?.booking_url) || null;
    const services = parseServices(body?.services);

    const rawVibe = cleanString(body?.vibe).toLowerCase();
    const vibe = rawVibe && ["clean", "luxury", "girly"].includes(rawVibe) ? rawVibe : null;

    const payload = {
      workspace_id: workspaceId,
      handle,
      location_enabled: locationEnabled,
      location_text: locationText,
      booking_method: bookingMethod,
      booking_url: bookingUrl,
      services,
      vibe,
    };

    const { data: brandKit, error } = await supabase
      .from("brand_kit")
      .upsert(payload, { onConflict: "workspace_id" })
      .select()
      .single();

    if (error) {
      throw new Error(error.message || "Failed to update brand kit");
    }

    return new Response(
      JSON.stringify({ success: true, brandKit }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("update-brand-kit error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unexpected error" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

