# PRD: FocusDash — Brave New Tab Productivity Dashboard

## 1. Product Overview

FocusDash replaces Brave's default new tab page with a full-screen productivity dashboard. It includes a real-time clock, personalized greeting, daily focus prompt, distraction blocking via dynamic network rules, and local-only usage tracking. The extension is built for Manifest V3, uses `chrome.storage.local` as its primary data layer, and works in both regular and incognito windows.

---

## 2. Technical Context & Constraints

- **Manifest Version:** 3 only.
- **Incognito Mode:** `"incognito": "split"` is required so the new tab override renders in private windows.
- **Storage:** All user data lives in `chrome.storage.local`. It is stored in an extension-specific partition and is **not** cleared when the user deletes cookies, cache, or site data.
- **Service Worker Lifecycle:** MV3 workers terminate after ~30 seconds of inactivity. All recurring logic must use `chrome.alarms`, not `setInterval`.
- **Blocking Engine:** Site blocking uses `chrome.declarativeNetRequest` dynamic rules, not webRequest.
- **No External APIs:** No analytics, no remote config, no network calls except for user-uploaded wallpaper processing (which happens locally via canvas).

---

## 3. Data Schema (Single Source of Truth)

All keys live in `chrome.storage.local`.

| Key | Type | Description |
|-----|------|-------------|
| `userName` | `string` | Display name for greeting. |
| `wallpaper` | `string` (base64 data URL) | User-selected background image. Max ~1.5 MB. |
| `dailyFocus` | `string` or `null` | The user's main focus for the current day. |
| `lastResetDate` | `string` (ISO date, e.g., `"2026-04-26"`) | Tracks the last day the daily reset ran. |
| `focusModeEnabled` | `boolean` | Master toggle for distraction blocking. |
| `blockedDomains` | `string[]` | List of domains to block. Default: `["instagram.com","facebook.com","linkedin.com"]`. |
| `dailyStats` | `object` | `{ "YYYY-MM-DD": { "domain.com": minutes } }` |
| `weeklyStats` | `object` | Same shape as `dailyStats`, but only retains the current Monday-Sunday window. |
| `sessionOnlyMode` | `boolean` (optional) | If true, stats are written to `chrome.storage.session` instead of `local`. |

---

## 4. Milestones

### Milestone 1: Project Scaffold & Manifest

**Goal:** Create the extension shell. Loading it as an unpacked extension in Brave should override the new tab page with a minimal working screen.

**Files to Create:**

- `manifest.json`
- `dashboard.html`
- `css/dashboard.css`
- `js/dashboard.js`

**Requirements:**

- `manifest.json` must declare:
  - `"manifest_version": 3`
  - `"incognito": "split"`
  - `"permissions": ["storage", "alarms", "tabs", "declarativeNetRequest", "declarativeNetRequestWithHostAccess", "unlimitedStorage"]`
  - `"host_permissions": ["<all_urls>"]`
  - `"background": { "service_worker": "js/background.js" }`
  - `"chrome_url_overrides": { "newtab": "dashboard.html" }`
  - `"web_accessible_resources": [{ "resources": ["focus.html", "css/*", "js/*"], "matches": ["<all_urls>"] }]`
- `dashboard.html` loads `css/dashboard.css` and `js/dashboard.js`. Body should be empty except for a single root `<div id="app">`.
- `dashboard.js` should immediately call `console.log("Dashboard loaded")` to confirm execution.

**Acceptance Criteria:**

1. Brave `brave://extensions/` → Developer mode ON → Load unpacked → select project folder. No manifest errors.
2. Opening a new tab shows `dashboard.html` (blank or minimal text).
3. Console shows `"Dashboard loaded"` with no CSP or permission warnings.

---

### Milestone 2: Dashboard Core UI

**Goal:** Render the visible dashboard: wallpaper, clock, greeting, and focus prompt.

**Files to Modify / Create:**

- `dashboard.html` — add DOM nodes for clock, greeting, focus area.
- `css/dashboard.css` — full-screen layout, centered column, transparent clock typography.
- `js/dashboard.js` — all UI logic.
- `js/settings.js` — stub file (empty).
- `settings.html` — minimal stub.

**Requirements:**

