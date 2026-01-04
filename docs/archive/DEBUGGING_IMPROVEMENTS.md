# Debugging Improvements for Campaign Generation

## Changes Made

### 1. Frontend Error Logging (`src/pages/Home.tsx`)

**Added detailed error logging** to capture the full error object when campaign generation fails:

```typescript
catch (error: any) {
  console.error('Error generating campaign:', error);
  console.error('Error details:', {
    message: error.message,
    stack: error.stack,
    response: error.response,
    cause: error.cause,
    fullError: JSON.stringify(error, null, 2)
  });
  // ... toast notification
}
```

**Improved edge function error response handling:**

```typescript
if (!response.ok) {
  const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
  console.error('Edge function error response:', {
    status: response.status,
    statusText: response.statusText,
    errorData,
  });
  throw new Error(errorData.error || errorData.message || `HTTP ${response.status}: ${response.statusText}`);
}
```

**Added success logging:**

```typescript
const result = await response.json();
console.log('Campaign generation result:', result);
```

### 2. Backend Error Handling (`supabase/functions/generate-campaign/index.ts`)

**Added OPENAI_API_KEY validation:**

```typescript
if (!OPENAI_API_KEY) {
  throw new Error('OPENAI_API_KEY environment variable is not set');
}
```

**Enhanced OpenAI API error handling:**

- Captures full error response body
- Validates response structure before accessing nested properties
- Logs detailed error information
- Provides clear error messages

**For campaign plan generation:**
```typescript
if (!response.ok) {
  const errorBody = await response.text();
  console.error('OpenAI API error (campaign plan):', { 
    status: response.status, 
    statusText: response.statusText, 
    body: errorBody 
  });
  throw new Error(`OpenAI API error (${response.status}): ${response.statusText}`);
}

// Validate response structure
if (!data.choices || !data.choices[0] || !data.choices[0].message) {
  console.error('Invalid OpenAI response structure:', data);
  throw new Error('Invalid response from OpenAI API');
}
```

**For copy generation:**
- Same improvements as above
- Added logging when JSON extraction fails

**Improved main error handler:**

```typescript
catch (error) {
  console.error('Error generating campaign:', error);
  console.error('Error details:', {
    message: error.message,
    stack: error.stack,
    name: error.name,
    cause: error.cause,
  });
  return new Response(
    JSON.stringify({
      error: error.message || 'Unknown error occurred',
      details: error.stack,
      name: error.name,
    }),
    { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}
```

---

## How to Debug Runtime Errors

### Step 1: Check Browser Console

When you see "Generation failed" in the UI:

1. Open browser DevTools (F12)
2. Go to Console tab
3. Look for these log entries:

```
Error generating campaign: Error: ...
Error details: { message: "...", stack: "...", ... }
```

If you see:
```
Edge function error response: { status: 500, statusText: "...", errorData: {...} }
```

This means the edge function returned an error. Check the `errorData` object for details.

### Step 2: Check Supabase Function Logs

1. Go to Supabase Dashboard
2. Navigate to Edge Functions → Logs
3. Find the `generate-campaign` function
4. Look for error logs with detailed information

### Step 3: Common Error Scenarios

#### Error: "OPENAI_API_KEY environment variable is not set"
**Solution:** Set the environment variable:
```bash
supabase secrets set OPENAI_API_KEY=sk-...
```

#### Error: "OpenAI API error (401): Unauthorized"
**Solution:** Your OpenAI API key is invalid or expired. Update it:
```bash
supabase secrets set OPENAI_API_KEY=sk-your-new-key
```

#### Error: "OpenAI API error (429): Too Many Requests"
**Solution:** You've hit OpenAI rate limits. Wait a few minutes and try again.

#### Error: "Failed to fetch brand settings"
**Solution:** The workspace doesn't have brand settings. Go to Brand DNA page and save settings first.

#### Error: "Failed to create campaign"
**Solution:** Check if the `campaigns` table exists:
```bash
supabase db push  # Apply migrations
```

#### Error: "Failed to parse campaign plan from OpenAI response"
**Solution:** OpenAI returned invalid JSON. Check the console logs for the actual response content.

#### Error: "Invalid response from OpenAI API"
**Solution:** OpenAI API response structure changed or is malformed. Check console logs for the actual response.

---

## Next Steps

1. **Test the campaign generation** with the improved logging
2. **Check the console** for detailed error messages
3. **Report the specific error** you see in the logs
4. **Verify environment variables** are set:
   ```bash
   supabase secrets list
   ```

The error messages should now clearly indicate:
- Which step failed (brand settings fetch, campaign plan generation, creative generation, etc.)
- Why it failed (API error, missing data, invalid response, etc.)
- What the actual error response was

This will allow us to identify and fix the exact issue preventing campaign generation from working.


