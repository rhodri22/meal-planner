# Handoff: Meal Planner "Ember" Redesign

## Overview
A full redesign of an existing personal meal-planning PWA (couple/household use, mobile-first, ≤720px content width). The chosen direction — **"Ember"** — is a warm, image-led, dark-first editorial theme with an auto light theme. The redesign covers: a new **Today** tab (default landing), a rethought **Shopping** experience (store-route + tap-to-tick tile grid with automatic duplicate merging), Recipes (photo grid + detail sheet + editor), Week, Pantry, full-screen **Cook Mode** (hero feature, always dark), a **Tools** overflow sheet, and a live **sync-status** indicator.

The target codebase is the user's existing app: **React 18 + Vite + Supabase realtime sync + PWA**, currently a single `src/App.jsx` (~6,500 lines) + `src/App.css`. The redesign should be implemented there, reusing the existing state model (`planner_state` JSONB row, localStorage offline cache, household ID) and existing feature logic (aggregateShoppingList, findTimers, cook log, etc.).

## About the Design Files
The files in this bundle are **design references created in HTML** — interactive prototypes showing intended look and behavior, NOT production code to copy directly. Recreate them in the existing React codebase using its established patterns (lucide-react icons, CSS custom properties in App.css, component functions in App.jsx or split into modules). The prototypes use inline styles; in the real app, express the same values through the existing `.mp-*` class approach or CSS modules.

- `Meal Planner - Ember.dc.html` — **primary reference**: the interactive prototype (all tabs, shopping route/tiles, cook mode, editor, tools sheet, light/dark tokens).
- `Meal Planner Explorations.dc.html` — context: the baseline recreation of the current app (option 1a), rejected directions (1b, 1c), and the shopping-model explorations (2a–2d; the shipped design is a 2c+2a mix).

## Fidelity
**High-fidelity.** Colors, typography, spacing, radii, and interactions are final. Recreate pixel-perfectly. Recipe/dish photos are placeholders (striped swatches) — the real app already supports `recipe.photo` URLs; use them with the same scrim treatment.

## Design Tokens (implement as CSS custom properties)
Define on `:root` (dark = default), override in `@media (prefers-color-scheme: light)`. Cook Mode re-declares the dark set on its root element (a `.ember-night` scope) so it is **always dark** — and must set `color: var(--ink)` on its root so inherited text resolves inside the scope.

