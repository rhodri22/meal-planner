# Meal Planner — Revamp Plan

> Written to be picked up on a second laptop. Direction chosen: **bold redesign via Claude Design**.
> No code has been changed yet. This is the roadmap.

---

## 0. Where things stand (read this first)

- Code is **fully pushed** to `github.com/rhodri22/meal-planner` (`main` == `origin/main`).
- The app lives in a **nested folder**: `meal-planner/meal-planner/`. Consider flattening during Phase 0.
- Secrets are **not** in git (correct). You'll recreate `.env.local` on the new laptop.
- Current stack: React 18 + Vite, PWA, Supabase realtime (one JSONB row keyed by `HOUSEHOLD_ID`),
  Vercel serverless AI proxy (`api/extract.js` → Anthropic), localStorage offline cache.
- **The core problem is not the visuals** — it's that 13+ features sit on 4 tabs inside a single
  **6,592-line `App.jsx` with 99 `useState` hooks**. The redesign is blocked on refactoring first.

### Set up on the new laptop
```bash
git clone https://github.com/rhodri22/meal-planner.git
cd meal-planner/meal-planner
npm install
cp .env.local.example .env.local   # then fill from Vercel → Settings → Environment Variables
npm run dev                          # http://localhost:5173
```
Values needed in `.env.local`: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_HOUSEHOLD_ID`.
`ANTHROPIC_API_KEY` stays **server-side in Vercel only** — never put it in `.env.local`.
Confirm you can push (git remote is `rhodri22`, you commit as `rhodri-pixxel` — check your SSH key/credentials).

---

## Phase 0 — Refactor foundation (do BEFORE any redesign)

A bold redesign against a 6,592-line monolith will be painful. Break it up first. No visual change in this phase.

1. **Flatten the repo** so the app is at the git root (optional but simplifying).
2. **Extract a state store.** Replace the 99 `useState`s with one `useReducer` or a small Zustand store
   holding `{ recipes, week, shopping, pantry, favourites, settings, sync }`. Sync logic (Supabase +
   localStorage) becomes one module with a clean `save(state)` / `subscribe()` API.
3. **Split the component tree** into feature modules:
   - `features/recipes/` (list, card, detail sheet, editor, import)
   - `features/week/` (multi-slot day cards, templates, timeline, shuffle)
   - `features/shopping/` (aisles, custom items, completed)
   - `features/pantry/` (toggles, "what can I make", invent, fridge photo)
   - `features/cook-mode/` (steps, timers, inline taps, cook log)
   - `shared/` (Sheet, Button, Stepper, Toggle, SyncDot, Tag, NavBar)
4. **Delete dead paths** found during the read: superseded `.mp-card` rules (padding:18px block later
   overridden to padding:0), legacy single-slot week CSS (`.mp-week-row`) alongside the new
   `.mp-week-daycard`/`.mp-meal-slot`, and the removed drag-and-drop remnants.
5. **Commit as a pure refactor** ("no behavior change") so the diff is reviewable and the redesign
   diff stays clean.

---

## Phase 1 — Design in Claude Design

Goal: a bold new visual language, without throwing away what's genuinely good.

**Keep (brand equity):** the warm editorial personality, Cook Mode as a hero feature, the sync-status dot,
mobile craft (safe-area insets, thumb-reachable actions).
**Rethink:** information architecture, card density, the amber AI accent, theming.

### Screen inventory to design
1. **Today / Home** (NEW default landing) — today's meals, shopping progress, 1–2 suggestions.
2. **Recipes** — library list + card, recipe detail, recipe editor.
3. **Week** — 7 day cards × meal slots (breakfast/lunch/dinner/snack), templates, timeline.
4. **Shopping** — aisle-grouped list, custom add, completed section.
5. **Pantry** — toggles, "what can I make", invent, fridge photo import.
6. **Cook Mode** — full-screen stepped view with timers.
7. **Tools/overflow** — the power features demoted out of the main tabs.

### Ready-to-paste brief for Claude Design
> Design a mobile-first personal meal-planning PWA (max content width ~720px, bottom tab nav).
> Tone: warm, editorial, "modern cookbook" — but cleaner and faster than a decorative one.
> Five tabs: **Today, Recipes, Week, Shopping, Pantry**, plus a Tools overflow.
> Must specify: a full color token set with **auto light/dark** (`prefers-color-scheme`), a type scale
> (one display face + one text face), a radius scale (sm/md/lg/pill), spacing scale, and states for
> buttons, tags, toggles, steppers, checkboxes, sheets, and the bottom nav.
> Hard constraints: all body/secondary text ≥ **4.5:1 contrast**; every tap target ≥ **44×44px**;
> include `:focus-visible` and a reduced-motion story. Design a hero **Cook Mode** dark full-screen view.

When done, grab the **Claude Design share URL** — that's what feeds Phase 2.

---

## Phase 2 — Import & wire up

On the other laptop, in Claude Code (this session's toolset has a Claude Design importer):
1. Give me the Claude Design **share URL** → I import tokens + components.
2. Map imported tokens to CSS custom properties, replacing the current `--bg/--ink/--accent/...` set.
3. Rebuild the `shared/` primitives against the new system, then re-skin each feature module.
4. Delete `App.css`'s accreted sections as each screen is migrated.

---

## Phase 3 — Non-negotiables baked into the new system

These were the audit failures; the new design system must encode them so they can't regress:
- **Contrast:** current `--ink-3` (#8A7E72) on `--card` (#FAF3E3) is ~**3.6:1 — fails AA**. All new
  secondary/meta text must clear 4.5:1.
- **Tokenize stray colors:** AI amber (#F59E0B), red (#DC2626), green (#16A34A), and Cook Mode whites are
  hardcoded today and ignore themes — pull them all into tokens.
- **Radius scale:** replace the ad-hoc 6/8/10/12/14/16/18px values; `--border-radius-lg` is referenced
  but never defined (always falls back).
- **Touch targets, focus-visible, reduced-motion:** enforce globally.
- **Auto dark mode** via `prefers-color-scheme` (today's Midnight theme is manual only).

---

## Phase 4 — Information architecture

- Add the **Today** tab as the default landing screen.
- Move rarely-used power features (invent, fridge import, timeline, discovery, diagnostics) into a
  **Tools** overflow so the four core tabs stay calm.
- Replace hardcoded sticky offset (`top: 88px` on search) with a layout that derives from header height.

---

## Cutover & testing
- Migrate screen-by-screen behind the refactor so the app stays runnable throughout.
- Test: realtime sync across two devices, offline → online recovery, PWA install, Cook Mode timers,
  AI features (needs `ANTHROPIC_API_KEY` in Vercel Preview **and** Production).
- Verify contrast + tap targets on a real phone before merging.

## Open decisions
- Flatten the nested repo folder? (recommended)
- State store: `useReducer` vs Zustand?
- How bold is "bold" — evolve the cookbook look, or a clean break? (Set this in the Claude Design brief.)

---

### One-line quick reference
Refactor → design in Claude Design → import via URL → re-skin per feature → bake in a11y + tokens →
add Today tab. Biggest single quick win regardless of direction: **darken `--ink-3` to pass 4.5:1.**
