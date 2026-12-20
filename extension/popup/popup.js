"use strict";

// Use shared constants from constants.js (loaded before this script)
const SPEED_STEP = globalThis.YSC_SPEED_STEP || 0.25;
const MIN_RATE = globalThis.YSC_MIN_PLAYBACK_RATE || 0.25;
const MAX_RATE = globalThis.YSC_MAX_PLAYBACK_RATE || 10;
const DIAL_CIRCUMFERENCE = 402;
const HOLD_DELAY_MS = 260;
const HOLD_REPEAT_MS = 90;

const PRESETS = [0.25, 0.5, 1, 1.5, 2, 3, 5, 10];
const STARTUP_SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4, 5, 7.5, 10];
const DEFAULT_SHORTCUTS = globalThis.YSC_DEFAULT_SHORTCUTS || {};
// Use the shared STORAGE_KEYS from constants.js — names now match actual storage semantics
const STORAGE_KEYS = globalThis.YSC_STORAGE_KEYS || {};
if (!globalThis.YSC_DEFAULT_SHORTCUTS) {
  console.error("[SpeedMint] Shared constants failed to load.");
}
const SETTING_DEFS = [
  ["widgetEnabled", "Floating widget", "Inline or floating controls"],
  ["keyboardEnabled", "Shortcuts", "Keyboard layer"],
  ["boostEnabled", "Boost mode", "Hold or toggle X"],
  ["boostToggleMode", "Boost toggle", "Tap instead of hold"],
  ["rememberPerChannel", "Per channel", "YouTube channel memory"],
  ["rememberGlobally", "Global memory", "Last speed everywhere"],
  ["rememberPerSite", "Per website", "Speed memory per domain"],
  ["autoApplyPreferredSpeed", "Auto apply", "New players"],
  ["compactMode", "Compact mode", "Tighter widget"],
  ["overlayEnabled", "Overlay", "Speed toast"],
  ["fullscreenOnlyControls", "Fullscreen only", "Hide inline widget"],
  ["preservesPitch", "Preserve pitch", "Natural audio tone"],
  ["audioEnabled", "Audio support", "Podcasts & <audio>"],
  ["showToolbarBadge", "Toolbar badge", "Show speed on icon"]
];
const SHORTCUT_NAMES = {
  increase: "Increase speed",
  decrease: "Decrease speed",
  reset: "Reset speed",
  boost: "Temporary boost",
  widgetToggle: "Toggle widget",
  overlayToggle: "Toggle overlay",
  toggleLastSpeed: "Toggle last speed",
  seekBack: "Seek back 5s",
  seekForward: "Seek forward 10s",
  abLoop: "A-B loop",
  preset1: "Preset 1x",
  preset2: "Preset 2x",
  preset3: "Preset 3x",
  preset4: "Preset 4x",
  preset5: "Preset 5x",
  preset10: "Preset 10x"
};

const $ = (selector) => document.querySelector(selector);
const appShell = $(".app-shell");
const els = {
  enabledToggle: $("#enabledToggle"),
  statusDot: $("#statusDot"),
  statusText: $("#statusText"),
  speedValue: $("#speedValue"),
  speedReadout: $(".speed-readout"),
  dialProgress: $("#dialProgress"),
  decreaseBtn: $("#decreaseBtn"),
  increaseBtn: $("#increaseBtn"),
  presetGrid: $("#presetGrid"),
  videoTitle: $("#videoTitle"),
  tabStatus: $("#tabStatus"),
  currentTime: $("#currentTime"),
  duration: $("#duration"),
  timeRemaining: $("#timeRemaining"),
  videoProgress: $("#videoProgress"),
  seekBackBtn: $("#seekBackBtn"),
  seekForwardBtn: $("#seekForwardBtn"),
  toggleLastSpeedBtn: $("#toggleLastSpeedBtn"),
  abLoopBtn: $("#abLoopBtn"),
  infoSpeed: $("#infoSpeed"),
  domainText: $("#domainText"),
  settingsGrid: $("#settingsGrid"),
  speedStepSelect: $("#speedStepSelect"),
  boostRateSelect: $("#boostRateSelect"),
  startupSpeed: $("#startupSpeed"),
  whatsNewTitle: $("#whatsNewTitle"),
  shortcutSearch: $("#shortcutSearch"),
  shortcutList: $("#shortcutList"),
  resetShortcuts: $("#resetShortcuts"),
  conflictWarning: $("#conflictWarning"),
  timeSaved: $("#timeSaved"),
  mostUsed: $("#mostUsed"),
  dailyUsage: $("#dailyUsage"),
  sessionAverage: $("#sessionAverage"),
  exportSettingsBtn: $("#exportSettingsBtn"),
  importSettingsBtn: $("#importSettingsBtn"),
  importSettingsInput: $("#importSettingsInput"),
  resetAnalyticsBtn: $("#resetAnalyticsBtn"),
  insightsFeedback: $("#insightsFeedback"),
  defaultNativeMode: $("#defaultNativeMode"),
  siteDomainLabel: $("#siteDomainLabel"),
  siteDisableToggle: $("#siteDisableToggle"),
  siteNativeMode: $("#siteNativeMode"),
  accessModeSelect: $("#accessModeSelect"),
  accessListInput: $("#accessListInput"),
  saveAccessList: $("#saveAccessList"),
  savedRulesCount: $("#savedRulesCount"),
  savedRulesList: $("#savedRulesList"),
  sitePanelHint: $("#sitePanelHint"),
  reviewPromptCard: $("#reviewPromptCard"),
  promptTimeSaved: $("#promptTimeSaved"),
  rateBtn: $("#rateBtn"),
  dismissReviewBtn: $("#dismissReviewBtn"),
  shareToggleBtn: $("#shareToggleBtn"),
  shareSheet: $("#shareSheet"),
  closeShareBtn: $("#closeShareBtn"),
  shareMessagePreview: $("#shareMessagePreview"),
  shareWhatsappBtn: $("#shareWhatsappBtn"),
  copyShareBtn: $("#copyShareBtn")
};

