# DDudle PC/Mobile Layout Split Design

## Goal

Keep the current visual language, colors, and brand styling, but split layout behavior into two clear modes:

- PC: fixed-width canvas layout
- Mobile: dedicated stacked/mobile-first flow

This is a layout-policy change, not a rebrand or routing change.

## Current Problem

The current site uses one responsive layout that scales down reasonably, but it still behaves like a compressed desktop page on narrower screens. The user wants:

- desktop pages to stay on a fixed canvas width instead of stretching fluidly
- mobile pages to feel intentionally reflowed rather than reduced desktop layouts
- existing style/theme choices to remain intact

## Recommended Approach

Use a shared design system with dual layout rules:

- shared: colors, typography family, control styling, borders, radius, ad-slot styling
- PC-only rules: fixed-width containers, persistent right rail, dense horizontal navigation
- mobile-only rules: stacked content flow, simplified top navigation, no desktop side-rail dependency

This avoids maintaining two separate component trees while still producing effectively different layouts.

## Layout Rules

### Desktop

- Treat desktop as a fixed canvas, centered in the viewport.
- Main shell width should be fixed at the current large-canvas target already used by the recent redesign.
- Content should not expand beyond the chosen desktop canvas.
- Home, board, post, login, and mypage should all align to the same desktop shell width.
- Right rail remains visible on desktop where already used.
- Header and top board navigation stay horizontal and dense.

### Mobile

- Collapse the page to a single primary content column.
- Remove dependency on left/right side rails.
- Keep the board navigation available, but render it as a compact horizontal scroll lane or stacked strip.
- Preserve search and primary actions at the top.
- Move any desktop-only supporting content below the main article/list flow when needed.
- Ad placements should remain functional but should not force desktop spacing assumptions.

## Component Impact

### `app/layout.tsx`

- Keep one root layout.
- Apply a single fixed desktop shell and mobile stacked shell via CSS rules.
- Do not introduce route forks.

### `components/site-header.tsx`

- Maintain current theme.
- Support dense desktop navigation.
- Keep board nav readable on mobile via horizontal overflow rather than shrinking text aggressively.

### `components/sidebar-right.tsx`

- Desktop: keep visible.
- Mobile: hide or move secondary blocks below main content through layout rules rather than duplicate components.

### Page Surfaces

The following pages should visually respect the new two-mode layout policy without changing their data behavior:

- home
- board page
- post detail
- login
- mypage

## CSS Strategy

- Keep token definitions as-is unless a layout variable must change.
- Introduce explicit desktop shell widths and mobile overrides in `globals.css`.
- Prefer layout class updates over rewriting page content.
- Avoid adding a second parallel page implementation for mobile.

## Verification

### Desktop checks

- Content width remains fixed on wide monitors
- Right rail alignment is stable
- Header and board nav remain on a single intentional desktop frame

### Mobile checks

- No horizontal overflow caused by desktop shell assumptions
- Main content reads naturally in one column
- Navigation remains reachable and legible
- Login and mypage do not look like squeezed desktop panels

### Non-goals

- No redesign of colors or branding
- No API changes
- No new route structure
- No data-model changes

## Risks

- Existing inline styles may still encode desktop assumptions and need selective cleanup
- Tests that snapshot old structure may require expectation updates
- Ad slots can distort layout if widths are not constrained consistently across breakpoints
