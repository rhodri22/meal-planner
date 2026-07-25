# MISSION: Convert my production React PWA into a real, installable iOS app using Capacitor

You are converting an existing, working, production web app into a native iOS app. This is a
WRAP-AND-ADAPT project, not a rewrite. The single most important rule: **the existing web app is
the product — your job is to put it in a first-class native iOS shell without breaking anything.**

---

## 1. WHAT THE APP IS

"Loveshack Meal Planner" — a private meal-planning app used by exactly TWO people (a couple in the
UK, both on iPhones). It is not a commercial product; there are no other users, no accounts, no
sign-up. It currently runs as a PWA deployed on Vercel and it works well. We want a proper iOS app
for: reliable home-screen presence, real push notifications later, working icon badges, better
haptics/speech, and freedom from Safari PWA limitations.

Repo: https://github.com/rhodri22/meal-planner (I will grant you access — ask me if you can't clone).

⚠️ CRITICAL REPO LAYOUT GOTCHA: the app does NOT live at the repo root. The Vite app is in the
NESTED folder `meal-planner/meal-planner/` (repo root holds docs + a design handoff folder). All
npm commands run from that nested folder.

### Stack and architecture (read this carefully — it is unusual and intentional)
- React 18 + Vite. PWA via vite-plugin-pwa (generateSW). Deployed on Vercel.
- Almost the entire app is ONE file: `src/App.jsx` (~7,000 lines) plus `src/App.css` (~2,400
  lines). This is deliberate. DO NOT refactor, split, or "clean up" this file. You will be
  tempted. Don't.
- Design system: "Ember" — a warm, dark-first editorial theme. All colors are CSS custom
  properties on `:root` (dark default), light theme via `@media (prefers-color-scheme: light)`,
  manual pin via `[data-theme="light"|"dark"]` on <html>, and Cook Mode force-dark via an
  `.ember-night` scope class. Fonts: Fraunces + DM Sans loaded via <link> tags in index.html
  from Google Fonts. Do not alter the design in any way.
- DATA MODEL: the entire shared household state is ONE JSONB row in a Supabase table
  `planner_state`, keyed by a household ID (env var). Both phones read/write this single row.
  Sync = Supabase realtime subscription on that row + refetch on visibilitychange/focus/online +
  a 20-second polling fallback. Echo-suppression compares `updated_at` against a local
  `lastSavedAt` ref. Offline cache = localStorage key `meal-planner-v1`.
- There is NO auth and NO per-user identity. The household ID is the only secret. Both phones are
  interchangeable writers. Do not introduce accounts, logins, or per-user anything.
- AI features: a single Vercel serverless function `api/extract.js` proxies requests to the
  Anthropic API (the API key lives ONLY in Vercel env vars, never client-side). The client calls
  it via `fetch('/api/extract', ...)` from roughly 12 call sites (recipe import from URL/paste/
  photo, invent-from-pantry, recipe discovery, week review, nutrition estimate, health score,
  diet adaptation, ingredient substitution, step expansion, aisle guessing, voice-input parsing,
  and the "Cook tonight" picker).
- Features to be aware of (all must work in the iOS app): recipe library with photos/tags/
  favourites; AI import; 7-day × 4-slot week planner with leftovers-chaining and eating-out;
  week templates; auto-aggregated shopping list with unit merging, aisle store-route ordering,
  tap-to-tick tile grid, voice add, custom items; pantry with AI invent + fridge-photo
  recognition; full-screen Cook Mode (step-by-step, auto-detected timers, tappable ingredient
  quantities, wake lock, vibration on timer end, post-cook star rating + notes); cook history;
  taste-profile injection into AI prompts; native share of shopping list/recipe/week plan;
  app-icon badge on unseen partner changes; realtime two-phone sync with a status dot; auto
  light/dark theming.

---

## 2. THE APPROACH — ALREADY DECIDED, DO NOT RELITIGATE

Use **Capacitor (latest stable, v7+)** to wrap the existing built web app in a native iOS shell.

Why this is the decision: the app just shipped a full redesign and new features; the logic is
battle-tested by daily use; it is a 2-user private app with a solo hobbyist maintainer. A React
Native / SwiftUI / Flutter rewrite is strictly worse here. If you hit something you genuinely
believe Capacitor cannot do, STOP and explain the blocker to me — do not switch frameworks
unilaterally.

Non-negotiable: ONE codebase serves both web and iOS. The Vercel web deployment must keep
working, unchanged in behavior, because it is live and in daily use during this transition.
Platform differences go behind small runtime checks (`Capacitor.isNativePlatform()`) or one thin
platform-adapter module — never forked files or duplicated components.

Sync interop is sacred: the iOS app and the web app must read/write the SAME Supabase row with
the SAME schema, so one partner on the PWA and one on the iOS app stay perfectly in sync. Never
change the shape of the JSONB state.