let activeTabId = null;
let state = null;
let shortcuts = {};
let recordingAction = null;
let holdDelay = 0;
let holdInterval = 0;
let holdActivated = false;
let suppressClick = false;
let pollTimer = 0;
let lastPresetsSig = "";
let lastSettingsSig = "";
let lastShortcutsSig = "";
let lastRulesSig = "";

const activeStep = () => {
  const allowed = globalThis.YSC_ALLOWED_STEPS || [0.05, 0.1, 0.25, 0.5];
  const candidate = Number(state?.settings?.speedStep ?? SPEED_STEP);
  return allowed.includes(candidate) ? candidate : SPEED_STEP;
};
const clampRate = (rate, step = activeStep()) => {
  return Math.min(MAX_RATE, Math.max(MIN_RATE, Math.round(Number(rate) / step) * step));
};
// Use shared formatRate from constants.js, with local fallback
const formatRate = (rate, step = activeStep()) => {
  if (globalThis.YSC_FORMAT_RATE) {
    return globalThis.YSC_FORMAT_RATE(rate, step);
  }
  return `${String(Number(clampRate(rate, step).toFixed(2)))}x`;
};

const formatTime = (seconds) => {
  const value = Number(seconds);

  if (!Number.isFinite(value) || value <= 0) {
    return "0:00";
  }

  const total = Math.floor(value);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;

  if (hours) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  return `${minutes}:${String(secs).padStart(2, "0")}`;
};

const formatDuration = (seconds) => {
  const minutes = Math.round((Number(seconds) || 0) / 60);

  if (minutes < 1) {
    return "0m";
  }

  if (minutes < 60) {
    return `${minutes}m`;
  }

  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
};

const sendMessage = (message) => new Promise((resolve) => {
  if (!activeTabId) {
    resolve(null);
    return;
  }

  // Send message to all frames so embedded videos (iframes) can respond
  chrome.tabs.sendMessage(activeTabId, message, (response) => {
    if (chrome.runtime.lastError || !response?.ok) {
      resolve(null);
      return;
    }

    resolve(response.state || null);
  });
});

const parseHostList = (text) => text
  .split(/[\n,]+/)
  .map((line) => line.trim().toLowerCase())
  .filter(Boolean);

const normalizeStoredAccessList = (raw) => {
  if (Array.isArray(raw)) {
    return raw.map((host) => String(host).trim().toLowerCase()).filter(Boolean);
  }

  if (typeof raw === "string") {
    return parseHostList(raw);
  }

  return [];
};

const isLiveContentState = () => Boolean(state?.tab?.url);

const persistAccessListFallback = (mode, hosts) => {
  const normalizedMode = mode === "whitelist" || mode === "blacklist" ? mode : "all";

  saveLocal(STORAGE_KEYS.siteAccessMode, normalizedMode);
  saveLocal(STORAGE_KEYS.siteAccessList, hosts);
  state = {
    ...state,
    tab: {
      ...state.tab,
      siteAccessMode: normalizedMode,
      siteAccessList: hosts
    }
  };
  renderState();
};

const getActiveTab = () => new Promise((resolve) => {
  chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => resolve(tab || null));
});

const loadFallbackSettings = () => new Promise((resolve) => {
  chrome.storage.local.get(null, (values) => {
    resolve(values || {});
  });
});

const cloneDefaultShortcuts = () => JSON.parse(JSON.stringify(DEFAULT_SHORTCUTS));

/**
 * Normalizes stored shortcuts against supported DEFAULT_SHORTCUTS keys.
 *
 * Why this exists:
 * When the popup falls back to reading chrome.storage.local directly without a live content script,
 * removed shortcut keys stored by older versions must be stripped so they do not appear in the UI.
 *
 * @param {object} storedShortcuts - Raw shortcut map from local storage.
 * @returns {object} Normalized shortcut map matching DEFAULT_SHORTCUTS keys.
 */
const normalizeFallbackShortcuts = (storedShortcuts) => {
  const source = storedShortcuts && typeof storedShortcuts === "object" && !Array.isArray(storedShortcuts)
    ? storedShortcuts
    : {};

  return Object.fromEntries(
    Object.entries(DEFAULT_SHORTCUTS).map(([action, fallback]) => [
      action,
      source[action] && typeof source[action] === "object"
        ? { ...fallback, ...source[action] }
        : { ...fallback }
    ])
  );
};

const saveLocal = (key, value) => {
  chrome.storage.local.set({ [key]: value });
};

const shortcutSignature = (shortcut) => [
  shortcut.ctrl ? "Ctrl" : "",
  shortcut.alt ? "Alt" : "",
  shortcut.shift ? "Shift" : "",
  shortcut.meta ? "Meta" : "",
  shortcut.code
].filter(Boolean).join("+");

/**
 * Generates a user-friendly string representation of a keydown event.
 * 
 * Why this code exists:
 * Users customize key shortcuts via keypresses in the shortcut manager.
 * This converts standard keyboard event parameters to clean visual representations.
 * 
 * @danishansari-dev event - The keyboard event object to translate.
 * @returns {string} Formatted shortcut label (e.g. "Ctrl + Shift + [").
 */
const shortcutLabelFromEvent = (event) => {
  const parts = [];

  if (event.ctrlKey) parts.push("Ctrl");
  if (event.altKey) parts.push("Alt");
  if (event.shiftKey) parts.push("Shift");
  if (event.metaKey) parts.push("Meta");

  const key = event.code
    .replace(/^Key/, "")
    .replace(/^Digit/, "")
    .replace(/^Numpad/, "Num ");

  // Map specific technical key codes to standard user-friendly characters for display
  parts.push(
    key === "Period" ? "."
    : key === "Comma" ? ","
    : key === "BracketLeft" ? "["
    : key === "BracketRight" ? "]"
    : key === "Backslash" ? "\\"
    : key
  );

  return parts.join(" + ");
};

