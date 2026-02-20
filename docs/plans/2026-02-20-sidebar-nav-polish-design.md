# Sidebar Nav Polish — Design Document

**Date:** 2026-02-20
**File:** `src/components/WorkspaceSidebar.tsx`
**Approach:** Option B — Token-based polish

---

## Problem Summary

The `WorkspaceSidebar` component has four reported issues:

1. **Inconsistent button sizes** — workspace dropdown uses `size="sm"`, nav items use `size="default"`, footer buttons use `size="sm"`. Three different sizes create uneven visual rhythm.
2. **Calendar not visible** — Calendar is defined in `menuItems` but may be clipped by improper flex layout (no `flex-1` / `overflow-y-auto` on `SidebarContent`).
3. **Poor spacing** — header uses `gap-2`, content uses `gap-1`. Inconsistent vertical rhythm.
4. **Active state too heavy** — full `bg-primary text-primary-foreground` fill looks out of place.

---

## Design Decisions

### 1. Layout & Height Fix

`SidebarContent` must fill available vertical space so the footer is pinned to the bottom and nav items are never clipped.

- Add `flex-1 min-h-0 overflow-y-auto` to `SidebarContent`
- Ensure `Sidebar` root uses flex-column layout (already handled by shadcn `Sidebar`)

### 2. Unified Item Sizing

Remove reliance on `size` prop variants. Apply explicit Tailwind classes consistently:

| Property | Value |
|----------|-------|
| Height   | `h-9` (36px) |
| Icon     | `size-4` (16px) |
| Text     | `text-sm` |
| Padding  | `px-2.5 py-2` |

Applied to: workspace dropdown button, all nav items, all footer buttons.

### 3. Spacing

Standardize all `SidebarMenu` gap to `gap-0.5` (4px). This provides tight but breathable vertical rhythm across header, content, and footer menus.

### 4. Active State

Replace:
```
data-[active=true]:bg-primary data-[active=true]:text-primary-foreground
```

With:
```
data-[active=true]:bg-primary/10 data-[active=true]:text-primary data-[active=true]:font-medium
```

Hover state unified to `hover:bg-muted` across all items (nav + footer).

---

## Scope

- **File changed:** `src/components/WorkspaceSidebar.tsx` only
- **No structural changes** — same component tree, same props, same routes
- **No new dependencies**

---

## Success Criteria

- [ ] All interactive items in the sidebar are the same height (36px)
- [ ] Calendar item is always visible regardless of sidebar height
- [ ] Consistent 4px gap between all menu items
- [ ] Active state uses tinted background, not full fill
- [ ] No regressions on dark mode, workspace switching, or sign out
