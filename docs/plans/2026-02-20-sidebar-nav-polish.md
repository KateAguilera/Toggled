# Sidebar Nav Polish — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Fix four visual issues in the sidebar nav: inconsistent button sizes, hidden Calendar item, uneven spacing, and heavy active state.

**Architecture:** Single-file change to `WorkspaceSidebar.tsx`. Replace `size` prop reliance with explicit Tailwind utility classes for consistent `h-9` height across all interactive items. Fix `SidebarContent` overflow so Calendar is never clipped. Soften active state from full fill to tinted background.

**Tech Stack:** React, Tailwind CSS, shadcn/ui (`SidebarMenuButton`, `SidebarMenu`, `SidebarContent`)

---

## Reference: Design Doc

`docs/plans/2026-02-20-sidebar-nav-polish-design.md`

---

### Task 1: Fix Calendar visibility (SidebarContent overflow)

**Files:**
- Modify: `src/components/WorkspaceSidebar.tsx:214`

**Context:**
`SidebarContent` wraps the nav menu items including Calendar. Without `flex-1 min-h-0`, it can collapse and clip items when the sidebar is shorter than the total content height. The footer then overlays the bottom nav items.

**Step 1: Make the change**

At line 214, change:
```tsx
<SidebarContent>
```
To:
```tsx
<SidebarContent className="flex-1 min-h-0 overflow-y-auto">
```

**Step 2: Verify TypeScript compiles**

```bash
cd /root/Toggled && npx tsc --noEmit
```
Expected: No errors.

**Step 3: Commit**

```bash
git add src/components/WorkspaceSidebar.tsx
git commit -m "fix: sidebar content flex layout so Calendar is never clipped"
```

---

### Task 2: Unify button sizing — workspace dropdown

**Files:**
- Modify: `src/components/WorkspaceSidebar.tsx:155-163`

**Context:**
The workspace dropdown trigger uses `size="sm"` which renders at ~32px. All nav items render at ~36px (`size="default"`). The footer is also `size="sm"`. This creates visual inconsistency. Fix is to drop the `size` prop and apply explicit `h-9 px-2.5 text-sm` on all buttons.

**Current code (lines 155–163):**
```tsx
<SidebarMenuButton
  size="sm"
  className="w-full justify-between gap-1 px-2 py-1.5"
>
  <span className="truncate text-sm font-medium">
    {currentWorkspace?.name || "Select Workspace"}
  </span>
  <ChevronsUpDown className="size-3.5 shrink-0 opacity-50" />
</SidebarMenuButton>
```

**Step 1: Apply the change**

Replace the workspace `SidebarMenuButton` with:
```tsx
<SidebarMenuButton
  className="w-full h-9 justify-between gap-2 px-2.5 text-sm font-medium"
>
  <span className="truncate font-medium">
    {currentWorkspace?.name || "Select Workspace"}
  </span>
  <ChevronsUpDown className="size-4 shrink-0 opacity-50" />
</SidebarMenuButton>
```

Key changes:
- Removed `size="sm"`
- Added `h-9` (explicit 36px height)
- `px-2.5` instead of `px-2`
- Icon: `size-3.5` → `size-4`

**Step 2: Verify TypeScript compiles**

```bash
cd /root/Toggled && npx tsc --noEmit
```
Expected: No errors.

**Step 3: Commit**

```bash
git add src/components/WorkspaceSidebar.tsx
git commit -m "fix: workspace dropdown button height matches nav items (h-9)"
```

---

### Task 3: Unify button sizing — nav items + fix active state

**Files:**
- Modify: `src/components/WorkspaceSidebar.tsx:224-235`

**Context:**
Nav items use `size="default"` which is the right height but the active state is a heavy full blue fill. Replace with tinted background + primary text (Linear/Notion pattern).

**Current code (line 224–235):**
```tsx
<SidebarMenuButton
  asChild
  isActive={isActive}
  tooltip={item.title}
  size="default"
  className="w-full text-foreground hover:bg-accent data-[active=true]:bg-primary data-[active=true]:text-primary-foreground"
>
  <Link to={resolvedPath}>
    <item.icon />
    <span>{item.title}</span>
  </Link>
</SidebarMenuButton>
```

**Step 1: Apply the change**

Replace with:
```tsx
<SidebarMenuButton
  asChild
  isActive={isActive}
  tooltip={item.title}
  className="w-full h-9 px-2.5 text-sm text-foreground hover:bg-muted data-[active=true]:bg-primary/10 data-[active=true]:text-primary data-[active=true]:font-medium"
>
  <Link to={resolvedPath}>
    <item.icon className="size-4" />
    <span>{item.title}</span>
  </Link>
</SidebarMenuButton>
```

Key changes:
- Removed `size="default"`
- Explicit `h-9 px-2.5 text-sm`
- `hover:bg-accent` → `hover:bg-muted`
- Active: full blue fill → `bg-primary/10 text-primary font-medium`
- Added `className="size-4"` on icon for consistency