| Token | Dark (default) | Light |
|---|---|---|
| --outer (page behind app) | #14100B | #E7DBC6 |
| --bg | #211812 | #F3EADC |
| --bg-deep (cook mode bg) | #1B120C | (unused — cook stays dark) |
| --card | #2B211A | #FBF5EA |
| --line | #3E3025 | #E2D5BF |
| --ink (primary text) | #F5EAD9 | #2A1F16 |
| --ink2 (secondary, ≥7:1) | #E4D5C0 | #4A3A2C |
| --meta (labels, ≥4.5:1) | #C4AE94 | #6E5B48 |
| --meta2 | #CDBBA4 | #584838 |
| --faint (minor, ~4.5:1) | #8F7B66 | #7A644E |
| --accent (terracotta ember) | #E06844 | #B4432A |
| --accent2 (gradient end) | #C94F2D | #9C3820 |
| --accent-hi (accent text on bg) | #E88D6B | #A03A22 |
| --on-accent (text on accent) | #2A1109 | #FFF8EE |
| --ai (AI accent — replaces hardcoded #F59E0B) | #E8A63C | #8A5A12 |
| --ok (success / sync) | #9DBE77 | #4B662E |
| --ok2 (gradient end) | #7FA35C | #3D5526 |
| --danger | #E0655A | #B3261E |
| --check (unchecked circle border) | #6B584A | #B9A488 |
| --stripe1 / --stripe2 (photo placeholder) | #372A1F / #3F3226 | #EADDC3 / #E1D2B4 |

Also expose RGB triplet vars (`--ink-rgb`, `--accent-rgb`, `--ai-rgb`, `--ok-rgb`, `--card-rgb`, `--line-rgb`, `--bg-rgb`) for `rgba(var(--x-rgb), α)` alpha composites (borders `rgba(var(--ink-rgb),.15)`, soft fills `.06`, ai chips `rgba(var(--ai-rgb),.12)` bg / `.35` border, etc.).

**Hard accessibility constraints (already encoded in the tokens):** all body/secondary/meta text ≥ 4.5:1 in both themes; every tap target ≥ 44×44px; `:focus-visible { outline: 2px solid var(--ai); outline-offset: 2px }` on buttons/inputs; wrap all animation in `@media (prefers-reduced-motion: reduce)` kill-switch.

### Typography
- **Display**: Fraunces (Google Fonts, optical sizing auto, letter-spacing −0.02em). Tab titles 30–32px/500; card titles 22–24px/500; row titles 15.5–17px/500; italic Fraunces for editorial moments ("Good evening.", cook-mode recipe name, leftover notes).
- **Text**: DM Sans. Body 14–15px; sub/meta 11.5–12.5px; overline labels 10.5px/700, uppercase, letter-spacing .14–.18em.
- **Numerals/quantities/timers**: ui-monospace (or DM Mono) 9.5–13px; cook timer 26px.

### Radius & spacing
Radius: 12 (buttons), 14 (tiles/inputs), 16–18 (cards), 20 (feature cards), 999 (pills/dock/circular). Screen gutter 22px; card padding 14–16px; section gap 14–18px; list row min-height 52–56px.

### Shadows / glow
Glow only on accent elements: `0 4–6px 16–24px rgba(var(--accent-rgb),.35–.4)` on primary CTAs; sync dot `0 0 8px` glow in its status color; dock `0 8px 24px rgba(0,0,0,.4)`.

## Information Architecture
5 tabs in a **floating pill dock** (bottom, centered, safe-area aware: `padding-bottom: calc(14px + env(safe-area-inset-bottom))`): **Today (default landing) · Recipes · Week · Shop · Pantry**. Active tab = accent pill with `--on-accent` icon/label; inactive = `--meta`. Shop tab shows a count badge of pending items. Power features demoted to a **Tools sheet** (sliders icon, Today header): Invent recipe, Fridge snap, Cooking timeline, Week templates, Theme (Auto), Sync diagnostics.

## Screens / Views

### 1. Today (default landing)
Vertical evening **timeline** (1.5px line at left, dots per event):
- Past meals: small dot, struck-through italic Fraunces (e.g. lunch leftovers).
- **Tonight** (glowing accent dot, `--accent-hi` overline "19:30 · Tonight"): feature card — 150px photo with bottom scrim (`linear-gradient(transparent, rgba(27,19,13,.9))`), Fraunces 23px title over photo, mono chip top-right ("25 min · ×2"), then two buttons: **Cook now** (accent, play icon, 48px, glow) and **Recipe** (outline).
- **Shopping** row: "N items left to get" + 4px progress bar (accent→ai gradient). Tapping navigates to Shop.
- **Tomorrow** preview (hollow dot).
Header: date overline, "Good evening." Fraunces italic 32px, sync dot + Tools button (44px circle).

### 2. Shopping (hero of the redesign — store-route + tiles)
State: item list derived from week plan via the existing `aggregateShoppingList`, **plus custom items**; `checked` set; `currentAisle`.

- **Sticky header**: title + tappable sync dot with label ("synced just now" / "saving…"); headline "N to get — you're in {aisle}"; mono "done / total"; 5px progress bar (accent→ai gradient, animated width).
- **Quick-add row**: pill input ("Add — e.g. bin bags, oat milk…") + 48px round accent button (dimmed `--check` when input empty). Enter key also adds. New items land in an "Other" aisle at the end of the route. (Real app: reuse AI aisle-guess + voice entry here.)
- **Route strip**: one segment per aisle *in the user's store walking order* (reuse existing `aisleOrder` reordering). Each segment = 3px bar + mono label. Done aisle = `--ok` bar + "label ✓"; current = `--accent` bar with glow + `--accent-hi` label; upcoming = `--line` bar + `--faint` label. Segments are ≥44px tap targets that jump the current aisle.
- **Current-aisle card**: `--card`, radius 20, accent border `rgba(var(--accent-rgb),.5)` + soft outer glow. Overline "YOU'RE IN · {AISLE}" (`--accent-hi`) + item count. Inside: **3-column tile grid** — each tile min-height 92px, `--bg` fill, `--line` border (accent on hover, scale .96 on press), containing emoji (22px, toggleable via setting), name 12px/600, mono quantity. **Merge badge** top-right (amber pill "×N") when the ingredient was combined from N recipes — merging is by canonical ingredient name + compatible unit (existing `canonicalIngredientName` logic). Tapping a tile ticks it (moves to basket, syncs). Footer button: **"Done here — next: {aisle} →"** (accent, 48px) advances the route; when the last tile in an aisle is ticked the route **auto-advances** to the next aisle with pending items (wrapping).
- **Up next**: up to 2 dimmed preview cards — aisle name, ellipsized item names, count.
- **Basket (completed)**: collapsible "Show N in the basket" + **"Un-tick all"** (`--danger` text) to reset. Rows at 55% opacity: filled accent check circle, struck-through name, mono qty. Tapping un-ticks.
- **All done state**: Fraunces italic "All done."
- Persistence: checked/custom/tab survive reload (localStorage cache, as the real app already does); every mutation pulses the sync dot (see Sync below).

### 3. Recipes
Photo grid, 2 columns, 12px gap. "On tonight" recipe = full-width 180px hero cell with `--accent-hi` overline. Cells: photo (or stripe placeholder), bottom scrim, Fraunces 16px title + 11px `--meta2` meta over it, accent star for favourites (top-right). Header: "Recipes" + mono count; 44px round accent **+** button → opens editor (new). Tapping a cell opens the **detail sheet**.

### 4. Recipe detail (bottom sheet, 82% max-height, radius 24 top)
Photo header with scrim title; edit (pencil) + close buttons (44px circles, `rgba(27,19,13,.65)` bg) top-right. Meta line; **"Cook Mode · N steps"** accent CTA (52px, glow); "INGREDIENTS" overline; ingredient rows (mono qty in `--accent-hi`, 78px column + name, hairline separators). Real app: keep servings stepper, add-to-week day chips, nutrition/health/adapt AI sections below — same section pattern (overline + content), same ai-chip styling for AI actions.

### 5. Recipe editor (full-screen sheet, slides up)
Header: ✕ cancel (44px circle) · "Edit recipe"/"New recipe" (Fraunces italic 18px) · **Save** pill (accent when name non-empty, `--check` disabled otherwise; saving syncs).
Body: NAME overline + large Fraunces 20px input (52px); 3-col grid Cuisine/Time/Serves (46px inputs); INGREDIENTS rows = mono qty input (86px, `--accent-hi` text) + name input + 44px trash, "＋ add" link in `--accent-hi`; STEPS rows = numbered mono circle chip (accent-tinted) + Fraunces 14.5px textarea + trash, note "these power Cook Mode", placeholder mentions that timings like "12 minutes" create automatic timers; **Makes leftovers** toggle row (44×26px switch, `--ok` when on, white knob, 20px travel).
All inputs: `--card` bg, `--line` border, radius 12–14.

### 6. Week
One card per day (`--card`, radius 16; today = accent border + "today" accent pill). Header row: Fraunces day + mono "N planned". Meal rows: mono slot label (52px column, uppercase) + Fraunces 15.5px name; dimmed italic for leftovers ("↻ leftovers — …"), eating out ("✕ eating out"), and empty ("＋ add or skip"). Leftover chaining chip: outline `--ok` "→ Sun leftovers". "Fill ↻" pill in header. **AI review card** at bottom: ai-tinted panel (sparkle icon, `rgba(var(--ai-rgb),.08)` bg, `.3` border) with conversational feedback.

### 7. Pantry
Blurb ("What you already have at home stays off the shopping list."); wrapping pill toggles (44px height; on = accent fill/`--on-accent` text, off = outline) — toggling syncs; **What can I make?** card (recipe + "7 of 9 ingredients · need …" + mono % in `--accent-hi`); two 52px buttons: "Invent a recipe" (ai-tinted) and "Snap the fridge" (outline).

### 8. Cook Mode (hero — ALWAYS dark, full-screen overlay)
Root: `--bg-deep` (#1B120C), dark token scope + explicit `color: var(--ink)`. Keep existing wake-lock.
- Header: Fraunces italic recipe name + 44px close circle.
- **Progress arc**: 112px SVG ring, track `rgba(245,234,217,.12)`, progress arc #E06844 with `drop-shadow(0 0 8px rgba(224,104,68,.7))` glow, animated `stroke-dasharray` (fraction = (step+1)/total of circumference 327). Center: Fraunces "3 / 7" + "STEPS" overline. **SVG note**: put stroke colors in `style=""`, not presentation attributes, if using CSS vars (`var()` doesn't work in presentation attributes).
- **Step text**: centered Fraunces 24–25px/1.55. Inline **tappable ingredients** (dotted underline, amber #E8A63C) showing quantity popup + AI substitute (existing `parseStepIngredients` / substitution logic).
- **Timer chip** when the step contains a duration (existing `findTimers`): pill, `rgba(224,104,68,.14)` bg / `.4` border, "Start 12:00". Active timer bar above nav: label + mono 26px countdown + 44px pause/dismiss circles; done state = `--ok` text on `rgba(157,190,119,.12)` (vibrate on finish, as the existing app does).
- **Nav**: 56px round Prev circle (35% opacity at step 0) + full-width 56px pill **"Next step"** (accent gradient 135deg #E06844→#C94F2D, glow); last step = "Done" (green gradient #9DBE77→#7FA35C) → **rating view**: Fraunces italic "How did it go?", 5 tappable 44px stars (amber fill via `currentColor` — again, no var() in fill attrs), note "Logged to cook history — syncs to both phones", "Save & finish" (logs via existing `logCook`).

### 9. Tools sheet (bottom sheet)
Drag handle, "Tools" Fraunces title + "power features live here". Rows (56px: 38px icon tile + label + sub + chevron): Invent a recipe (ai tile), Snap the fridge, Cooking timeline, Week templates, **Theme** (half-dark/half-light swatch tile; sub "Auto — follows your phone's light / dark"; keep manual theme picker here per user preference), **Sync diagnostics** (green activity icon; sub "household a1f3-…-9c2e · realtime OK · synced just now" + live status dot). Close button pill.

## Sync-status indicator (system component)
A 10px dot with glow, present in every tab header (tappable, ≥44px hit area, `title`/`aria-label` with status):
- **synced**: `--ok` + green glow, label "synced just now / Nm ago"
- **saving**: `--ai` + amber glow + 1s opacity pulse animation (respect reduced-motion)
- **offline**: `--danger` + red glow
Every local mutation flips to *saving* until the Supabase write acks (prototype simulates with 900ms). Wire to the existing `syncStatus` state; keep tap-to-force-sync.

## Interactions & Behavior
- Tab switching: instant; active dock pill transitions background .2s.
- Sheets: slide-up `translateY(14px)+fade .25s ease` (`ember-in`); backdrop `rgba(15,10,7,.6)` + blur(3px); tap-outside closes.
- Tiles: hover border→accent; press scale(.96).
- Progress bars/arc: animate width / stroke-dasharray .3–.4s ease.
- Reduced motion: all animations/transitions to .01ms under `prefers-reduced-motion: reduce`.
- Route auto-advance: after ticking the last pending item in the current aisle, current aisle becomes the next aisle (in walking order, wrapping) that still has pending items.
- Editor Save disabled (visually `--check`) until name is non-empty.

## State Management (maps to existing app state)
- `tab` (default 'today'), `checked[]`, `customShoppingItems[]`, `currentAisle`, `showCompleted` — extend existing shopping state; keep `aisleOrder` for the route.
- `cookModeRecipe`, `cookStep`, active timer, rating — existing CookModeView state.
- `editing` (recipe editor), `detail` (open recipe), `toolsOpen`.
- `syncStatus` / `lastSyncedAt` — existing.
- All shared state stays in the single `planner_state` row; localStorage as offline cache (unchanged architecture).

## Assets
- Fonts: Google Fonts — Fraunces (400/500/600 + italics, opsz 9..144) and DM Sans (400–700). Already used by the app.
- Icons: lucide-react (already a dependency) — sun/book/calendar/shopping-bag/package for the dock; sliders, pencil, trash, timer, chevrons, x, check, camera, bookmark, clock, activity, sparkles (sparkles may be a custom 8-point path; lucide `Sparkles` is fine).
- Shopping tile emoji: plain unicode per ingredient (🥬🧅🧄🍋🐟🌭🥩🧀🥛🧈🍞🥫🫘🍚🫙🍝🧼; fallback 🛒), user-toggleable setting.
- Photos: none bundled — use `recipe.photo`; placeholder = 45° repeating stripe of `--stripe1/--stripe2` with a small mono label.

## Files
- `Meal Planner - Ember.dc.html` — interactive hi-fi prototype (open in a browser; all values inline).
- `Meal Planner Explorations.dc.html` — design exploration canvas: 1a = faithful recreation of the current app, 1b–1d = direction studies, 2a–2d = shopping-model studies.
