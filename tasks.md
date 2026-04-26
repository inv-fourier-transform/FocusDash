# FocusDash Implementation Tasks

This document contains an atomic, phased execution plan based on the FocusDash PRD. Each task is designed to be small, independent executable units where possible, strictly adhering to the dependencies of prior phases.

## Phase 1: Project Scaffold & Manifest
**Dependencies:** None
- [ ] **Task 1.1:** Create `manifest.json` declaring Manifest V3, `"incognito": "split"`, required permissions (`storage`, `alarms`, `tabs`, `declarativeNetRequest`, `declarativeNetRequestWithHostAccess`, `unlimitedStorage`), background service worker (`js/background.js`), `chrome_url_overrides` for `newtab`, and `web_accessible_resources`.
- [ ] **Task 1.2:** Create `dashboard.html` containing a single root `<div id="app">`, linking to `css/dashboard.css` and `js/dashboard.js`.
- [ ] **Task 1.3:** Create `css/dashboard.css` with an initial empty state.
- [ ] **Task 1.4:** Create `js/dashboard.js` with an initial `console.log("Dashboard loaded")` statement.
- [ ] **Task 1.5:** Manually test loading the unpacked extension in Brave Developer mode to confirm the new tab page correctly loads without manifest or CSP errors.

## Phase 2: Dashboard Core UI
**Dependencies:** Phase 1
- [ ] **Task 2.1:** Update `dashboard.html` to add DOM structures within `#app` for the clock, greeting, Daily Focus area, and a gear icon (`#settings-icon`).
- [ ] **Task 2.2:** Update `css/dashboard.css` to style the full-screen layout, centered column, transparent clock typography, and custom font adjustments.
- [ ] **Task 2.3:** Create scaffolding stubs for `settings.html`, `js/settings.js`, and `css/settings.css`.
- [ ] **Task 2.4:** Implement `initDashboard()` in `js/dashboard.js` to fetch and apply `userName`, `wallpaper`, and `dailyFocus` from `chrome.storage.local`.
- [ ] **Task 2.5:** Implement `renderClock()` in `js/dashboard.js` using `setInterval` (running every second) to display the live current time in HH:MM format.
- [ ] **Task 2.6:** Implement greeting logic in `js/dashboard.js` dynamically assigning 'morning', 'afternoon', 'evening', or 'night' based on the local time and concatenating `userName` fallback gracefully ("friend").
- [ ] **Task 2.7:** Implement `renderFocus()` display/input toggling logic within `js/dashboard.js`. Listen for enter/blur on the input to store `dailyFocus` and handle clearing the form via the "Change" button.
- [ ] **Task 2.8:** Add an event listener to the gear icon in `js/dashboard.js` to trigger a settings modal overlay.

## Phase 3: Settings Panel & Storage Layer
**Dependencies:** Phase 2
- [ ] **Task 3.1:** Implement thin wrappers for `chrome.storage.local` commands (`getStorage`, `setStorage`, `removeStorage`) inside a helper file `js/storage.js` or directly inside `js/settings.js`.
- [ ] **Task 3.2:** Add the `settings-modal` markup inside `dashboard.html` (comprising sections for Name, Wallpaper, Blocked Domains, and Focus Mode toggle).
- [ ] **Task 3.3:** Implement `css/settings.css` for a centralized, styled overlay modal with scrolling, distinct sections, and intuitive UI inputs.
- [ ] **Task 3.4:** Implement Name input binding in `js/settings.js` to pre-fill from `chrome.storage.local` and seamlessly save to storage on the `change` event.
- [ ] **Task 3.5:** Implement Wallpaper Upload logic in `js/settings.js`: read the file, draw onto an offscreen `<canvas>`, max constraint to 1920x1080, and export as a JPEG.
- [ ] **Task 3.6:** Implement Wallpaper size validation in `js/settings.js` strictly rejecting images larger than 1.5MB after compression, otherwise pushing the Base64 output to storage. 
- [ ] **Task 3.7:** Implement the initial read of `blockedDomains` defaulting to `["instagram.com","facebook.com","linkedin.com"]` and render it as list rows in the settings modal.
- [ ] **Task 3.8:** Build add/delete interaction handlers for the Blocked Domains list inside `js/settings.js` to sanitize domains and update the underlying array in storage.
- [ ] **Task 3.9:** Bind the `focusModeEnabled` checkbox toggle to storage so it immediately persists on check/uncheck.
- [ ] **Task 3.10:** Add a `chrome.storage.onChanged` listener in `js/dashboard.js` so that greeting and background changes automatically sync without a browser reload.

