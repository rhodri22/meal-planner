// ============================================================================
// platform.js — the ONE platform adapter for Loveshack Meal Planner.
//
// PURPOSE (read this first, Manus):
// This module is the single boundary between the app and the platform it runs
// on. App.jsx should NEVER call navigator.share / setAppBadge / wakeLock /
// vibrate / localStorage / fetch('/api/…') directly once the iOS conversion
// lands — every such call goes through here. Web fallbacks below are complete
// and work in production TODAY with zero Capacitor packages installed; the
// native paths detect Capacitor at runtime via the window global, so this file
// must never statically `import` any @capacitor/* package (the web build must
// compile without them). When you add Capacitor plugins, keep that rule:
// resolve plugins lazily through `plugin()` below.
//
// Wiring plan (Phase 2 of the conversion):
//   1. `npm i` the plugins listed next to each section.
//   2. Replace each `plugin('Name')` lookup's TODO if the plugin does not
//      self-register on window.Capacitor.Plugins (modern Capacitor bundled
//      plugins do; verify per plugin, and if not, switch that one lookup to a
//      dynamic `await import(...)` — still never a static import).
//   3. In App.jsx, replace direct web-API calls with these exports.
//   4. Set VITE_API_BASE in the iOS build env to the production Vercel origin
//      (e.g. https://<app>.vercel.app). Leave it unset for the web build.
// ============================================================================

// ── Platform detection ──────────────────────────────────────────────────────

export function isNative() {
  try { return !!window.Capacitor?.isNativePlatform?.(); } catch (_) { return false; }
}

/** Lazily resolve a Capacitor plugin by name; null when absent (i.e. on web). */
function plugin(name) {
  try { return window.Capacitor?.Plugins?.[name] || null; } catch (_) { return null; }
}

// ── API access ──────────────────────────────────────────────────────────────
// In Capacitor the page origin is capacitor://localhost, so relative paths like
// fetch('/api/extract') break. ALL /api calls must go through apiFetch.
// Web: VITE_API_BASE is unset → '' → same-origin relative fetch (unchanged).
// iOS: VITE_API_BASE = production Vercel origin, baked in at build time.

const API_BASE = import.meta.env.VITE_API_BASE || '';

export function apiFetch(path, options) {
  return fetch(`${API_BASE}${path}`, options);
}

// ── Share ───────────────────────────────────────────────────────────────────
// Native plugin: @capacitor/share
// Returns 'shared' | 'copied' | 'failed' (App.jsx's ShareButton shows a
// "Copied" state only for 'copied'; user-cancelled share sheets count as
// 'shared' — cancelling is not an error).

export async function shareText(title, text) {
  const Share = plugin('Share');
  if (Share) {
    try { await Share.share({ title, text }); return 'shared'; }
    catch (_) { return 'shared'; } // user dismissed the sheet
  }
  if (navigator.share) {
    try { await navigator.share({ title, text }); return 'shared'; }
    catch (_) { return 'shared'; }
  }
  try { await navigator.clipboard.writeText(text); return 'copied'; }
  catch (_) { return 'failed'; }
}

// ── App-icon badge ──────────────────────────────────────────────────────────
// Native plugin: @capawesome/capacitor-badge (iOS needs notification
// permission for badges — request lazily on FIRST badge attempt, never at
// launch; if denied, fail silently and remember not to re-prompt).
// Web fallback: the Badging API (installed PWAs, iOS 16.4+).

let badgePermissionAsked = false;

export async function setBadge(count) {
  const Badge = plugin('Badge');
  if (Badge) {
    try {
      if (!badgePermissionAsked) {
        badgePermissionAsked = true;
        const { display } = (await Badge.checkPermissions?.()) || {};
        if (display !== 'granted') await Badge.requestPermissions?.();
      }
      await Badge.set({ count });
      return;
    } catch (_) { return; }
  }
  try { navigator.setAppBadge?.(count)?.catch?.(() => {}); } catch (_) {}
}

export async function clearBadge() {
  const Badge = plugin('Badge');
  if (Badge) {
    try { await Badge.clear(); return; } catch (_) { return; }
  }
  try { navigator.clearAppBadge?.()?.catch?.(() => {}); } catch (_) {}
}

// ── Keep-awake (Cook Mode) ──────────────────────────────────────────────────
// Native plugin: @capacitor-community/keep-awake
// Contract: acquireWakeLock() when Cook Mode opens, releaseWakeLock() on close
// AND on component unmount (both are safe to call redundantly).

let webWakeLock = null;

export async function acquireWakeLock() {
  const KeepAwake = plugin('KeepAwake');
  if (KeepAwake) {
    try { await KeepAwake.keepAwake(); } catch (_) {}
    return;
  }
  try { webWakeLock = await navigator.wakeLock?.request('screen'); } catch (_) {}
}