- On load, read `chrome.storage.local` keys: `userName`, `wallpaper`, `dailyFocus`.
- **Clock:** Live digital clock showing `HH:MM` in 24-hour or system locale. Update every second using `setInterval` inside the tab page (this is allowed because it is a visible page, not the service worker).
- **Greeting:** `"Good {phase}, {name}"` where phase is `morning` (05-12), `afternoon` (12-17), `evening` (17-21), `night` (21-05). Default name is `"friend"`.
- **Wallpaper:** If `wallpaper` exists, set `document.body.style.backgroundImage`. Otherwise use a solid dark gradient fallback.
- **Focus Prompt:**
  - If `dailyFocus` is absent or empty: render a large text input with placeholder `"What is your main focus today?"`. On `Enter` or `blur`, save to storage as `dailyFocus` and re-render the display state.
  - If present: render the text as a large `<h2>`, with a small `"Change"` button that clears the key and returns to input state.
- Add a small fixed gear icon in the bottom-right corner. Clicking it opens `settings.html` in a new tab or in-page overlay (implement as an in-page overlay `<div id="settings-modal">` for now).

**Acceptance Criteria:**

1. Dashboard displays the correct phase greeting.
2. Typing a focus and hitting Enter saves it; reloading the tab shows the saved focus.
3. Clicking `"Change"` reverts to input mode.
4. Body background changes when a wallpaper key exists in storage.

---

### Milestone 3: Settings Panel & Storage Layer

**Goal:** Implement a settings modal where users can edit their name, upload a wallpaper, and manage the blocked domain list. Build the storage read/write helper layer.

**Files to Modify / Create:**

- `js/settings.js` — all settings logic.
- `css/settings.css` — modal styling.
- `dashboard.html` — add settings modal markup.
- `js/storage.js` (optional helper) — thin wrapper around `chrome.storage.local.get/set/remove`.

**Requirements:**

- **Name Input:** Text field pre-filled with `userName`. Save on `change` event.
- **Wallpaper Upload:** `<input type="file" accept="image/*">`. On selection:
  1. Draw image to an offscreen `<canvas>` resized to `1920x1080` max.
  2. Call `canvas.toDataURL('image/jpeg', 0.8)`.
  3. If resulting string is > 1.5 MB, show an alert: `"Image too large. Please choose a smaller image."` Do not save.
  4. Store the base64 string under `wallpaper`.
- **Blocked Domains List:**
  - Read `blockedDomains` from storage. Default to `["instagram.com","facebook.com","linkedin.com"]`.
  - Render as an editable list (one domain per row with a delete button).
  - Provide an input + `"Add"` button to append a cleaned domain (strip protocol, path, www).
  - Save the array back to storage on every mutation.
- **Focus Mode Toggle:** A single checkbox bound to `focusModeEnabled`. Save immediately on toggle.

**Data Helper Functions (implement in `js/storage.js` or inline):**

```javascript
async function getStorage(keys) { return chrome.storage.local.get(keys); }
async function setStorage(obj) { return chrome.storage.local.set(obj); }
async function removeStorage(keys) { return chrome.storage.local.remove(keys); }
```

**Acceptance Criteria:**

1. Changing the name updates the dashboard greeting without a page reload (use `chrome.storage.onChanged` listener in `dashboard.js`).
2. Uploading a JPEG updates the background and survives a browser restart.
3. Adding `youtube.com` to the blocked list and reloading settings shows it persisted.
4. Domains are stored clean (no `https://`, no trailing slashes).

---

### Milestone 4: Focus Mode & Site Blocking

**Goal:** When Focus Mode is enabled, blocked domains redirect to a custom extension page showing the user's daily focus message.

**Files to Modify / Create:**

- `js/background.js` — DNR rule management.
- `focus.html`
- `css/focus.css`
- `js/focus.js`

**Requirements:**

- `background.js` must expose one async function:

```javascript
async function syncFocusRules(enabled, domains) {
  // 1. Get existing dynamic rule IDs and remove them all.
  // 2. If enabled is false, stop here.
  // 3. Build new declarativeNetRequest rules:
  //    - id: index + 1
  //    - priority: 1
  //    - action.type: "redirect"
  //    - action.redirect.extensionPath: `/focus.html?origin=${encodeURIComponent(domain)}`
  //    - condition.urlFilter: `||${domain}`
  //    - condition.resourceTypes: ["main_frame"]
  // 4. Call chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds, addRules }).
}
```

- Trigger `syncFocusRules` whenever:
  - `focusModeEnabled` changes (listen via `chrome.storage.onChanged` in the worker).
  - `blockedDomains` changes.
- On install and startup, read storage once and call `syncFocusRules` to restore state.

**Focus Interstitial (`focus.html`):**

- On load, parse `?origin=...` from `window.location.search`.
- Read `dailyFocus` from `chrome.storage.local`.
- Display:
  - A large calm message: `"You're trying to visit {origin}."`
  - The user's daily focus under a heading: `"Your focus today:"`
  - A small `"Back to work"` button that calls `history.back()` or closes the tab.

**Acceptance Criteria:**