### The platform adapter is already written — use it
`meal-planner/src/platform.js` exists in the repo (also attached to this prompt). It is the
mandated architecture for ALL platform differences: apiFetch (VITE_API_BASE), shareText,
setBadge/clearBadge, acquireWakeLock/releaseWakeLock, vibrate, storageGet/Set/Remove +
migrateLocalStorage, speechAvailable/recognizeSpeech, and shouldRegisterServiceWorker. It
currently has complete web fallbacks and lazily resolves Capacitor plugins via
`window.Capacitor.Plugins` — it deliberately has NO static @capacitor imports so the web build
compiles without them. Your Phase 2 job is to (a) install the plugins it names, (b) verify each
lazy lookup resolves (switch any non-self-registering plugin to a dynamic import — never
static), and (c) refactor App.jsx call sites to route through this module. Do not redesign its
API; extend it if something is missing.

---

## 3. KNOWN TECHNICAL LANDMINES (I am telling you now so you don't discover them in QA)

1. **Relative API path breaks in native.** In Capacitor the app is served from
   `capacitor://localhost`, so `fetch('/api/extract')` will fail. Introduce a `VITE_API_BASE`
   env (empty string on web; the production Vercel origin in native builds) and route every
   AI call through `apiFetch()` in platform.js. Grep for `/api/extract` — update every call site.
2. **localStorage is evictable in WKWebView.** iOS can purge it under storage pressure. Migrate
   the offline cache and device-local prefs to Capacitor Preferences via the storage functions in
   platform.js, with the one-time `migrateLocalStorage()` at boot. Keep localStorage on web.
3. **Web Speech API does not exist in WKWebView.** The shopping list's voice-add uses
   webkitSpeechRecognition. In native, use @capacitor-community/speech-recognition through
   platform.js's recognizeSpeech, or cleanly hide the mic button via speechAvailable(). The
   existing code already handles "not supported" — extend that path, don't crash.
4. **navigator.share works inconsistently in WKWebView.** The app has a ShareButton component
   with a clipboard fallback. In native, prefer @capacitor/share via platform.js shareText.
5. **Badging API (setAppBadge) does not exist in WKWebView.** The app calls
   navigator.setAppBadge/clearAppBadge (feature-detected, currently inert on unsupported
   platforms) from its sync handlers when the partner changes shared state while the app is
   backgrounded. Route through platform.js setBadge/clearBadge → @capawesome/capacitor-badge.
   iOS requires notification permission for badges — request lazily on first use, never at launch.
6. **Wake lock:** Cook Mode uses navigator.wakeLock (screen stays on while cooking). Use
   @capacitor-community/keep-awake via platform.js acquire/releaseWakeLock, same lifecycle.
7. **Vibration:** timer-finished uses navigator.vibrate. Route through platform.js vibrate →
   @capacitor/haptics.
8. **Service worker must NOT run inside the native app.** vite-plugin-pwa registers a SW and the
   app shows an update banner (listens for a 'pwa-update-available' event). Guard registration
   with platform.js shouldRegisterServiceWorker(). Keep the SW fully working for the web build.
9. **Photo inputs:** recipe photo import and "snap the fridge" use <input type="file">
   with camera capture. This DOES work in WKWebView — verify it, and only swap to
   @capacitor/camera if the UX is broken.