const shortcutFromEvent = (event, existing = {}) => ({
  ...existing,
  code: event.code,
  shift: event.shiftKey,
  ctrl: event.ctrlKey,
  alt: event.altKey,
  meta: event.metaKey,
  hold: Boolean(existing.hold),
  label: existing.hold ? `${shortcutLabelFromEvent(event)} (hold)` : shortcutLabelFromEvent(event)
});

/**
 * Detects conflicts among defined shortcuts.
 * 
 * Why this code exists:
 * Users can customize keyboard shortcuts, but we must prevent assigning the same 
 * key combination to multiple actions. Unassigned/empty shortcuts are excluded from 
 * conflict detection.
 * 
 * @danishansari-dev
 * @returns {Set<string>} A set of action names that are in conflict.
 */
const getConflicts = () => {
  const seen = new Map();
  const conflicts = new Set();

  for (const [action, shortcut] of Object.entries(shortcuts)) {
    const signature = shortcutSignature(shortcut);

    // If the shortcut is unassigned (empty signature), do not flag as conflict
    if (!signature) {
      continue;
    }

    if (seen.has(signature)) {
      conflicts.add(action);
      conflicts.add(seen.get(signature));
    } else {
      seen.set(signature, action);
    }
  }

  return conflicts;
};

const renderPresets = () => {
  const sig = `${state?.rate || 1}|${state?.enabled}|${state?.hasVideo}|${activeStep()}`;
  if (sig === lastPresetsSig && els.presetGrid.children.length > 0) {
    return;
  }
  lastPresetsSig = sig;
  els.presetGrid.innerHTML = "";

  for (const preset of PRESETS) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "preset-chip";
    button.textContent = formatRate(preset);
    button.classList.toggle("active", Math.abs((state?.rate || 1) - preset) < 0.01);
    button.disabled = state && (!state.enabled || !state.hasVideo);
    button.addEventListener("click", () => setRate(preset));
    els.presetGrid.append(button);
  }
};

const renderSettings = () => {
  const sig = JSON.stringify(state?.settings || {});
  if (sig === lastSettingsSig && els.settingsGrid.children.length > 0) {
    return;
  }
  lastSettingsSig = sig;
  els.settingsGrid.innerHTML = "";

  for (const [key, title, subtitle] of SETTING_DEFS) {
    const label = document.createElement("label");
    label.className = "setting-toggle";

    // Build DOM safely without innerHTML to prevent XSS if data ever becomes user-editable
    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = Boolean(state?.settings?.[key]);

    const miniSwitch = document.createElement("span");
    miniSwitch.className = "mini-switch";

    const copy = document.createElement("span");
    copy.className = "setting-copy";

    const strong = document.createElement("strong");
    strong.textContent = title;

    const sub = document.createElement("span");
    sub.textContent = subtitle;

    copy.append(strong, sub);
    label.append(input, miniSwitch, copy);

    input.addEventListener("change", (event) => updateSetting(key, event.target.checked));
    els.settingsGrid.append(label);
  }

  // Clear any existing options in the select element
  els.startupSpeed.innerHTML = "";
  // Why this code exists:
  // Dynamically populating options using safe DOM methods instead of innerHTML
  // prevents unsafe assignment warnings and complies with store safety reviews.
  for (const speed of STARTUP_SPEEDS) {
    const option = document.createElement("option");
    option.value = String(speed);
    option.textContent = formatRate(speed, 0.25);
    els.startupSpeed.append(option);
  }
  els.startupSpeed.value = String(state?.settings?.startupDefaultSpeed || 1);
  if (els.speedStepSelect) {
    els.speedStepSelect.value = String(activeStep());
  }
  if (els.boostRateSelect) {
    els.boostRateSelect.value = String(state?.settings?.boostRate || 2);
  }
};

const renderShortcuts = (force = false) => {
  const query = els.shortcutSearch.value.trim().toLowerCase();
  const sig = `${query}|${recordingAction || ""}|${JSON.stringify(shortcuts || {})}`;
  if (!force && sig === lastShortcutsSig && els.shortcutList.children.length > 0) {
    return;
  }
  lastShortcutsSig = sig;
  const conflicts = getConflicts();

  els.conflictWarning.hidden = conflicts.size === 0;
  els.shortcutList.innerHTML = "";

  for (const [action, shortcut] of Object.entries(shortcuts)) {
    const name = SHORTCUT_NAMES[action] || action;
    const searchable = `${name} ${shortcut.label}`.toLowerCase();

    if (query && !searchable.includes(query)) {
      continue;
    }

    const card = document.createElement("div");
    card.className = "shortcut-card";
    card.classList.toggle("conflict", conflicts.has(action));

    // Why this code exists:
    // Building shortcut cards safely without innerHTML ensures strict compliance
    // with browser extensions safety guidelines and avoids review rejections.
    const textGroup = document.createElement("div");
    const strong = document.createElement("strong");
    strong.textContent = name;
    const span = document.createElement("span");
    span.textContent = conflicts.has(action)
      ? "Shortcut conflict"
      : (shortcut.code ? "Click keycap to edit" : "Unassigned — click to set");
    textGroup.append(strong, span);

    const actions = document.createElement("div");
    actions.className = "shortcut-actions";

    const button = document.createElement("button");
    button.className = `keycap ${recordingAction === action ? "recording" : ""}`;
    button.type = "button";
    button.textContent = recordingAction === action ? "Press keys" : (shortcut.label || "None");

    actions.append(button);

    if (shortcut.code && recordingAction !== action) {
      const clearBtn = document.createElement("button");
      clearBtn.className = "shortcut-clear-btn";
      clearBtn.type = "button";
      clearBtn.title = `Clear ${name}`;
      clearBtn.setAttribute("aria-label", `Clear ${name}`);
      clearBtn.textContent = "×";
      clearBtn.addEventListener("click", () => {
        shortcuts = {
          ...shortcuts,
          [action]: { ...shortcut, code: "", label: "", shift: false, ctrl: false, alt: false, meta: false }
        };
        renderShortcuts(true);
        updateShortcuts();
      });
      actions.append(clearBtn);
    }

    card.append(textGroup, actions);

    button.addEventListener("click", () => {
      recordingAction = recordingAction === action ? null : action;
      renderShortcuts(true);
    });
    els.shortcutList.append(card);
  }
};

