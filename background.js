const DEFAULT_VOLUME = 100;
const MIN_VOLUME = 0;
const MAX_VOLUME = 200;
const VOLUME_STEP = 10;

const tabStates = new Map();
let siteRules = {};
let bootPromise = null;

function clampVolume(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return DEFAULT_VOLUME;
  }
  return Math.max(MIN_VOLUME, Math.min(MAX_VOLUME, Math.round(numeric)));
}

function getHostname(url) {
  try {
    const parsed = new URL(url);
    return parsed.hostname || "";
  } catch (error) {
    return "";
  }
}

function isControllableUrl(url) {
  if (!url) {
    return false;
  }
  return /^(https?|file):/i.test(url);
}

async function boot() {
  if (!bootPromise) {
    bootPromise = (async () => {
      const stored = await chrome.storage.local.get(["siteRules"]);
      siteRules = stored.siteRules || {};
      await syncCapturedStates();
      await refreshBadge();
    })();
  }
  return bootPromise;
}

async function ensureOffscreenDocument() {
  const documentUrl = chrome.runtime.getURL("offscreen.html");
  const existing = await chrome.offscreen.hasDocument?.();
  if (!existing) {
    await chrome.offscreen.createDocument({
      url: documentUrl,
      reasons: ["USER_MEDIA"],
      justification: "Process captured tab audio with per-tab volume control."
    });
  }
}

async function messageOffscreen(payload) {
  await ensureOffscreenDocument();
  return chrome.runtime.sendMessage({
    target: "offscreen",
    ...payload
  });
}

function getOrCreateState(tabId) {
  if (!tabStates.has(tabId)) {
    tabStates.set(tabId, {
      tabId,
      volume: DEFAULT_VOLUME,
      lastNonZeroVolume: DEFAULT_VOLUME,
      controlled: false
    });
  }
  return tabStates.get(tabId);
}

async function syncCapturedStates() {
  try {
    const response = await messageOffscreen({ type: "LIST_CAPTURES" });
    if (!response?.captures) {
      return;
    }
    for (const capture of response.captures) {
      const state = getOrCreateState(capture.tabId);
      state.controlled = true;
      state.volume = clampVolume(capture.volume);
      state.lastNonZeroVolume = state.volume || state.lastNonZeroVolume;
    }
  } catch (error) {
    // The offscreen document may not exist yet; no need to fail startup.
  }
}

async function setBadgeForTab(tab) {
  if (!tab?.id) {
    return;
  }
  const state = tabStates.get(tab.id);
  let text = "";
  let color = "#1ed760";

  if (state?.controlled) {
    if (state.volume === 0) {
      text = "OFF";
      color = "#ff5c57";
    } else {
      text = String(state.volume);
      color = state.volume > 100 ? "#ffb84d" : "#1ed760";
    }
  } else if (tab.mutedInfo?.muted) {
    text = "OFF";
    color = "#ff5c57";
  } else if (tab.audible) {
    text = "ON";
  }

  await chrome.action.setBadgeBackgroundColor({ tabId: tab.id, color });
  await chrome.action.setBadgeText({ tabId: tab.id, text });
}

async function refreshBadge() {
  const [activeTab] = await chrome.tabs.query({
    active: true,
    currentWindow: true
  });
  if (activeTab?.id) {
    await setBadgeForTab(activeTab);
  }
}

async function saveSiteRules() {
  await chrome.storage.local.set({ siteRules });
}

async function ensureTabControl(tabId) {
  await boot();
  const tab = await chrome.tabs.get(tabId);
  if (!isControllableUrl(tab.url)) {
    throw new Error("This tab cannot be controlled.");
  }

  const state = getOrCreateState(tabId);
  if (state.controlled) {
    return { tab, state };
  }

  const streamId = await chrome.tabCapture.getMediaStreamId({ targetTabId: tabId });
  const volume = clampVolume(state.volume);
  await messageOffscreen({
    type: "CAPTURE_TAB",
    tabId,
    streamId,
    volume
  });

  state.controlled = true;
  state.volume = volume;
  if (volume > 0) {
    state.lastNonZeroVolume = volume;
  }

  await chrome.tabs.update(tabId, { muted: true });
  await setBadgeForTab(await chrome.tabs.get(tabId));
  return { tab: await chrome.tabs.get(tabId), state };
}

async function releaseTabControl(tabId) {
  const state = tabStates.get(tabId);
  if (!state?.controlled) {
    return;
  }

  await messageOffscreen({
    type: "RELEASE_TAB",
    tabId
  });

  state.controlled = false;
  state.volume = DEFAULT_VOLUME;
  state.lastNonZeroVolume = DEFAULT_VOLUME;

  try {
    await chrome.tabs.update(tabId, { muted: false });
  } catch (error) {
    // Ignore tabs that no longer exist.
  }
}

async function applyVolume(tabId, nextVolume) {
  const volume = clampVolume(nextVolume);
  const { tab, state } = await ensureTabControl(tabId);

  await messageOffscreen({
    type: "SET_VOLUME",
    tabId,
    volume
  });

  state.volume = volume;
  if (volume > 0) {
    state.lastNonZeroVolume = volume;
  }

  await setBadgeForTab(tab);
  return state;
}

