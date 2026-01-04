#!/bin/bash

# Apply database migrations to Supabase
# This script adds the campaign_type, preset_id, and show_logo columns

echo "🚀 Applying database migrations..."
echo ""

# Source .env file to get credentials
if [ -f .env ]; then
  export $(cat .env | grep -v '^#' | xargs)
fi

if [ -z "$VITE_SUPABASE_URL" ] || [ -z "$SUPABASE_SERVICE_ROLE_KEY" ]; then
  echo "❌ Error: Missing environment variables"
  echo "   Required: VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY"
  echo ""
  echo "💡 Please run the SQL manually in Supabase Dashboard:"
  echo "   https://supabase.com/dashboard/project/ohxzpsqckibbmajgpbkk/sql"
  echo ""
  echo "   Copy and paste:"
  cat apply-new-migrations.sql
  exit 1
fi

# Execute the migrations
echo "📄 Executing SQL migrations..."
echo ""

# Read SQL file and execute via psql through Supabase
# Note: Supabase doesn't expose direct SQL execution via REST API for security
# We'll need to use the SQL Editor in the dashboard

echo "⚠️  Note: The Supabase REST API doesn't support direct SQL execution"
echo ""
echo "✨ Please run the following SQL in your Supabase Dashboard:"
echo "   Go to: https://supabase.com/dashboard/project/ohxzpsqckibbmajgpbkk/sql"
echo ""
echo "-----------------------------------"
cat apply-new-migrations.sql
echo "-----------------------------------"
echo ""
echo "After running the SQL, your database will be ready! 🎉"