/**
 * Renders saved per-site and per-channel speed rules with delete actions.
 */
const renderSavedRules = () => {
  if (!els.savedRulesList || !els.savedRulesCount) {
    return;
  }

  const channelRates = state?.rules?.channelRates || {};
  const sitePolicies = state?.rules?.sitePolicies || {};
  const sig = JSON.stringify({ channelRates, sitePolicies });
  if (sig === lastRulesSig) {
    return;
  }
  lastRulesSig = sig;

  const entries = [];
  for (const [channelKey, rate] of Object.entries(channelRates)) {
    entries.push({ kind: "channel", key: channelKey, label: channelKey, meta: "YouTube channel", rate });
  }
  for (const [host, policy] of Object.entries(sitePolicies)) {
    const parts = [];
    if (policy?.disabled) parts.push("Disabled");
    if (policy?.nativeMode) parts.push(`Native: ${policy.nativeMode}`);
    entries.push({
      kind: "site",
      key: host,
      label: host,
      meta: parts.length ? parts.join(" · ") : "Website rule",
      rate: policy?.preferredRate ?? null
    });
  }

  els.savedRulesCount.textContent = `${entries.length} ${entries.length === 1 ? "rule" : "rules"}`;
  els.savedRulesList.innerHTML = "";

  if (!entries.length) {
    const empty = document.createElement("p");
    empty.className = "saved-rules-empty";
    empty.textContent = "No saved site or channel speed rules yet.";
    els.savedRulesList.append(empty);
    return;
  }

  for (const entry of entries) {
    const row = document.createElement("div");
    row.className = "saved-rule-item";

    const info = document.createElement("div");
    const nameEl = document.createElement("strong");
    nameEl.textContent = entry.label;
    nameEl.title = entry.label;
    const metaEl = document.createElement("span");
    metaEl.textContent = entry.meta;
    info.append(nameEl, metaEl);

    const pill = document.createElement("span");
    pill.className = "rule-rate-pill";
    pill.textContent = Number.isFinite(Number(entry.rate)) ? formatRate(entry.rate) : "Policy";

    const delBtn = document.createElement("button");
    delBtn.className = "rule-delete-btn";
    delBtn.type = "button";
    delBtn.title = `Delete rule for ${entry.label}`;
    delBtn.setAttribute("aria-label", `Delete rule for ${entry.label}`);
    delBtn.textContent = "×";
    delBtn.addEventListener("click", async () => {
      const message = entry.kind === "channel"
        ? { type: "YSC_DELETE_CHANNEL_RATE", channelKey: entry.key }
        : { type: "YSC_DELETE_SITE_POLICY", host: entry.key };
      const responded = await sendMessage(message);
      if (responded) {
        setStateFromResponse(responded);
      } else {
        const storageKey = entry.kind === "channel" ? STORAGE_KEYS.channelRates : STORAGE_KEYS.sitePolicies;
        const map = { ...(entry.kind === "channel" ? channelRates : sitePolicies) };
        delete map[entry.key];
        saveLocal(storageKey, map);
        state = {
          ...state,
          rules: {
            ...state.rules,
            [entry.kind === "channel" ? "channelRates" : "sitePolicies"]: map
          }
        };
        lastRulesSig = "";
        renderSavedRules();
      }
    });

    row.append(info, pill, delBtn);
    els.savedRulesList.append(row);
  }
};

const renderTheme = () => {
  const mode = state?.settings?.themeMode || "auto";

  document.documentElement.dataset.theme = mode;
  document.querySelectorAll("[data-theme-choice]").forEach((button) => {
    button.classList.toggle("active", button.dataset.themeChoice === mode);
  });
};

