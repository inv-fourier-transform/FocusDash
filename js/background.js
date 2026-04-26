async function ensureResetConsistency() {
  const today = new Date().toISOString().slice(0,10);
  const { lastResetDate } = await chrome.storage.local.get('lastResetDate');
  if (lastResetDate !== today) {
    await chrome.storage.local.set({ dailyFocus: null, lastResetDate: today });
  }
}

function initAlarms() {
  chrome.alarms.create('tracker', { periodInMinutes: 1 });
  
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  chrome.alarms.create('dailyReset', {
    when: midnight.getTime(),
    periodInMinutes: 24 * 60
  });

  const sunday = new Date(now);
  sunday.setDate(now.getDate() + (7 - now.getDay()) % 7);
  sunday.setHours(0, 0, 0, 0);
  if (sunday <= now) sunday.setDate(sunday.getDate() + 7);
  chrome.alarms.create('weeklyReset', {
    when: sunday.getTime(),
    periodInMinutes: 7 * 24 * 60
  });
}

chrome.runtime.onInstalled.addListener(async () => {
  initAlarms();
  await ensureResetConsistency();
  syncFocusRulesFromStorage();
});

chrome.runtime.onStartup.addListener(async () => {
  initAlarms();
  await ensureResetConsistency();
  syncFocusRulesFromStorage();
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'tracker') {
    const win = await chrome.windows.getLastFocused();
    if (!win.focused) return;

    const tabs = await chrome.tabs.query({ active: true, windowId: win.id });
    const tab = tabs[0];
    if (!tab?.url || tab.url.startsWith('chrome://') || tab.url.startsWith('edge://') || tab.url.startsWith('brave://')) return;

    try {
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
    } catch(e) {
      // Ignore URL parse errors
    }
  }

  if (alarm.name === 'dailyReset') {
    await chrome.storage.local.set({ dailyFocus: null, lastResetDate: new Date().toISOString().slice(0,10) });
  }

  if (alarm.name === 'weeklyReset') {
    await chrome.storage.local.remove(['weeklyStats']);
  }
});

async function syncFocusRulesFromStorage() {
  const data = await chrome.storage.local.get(["focusModeEnabled", "blockedDomains"]);
  syncFocusRules(data.focusModeEnabled, data.blockedDomains || []);
}

chrome.storage.onChanged.addListener((changes) => {
  if (changes.focusModeEnabled || changes.blockedDomains) {
    syncFocusRulesFromStorage();
  }
});

async function syncFocusRules(enabled, domains) {
  const existingRules = await chrome.declarativeNetRequest.getDynamicRules();
  const removeRuleIds = existingRules.map(r => r.id);
  
  if (!enabled || !domains || domains.length === 0) {
    await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds });
    return;
  }

  const addRules = domains.map((domain, index) => {
    return {
      id: index + 1,
      priority: 1,
      action: {
        type: "redirect",
        redirect: {
          extensionPath: `/focus.html?origin=${encodeURIComponent(domain)}`
        }
      },
      condition: {
        urlFilter: `||${domain}`,
        resourceTypes: ["main_frame"]
      }
    };
  });

  await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds, addRules });
}
