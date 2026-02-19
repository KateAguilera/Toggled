import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Missing authorization header");

    const supabaseAuth = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );

    const {
      data: { user },
    } = await supabaseAuth.auth.getUser();
    if (!user) throw new Error("Not authenticated");

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const body = await req.json();
    const templateId = (body?.template_id ?? "").trim();
    const templateJson = body?.template_json;
    const workspaceId = (body?.workspace_id ?? "").trim() || null;

    if (!templateId) throw new Error("template_id is required");
    if (!templateJson || typeof templateJson !== "object") {
      throw new Error("template_json must be a valid JSON object");
    }

    // Upsert the template override
    const { data, error } = await supabase
      .from("template_layout_overrides")
      .upsert(
        {
          template_id: templateId,
          workspace_id: workspaceId,
          template_json: templateJson,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "template_id" }
      )
      .select()
      .single();

    if (error) throw error;

    return new Response(
      JSON.stringify({ success: true, override: data }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("save-template-json error:", error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Unexpected error",
      }),
      {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