const renderState = () => {
  const rate = state?.rate || 1;
  const enabled = state?.enabled !== false;
  const hasVideo = Boolean(state?.hasVideo);
  const status = state?.status || "No video detected";
  const accessBlocked = Boolean(state?.tab?.accessBlockedReason);
  const canControl = enabled && hasVideo && !accessBlocked;
  const duration = state?.video?.duration || 0;
  const currentTime = state?.video?.currentTime || 0;
  const progress = duration ? Math.min(100, (currentTime / duration) * 100) : 0;
  const dialProgress = (rate - MIN_RATE) / (MAX_RATE - MIN_RATE);

  appShell.classList.toggle("is-disabled", !enabled);
  els.enabledToggle.checked = enabled;
  els.statusText.textContent = status;
  els.statusDot.className = `status-dot ${enabled && hasVideo ? "active" : !enabled ? "disabled" : ""}`;
  els.decreaseBtn.disabled = !canControl;
  els.increaseBtn.disabled = !canControl;
  els.speedValue.textContent = formatRate(rate);
  els.dialProgress.style.strokeDashoffset = String(DIAL_CIRCUMFERENCE * (1 - dialProgress));
  els.videoTitle.textContent = hasVideo
    ? state.video.title
    : (isLiveContentState() ? "No active video found on this page." : "Open a tab with video to sync controls.");
  els.tabStatus.textContent = hasVideo ? (state.video.paused ? "Paused" : "Playing") : "Waiting";
  els.currentTime.textContent = formatTime(currentTime);
  els.duration.textContent = formatTime(duration);
  if (els.timeRemaining) {
    const remaining = Math.max(0, duration - currentTime);
    els.timeRemaining.textContent = hasVideo && remaining > 0
      ? `${formatTime(remaining / Math.max(0.25, rate))} left at ${formatRate(rate)}`
      : "";
  }
  const loopState = state?.loopState || "off";
  if (els.abLoopBtn) {
    els.abLoopBtn.classList.toggle("is-active", loopState !== "off");
    els.abLoopBtn.textContent = loopState === "a" ? "Set B" : (loopState === "active" ? "Loop On" : "A-B Loop");
  }
  [els.seekBackBtn, els.seekForwardBtn, els.toggleLastSpeedBtn, els.abLoopBtn].forEach((btn) => {
    if (btn) btn.disabled = !canControl;
  });
  els.videoProgress.style.width = `${progress}%`;
  els.infoSpeed.textContent = formatRate(rate);
  els.domainText.textContent = state?.tab?.domain || "-";
  els.timeSaved.textContent = formatDuration(state?.analytics?.timeSavedSeconds);
  els.mostUsed.textContent = state?.analytics?.mostUsedSpeed || formatRate(rate);
  els.dailyUsage.textContent = formatDuration(state?.analytics?.dailyUsageSeconds);
  els.sessionAverage.textContent = formatRate(state?.analytics?.sessionAverageSpeed || rate);

  // Why this exists:
  // Conditionally renders the store review solicitation card once the user has saved at least 1 hour of time.
  const timeSavedSec = state?.analytics?.timeSavedSeconds || 0;
  const reviewPromptDismissed = Boolean(state?.reviewPromptDismissed);
  if (timeSavedSec >= 3600 && !reviewPromptDismissed) {
    els.promptTimeSaved.textContent = formatDuration(timeSavedSec);
    const isFirefox = typeof chrome !== "undefined" && chrome.runtime?.getURL && chrome.runtime.getURL("").startsWith("moz-extension");
    if (isFirefox) {
      els.rateBtn.href = "https://addons.mozilla.org/en-US/firefox/addon/universal-video-speed-ctrl/";
    } else {
      els.rateBtn.href = "https://chromewebstore.google.com/detail/" + chrome.runtime.id;
    }
    els.reviewPromptCard.hidden = false;
  } else {
    els.reviewPromptCard.hidden = true;
  }

  shortcuts = state?.shortcuts || shortcuts;
  renderTheme();
  renderPresets();
  renderSettings();
  renderShortcuts();
  renderSavedRules();

  const live = isLiveContentState();
  const tab = state?.tab || {};

  els.defaultNativeMode.value = state?.settings?.defaultNativeMode === "sync" ? "sync" : "override";
  els.siteDomainLabel.textContent = live ? (tab.domain || "-") : "-";
  els.sitePanelHint.textContent = live ? "Domain rules" : "Open a web tab";

  if (els.siteDisableToggle) {
    const siteDisabled = Boolean(tab.siteDisabled);
    els.siteDisableToggle.disabled = !live;
    els.siteDisableToggle.classList.toggle("is-disabled-site", siteDisabled);
    els.siteDisableToggle.textContent = siteDisabled ? "Enable on this site" : "Disable on this site";
  }

  els.siteNativeMode.value = !live
    ? "default"
    : (tab.siteNativeOverride === "override" || tab.siteNativeOverride === "sync"
      ? tab.siteNativeOverride
      : "default");
  els.siteNativeMode.disabled = !live;

  // Why this exists:
  // Polling refreshes state every 1s; skip overwriting form controls while the user
  // is actively editing them so typed domains or dropdown choices are never wiped out.
  if (document.activeElement !== els.accessModeSelect) {
    els.accessModeSelect.value = tab.siteAccessMode === "whitelist" || tab.siteAccessMode === "blacklist"
      ? tab.siteAccessMode
      : "all";
  }
  if (document.activeElement !== els.accessListInput) {
    els.accessListInput.value = Array.isArray(tab.siteAccessList) ? tab.siteAccessList.join("\n") : "";
  }

  requestAnimationFrame(() => {
    els.speedReadout.classList.add("changed");
    setTimeout(() => els.speedReadout.classList.remove("changed"), 150);
  });
};

const refreshState = async () => {
  const nextState = await sendMessage({ type: "YSC_GET_STATE" });

  if (nextState) {
    state = nextState;
    renderState();
  }
};

const setStateFromResponse = (nextState) => {
  if (!nextState) {
    return;
  }

  state = nextState;
  renderState();
};

const setRate = async (rate) => {
  const nextState = await sendMessage({ type: "YSC_SET_RATE", rate });

  if (nextState) {
    setStateFromResponse(nextState);
    return;
  }

  state = {
    ...state,
    rate: clampRate(rate),
    preferredRate: clampRate(rate)
  };
  saveLocal(STORAGE_KEYS.rate, clampRate(rate));
  renderState();
};

const moveRate = async (direction) => {
  const nextState = await sendMessage({ type: "YSC_MOVE_RATE", direction });
  if (nextState) {
    setStateFromResponse(nextState);
    return;
  }

  const nextRate = clampRate((state?.rate || 1) + (direction * activeStep()));
  state = { ...state, rate: nextRate, preferredRate: nextRate };
  saveLocal(STORAGE_KEYS.rate, nextRate);
  renderState();
};

const updateSetting = async (key, value) => {
  const nextState = await sendMessage({ type: "YSC_UPDATE_SETTING", key, value });

  if (nextState) {
    setStateFromResponse(nextState);
    return;
  }

  state = {
    ...state,
    enabled: key === "enabled" ? Boolean(value) : state.enabled,
    settings: {
      ...state.settings,
      [key]: value
    }
  };

  // Map inverted UI keys to their actual storage key names
  const INVERTED_KEY_MAP = { widgetEnabled: "widgetHidden", overlayEnabled: "toastHidden" };
  const mappedKey = INVERTED_KEY_MAP[key] || key;
  const storageKey = STORAGE_KEYS[mappedKey];

  if (storageKey) {
    // Widget and overlay use inverted semantics: UI shows "enabled", storage stores "hidden"
    saveLocal(storageKey, INVERTED_KEY_MAP[key] ? !value : value);
  }

  renderState();
};

const resetShortcuts = async () => {
  recordingAction = null;
  const nextState = await sendMessage({ type: "YSC_RESET_SHORTCUTS" });

  if (nextState) {
    setStateFromResponse(nextState);
    return;
  }

  shortcuts = cloneDefaultShortcuts();
  state = { ...state, shortcuts };
  saveLocal(STORAGE_KEYS.shortcuts, shortcuts);
  renderState();
};