1. Enable Focus Mode. Navigate to `https://instagram.com`. You see `focus.html` with the origin parameter in the URL.
2. The interstitial displays the current `dailyFocus`.
3. Disabling Focus Mode in settings and refreshing Instagram allows normal access.
4. Adding a custom domain (e.g., `reddit.com`) to the block list and enabling Focus Mode blocks it.
5. No Brave extension errors in `brave://extensions/` for the DNR API.

---

### Milestone 5: Time Tracking & Weekly Stats

**Goal:** Track minutes spent per domain and display today's mini-stats on the dashboard plus a weekly summary chart.

**Files to Modify / Create:**

- `js/background.js` — add alarms and tracking logic.
- `js/dashboard.js` — add stats rendering section.
- `css/dashboard.css` — stats bar layout.

**Requirements:**

**A. Alarms in Service Worker**

Register three alarms inside `background.js`:

```javascript
function initAlarms() {
  chrome.alarms.create('tracker', { periodInMinutes: 1 });
  // Daily reset alarm at next midnight
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  chrome.alarms.create('dailyReset', {
    when: midnight.getTime(),
    periodInMinutes: 24 * 60
  });
  // Weekly reset alarm at next Sunday 00:00
  const sunday = new Date(now);
  sunday.setDate(now.getDate() + (7 - now.getDay()) % 7);
  sunday.setHours(0, 0, 0, 0);
  if (sunday <= now) sunday.setDate(sunday.getDate() + 7);
  chrome.alarms.create('weeklyReset', {
    when: sunday.getTime(),
    periodInMinutes: 7 * 24 * 60
  });
}
chrome.runtime.onInstalled.addListener(initAlarms);
chrome.runtime.onStartup.addListener(initAlarms);
```

**B. Tracker Alarm Handler**

```javascript
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'tracker') {
    const win = await chrome.windows.getLastFocused();
    if (!win.focused) return;

    const [tab] = await chrome.tabs.query({ active: true, windowId: win.id });
    if (!tab?.url || tab.url.startsWith('chrome://') || tab.url.startsWith('edge://') || tab.url.startsWith('brave://')) return;

    const domain = new URL(tab.url).hostname;
    const today = new Date().toISOString().slice(0, 10);
    const { dailyStats, weeklyStats, sessionOnlyMode } = await chrome.storage.local.get(['dailyStats','weeklyStats','sessionOnlyMode']);
    const area = sessionOnlyMode ? chrome.storage.session : chrome.storage.local;

    const ds = dailyStats || {};
    const ws = weeklyStats || {};
    ds[today] = ds[today] || {};
    ws[today] = ws[today] || {};
    ds[today][domain] = (ds[today][domain] || 0) + 1;
    ws[today][domain] = (ws[today][domain] || 0) + 1;

    await area.set({ dailyStats: ds, weeklyStats: ws });
  }

  if (alarm.name === 'dailyReset') {
    await chrome.storage.local.set({ dailyFocus: null, lastResetDate: new Date().toISOString().slice(0,10) });
  }

  if (alarm.name === 'weeklyReset') {
    await chrome.storage.local.remove(['weeklyStats']);
  }
});
```

**C. Dashboard Stats UI**

- Bottom-left of the dashboard, render a compact panel:
  - Title: `"Today's Top Sites"`
  - Show up to 5 domains from `dailyStats[today]`, sorted descending by minutes.
  - Format: `domain.com — 14m`
- Weekly chart:
  - Compute the current week's Monday-Sunday dates.
  - Sum all minutes per day from `weeklyStats`.
  - Render 7 vertical bars (plain CSS `div` bars with percentage heights). No external chart libraries required.
  - Label each bar with the weekday initial (`M T W T F S S`).

**Acceptance Criteria:**

1. Browse a normal website for 3 minutes. The dashboard shows that domain with roughly `3m` (tolerance ±1 minute due to sampling).
2. The weekly chart shows bars for today; other days may be zero.
3. Change the system clock to tomorrow. Reloading the dashboard clears the focus prompt and shows yesterday's data archived in the weekly view.
4. Change the system clock to next Monday. The weekly chart resets to all zeros.

---

### Milestone 6: Resilience, Export, and Polish

**Goal:** Handle missed alarms, incognito split behavior, storage quota guards, and data portability.

**Files to Modify:**

- `js/background.js` — startup guard.
- `js/settings.js` — export toggle.
- `dashboard.html` / `dashboard.js` — welcome banners.

**Requirements:**

**A. Startup Guard (Missed Alarms)**

Every time the service worker starts and every time the dashboard loads, run:

```javascript
async function ensureResetConsistency() {
  const today = new Date().toISOString().slice(0,10);
  const { lastResetDate } = await chrome.storage.local.get('lastResetDate');
  if (lastResetDate !== today) {
    // Reset daily focus
    await chrome.storage.local.set({ dailyFocus: null, lastResetDate: today });
  }
  // Weekly reset consistency is harder across week boundaries; for MVP, rely on the Sunday alarm.
}
```

**B. Storage Quota Guard**

Before writing `wallpaper`, check approximate size:

```javascript
function byteLength(str) { return new Blob([str]).size; }
if (byteLength(base64) > 1.6 * 1024 * 1024) { /* reject */ }
```

**C. Data Export**

In Settings, add an `"Export Data"` button:
- Read all keys from `chrome.storage.local`.
- Strip the `wallpaper` key if it is too large, or include it with a warning.
- Create a Blob with `JSON.stringify(data, null, 2)`.
- Trigger a download via an `<a download="focusdash-backup.json">` click.

**D. Session-Only Mode (Optional Toggle)**

- In Settings, add a checkbox `"Session-only stats (no history after browser exit)"`.
- When enabled, write `dailyStats` and `weeklyStats` to `chrome.storage.session` instead of `local`.
- When disabled, migrate current session stats to `local` (merge, don't overwrite).

**E. Incognito Notes**

- Do not add any special incognito logic. The `"split"` manifest handles separate processes. Both processes read/write the same `chrome.storage.local` keys, which is acceptable for this product.
- If the user is in an incognito window, tracking only counts incognito tabs. This is expected.

**Acceptance Criteria:**

1. Set the system date forward by 2 days without opening Brave. On next open, the dashboard shows a fresh focus prompt and `lastResetDate` matches the new day.
2. Export button downloads a `.json` file containing user name, blocklist, and stats.
3. Enabling session-only mode, browsing for 2 minutes, then restarting Brave shows zero stats (because session storage evaporated).
4. No uncaught promise rejections in the service worker console.

---

## 5. Complete File Inventory

```
/manifest.json
/dashboard.html
/settings.html
/focus.html
/css/dashboard.css
/css/settings.css
/css/focus.css
/js/dashboard.js
/js/settings.js
/js/focus.js
/js/background.js
/js/storage.js (optional helper)
/assets/ (optional default wallpaper)
```

---

## 6. Function Reference (Quick Lookup)

| Function | File | Purpose |
|----------|------|---------|
| `initDashboard()` | `dashboard.js` | Entry point. Reads storage and renders. |
| `renderClock()` | `dashboard.js` | Starts 1-second `setInterval` for clock. |
| `renderFocus()` | `dashboard.js` | Toggle between input and display states. |
| `renderStats()` | `dashboard.js` | Build top-sites list and weekly bars. |
| `openSettings()` | `dashboard.js` | Toggle `#settings-modal` visibility. |
| `saveName()`, `saveWallpaper()`, `saveBlocklist()` | `settings.js` | CRUD wrappers. |
| `syncFocusRules(enabled, domains)` | `background.js` | DNR dynamic rule sync. |
| `initAlarms()` | `background.js` | Register tracker and reset alarms. |
| `ensureResetConsistency()` | `background.js` / `dashboard.js` | Date-based reset guard. |

---

## 7. Edge Case & Error Handling Guide

| Edge Case | Required Behavior |
|-----------|-------------------|
| Worker killed mid-track | `chrome.alarms` persists in the browser; it wakes the worker on the next minute. No data loss. |
| User clears all browsing data | Extension data in `chrome.storage.local` survives. Show no error. |
| User uninstalls extension | Data is gone permanently. Export is the only recovery path. |
| `blockedDomains` exceeds 100 | UI prevents adding more. DNR limit is high but sanity cap improves UX. |
| Wallpaper image is corrupted | Catch `onerror` on the background image element and fall back to the CSS gradient. |
| Focus interstitial loaded directly with no `?origin` | Display a generic message: `"This page helps you stay focused."` |
| `chrome.storage.session` unavailable (older Chromium) | Fallback to `chrome.storage.local` silently. |

---

## 8. Definition of Done

The extension is complete when:

1. A new tab in Brave shows the dashboard with clock, greeting, and focus prompt.
2. Settings can change the name, wallpaper, and blocked domain list; all changes persist.
3. Focus Mode toggle redirects blocked sites to `focus.html` with the current daily focus shown.
4. The tracker alarm accurately records per-domain minutes into `dailyStats` and `weeklyStats`.
5. The daily focus prompt auto-resets at midnight, and weekly stats reset on Sunday.
6. The extension loads without errors in both regular and incognito windows.
7. Data export produces a valid JSON file.
