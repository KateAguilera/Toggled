# Fix: Set OpenAI API Key

## The Problem
Your edge functions are trying to use OpenAI but the API key is invalid:
```
"Incorrect API key provided: sk-your-****here"
```

## Solution: Get and Set Your OpenAI API Key

### Step 1: Get Your OpenAI API Key

1. Go to https://platform.openai.com/api-keys
2. Log in to your OpenAI account
3. Click **"Create new secret key"**
4. Copy the key (it starts with `sk-proj-...` or `sk-...`)
5. **IMPORTANT:** Save it somewhere safe - you can only see it once!

### Step 2: Set the Key in Supabase

Run this command in your terminal (replace `YOUR_ACTUAL_KEY_HERE` with your real key):

```bash
cd "/Users/kateaguilera/Toggled Cursor 1.0/brand-spark-ai-51"
npx supabase secrets set OPENAI_API_KEY="sk-proj-YOUR_ACTUAL_KEY_HERE"
```

**Example:**
```bash
npx supabase secrets set OPENAI_API_KEY="sk-proj-abcd1234efgh5678..."
```

### Step 3: Wait 10 Seconds

After setting the secret, wait about 10 seconds for Supabase to apply the change.

### Step 4: Test Again

1. Go back to your app
2. Refresh the page (Cmd+Shift+R)
3. Try generating content again
4. It should work now! ✅

## Don't Have an OpenAI Account?

1. Go to https://platform.openai.com/signup
2. Create an account
3. Add billing information (OpenAI requires it)
4. Create an API key
5. Follow steps above

## Cost Estimate

- GPT-4o-mini is very cheap
- Each content generation: ~$0.001-0.005 (less than a penny)
- 100 generations: ~$0.10-0.50

## Troubleshooting

**"I set the key but it still doesn't work"**
- Wait 10-15 seconds after setting the secret
- Check you copied the FULL key including the `sk-proj-` or `sk-` prefix
- Refresh your browser page
- Try generating again

**"Command not found: npx"**
- You need Node.js installed
- Download from: https://nodejs.org/

**"Not logged in to Supabase"**
- Run: `npx supabase login`
- Follow the browser prompts
- Then set the secret again

## Quick Command Reference

```bash
# Set the OpenAI key
npx supabase secrets set OPENAI_API_KEY="your-key-here"

# List all secrets (values hidden)
npx supabase secrets list

# Delete a secret (if needed)
npx supabase secrets unset OPENAI_API_KEY
```

## Next Steps

Once the key is set:
✅ Content generation will work  
✅ Image prompt generation will work  
✅ All AI features will be enabled  

Let me know once you've set the key and we can test again!

