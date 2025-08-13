# Left Sidebar Redesign — Static SVG Mockups and Specification

Scope and references
- Design source: “image 1” (target UI) — definitive visual reference for the redesigned region.
- Change boundary: “image 2” — only the area inside the left red box (from the Collections/History tab downward) is redesigned; the top and right red boxes remain unchanged.
- No implementation work should proceed until these mockups are formally approved.

Artifacts (SVG mockups)
- Architecture overview
  - ![Architecture overview](assets/sidebar_architecture.svg)
- High‑fidelity sidebar redesign
  - ![Sidebar redesign](assets/sidebar_redesign.svg)

What stays unchanged
- Everything above the Collections/History tab area.
- The right panel and any other areas outside the left red box boundary in “image 2”.

What is redesigned (inside the boundary)
- A workspace header row directly beneath the preserved top area.
- A narrow left icon navbar (fixed width ~56 px) with a 1 px divider.
- A content panel on the right showing the existing Collections list with a new header.

Specification

Layout and sizing
- Sidebar overall width: unchanged (must match current application).
- Workspace header: height ~40 px, balanced horizontal padding.
  - Left: Workspace Name (“My Workspace” in mockup).
  - Right: a + create icon button (20 px icon inside ≥40 px target).
- Under the workspace header:
  - Left icon navbar: fixed ~56 px width.
  - 1 px vertical divider between icon navbar and content panel.
  - Content panel: occupies the remaining width.
- Content panel header (Collections view):
  - Left-aligned title “Collections”.
  - Right-aligned actions:
    - Primary “+ New Collection” button.
    - “Import” icon button.

Icon navbar order
1) Collections
2) History
3) Environments
4) Mock Server

Interaction states (aligned with existing interaction tokens)
- Hover: subtle elevation or background tint (e.g., gray-100 on light, gray-700 on dark).
- Selected: clear state for current icon (blue-tinted background in mock, e.g., slate/blue tint, consistent with product tokens).
- Focus: visible 2 px focus ring (e.g., blue-600) with sufficient contrast.
- Buttons: primary uses product primary (blue) with hover darkening; ghost/secondary uses gray neutrals.

Accessibility
- All icons and buttons have aria-labels:
  - “Collections”, “History”, “Environments”, “Mock Server”, “New Collection”, “Import”
- Keyboard:
  - Focus order: Workspace header actions → Icon navbar (top to bottom) → Content header actions → List items.
  - Focus indicators always visible and meet contrast AA.
- Contrast: states and text meet WCAG AA on both light and dark themes.

Design tokens and theming
- Use the existing Tailwind tokens (gray and blue scales) and the app’s dark mode class toggling.
- Spacing and radii consistent with current components:
  - Icon targets ≥40 px; icon glyphs ~20 px.
  - Rail width ~56 px; divider 1 px.

Notes on implementation mapping (post‑approval only; do not implement yet)
- The preserved top area remains in place as-is.
- The redesigned region would be introduced in or adjacent to:
  - [frontend/src/components/Sidebar.vue](frontend/src/components/Sidebar.vue:1) (structure and layout only for the redesigned area)
- The existing collections list remains the data source; the mockup only reflects rearranged shell/UI framing.
- No logic changes are part of this deliverable; only layout/structure mocks are provided for review.

Review checklist
- Only the area inside the left red box (from Collections/History tab downward) changed; top and right areas remain unchanged.
- Workspace header row shows Workspace Name left, + create icon right.
- Left icon navbar is ~56 px wide with a 1 px divider; content panel uses remaining width.
- Icon order is exactly: Collections, History, Environments, Mock Server.
- Content panel header includes primary “+ New Collection” and right-aligned “Import” icon button.
- Icons are 20 px within ≥40 px targets; clear hover/selected/focus states.
- Accessibility requirements are represented in the mockups and spec.

Approval gate
- This document and the two SVG mockups are the basis for UI approval. Do not proceed with any implementation until approved.

File references
- Architecture overview: [assets/sidebar_architecture.svg](assets/sidebar_architecture.svg:1)
- High‑fidelity redesign: [assets/sidebar_redesign.svg](assets/sidebar_redesign.svg:1)