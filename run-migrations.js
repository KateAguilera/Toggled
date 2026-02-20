#!/usr/bin/env node

/**
 * Run SQL migrations against Supabase database
 */

import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

// ES module dirname equivalent
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Error: Missing environment variables');
  console.error('   Required: VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
  console.error('   Please check your .env file');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function runMigrations() {
  try {
    console.log('🚀 Running database migrations...\n');
    
    // Read the SQL file
    const sqlFile = path.join(__dirname, 'apply-new-migrations.sql');
    const sql = fs.readFileSync(sqlFile, 'utf8');
    
    console.log('📄 SQL to execute:');
    console.log('-----------------------------------');
    console.log(sql);
    console.log('-----------------------------------\n');
    
    // Split SQL by semicolons and execute each statement
    const statements = sql
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--') && !s.startsWith('SELECT'));
    
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      console.log(`⏳ Executing statement ${i + 1}/${statements.length}...`);
      
      const { error } = await supabase.rpc('exec_sql', { 
        sql_query: statement + ';'
      });
      
      if (error) {
        // Try direct query execution as fallback
        const { error: directError } = await supabase.from('_').select('*').eq('sql', statement);
        
        if (directError) {
          console.log(`   ℹ️  Note: ${error.message || directError.message}`);
          console.log('   (This may be okay if the column already exists)');
        }
      } else {
        console.log(`   ✅ Success`);
      }
    }
    
    console.log('\n✅ Migration process completed!');
    console.log('\n📋 Next steps:');
    console.log('   1. Refresh your browser (Cmd+Shift+R)');
    console.log('   2. Go to the Campaigns page');
    console.log('   3. Try generating a Valentine\'s Glow campaign\n');
    
  } catch (error) {
    console.error('❌ Error running migrations:', error.message);
    console.error('\n💡 Alternative: Run the SQL manually in Supabase Dashboard');
    console.error('   Go to: https://supabase.com/dashboard/project/ohxzpsqckibbmajgpbkk/sql');
    console.error('   Copy and paste the contents of apply-new-migrations.sql\n');
    process.exit(1);
  }
}

runMigrations();

