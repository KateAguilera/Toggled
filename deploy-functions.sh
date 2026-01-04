#!/bin/bash

# Deploy Pomelli edge functions
# Run this script from the project root

set -euo pipefail

echo "Deploying Pomelli edge functions..."

# Navigate to project root
cd "$(dirname "$0")"

# Prefer a locally-installed Supabase CLI to avoid `npx`/npm permission issues.
SUPABASE_CMD="supabase"
if ! command -v supabase >/dev/null 2>&1; then
  SUPABASE_CMD="npx supabase"
  echo "⚠️  Supabase CLI not found on PATH, falling back to \`npx supabase\`."
  echo "    If you see npm EPERM errors, install the Supabase CLI and re-run:"
  echo "    - macOS (brew): brew install supabase/tap/supabase"
fi

# Deploy each function
echo "Deploying generate-campaign..."
$SUPABASE_CMD functions deploy generate-campaign

echo "Deploying suggest-campaigns..."
$SUPABASE_CMD functions deploy suggest-campaigns

echo "Deploying regenerate-creative-background..."
$SUPABASE_CMD functions deploy regenerate-creative-background --no-verify-jwt

echo "Deploying generate-header-alternatives..."
$SUPABASE_CMD functions deploy generate-header-alternatives

echo "Deploying generate-description-alternatives..."
$SUPABASE_CMD functions deploy generate-description-alternatives

echo "Deploying generate-cta-options..."
$SUPABASE_CMD functions deploy generate-cta-options

echo ""
echo "✅ All functions deployed!"
echo ""
echo "Next steps:"
echo "1. Make sure your environment variables are set:"
echo "   npx supabase secrets set OPENAI_API_KEY=your_key"
echo "   npx supabase secrets set REPLICATE_API_KEY=your_key"
echo ""
echo "2. Refresh your browser and try generating a campaign"
