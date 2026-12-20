/**
 * @jest-environment jsdom
 */
"use strict";

const fs = require("fs");
const path = require("path");

let mockState = null;
let mockLocalStorage = {};

describe("popup.js tests", () => {
  beforeAll(() => {
    // 1. Mock Chrome API
    global.chrome = {
      tabs: {
        query: jest.fn((info, callback) => {
          callback([{ id: 123, url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" }]);
        }),
        sendMessage: jest.fn((tabId, msg, callback) => {
          callback({ ok: true, state: mockState });
        }),
        create: jest.fn()
      },
      storage: {
        local: {
          get: jest.fn((keys, callback) => {
            callback(mockLocalStorage);
          }),
          set: jest.fn((values, callback) => {
            Object.assign(mockLocalStorage, values);
            if (callback) callback();
          })
        }
      },
      runtime: {
        lastError: null
      }
    };

    // 2. Load constants.js
    require("../extension/src/constants.js");

    // 3. Load popup.html into the jsdom document body
    const htmlPath = path.resolve(__dirname, "../extension/popup/popup.html");
    const html = fs.readFileSync(htmlPath, "utf8");
    document.documentElement.innerHTML = html;

    // 4. Mock window events that require browser context/extension context
    window.addEventListener = jest.fn();

    // 5. Load and execute popup.js with exports appended for verification
    const scriptPath = path.resolve(__dirname, "../extension/popup/popup.js");
    let scriptContent = fs.readFileSync(scriptPath, "utf8");
    scriptContent += `
      global.test_formatTime = formatTime;
      global.test_formatDuration = formatDuration;
      global.test_clampRate = clampRate;
      global.test_shortcutLabelFromEvent = shortcutLabelFromEvent;
      global.renderState = renderState;
      global.setPopupState = (s) => { state = s; };
      global.test_normalizeFallbackShortcuts = normalizeFallbackShortcuts;
      global.test_buildShareMessage = buildShareMessage;
      global.test_buildWhatsAppShareUrl = buildWhatsAppShareUrl;
      global.test_setShareSheetOpen = setShareSheetOpen;
    `;
    
    // Evaluate the script in this global environment
    eval(scriptContent);
  });

  beforeEach(() => {
    mockLocalStorage = {
      "youtubeSpeedController.enabled": true,
      "youtubeSpeedController.playbackRate": 1.5,
      "youtubeSpeedController.themeMode": "dark"
    };

    mockState = {
      rate: 1.5,
      enabled: true,
      hasVideo: true,
      status: "Playing",
      video: {
        title: "Rick Astley - Never Gonna Give You Up",
        duration: 212,
        currentTime: 42,
        paused: false
      },
      tab: {
        domain: "youtube.com",
        url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
      },
      analytics: {
        timeSavedSeconds: 120,
        dailyUsageSeconds: 300,
        mostUsedSpeed: "1.5x",
        sessionAverageSpeed: 1.5
      },
      settings: {
        enabled: true,
        widgetEnabled: true,
        themeMode: "dark"
      },
      shortcuts: globalThis.YSC_DEFAULT_SHORTCUTS
    };
  });

  test("formatTime formats seconds into human readable duration", () => {
    const formatTime = global.test_formatTime;
    expect(formatTime(0)).toBe("0:00");
    expect(formatTime(5)).toBe("0:05");
    expect(formatTime(65)).toBe("1:05");
    expect(formatTime(3665)).toBe("1:01:05");
  });

  test("formatDuration formats seconds into simplified minutes/hours description", () => {
    const formatDuration = global.test_formatDuration;
    expect(formatDuration(0)).toBe("0m");
    expect(formatDuration(45)).toBe("1m");
    expect(formatDuration(120)).toBe("2m");
    expect(formatDuration(3700)).toBe("1h 2m");
  });

  test("clampRate restricts playback speed inside boundaries", () => {
    const clampRate = global.test_clampRate;
    expect(clampRate(1)).toBe(1);
    expect(clampRate(0.1)).toBe(0.25);
    expect(clampRate(11)).toBe(10);
    expect(clampRate(1.15)).toBe(1.25); // rounds to nearest 0.25 step
  });

  test("shortcutLabelFromEvent translates KeyboardEvent modifiers and codes", () => {
    const labelFromEvent = global.test_shortcutLabelFromEvent;
    
    expect(labelFromEvent({ code: "KeyS", ctrlKey: false, altKey: false, shiftKey: true, metaKey: false })).toBe("Shift + S");
    expect(labelFromEvent({ code: "BracketRight", ctrlKey: false, altKey: false, shiftKey: false, metaKey: false })).toBe("]");
    expect(labelFromEvent({ code: "KeyA", ctrlKey: true, altKey: true, shiftKey: false, metaKey: false })).toBe("Ctrl + Alt + A");
  });

  test("popup syncs state values directly to the DOM elements", () => {
    // Trigger global renderState function defined in popup.js with mock state
    global.setPopupState(mockState);
    global.renderState();

    expect(document.getElementById("speedValue").textContent).toBe("1.5x");
    expect(document.getElementById("videoTitle").textContent).toBe("Rick Astley - Never Gonna Give You Up");
    expect(document.getElementById("currentTime").textContent).toBe("0:42");
    expect(document.getElementById("duration").textContent).toBe("3:32");
    expect(document.getElementById("domainText").textContent).toBe("youtube.com");
    expect(document.getElementById("timeSaved").textContent).toBe("2m");
  });

  test("popup handles shortcut conflict warning correctly", () => {
    // 1. By default with only default shortcuts (presets unassigned), there should be no conflicts
    global.setPopupState(mockState);
    global.renderState();
    expect(document.getElementById("conflictWarning").hidden).toBe(true);

    // 2. Introduce a conflict (two shortcuts mapped to the same key)
    const stateWithConflict = {
      ...mockState,
      shortcuts: {
        ...mockState.shortcuts,
        increase: { label: "]", code: "BracketRight" },
        decrease: { label: "]", code: "BracketRight" }
      }
    };
    global.setPopupState(stateWithConflict);
    global.renderState();
    expect(document.getElementById("conflictWarning").hidden).toBe(false);
  });

  test("popup omits removed wheel setting and alternative shortcuts", () => {
    const normalized = global.test_normalizeFallbackShortcuts({
      increase: { label: "]", code: "BracketRight" },
      increaseAlt: { label: "Shift + .", code: "Period", shift: true },
      decreaseAlt: { label: "Shift + ,", code: "Comma", shift: true }
    });
    expect(normalized.increaseAlt).toBeUndefined();
    expect(normalized.decreaseAlt).toBeUndefined();

    global.setPopupState({
      ...mockState,
      shortcuts: normalized
    });
    global.renderState();

    expect(document.getElementById("settingsGrid").textContent).not.toContain("Wheel / pinch");
    expect(document.getElementById("shortcutList").textContent).not.toContain("alternative");
  });

  test("share sheet builds WhatsApp URL and toggles cleanly", () => {
    const message = global.test_buildShareMessage();
    expect(message).toContain("SpeedMint");
    expect(message).toContain("https://speedmint.vercel.app/");
    expect(message).toContain("https://chromewebstore.google.com/detail/gjinmpjidodkbcgooeldokolkgejcfcp");

    const whatsappUrl = global.test_buildWhatsAppShareUrl(message);
    expect(whatsappUrl.startsWith("https://wa.me/?text=")).toBe(true);
    expect(decodeURIComponent(whatsappUrl.replace("https://wa.me/?text=", ""))).toBe(message);

    const shareSheet = document.getElementById("shareSheet");
    const shareToggleBtn = document.getElementById("shareToggleBtn");
    expect(shareSheet.hidden).toBe(true);

    shareToggleBtn.click();
    expect(shareSheet.hidden).toBe(false);
    expect(shareToggleBtn.getAttribute("aria-expanded")).toBe("true");

    document.getElementById("shareWhatsappBtn").click();
    expect(global.chrome.tabs.create).toHaveBeenCalledWith({ url: whatsappUrl });

    document.getElementById("closeShareBtn").click();
    expect(shareSheet.hidden).toBe(true);
    expect(shareToggleBtn.getAttribute("aria-expanded")).toBe("false");
  });

  test("popup shows time remaining, renders saved rules, and preserves focused access list input", () => {
    global.setPopupState({
      ...mockState,
      rate: 2,
      video: { title: "Lecture", duration: 600, currentTime: 120, paused: false },
      rules: {
        channelRates: { "/@codingchannel": 1.25 },
        sitePolicies: { "coursera.org": { preferredRate: 1.75 } }
      },
      tab: {
        domain: "coursera.org",
        url: "https://www.coursera.org/learn/test",
        siteDisabled: false,
        siteAccessMode: "all",
        siteAccessList: ["example.com"]
      }
    });
    global.renderState();

    expect(document.getElementById("timeRemaining").textContent).toBe("4:00 left at 2x");
    expect(document.getElementById("savedRulesCount").textContent).toBe("2 rules");
    expect(document.getElementById("savedRulesList").textContent).toContain("/@codingchannel");
    expect(document.getElementById("savedRulesList").textContent).toContain("coursera.org");

    const accessInput = document.getElementById("accessListInput");
    accessInput.value = "netflix.com";
    accessInput.focus();
    global.renderState();
    expect(accessInput.value).toBe("netflix.com");
  });
});