const updateShortcuts = async () => {
  const nextState = await sendMessage({ type: "YSC_UPDATE_SHORTCUTS", shortcuts });

  if (nextState) {
    setStateFromResponse(nextState);
    return;
  }

  state = { ...state, shortcuts };
  saveLocal(STORAGE_KEYS.shortcuts, shortcuts);
  renderState();
};

const stopHold = ({ suppress = holdActivated } = {}) => {
  clearTimeout(holdDelay);
  clearInterval(holdInterval);
  holdDelay = 0;
  holdInterval = 0;
  holdActivated = false;
  els.decreaseBtn.classList.remove("holding");
  els.increaseBtn.classList.remove("holding");

  if (suppress) {
    suppressClick = true;
    setTimeout(() => {
      suppressClick = false;
    }, 350);
  }
};

const startHold = (direction, button, event) => {
  if (event.pointerType === "mouse" && event.button !== 0) {
    return;
  }

  stopHold({ suppress: false });
  button.classList.add("holding");
  holdDelay = setTimeout(() => {
    holdActivated = true;
    moveRate(direction);
    holdInterval = setInterval(() => moveRate(direction), HOLD_REPEAT_MS);
  }, HOLD_DELAY_MS);
};

const wireHoldButton = (button, direction) => {
  button.addEventListener("click", () => {
    if (suppressClick) {
      suppressClick = false;
      return;
    }

    moveRate(direction);
  });
  button.addEventListener("pointerdown", (event) => startHold(direction, button, event));
  button.addEventListener("pointerup", () => stopHold());
  button.addEventListener("pointercancel", () => stopHold());
  button.addEventListener("pointerleave", () => stopHold());
};

const bootstrapFallbackState = async () => {
  const values = await loadFallbackSettings();
  const enabled = values["youtubeSpeedController.enabled"] !== false;

  state = {
    status: "No video detected",
    enabled,
    hasVideo: false,
    rate: clampRate(values["youtubeSpeedController.playbackRate"] || 1),
    preferredRate: clampRate(values["youtubeSpeedController.playbackRate"] || 1),
    settings: {
      enabled,
      widgetEnabled: values["youtubeSpeedController.widgetHidden"] !== true,
      keyboardEnabled: values["youtubeSpeedController.keyboardEnabled"] !== false,
      boostEnabled: values["youtubeSpeedController.boostEnabled"] !== false,
      boostRate: clampRate(values["youtubeSpeedController.boostRate"] ?? 2, 0.25),
      boostToggleMode: values["youtubeSpeedController.boostToggleMode"] === true,
      speedStep: (globalThis.YSC_ALLOWED_STEPS || [0.05, 0.1, 0.25, 0.5]).includes(Number(values["youtubeSpeedController.speedStep"]))
        ? Number(values["youtubeSpeedController.speedStep"])
        : SPEED_STEP,
      audioEnabled: values["youtubeSpeedController.audioEnabled"] === true,
      preservesPitch: values["youtubeSpeedController.preservesPitch"] !== false,
      showToolbarBadge: values["youtubeSpeedController.showToolbarBadge"] !== false,
      rememberPerChannel: values["youtubeSpeedController.rememberPerChannel"] === true,
      rememberGlobally: values["youtubeSpeedController.rememberGlobally"] !== false,
      rememberPerSite: values["youtubeSpeedController.rememberPerSite"] !== false,
      autoApplyPreferredSpeed: values["youtubeSpeedController.autoApplyPreferredSpeed"] !== false,
      compactMode: values["youtubeSpeedController.compactMode"] === true,
      overlayEnabled: values["youtubeSpeedController.toastHidden"] !== true,
      fullscreenOnlyControls: values["youtubeSpeedController.fullscreenOnlyControls"] === true,
      themeMode: values["youtubeSpeedController.themeMode"] || "auto",
      startupDefaultSpeed: clampRate(values["youtubeSpeedController.startupDefaultSpeed"] || 1),
      defaultNativeMode: values["youtubeSpeedController.defaultNativeMode"] === "sync" ? "sync" : "override"
    },
    // Why this exists:
    // Tracks fallback prompt dismissal status in the local state in case the content script is disconnected.
    reviewPromptDismissed: values["youtubeSpeedController.reviewPromptDismissed"] === true,
    shortcuts: normalizeFallbackShortcuts(values["youtubeSpeedController.shortcuts"]),
    video: { title: "", duration: 0, currentTime: 0, paused: true },
    tab: {
      domain: "",
      url: "",
      isYouTube: false,
      siteDisabled: false,
      rememberPerSite: values["youtubeSpeedController.rememberPerSite"] !== false,
      sitePreferredRate: null,
      siteNativeOverride: null,
      nativeMode: values["youtubeSpeedController.defaultNativeMode"] === "sync" ? "sync" : "override",
      defaultNativeMode: values["youtubeSpeedController.defaultNativeMode"] === "sync" ? "sync" : "override",
      siteAccessMode: ["whitelist", "blacklist"].includes(values["youtubeSpeedController.siteAccessMode"])
        ? values["youtubeSpeedController.siteAccessMode"]
        : "all",
      siteAccessList: normalizeStoredAccessList(values["youtubeSpeedController.siteAccessList"]),
      accessBlockedReason: null,
      nativeControlsLikely: false
    },
    rules: {
      channelRates: values["youtubeSpeedController.channelRates"] || {},
      sitePolicies: values["youtubeSpeedController.sitePolicies"] || {}
    },
    analytics: {
      timeSavedSeconds: values["youtubeSpeedController.analytics"]?.timeSavedSeconds || 0,
      dailyUsageSeconds: values["youtubeSpeedController.analytics"]?.dailyUsageSeconds || 0,
      mostUsedSpeed: "1x",
      sessionAverageSpeed: 1
    }
  };
  shortcuts = state.shortcuts;
  renderState();
};