**Step 2: Verify TypeScript compiles**

```bash
cd /root/Toggled && npx tsc --noEmit
```
Expected: No errors.

**Step 3: Commit**

```bash
git add src/components/WorkspaceSidebar.tsx
git commit -m "fix: nav item active state - tinted bg instead of full fill"
```

---

### Task 4: Unify button sizing — footer buttons

**Files:**
- Modify: `src/components/WorkspaceSidebar.tsx:246-268`

**Context:**
Footer buttons use `size="sm"` (32px) and `text-xs` labels. They need to match the nav items at `h-9` with `text-sm`.

**Current code (lines 246–268):**
```tsx
<SidebarMenuButton
  onClick={toggleTheme}
  size="sm"
  tooltip={theme === "dark" ? "Light Mode" : "Dark Mode"}
  className="w-full text-muted-foreground hover:text-foreground hover:bg-accent"
>
  {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
  <span className="text-xs">{theme === "dark" ? "Light" : "Dark"}</span>
</SidebarMenuButton>
...
<SidebarMenuButton
  onClick={handleSignOut}
  size="sm"
  tooltip="Sign Out"
  className="w-full text-muted-foreground hover:text-destructive hover:bg-destructive/10"
>
  <LogOut className="size-4" />
  <span className="text-xs">Sign Out</span>
</SidebarMenuButton>
```

**Step 1: Apply the change to theme toggle**

Replace theme toggle button with:
```tsx
<SidebarMenuButton
  onClick={toggleTheme}
  tooltip={theme === "dark" ? "Light Mode" : "Dark Mode"}
  className="w-full h-9 px-2.5 text-sm text-muted-foreground hover:text-foreground hover:bg-muted"
>
  {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
  <span>{theme === "dark" ? "Light" : "Dark"}</span>
</SidebarMenuButton>
```

**Step 2: Apply the change to sign out button**

Replace sign out button with:
```tsx
<SidebarMenuButton
  onClick={handleSignOut}
  tooltip="Sign Out"
  className="w-full h-9 px-2.5 text-sm text-muted-foreground hover:text-destructive hover:bg-destructive/10"
>
  <LogOut className="size-4" />
  <span>Sign Out</span>
</SidebarMenuButton>
```

Key changes for both:
- Removed `size="sm"`
- Added `h-9 px-2.5 text-sm`
- Removed `className="text-xs"` from `<span>` elements
- `hover:bg-accent` → `hover:bg-muted`

**Step 3: Verify TypeScript compiles**

```bash
cd /root/Toggled && npx tsc --noEmit
```
Expected: No errors.

**Step 4: Commit**

```bash
git add src/components/WorkspaceSidebar.tsx
git commit -m "fix: footer button sizing matches nav items (h-9, text-sm)"
```

---

### Task 5: Standardize gap spacing across all menus

**Files:**
- Modify: `src/components/WorkspaceSidebar.tsx:151,215,243`

**Context:**
Three `SidebarMenu` instances use different gaps: header uses `gap-2`, content and footer use `gap-1`. All should use `gap-0.5` for tight, consistent vertical rhythm.

**Step 1: Locate the three SidebarMenu className strings**

- Line 151: `<SidebarMenu className="gap-2 items-center">`
- Line 215: `<SidebarMenu className="gap-1 items-center">`
- Line 243: `<SidebarMenu className="gap-1 items-center">`

**Step 2: Update all three**

Change all three to:
```tsx
<SidebarMenu className="gap-0.5 items-center">
```

**Step 3: Verify TypeScript compiles**

```bash
cd /root/Toggled && npx tsc --noEmit
```
Expected: No errors.

**Step 4: Commit**

```bash
git add src/components/WorkspaceSidebar.tsx
git commit -m "fix: standardize sidebar menu gap to 0.5 across all sections"
```

---

### Task 6: Visual verification

**No code changes — verification only.**

Open the app (`npm run dev`) and verify in the browser:

**Checklist:**
- [ ] Workspace dropdown button height matches nav item height (~36px)
- [ ] All five nav items (Dashboard, Brand DNA, Create, **Calendar**, Settings) are visible
- [ ] Footer buttons (Light/Dark, Sign Out) same height as nav items
- [ ] Clicking a nav item shows tinted blue background, not full fill
- [ ] Hover states show muted background (not yellow accent)
- [ ] No items clip or overflow at default browser window height
- [ ] Dark mode looks correct (toggle and verify)

**Step 1: Start dev server**

```bash
cd /root/Toggled && npm run dev
```

**Step 2: Manually check each item above in browser**

Navigate to each route to confirm active state renders correctly on:
- `/dashboard`
- `/calendar`
- `/create`

---

### Task 7: Final commit and push

**Step 1: Verify clean state**

```bash
git status
git log --oneline -6
```

Expected: Working tree clean, 5 new commits visible from this work.

**Step 2: Done**

No push needed unless user requests it.
