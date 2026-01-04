# How to Check Browser Console for Errors

## Step-by-Step Instructions

### You're currently on the wrong tab!

In your screenshot, you're on the **Elements** tab (showing HTML code).

You need to click the **Console** tab to see error messages.

## Here's how:

1. Look at the top of the Developer Tools panel
2. You'll see tabs: **Elements** | **Console** | **Sources** | **Network** ...
3. Click **"Console"** (it's the second tab)
4. Clear any old messages (click trash icon 🗑️)
5. Click "Generate" again
6. You should see logs like:
   ```
   [ContentLab] Starting generation with: {...}
   [callEdgeFunction] Calling generate-content-lab...
   [callEdgeFunction] Response status: 400
   ```

## What to Look For

In the Console tab, look for:
- Lines starting with `[ContentLab]` or `[callEdgeFunction]`
- **Red error messages** (these are the important ones!)
- The actual error text like:
  - "Brand settings not found"
  - "OPENAI_API_KEY is not configured"
  - "workspaceId is required"
  - etc.

## Screenshot This

Once you're on the Console tab:
1. Take a screenshot showing the error messages
2. Share it so I can see the exact error

The error message will tell us exactly what's wrong!