const init = async () => {
  activeTabId = (await getActiveTab())?.id || null;
  renderPresets();

  const nextState = await sendMessage({ type: "YSC_GET_STATE" });

  if (nextState) {
    state = nextState;
    shortcuts = state.shortcuts || {};
    renderState();
  } else {
    await bootstrapFallbackState();
  }

  startPolling();

  // Retry looking for a video in the background without blocking the UI
  if (!state?.hasVideo) {
    const MAX_RETRIES = 3;
    const RETRY_DELAY_MS = 500;

    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
      const retryState = await sendMessage({ type: "YSC_GET_STATE" });

      if (retryState?.hasVideo) {
        state = retryState;
        shortcuts = state.shortcuts || {};
        renderState();
        break;
      }
    }
  }
};

const startPolling = () => {
  if (pollTimer || document.hidden) {
    return;
  }

  pollTimer = setInterval(refreshState, 1000);
};

const stopPolling = () => {
  if (!pollTimer) {
    return;
  }

  clearInterval(pollTimer);
  pollTimer = 0;
};

/**
 * Returns the canonical friend-to-friend share message defined in constants.js.
 *
 * Why this exists:
 * Keeps copy consistent across WhatsApp sharing, clipboard copy, and the preview box.
 *
 * @returns {string} Share message text with links.
 */
const buildShareMessage = () => globalThis.YSC_SHARE_MESSAGE || [
  "Found a super useful browser extension — SpeedMint.",
  "You can change the speed of any video on the internet (YouTube, Netflix, courses, anything) up to 10x using simple shortcuts like [ ] \\ and hold X for instant boost. Even works on YouTube hover previews!",
  "",
  "Website: https://speedmint.vercel.app/",
  "Chrome: https://chromewebstore.google.com/detail/gjinmpjidodkbcgooeldokolkgejcfcp"
].join("\n");

/**
 * Builds the WhatsApp share redirect URL with the pre-filled recommendation text.
 *
 * @param {string} message - Plain text message to pre-fill in WhatsApp.
 * @returns {string} Encoded WhatsApp share URL.
 */
const buildWhatsAppShareUrl = (message = buildShareMessage()) => `https://wa.me/?text=${encodeURIComponent(message)}`;

/**
 * Toggles visibility of the inline share sheet in the popup header.
 *
 * @param {boolean} isOpen - Whether the share sheet should be visible.
 */
const setShareSheetOpen = (isOpen) => {
  if (!els.shareSheet || !els.shareToggleBtn) {
    return;
  }

  els.shareSheet.hidden = !isOpen;
  els.shareToggleBtn.setAttribute("aria-expanded", String(isOpen));
};

/**
 * Opens the WhatsApp share URL in a new browser tab.
 * Uses chrome.tabs.create inside the extension popup so the URL always opens cleanly.
 */
const openWhatsAppShare = () => {
  const url = buildWhatsAppShareUrl();

  if (typeof chrome !== "undefined" && chrome.tabs && typeof chrome.tabs.create === "function") {
    chrome.tabs.create({ url });
    return;
  }

  window.open(url, "_blank", "noopener,noreferrer");
};

/**
 * Copies the share message to the clipboard and briefly confirms on the button label.
 */
const copyShareMessage = async () => {
  const message = buildShareMessage();

  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(message);
    } else {
      throw new Error("Clipboard API unavailable");
    }
  } catch {
    // Fallback for restricted contexts where navigator.clipboard is unavailable.
    const textarea = document.createElement("textarea");
    textarea.value = message;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    textarea.remove();
  }

  if (els.copyShareBtn) {
    const previousLabel = els.copyShareBtn.textContent;
    els.copyShareBtn.textContent = "Copied!";
    setTimeout(() => {
      if (els.copyShareBtn) {
        els.copyShareBtn.textContent = previousLabel || "Copy";
      }
    }, 1500);
  }
};

/**
 * Shows a short transient feedback line under the Insights tool buttons.
 *
 * @param {string} text - Feedback message to display.
 */
const showInsightsFeedback = (text) => {
  if (!els.insightsFeedback) return;
  els.insightsFeedback.textContent = text;
  els.insightsFeedback.hidden = false;
  setTimeout(() => {
    if (els.insightsFeedback) {
      els.insightsFeedback.hidden = true;
    }
  }, 2400);
};

/**
 * Exports all SpeedMint settings, shortcuts, and rules as a downloadable JSON file.
 */
const exportSettingsJson = () => {
  chrome.storage.local.get(null, (values) => {
    const payload = {};
    for (const [key, val] of Object.entries(values || {})) {
      if (key.startsWith("youtubeSpeedController.")) {
        payload[key] = val;
      }
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "speedmint-settings.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showInsightsFeedback("Exported settings to speedmint-settings.json");
  });
};

/**
 * Imports SpeedMint settings from a user-selected JSON backup file.
 *
 * @param {Event} event - File input change event.
 */
const importSettingsJson = async (event) => {
  const file = event.target?.files?.[0];
  if (!file) return;

  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const updates = {};
    for (const [key, val] of Object.entries(parsed || {})) {
      if (key.startsWith("youtubeSpeedController.")) {
        updates[key] = val;
      }
    }
    if (!Object.keys(updates).length) {
      showInsightsFeedback("No SpeedMint settings found in file.");
      return;
    }
    chrome.storage.local.set(updates, () => {
      lastPresetsSig = "";
      lastSettingsSig = "";
      lastShortcutsSig = "";
      lastRulesSig = "";
      refreshState();
      showInsightsFeedback("Imported settings successfully.");
    });
  } catch {
    showInsightsFeedback("Invalid JSON backup file.");
  } finally {
    event.target.value = "";
  }
};

// Sync "What's New" header with the active manifest version so it never goes stale.
if (els.whatsNewTitle && typeof chrome !== "undefined" && chrome.runtime?.getManifest) {
  const version = chrome.runtime.getManifest()?.version;
  if (version) {
    els.whatsNewTitle.textContent = `What's New in v${version}`;
  }
}

