import { campaigns } from "../_shared/designSystem/campaignLibrary.ts";
import { postTypes } from "../_shared/designSystem/postTypes.ts";
import { layouts } from "../_shared/designSystem/layouts.ts";
import { WEEKLY_PACKS } from "../_shared/designSystem/weeklyPacks.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  return new Response(
    JSON.stringify({
      campaigns,
      postTypes,
      layouts,
      weeklyPacks: Object.values(WEEKLY_PACKS),
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
});