10. **Status bar & safe areas:** the app already uses env(safe-area-inset-*) everywhere and
    viewport-fit=cover. Configure @capacitor/status-bar to overlay correctly with the Ember
    background (#211812 dark / #F3EADC light) and verify no double-inset or content-under-notch
    regressions. Configure @capacitor/keyboard so focused inputs aren't covered.
11. **Fonts load from Google Fonts CDN.** Fine on web. For the native app, bundle the two font
    families locally (woff2 in the app bundle, @font-face) so cold offline launches don't render
    fallback fonts. Keep the <link> path for web.
12. **Secrets:** VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY / VITE_HOUSEHOLD_ID get baked into
    the JS bundle — that is acceptable (anon key is public-by-design; household ID is the
    existing trust model — do not "fix" this). The ANTHROPIC_API_KEY must NEVER appear anywhere
    in the app or repo — it stays server-side on Vercel. I will provide env values privately;
    never commit them.

---

## 4. PHASED DELIVERY PLAN (commit per phase; the project must be buildable after every phase)

**Phase 0 — Audit & baseline.** Clone; `npm install` and `npm run build` in the NESTED app folder;
run the web app locally and click through every tab. Produce `PLATFORM_AUDIT.md`: every browser
API the code uses (grep for navigator., window., document.visibilityState, localStorage, etc.),
its WKWebView status, and the adaptation decision. No code changes.

**Phase 1 — Capacitor scaffold.** Add Capacitor + iOS platform inside the nested app folder.
Bundle ID: ask me before choosing (suggest reverse-DNS options). App name: "Loveshack".
`npx cap sync`, open in Xcode, boot in the iOS Simulator. Acceptance: app launches, renders
correctly, and syncs live data from Supabase in the simulator.

**Phase 2 — Platform adaptation layer.** Implement every item in section 3 through the existing
`src/platform.js` (see section 2): install plugins, verify lazy resolution, refactor App.jsx call
sites to use the adapter, apiFetch/VITE_API_BASE, storage migration, SW guard, bundled fonts,
status bar/keyboard config, splash screen + full icon set (generate with @capacitor/assets from
the existing icon in public/icons/, Ember-dark background).
Acceptance: web build behavior is UNCHANGED (verify by running the web build and clicking through);
native build has no dead buttons.

**Phase 3 — Device QA matrix.** On a real iPhone (I'll run TestFlight/dev builds — give me exact
instructions): cold launch with airplane mode (offline cache renders), two-device sync (change on
web app appears on iOS within seconds and vice versa), every AI feature against the production
proxy, Cook Mode end-to-end (wake lock holds, timer fires haptic, rating logs), share sheet from
all three share buttons, icon badge appears when backgrounded + partner edits and clears on open,
light/dark switching, keyboard behavior in the recipe editor, PWA-on-web regression pass.
Deliver the results as a checklist with pass/fail and fixes for every fail.

**Phase 4 — Distribution.** I have/will get an Apple Developer Program membership ($99/yr — flag
anything else that costs money BEFORE doing it). Set up: App Store Connect app record, signing
(explain certificates/profiles in plain English — I'm a hobbyist), archive + upload steps, and
TestFlight internal testing for 2 users (me and my partner). Recommend between (a) TestFlight
internal only — note the 90-day build expiry and what re-releasing involves, and (b) an UNLISTED
App Store release — including what App Review requires (privacy policy URL, review notes
explaining it's a private household app; App Review can't log in because there are no logins —
provide them a demo household ID). Write `IOS_RELEASE.md` documenting the full path from
`git pull` to a new build on both our phones, assuming I forget everything between releases.
Privacy questionnaire answers: the app collects NO analytics, NO tracking, no third-party data
sharing; data is the couple's own content in their own Supabase project.

**Phase 5 — Native push notifications (DESIGN DOC ONLY — do not build).** Now that we're native,
real push becomes possible (the web app has NO push pipeline — do not assume one exists).
Write `PUSH_PLAN.md`: APNs via @capacitor/push-notifications; device tokens stored in a NEW
Supabase table (never inside the shared JSONB state row — writing per-device data there would
trigger sync echo on the other phone); a sender (Supabase Edge Function or Vercel function) fired
on partner changes; notification categories we'd want first ("partner changed the shopping list",
"defrost reminder tonight", "your turn to plan"). Include effort estimates. Stubs and plan only.

---

## 5. ACCEPTANCE CRITERIA — the definition of done

- [ ] `npm run build` (web) output is behaviorally identical for web users; Vercel deployment
      keeps working with zero config changes on my side.
- [ ] iOS app builds from a clean clone with documented steps, runs on iOS 16.4+.
- [ ] All four tabs + Cook Mode + all sheets render pixel-faithful to the web app in both themes.
- [ ] Two-device sync works web↔iOS both directions in under ~5 seconds while foregrounded.
- [ ] Offline cold launch shows cached data; edits made offline sync when back online.
- [ ] Every AI feature works in the native app against the production proxy.
- [ ] Share, badge, haptics, wake lock, and speech (or its graceful hiding) all work natively.
- [ ] No secrets in the repo; no analytics/tracking/crash SDKs added; no new paid services.
- [ ] TestFlight build installed and running on two iPhones, with IOS_RELEASE.md verified by
      actually following it start-to-finish once.

## 6. DO NOT (hard rules)
- Do NOT rewrite, restructure, or split App.jsx / App.css. No "improvements" to code style.
- Do NOT change the visual design, tokens, fonts, spacing, or any UX flows.
- Do NOT touch the Supabase schema, the JSONB state shape, or the sync algorithm.
- Do NOT add auth, accounts, onboarding, or multi-household support.
- Do NOT add any SDK that phones home (analytics, crash reporting, ads — nothing).
- Do NOT break or degrade the web/PWA experience — it stays live throughout.
- Do NOT commit secrets, and do NOT put the Anthropic key anywhere client-side, ever.
- Do NOT spend money or create paid accounts without asking me first.
- If blocked (repo access, Apple credentials, env values, a decision), ASK ME — never guess,
  never invent placeholder values that could ship.

## 7. WHAT I WILL PROVIDE WHEN YOU ASK
- Repo access; env values (Supabase URL, anon key, household ID, production Vercel URL);
- Apple ID + Developer Program access when we reach Phase 4; bundle-ID preference;
- A real iPhone for QA (via TestFlight) — I'll run builds and report back.

Work phase by phase. At the end of each phase, give me: what you did, what you verified and how,
what's risky, and what you need from me for the next phase.