els.enabledToggle.addEventListener("change", (event) => updateSetting("enabled", event.target.checked));
els.startupSpeed.addEventListener("change", (event) => updateSetting("startupDefaultSpeed", Number(event.target.value)));
if (els.speedStepSelect) {
  els.speedStepSelect.addEventListener("change", (event) => updateSetting("speedStep", Number(event.target.value)));
}
if (els.boostRateSelect) {
  els.boostRateSelect.addEventListener("change", (event) => updateSetting("boostRate", Number(event.target.value)));
}
if (els.seekBackBtn) {
  els.seekBackBtn.addEventListener("click", async () => {
    setStateFromResponse(await sendMessage({ type: "YSC_SEEK_BY", deltaSeconds: -5 }));
  });
}
if (els.seekForwardBtn) {
  els.seekForwardBtn.addEventListener("click", async () => {
    setStateFromResponse(await sendMessage({ type: "YSC_SEEK_BY", deltaSeconds: 10 }));
  });
}
if (els.toggleLastSpeedBtn) {
  els.toggleLastSpeedBtn.addEventListener("click", async () => {
    setStateFromResponse(await sendMessage({ type: "YSC_TOGGLE_LAST_SPEED" }));
  });
}
if (els.abLoopBtn) {
  els.abLoopBtn.addEventListener("click", async () => {
    setStateFromResponse(await sendMessage({ type: "YSC_TOGGLE_AB_LOOP" }));
  });
}
if (els.siteDisableToggle) {
  els.siteDisableToggle.addEventListener("click", async () => {
    const nextDisabled = !Boolean(state?.tab?.siteDisabled);
    const responded = await sendMessage({ type: "YSC_SET_SITE_DISABLED", disabled: nextDisabled });
    if (responded) {
      setStateFromResponse(responded);
    }
  });
}
if (els.exportSettingsBtn) {
  els.exportSettingsBtn.addEventListener("click", exportSettingsJson);
}
if (els.importSettingsBtn && els.importSettingsInput) {
  els.importSettingsBtn.addEventListener("click", () => els.importSettingsInput.click());
  els.importSettingsInput.addEventListener("change", importSettingsJson);
}
if (els.resetAnalyticsBtn) {
  els.resetAnalyticsBtn.addEventListener("click", async () => {
    const responded = await sendMessage({ type: "YSC_RESET_ANALYTICS" });
    if (responded) {
      setStateFromResponse(responded);
    } else {
      saveLocal(STORAGE_KEYS.analytics, {
        dailyDate: "",
        dailyUsageSeconds: 0,
        timeSavedSeconds: 0,
        speedUsageSeconds: {},
        speedUsageByDate: {}
      });
      state = {
        ...state,
        analytics: {
          timeSavedSeconds: 0,
          dailyUsageSeconds: 0,
          mostUsedSpeed: "1x",
          sessionAverageSpeed: 1
        }
      };
      renderState();
    }
    showInsightsFeedback("Usage stats reset.");
  });
}
els.defaultNativeMode.addEventListener("change", (event) => updateSetting("defaultNativeMode", event.target.value));
els.dismissReviewBtn.addEventListener("click", async () => {
  // Why this exists:
  // Saves reviewPromptDismissed = true to local storage to prevent showing the rating prompt card.
  await updateSetting("reviewPromptDismissed", true);
});
if (els.shareMessagePreview) {
  els.shareMessagePreview.textContent = buildShareMessage();
}
if (els.shareToggleBtn) {
  els.shareToggleBtn.addEventListener("click", () => {
    setShareSheetOpen(Boolean(els.shareSheet?.hidden));
  });
}
if (els.closeShareBtn) {
  els.closeShareBtn.addEventListener("click", () => setShareSheetOpen(false));
}
if (els.shareWhatsappBtn) {
  els.shareWhatsappBtn.addEventListener("click", openWhatsAppShare);
}
if (els.copyShareBtn) {
  els.copyShareBtn.addEventListener("click", copyShareMessage);
}
els.siteNativeMode.addEventListener("change", async (event) => {
  const responded = await sendMessage({ type: "YSC_SET_SITE_NATIVE_MODE", mode: event.target.value });

  if (responded) {
    setStateFromResponse(responded);
  }
});
els.saveAccessList.addEventListener("click", async () => {
  const mode = els.accessModeSelect.value;
  const hosts = parseHostList(els.accessListInput.value);
  const responded = await sendMessage({ type: "YSC_SET_SITE_ACCESS_LIST", mode, hosts });

  if (responded) {
    setStateFromResponse(responded);
  } else {
    persistAccessListFallback(mode, hosts);
  }
});
els.shortcutSearch.addEventListener("input", renderShortcuts);
els.resetShortcuts.addEventListener("click", resetShortcuts);
document.querySelectorAll("[data-theme-choice]").forEach((button) => {
  button.addEventListener("click", () => updateSetting("themeMode", button.dataset.themeChoice));
});
document.addEventListener("keydown", (event) => {
  if (!recordingAction && event.code === "Escape" && els.shareSheet && !els.shareSheet.hidden) {
    setShareSheetOpen(false);
    return;
  }

  if (!recordingAction) {
    return;
  }

  event.preventDefault();
  event.stopPropagation();

  if (event.code === "Escape") {
    recordingAction = null;
    renderShortcuts();
    return;
  }

  shortcuts = {
    ...shortcuts,
    [recordingAction]: shortcutFromEvent(event, shortcuts[recordingAction])
  };
  recordingAction = null;
  renderShortcuts();
  updateShortcuts();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    stopPolling();
    return;
  }

  refreshState();
  startPolling();
});
// Use pagehide instead of deprecated unload so Chromium Permissions Policy never logs a violation.
window.addEventListener("pagehide", stopPolling);
wireHoldButton(els.decreaseBtn, -1);
wireHoldButton(els.increaseBtn, 1);

// Modern tab switcher logic.
// Switches active CSS states on navigation tab buttons and data-tab content containers.
document.querySelectorAll(".nav-tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = btn.dataset.tabTarget;
    document.querySelectorAll(".nav-tab-btn").forEach((b) => b.classList.toggle("active", b === btn));
    document.querySelectorAll(".tab-content").forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.tab === target);
    });
  });
});

init();