export async function releaseWakeLock() {
  const KeepAwake = plugin('KeepAwake');
  if (KeepAwake) {
    try { await KeepAwake.allowSleep(); } catch (_) {}
    return;
  }
  try { webWakeLock?.release(); } catch (_) {}
  webWakeLock = null;
}

// ── Haptics (timer finished, match celebrations) ────────────────────────────
// Native plugin: @capacitor/haptics
// `pattern` follows navigator.vibrate semantics ([300, 100, 300] etc.); on
// native we approximate with notification-style haptics, which feel better
// on iPhone than raw vibration anyway.

export async function vibrate(pattern = [300, 100, 300]) {
  const Haptics = plugin('Haptics');
  if (Haptics) {
    try { await Haptics.notification({ type: 'SUCCESS' }); } catch (_) {}
    return;
  }
  try { navigator.vibrate?.(pattern); } catch (_) {}
}

// ── Durable key-value storage ───────────────────────────────────────────────
// Native plugin: @capacitor/preferences — WKWebView localStorage is evictable
// under storage pressure, so the offline cache must move to Preferences on
// iOS. Web keeps synchronous localStorage. NOTE the API here is async even
// though web is sync — call sites must await (or .then) uniformly.

export async function storageGet(key) {
  const Preferences = plugin('Preferences');
  if (Preferences) {
    try { const { value } = await Preferences.get({ key }); return value; } catch (_) { return null; }
  }
  try { return localStorage.getItem(key); } catch (_) { return null; }
}

export async function storageSet(key, value) {
  const Preferences = plugin('Preferences');
  if (Preferences) {
    try { await Preferences.set({ key, value }); return; } catch (_) { return; }
  }
  try { localStorage.setItem(key, value); } catch (_) {}
}

export async function storageRemove(key) {
  const Preferences = plugin('Preferences');
  if (Preferences) {
    try { await Preferences.remove({ key }); return; } catch (_) { return; }
  }
  try { localStorage.removeItem(key); } catch (_) {}
}

/**
 * One-time migration for first native launch: copy the listed localStorage
 * keys (the WKWebView inherits the PWA's localStorage only if same container —
 * usually it does NOT, so this mostly matters for safety) into Preferences,
 * then mark done. Call once at app boot, before the initial state load.
 * Keys in this app: 'meal-planner-v1' (offline cache), 'week-view-mode'.
 */
export async function migrateLocalStorage(keys = ['meal-planner-v1', 'week-view-mode']) {
  if (!isNative()) return;
  const done = await storageGet('__ls_migrated');
  if (done) return;
  for (const key of keys) {
    try {
      const value = localStorage.getItem(key);
      if (value != null && (await storageGet(key)) == null) await storageSet(key, value);
    } catch (_) {}
  }
  await storageSet('__ls_migrated', '1');
}

// ── Speech recognition (shopping-list voice add) ────────────────────────────
// The Web Speech API does NOT exist in WKWebView. Native plugin:
// @capacitor-community/speech-recognition. Contract: speechAvailable() gates
// whether the mic button renders at all; recognizeSpeech() resolves with a
// transcript string or rejects. App.jsx already handles the unavailable case
// with a friendly message — keep that path.

export function speechAvailable() {
  if (plugin('SpeechRecognition')) return true;
  return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function recognizeSpeech({ lang = 'en-GB' } = {}) {
  const SR = plugin('SpeechRecognition');
  if (SR) {
    // TODO(Manus): request permission on first use; use partialResults: false.
    return SR.available()
      .then(({ available }) => {
        if (!available) throw new Error('Speech recognition unavailable');
        return SR.requestPermissions?.().then(() => SR.start({ language: lang, maxResults: 1, partialResults: false }));
      })
      .then(result => (result?.matches?.[0] || '').trim());
  }
  return new Promise((resolve, reject) => {
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Ctor) return reject(new Error('Speech recognition unavailable'));
    const rec = new Ctor();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = lang;
    rec.maxAlternatives = 1;
    rec.onerror = (e) => reject(new Error(e.error === 'no-speech' ? "Didn't catch that — try again?" : `Voice error: ${e.error}`));
    rec.onresult = (event) => resolve(event.results[0][0].transcript);
    try { rec.start(); } catch (e) { reject(e); }
  });
}

// ── Service worker guard ────────────────────────────────────────────────────
// vite-plugin-pwa's SW + update banner must never run inside the native shell
// (native updates ship via TestFlight/App Store). Wrap the registerSW call in
// main.jsx with: if (shouldRegisterServiceWorker()) { ...existing code... }

export function shouldRegisterServiceWorker() {
  return !isNative();
}
