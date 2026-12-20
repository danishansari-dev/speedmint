"use strict";

// Set up worker mock APIs before requiring the background script
global.importScripts = (path) => {
  if (path === "constants.js" || path === "src/constants.js") {
    require("../extension/src/constants.js");
  }
};

let storageData = {};
let installedListener = null;
let startupListener = null;
let messageListener = null;

// Mock chrome extension API
global.chrome = {
  action: {
    setBadgeText: jest.fn((details, callback) => {
      if (callback) callback();
    }),
    setBadgeBackgroundColor: jest.fn((details, callback) => {
      if (callback) callback();
    })
  },
  runtime: {
    lastError: null,
    onInstalled: {
      addListener: (fn) => {
        installedListener = fn;
      }
    },
    onStartup: {
      addListener: (fn) => {
        startupListener = fn;
      }
    },
    onMessage: {
      addListener: (fn) => {
        messageListener = fn;
      }
    }
  },
  storage: {
    local: {
      get: jest.fn((keys, callback) => {
        const result = {};
        if (Array.isArray(keys)) {
          keys.forEach(k => {
            result[k] = storageData[k];
          });
        } else if (typeof keys === "string") {
          result[keys] = storageData[keys];
        } else if (keys === null) {
          Object.assign(result, storageData);
        }
        callback(result);
      }),
      set: jest.fn((updates, callback) => {
        Object.assign(storageData, updates);
        if (callback) callback();
      })
    },
    onChanged: {
      addListener: (fn) => {
        storageOnChangedListener = fn;
      }
    }
  },
  tabs: {
    query: jest.fn((queryInfo, callback) => {
      callback([{ id: 1 }, { id: 2 }]);
    }),
    sendMessage: jest.fn((tabId, message, callback) => {
      if (callback) callback({ ok: true });
    })
  }
};

// Require background.js to execute its setup and listener registrations
require("../extension/src/background.js");

describe("background.js seeding and migration tests", () => {
  beforeEach(() => {
    storageData = {};
    jest.clearAllMocks();
  });

  test("seeds default values when storage is empty", () => {
    // Trigger installed callback (equivalent to first-time install)
    installedListener();

    // Verify storage has defaults seeded
    expect(chrome.storage.local.set).toHaveBeenCalled();
    expect(storageData["youtubeSpeedController.enabled"]).toBe(true);
    expect(storageData["youtubeSpeedController.playbackRate"]).toBe(1);
    expect(storageData["youtubeSpeedController.mouseWheelEnabled"]).toBeUndefined();
    expect(storageData["youtubeSpeedController.shortcuts"]).toBeDefined();
    expect(storageData["youtubeSpeedController.shortcuts"].increaseAlt).toBeUndefined();
    expect(storageData["youtubeSpeedController.shortcuts"].decreaseAlt).toBeUndefined();
  });

  test("migrates legacy shortcuts to brackets and removes deprecated alternates", () => {
    // Seed storage with legacy shortcuts and removed alternate keys
    storageData["youtubeSpeedController.shortcuts"] = {
      increase: { label: "Shift + .", code: "Period", shift: true },
      increaseAlt: { label: "Shift + .", code: "Period", shift: true },
      decrease: { label: "Shift + ,", code: "Comma", shift: true },
      decreaseAlt: { label: "Shift + ,", code: "Comma", shift: true },
      reset: { label: "Shift + Backspace", code: "Backspace", shift: true }
    };

    // Trigger installation migration
    installedListener();

    const migrated = storageData["youtubeSpeedController.shortcuts"];
    expect(migrated).toBeDefined();
    // Brackets should be set as primary
    expect(migrated.increase.code).toBe("BracketRight");
    expect(migrated.decrease.code).toBe("BracketLeft");
    expect(migrated.reset.code).toBe("Backslash");
    // Removed alternative shortcuts should be pruned
    expect(migrated.increaseAlt).toBeUndefined();
    expect(migrated.decreaseAlt).toBeUndefined();
  });

  test("updates toolbar badge via YSC_UPDATE_BADGE message without tabs permission", () => {
    expect(messageListener).toBeInstanceOf(Function);
    const sendResponse = jest.fn();

    messageListener({ type: "YSC_UPDATE_BADGE", text: "1.5x" }, { tab: { id: 42 } }, sendResponse);

    expect(chrome.action.setBadgeText).toHaveBeenCalledWith({ tabId: 42, text: "1.5x" }, expect.any(Function));
    expect(chrome.action.setBadgeBackgroundColor).toHaveBeenCalledWith({ tabId: 42, color: "#ff315a" }, expect.any(Function));
    expect(sendResponse).toHaveBeenCalledWith({ ok: true });
  });
});
