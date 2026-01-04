# Redeploy generate-campaign Function

I added better error handling to help debug the issue.

## Run this command:

```bash
npx supabase functions deploy generate-campaign
```

## Then:

1. Refresh your browser
2. Try generating a campaign again
3. Check the console for the new error messages

The new logs will show:
- Whether brand settings were loaded
- What fields are present
- Whether visual style was generated
- The actual error if something fails

This will help us identify exactly what's missing or undefined.


