"use strict";

const STORAGE_PREFIX = "youtubeSpeedController.";

// Why we inline default shortcuts in background.js instead of importing from constants.js:
// Manifest V3 service workers on Chrome can throw a DOMException or fail to register during updates
// when calling importScripts() synchronously at startup. Since background.js only needs the
// shortcuts object for seeding default values, inlining the default values eliminates this
// unstable importScripts dependency and ensures reliable service worker registration.
const DEFAULT_SHORTCUTS = {
  increase: { label: "]", code: "BracketRight" },
  decrease: { label: "[", code: "BracketLeft" },
  reset: { label: "\\", code: "Backslash" },
  boost: { label: "X (hold)", code: "KeyX", hold: true },
  widgetToggle: { label: "Shift + S", code: "KeyS", shift: true },
  overlayToggle: { label: "Shift + H", code: "KeyH", shift: true },
  toggleLastSpeed: { label: "", code: "" },
  seekBack: { label: "", code: "" },
  seekForward: { label: "", code: "" },
  abLoop: { label: "", code: "" },
  preset1: { label: "", code: "" },
  preset2: { label: "", code: "" },
  preset3: { label: "", code: "" },
  preset4: { label: "", code: "" },
  preset5: { label: "", code: "" },
  preset10: { label: "", code: "" }
};

const DEFAULT_STORAGE = {
  "youtubeSpeedController.enabled": true,
  "youtubeSpeedController.keyboardEnabled": true,
  "youtubeSpeedController.boostEnabled": true,
  "youtubeSpeedController.boostRate": 2,
  "youtubeSpeedController.boostToggleMode": false,
  "youtubeSpeedController.speedStep": 0.25,
  "youtubeSpeedController.audioEnabled": false,
  "youtubeSpeedController.preservesPitch": true,
  "youtubeSpeedController.showToolbarBadge": true,
  "youtubeSpeedController.rememberGlobally": true,
  "youtubeSpeedController.rememberPerSite": true,
  "youtubeSpeedController.rememberPerChannel": false,
  "youtubeSpeedController.autoApplyPreferredSpeed": true,
  "youtubeSpeedController.compactMode": false,
  "youtubeSpeedController.fullscreenOnlyControls": false,
  "youtubeSpeedController.themeMode": "auto",
  "youtubeSpeedController.defaultNativeMode": "override",
  "youtubeSpeedController.siteAccessMode": "all",
  "youtubeSpeedController.siteAccessList": [],
  "youtubeSpeedController.startupDefaultSpeed": 1,
  "youtubeSpeedController.playbackRate": 1,
  "youtubeSpeedController.shortcuts": DEFAULT_SHORTCUTS,
  "youtubeSpeedController.channelRates": {},
  "youtubeSpeedController.sitePolicies": {},
  "youtubeSpeedController.widgetHidden": false,
  "youtubeSpeedController.toastHidden": false,
  "youtubeSpeedController.reviewPromptDismissed": false
};

/**
 * Seeds fallback default settings to chrome.storage.local and migrates legacy shortcuts.
 * 
 * Why this code exists:
 * The extension must function immediately with default configurations on first run or update.
 * If users have legacy defaults stored (Shift+. , Shift+, , Shift+Backspace), this migrates
 * them automatically to the new bracket-based and backslash defaults (`[`, `]`, `\`).
 * 
 * @danishansari-dev - None
 * @returns {void}
 */
const seedDefaults = () => {
  chrome.storage.local.get(Object.keys(DEFAULT_STORAGE), (values) => {
    if (chrome.runtime.lastError) {
      console.error("[SpeedMint] Could not read settings.", chrome.runtime.lastError);
      return;
    }

    const updates = {};

    for (const [key, value] of Object.entries(DEFAULT_STORAGE)) {
      if (values[key] === undefined) {
        updates[key] = value;
      }
    }

    // Check for existing shortcuts and migrate them if they are unchanged from the old defaults.
    // Why this logic exists:
    // Legacy defaults (Shift+. , Shift+, , Shift+Backspace) are migrated to [, ], \,
    // and removed alternative shortcut keys (increaseAlt, decreaseAlt) are pruned from storage
    // so stale entries do not persist in popup fallback state.
    const currentShortcuts = values["youtubeSpeedController.shortcuts"];
    if (currentShortcuts) {
      let migrated = false;
      const nextShortcuts = { ...currentShortcuts };

      if (nextShortcuts.increaseAlt !== undefined) {
        delete nextShortcuts.increaseAlt;
        migrated = true;
      }

      if (nextShortcuts.decreaseAlt !== undefined) {
        delete nextShortcuts.decreaseAlt;
        migrated = true;
      }

      if (
        nextShortcuts.increase
        && nextShortcuts.increase.code === "Period"
        && nextShortcuts.increase.shift === true
      ) {
        nextShortcuts.increase = { label: "]", code: "BracketRight" };
        migrated = true;
      }

      if (
        nextShortcuts.decrease
        && nextShortcuts.decrease.code === "Comma"
        && nextShortcuts.decrease.shift === true
      ) {
        nextShortcuts.decrease = { label: "[", code: "BracketLeft" };
        migrated = true;
      }

      if (
        nextShortcuts.reset
        && nextShortcuts.reset.code === "Backspace"
        && nextShortcuts.reset.shift === true
      ) {
        nextShortcuts.reset = { label: "\\", code: "Backslash" };
        migrated = true;
      }

      if (migrated) {
        updates["youtubeSpeedController.shortcuts"] = nextShortcuts;
      }
    }

    if (Object.keys(updates).length) {
      chrome.storage.local.set(updates);
    }
  });
};

/**
 * Updates the extension toolbar badge for a specific tab to show the active speed.
 *
 * Why this exists:
 * Gives users instant at-a-glance speed feedback even when the floating widget is hidden.
 * Calling chrome.action.setBadgeText per tabId requires no extra "tabs" permission.
 *
 * @param {number|undefined} tabId - Target tab identifier from sender.tab.id.
 * @param {string} text - Short badge label (e.g. "1.5x" or "" to clear).
 */
const updateToolbarBadge = (tabId, text) => {
  if (!tabId || typeof chrome === "undefined" || !chrome.action?.setBadgeText) {
    return;
  }

  const label = String(text || "").slice(0, 4);
  chrome.action.setBadgeText({ tabId, text: label }, () => {
    void chrome.runtime?.lastError;
  });

  if (label && chrome.action.setBadgeBackgroundColor) {
    chrome.action.setBadgeBackgroundColor({ tabId, color: "#ff315a" }, () => {
      void chrome.runtime?.lastError;
    });
  }
};

chrome.runtime.onInstalled.addListener(seedDefaults);
chrome.runtime.onStartup.addListener(seedDefaults);

// Why we no longer relay storage changes via chrome.tabs.query:
// Content scripts listen to chrome.storage.onChanged directly, which eliminates the
// broad "tabs" permission from the manifest and reduces Chrome Web Store warnings.
if (chrome.runtime?.onMessage?.addListener) {
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message?.type === "YSC_UPDATE_BADGE") {
      updateToolbarBadge(sender?.tab?.id, message.text);
      if (sendResponse) {
        sendResponse({ ok: true });
      }
      return false;
    }

    return false;
  });
}
