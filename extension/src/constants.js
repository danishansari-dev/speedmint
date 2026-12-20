/* eslint-env browser, worker */
"use strict";

/**
 * Shared constants for the SpeedMint – Video Speed Controller extension.
 * Loaded by content scripts (via manifest), popup (via <script>), and
 * service worker (via importScripts). Must work in all three contexts.
 */

/** Shared speed constants used by content script, popup, and service worker */
const YSC_SPEED_STEP = 0.25;
const YSC_ALLOWED_STEPS = Object.freeze([0.05, 0.1, 0.25, 0.5]);
const YSC_MIN_PLAYBACK_RATE = 0.25;
const YSC_MAX_PLAYBACK_RATE = 10;

/** Storage key map — single source of truth for all chrome.storage keys */
const YSC_STORAGE_KEYS = Object.freeze({
  rate: "youtubeSpeedController.playbackRate",
  widgetHidden: "youtubeSpeedController.widgetHidden",
  toastHidden: "youtubeSpeedController.toastHidden",
  enabled: "youtubeSpeedController.enabled",
  keyboardEnabled: "youtubeSpeedController.keyboardEnabled",
  boostEnabled: "youtubeSpeedController.boostEnabled",
  boostRate: "youtubeSpeedController.boostRate",
  boostToggleMode: "youtubeSpeedController.boostToggleMode",
  speedStep: "youtubeSpeedController.speedStep",
  audioEnabled: "youtubeSpeedController.audioEnabled",
  preservesPitch: "youtubeSpeedController.preservesPitch",
  showToolbarBadge: "youtubeSpeedController.showToolbarBadge",
  rememberPerChannel: "youtubeSpeedController.rememberPerChannel",
  rememberGlobally: "youtubeSpeedController.rememberGlobally",
  rememberPerSite: "youtubeSpeedController.rememberPerSite",
  autoApplyPreferredSpeed: "youtubeSpeedController.autoApplyPreferredSpeed",
  compactMode: "youtubeSpeedController.compactMode",
  fullscreenOnlyControls: "youtubeSpeedController.fullscreenOnlyControls",
  themeMode: "youtubeSpeedController.themeMode",
  startupDefaultSpeed: "youtubeSpeedController.startupDefaultSpeed",
  shortcuts: "youtubeSpeedController.shortcuts",
  channelRates: "youtubeSpeedController.channelRates",
  analytics: "youtubeSpeedController.analytics",
  sitePolicies: "youtubeSpeedController.sitePolicies",
  siteAccessMode: "youtubeSpeedController.siteAccessMode",
  siteAccessList: "youtubeSpeedController.siteAccessList",
  defaultNativeMode: "youtubeSpeedController.defaultNativeMode",
  reviewPromptDismissed: "youtubeSpeedController.reviewPromptDismissed"
});

const YSC_DEFAULT_SHORTCUTS = Object.freeze({
  increase: Object.freeze({ label: "]", code: "BracketRight" }),
  decrease: Object.freeze({ label: "[", code: "BracketLeft" }),
  reset: Object.freeze({ label: "\\", code: "Backslash" }),
  boost: Object.freeze({ label: "X (hold)", code: "KeyX", hold: true }),
  widgetToggle: Object.freeze({ label: "Shift + S", code: "KeyS", shift: true }),
  overlayToggle: Object.freeze({ label: "Shift + H", code: "KeyH", shift: true }),
  toggleLastSpeed: Object.freeze({ label: "", code: "" }),
  seekBack: Object.freeze({ label: "", code: "" }),
  seekForward: Object.freeze({ label: "", code: "" }),
  abLoop: Object.freeze({ label: "", code: "" }),
  preset1: Object.freeze({ label: "", code: "" }),
  preset2: Object.freeze({ label: "", code: "" }),
  preset3: Object.freeze({ label: "", code: "" }),
  preset4: Object.freeze({ label: "", code: "" }),
  preset5: Object.freeze({ label: "", code: "" }),
  preset10: Object.freeze({ label: "", code: "" })
});

const YSC_PRESET_ACTION_RATES = Object.freeze({
  preset1: 1,
  preset2: 2,
  preset3: 3,
  preset4: 4,
  preset5: 5,
  preset10: 10
});

/** Canonical public links used when sharing SpeedMint from the popup */
const YSC_SHARE_LINKS = Object.freeze({
  website: "https://speedmint.vercel.app/",
  chromeStore: "https://chromewebstore.google.com/detail/gjinmpjidodkbcgooeldokolkgejcfcp"
});

/**
 * Default friend-to-friend recommendation message pre-filled for WhatsApp / Copy share.
 * Kept short and conversational so users are comfortable sending it directly.
 */