async function toggleMute(tabId) {
  const state = getOrCreateState(tabId);
  if (!state.controlled) {
    await ensureTabControl(tabId);
  }

  const nextVolume = state.volume === 0 ? state.lastNonZeroVolume || DEFAULT_VOLUME : 0;
  return applyVolume(tabId, nextVolume);
}

async function updateSiteRule(tabId, remember) {
  await boot();
  const tab = await chrome.tabs.get(tabId);
  const hostname = getHostname(tab.url);
  if (!hostname) {
    return false;
  }

  if (remember) {
    const state = getOrCreateState(tabId);
    siteRules[hostname] = clampVolume(state.volume);
  } else {
    delete siteRules[hostname];
  }

  await saveSiteRules();
  return true;
}

async function maybeApplySiteRule(tabId, changeInfo, tab) {
  if (changeInfo.status !== "complete") {
    return;
  }
  if (!isControllableUrl(tab.url)) {
    return;
  }

  await boot();
  const hostname = getHostname(tab.url);
  const rememberedVolume = siteRules[hostname];
  if (rememberedVolume == null) {
    return;
  }

  try {
    await applyVolume(tabId, rememberedVolume);
  } catch (error) {
    // Leave the tab alone if capture is unavailable for this page.
  }
}

async function getDashboard(currentTabId) {
  await boot();
  const allTabs = await chrome.tabs.query({});
  const audibleTabs = [];

  for (const tab of allTabs) {
    const state = tab.id ? tabStates.get(tab.id) : null;
    const rememberedVolume = siteRules[getHostname(tab.url)];
    const isRelevant = tab.audible || state?.controlled;

    if (tab.id === currentTabId || isRelevant) {
      const volume = state?.controlled ? state.volume : DEFAULT_VOLUME;
      const item = {
        id: tab.id,
        title: tab.title || "Untitled tab",
        url: tab.url || "",
        hostname: getHostname(tab.url),
        audible: Boolean(tab.audible || (state?.controlled && state.volume > 0)),
        muted: state?.controlled
          ? state.volume === 0
          : Boolean(tab.mutedInfo?.muted),
        volume,
        controlled: Boolean(state?.controlled),
        favIconUrl: tab.favIconUrl || "",
        active: Boolean(tab.active),
        rememberVolume: rememberedVolume != null
      };

      if (tab.id === currentTabId) {
        var currentTab = item;
      }
      if (isRelevant && tab.id !== currentTabId) {
        audibleTabs.push(item);
      }
    }
  }

  audibleTabs.sort((a, b) => {
    if (a.audible !== b.audible) {
      return a.audible ? -1 : 1;
    }
    return a.title.localeCompare(b.title);
  });

  return {
    currentTab,
    audibleTabs
  };
}

async function focusTab(tabId) {
  const tab = await chrome.tabs.get(tabId);
  await chrome.windows.update(tab.windowId, { focused: true });
  await chrome.tabs.update(tabId, { active: true });
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.action.setBadgeBackgroundColor({ color: "#1ed760" });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    switch (message?.type) {
      case "GET_DASHBOARD": {
        const response = await getDashboard(message.currentTabId);
        sendResponse({ ok: true, ...response });
        break;
      }
      case "SET_VOLUME": {
        const state = await applyVolume(message.tabId, message.volume);
        sendResponse({ ok: true, state });
        break;
      }
      case "TOGGLE_MUTE": {
        const state = await toggleMute(message.tabId);
        sendResponse({ ok: true, state });
        break;
      }
      case "FOCUS_TAB": {
        await focusTab(message.tabId);
        sendResponse({ ok: true });
        break;
      }
      case "SET_SITE_RULE": {
        const updated = await updateSiteRule(message.tabId, message.remember);
        sendResponse({ ok: updated });
        break;
      }
      case "RESET_ALL": {
        for (const [tabId] of tabStates.entries()) {
          await applyVolume(tabId, DEFAULT_VOLUME);
        }
        sendResponse({ ok: true });
        break;
      }
      case "MUTE_ALL": {
        for (const [tabId] of tabStates.entries()) {
          await applyVolume(tabId, 0);
        }
        sendResponse({ ok: true });
        break;
      }
      default:
        sendResponse({ ok: false, error: "Unknown message." });
    }
  })().catch((error) => {
    sendResponse({ ok: false, error: error.message || String(error) });
  });

  return true;
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  maybeApplySiteRule(tabId, changeInfo, tab);
  if (changeInfo.audible !== undefined || changeInfo.mutedInfo) {
    setBadgeForTab(tab);
  }
});

chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  try {
    const tab = await chrome.tabs.get(tabId);
    await setBadgeForTab(tab);
  } catch (error) {
    // Ignore racing tab updates.
  }
});

chrome.tabs.onRemoved.addListener((tabId) => {
  releaseTabControl(tabId).finally(() => {
    tabStates.delete(tabId);
  });
});

chrome.commands.onCommand.addListener(async (command) => {
  const [activeTab] = await chrome.tabs.query({
    active: true,
    currentWindow: true
  });
  if (!activeTab?.id) {
    return;
  }

  const state = getOrCreateState(activeTab.id);
  if (command === "toggle-current-tab-mute") {
    await toggleMute(activeTab.id);
  } else if (command === "increase-current-tab-volume") {
    await applyVolume(activeTab.id, state.volume + VOLUME_STEP);
  } else if (command === "decrease-current-tab-volume") {
    await applyVolume(activeTab.id, state.volume - VOLUME_STEP);
  }
});