## Phase 4: Focus Mode & Site Blocking
**Dependencies:** Phase 3
- [ ] **Task 4.1:** Scaffold `js/background.js` and connect it as the service worker.
- [ ] **Task 4.2:** Build the `syncFocusRules(enabled, domains)` function in `js/background.js` targeting `chrome.declarativeNetRequest`.
- [ ] **Task 4.3:** Within `syncFocusRules()`, implement logic to clear existing rule IDs entirely.
- [ ] **Task 4.4:** Within `syncFocusRules()`, build the capability to inject new redirect action rules for each domain mapping to the internal `/focus.html?origin={domain}` path.
- [ ] **Task 4.5:** Register `chrome.runtime.onInstalled`, `chrome.runtime.onStartup`, and `chrome.storage.onChanged` listeners in `background.js` to trigger `syncFocusRules()` automatically.
- [ ] **Task 4.6:** Create `focus.html` markup for the blocked page interstitial including a calm message, daily focus section, and a back button.
- [ ] **Task 4.7:** Create `css/focus.css` styling the interstitial screen elegantly.
- [ ] **Task 4.8:** Create `js/focus.js` logic to extract `?origin=` from the URI search params, fetch the current `dailyFocus` from storage, populate the DOM, and wire up `history.back()` or tab closure.

## Phase 5: Time Tracking & Weekly Stats
**Dependencies:** Phase 4
- [ ] **Task 5.1:** Set up `initAlarms()` in `js/background.js` initializing three recurring `chrome.alarms`: `tracker` (1min), `dailyReset` (next midnight), and `weeklyReset` (next Sunday).
- [ ] **Task 5.2:** Create the `tracker` alarm handler in `js/background.js` fetching the focused window's active tab. Ignore tabs originating from `chrome://` or `brave://`.
- [ ] **Task 5.3:** Build tracking persistence via the tracker alarm handler updating `dailyStats` and `weeklyStats` structures synchronously.
- [ ] **Task 5.4:** Create the `dailyReset` alarm handler resetting both the `dailyFocus` field and registering the latest `lastResetDate` in storage. 
- [ ] **Task 5.5:** Create the `weeklyReset` alarm handler explicitly wiping `weeklyStats` out of `chrome.storage.local`.
- [ ] **Task 5.6:** Augment `dashboard.html` to integrate the markup needed for "Today's Top Sites" and the Weekly Chart interface.
- [ ] **Task 5.7:** Implement compact stats panel rendering in `js/dashboard.js` iterating over `dailyStats[today]`, ranking domains by minutes tracked, and returning the top 5 lines.
- [ ] **Task 5.8:** Implement CSS percentage height bars manually computed inside `js/dashboard.js` rendering historical weekly distribution without third-party chart dependencies.
- [ ] **Task 5.9:** Attach appropriate styling rules inside `css/dashboard.css` to shape the layout for statistics elements uniformly.

## Phase 6: Resilience, Export, and Polish
**Dependencies:** Phase 5
- [ ] **Task 6.1:** Implement string byte length checking logic natively (e.g. `new Blob([str]).size`) inside `js/settings.js` as an overarching buffer before initiating `chrome.storage` writes for images.
- [ ] **Task 6.2:** Develop an `ensureResetConsistency()` function invoked initially inside both `background.js` and `dashboard.js` guarding against missed alarm conditions caused by prolonged system sleep. 
- [ ] **Task 6.3:** Supplement `dashboard.html` with an "Export Data" configuration element inside the settings modal.
- [ ] **Task 6.4:** Code the logic behind the "Export Data" button in `js/settings.js` gathering storage configuration, optionally stripping overtly massive base64 payloads, and forcing an automatic `.json` payload download.
- [ ] **Task 6.5:** Supplement `dashboard.html` with a "Session-only stats" toggle mapping to an experimental new mode in the settings modal.
- [ ] **Task 6.6:** Patch the alarm handlers developed inside `js/background.js` intelligently routing `dailyStats` / `weeklyStats` between `chrome.storage.local` and `chrome.storage.session` conditional heavily on the user's "Session-only" toggle flag.
- [ ] **Task 6.7:** Finalize integration evaluating missing bounds, null exceptions across properties, incognito behaviors validation checks, and general aesthetic tuning.