const YSC_SHARE_MESSAGE = [
  "Found a super useful browser extension — SpeedMint.",
  "You can change the speed of any video on the internet (YouTube, Netflix, courses, anything) up to 10x using simple shortcuts like [ ] \\ and hold X for instant boost. Even works on YouTube hover previews!",
  "",
  `Website: ${YSC_SHARE_LINKS.website}`,
  `Chrome: ${YSC_SHARE_LINKS.chromeStore}`
].join("\n");

/**
 * Checks whether a normalized hostname matches a domain rule or wildcard pattern.
 *
 * Why this exists:
 * Users routinely enter bare domains like "netflix.com" or "*.coursera.org" expecting
 * them to match "www.netflix.com" and subdomains.
 *
 * @param {string} hostname - Active page hostname (e.g. "www.netflix.com").
 * @param {string} pattern - Rule pattern (e.g. "netflix.com" or "*.coursera.org").
 * @returns {boolean} True when the hostname matches the pattern.
 */
const YSC_HOST_MATCHES = (hostname, pattern) => {
  const host = String(hostname || "").trim().toLowerCase().replace(/^\.+|\.+$/g, "");
  const rawRule = String(pattern || "").trim().toLowerCase().replace(/^\.+|\.+$/g, "");
  if (!host || !rawRule) {
    return false;
  }

  const rule = rawRule.startsWith("*.") ? rawRule.slice(2) : rawRule;
  if (!rule) {
    return false;
  }

  return host === rule || host.endsWith(`.${rule}`);
};

/**
 * Finds the most specific matching key in a host-keyed policy map.
 *
 * @param {string} hostname - Active page hostname.
 * @param {object} policyMap - Map of domain/pattern keys to policy objects.
 * @returns {string|null} Best matching key or null if none match.
 */
const YSC_FIND_MATCHING_POLICY_KEY = (hostname, policyMap) => {
  if (!policyMap || typeof policyMap !== "object") {
    return null;
  }

  const host = String(hostname || "").trim().toLowerCase();
  if (!host) {
    return null;
  }

  if (Object.prototype.hasOwnProperty.call(policyMap, host)) {
    return host;
  }

  let bestKey = null;
  for (const key of Object.keys(policyMap)) {
    if (YSC_HOST_MATCHES(host, key)) {
      if (!bestKey || key.length > bestKey.length) {
        bestKey = key;
      }
    }
  }
  return bestKey;
};

/**
 * Formats a playback rate for display (e.g. 2 → "2x", 1.5 → "1.5x")
 * @param {number} rate - The playback rate to format
 * @param {number} [step=YSC_SPEED_STEP] - Rounding increment
 * @returns {string} Formatted rate string
 */
const YSC_FORMAT_RATE = (rate, step = YSC_SPEED_STEP) => {
  const numericStep = YSC_ALLOWED_STEPS.includes(Number(step)) ? Number(step) : YSC_SPEED_STEP;
  const clamped = Math.min(
    YSC_MAX_PLAYBACK_RATE,
    Math.max(YSC_MIN_PLAYBACK_RATE, Math.round(Number(rate) / numericStep) * numericStep)
  );

  return `${String(Number(clamped.toFixed(2)))}x`;
};

// Expose to globalThis so content scripts (running inside an IIFE) can access them
if (typeof globalThis !== "undefined") {
  globalThis.YSC_SPEED_STEP = YSC_SPEED_STEP;
  globalThis.YSC_ALLOWED_STEPS = YSC_ALLOWED_STEPS;
  globalThis.YSC_MIN_PLAYBACK_RATE = YSC_MIN_PLAYBACK_RATE;
  globalThis.YSC_MAX_PLAYBACK_RATE = YSC_MAX_PLAYBACK_RATE;
  globalThis.YSC_STORAGE_KEYS = YSC_STORAGE_KEYS;
  globalThis.YSC_DEFAULT_SHORTCUTS = YSC_DEFAULT_SHORTCUTS;
  globalThis.YSC_PRESET_ACTION_RATES = YSC_PRESET_ACTION_RATES;
  globalThis.YSC_SHARE_LINKS = YSC_SHARE_LINKS;
  globalThis.YSC_SHARE_MESSAGE = YSC_SHARE_MESSAGE;
  globalThis.YSC_HOST_MATCHES = YSC_HOST_MATCHES;
  globalThis.YSC_FIND_MATCHING_POLICY_KEY = YSC_FIND_MATCHING_POLICY_KEY;
  globalThis.YSC_FORMAT_RATE = YSC_FORMAT_RATE;
}
