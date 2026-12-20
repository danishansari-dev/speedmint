/**
 * @jest-environment jsdom
 */
"use strict";

const fs = require("fs");
const path = require("path");

describe("content.js core fixes and features", () => {
  beforeAll(() => {
    delete window.__youtubeSpeedControllerLoaded;
    delete window.__youtubeSpeedControllerCleanup;

    window.matchMedia = jest.fn(() => ({ matches: false }));
    global.chrome = {
      storage: {
        local: {
          get: jest.fn((keys, cb) => cb({})),
          set: jest.fn()
        },
        onChanged: {
          addListener: jest.fn(),
          removeListener: jest.fn()
        }
      },
      runtime: {
        lastError: null,
        onMessage: {
          addListener: jest.fn(),
          removeListener: jest.fn()
        },
        sendMessage: jest.fn((msg, cb) => {
          if (cb) cb({ ok: true });
        })
      }
    };

    require("../extension/src/constants.js");
    const contentSource = fs.readFileSync(
      path.resolve(__dirname, "../extension/src/content.js"),
      "utf8"
    );
    eval(contentSource);
  });

  afterAll(() => {
    if (typeof window.__youtubeSpeedControllerCleanup === "function") {
      window.__youtubeSpeedControllerCleanup();
    }
  });

  beforeEach(() => {
    const settings = globalThis.YSC_SETTINGS;
    Object.assign(settings, settings.getDefaultSnapshot());
  });

  test("channel rule takes precedence over site rule and global rate on YouTube", () => {
    const settings = globalThis.YSC_SETTINGS;
    const origLocation = window.location;
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { hostname: "www.youtube.com", href: "https://www.youtube.com/watch?v=abc", pathname: "/watch" }
    });

    try {
      settings.rememberPerChannel = true;
      settings.rememberPerSite = true;
      settings.rememberGlobally = true;
      settings.rate = 1.5;
      settings.sitePolicies = { "www.youtube.com": { preferredRate: 2 } };
      settings.channelRates = { "/@fastchannel": 1.25 };

      expect(settings.getPreferredRateForVideo("/@fastchannel")).toBe(1.25);
      expect(settings.getPreferredRateForVideo("/@otherchannel")).toBe(2);
    } finally {
      Object.defineProperty(window, "location", { configurable: true, value: origLocation });
    }
  });

  test("site access gate supports subdomains and *.wildcards", () => {
    const settings = globalThis.YSC_SETTINGS;
    const origLocation = window.location;
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { hostname: "www.netflix.com", href: "https://www.netflix.com/watch/1", pathname: "/watch/1" }
    });

    try {
      settings.siteAccessMode = "blacklist";
      settings.siteAccessList = ["netflix.com"];
      expect(settings.passesSiteAccessGate()).toBe(false);
      expect(settings.getAccessBlockReason()).toBe("blacklist");

      settings.siteAccessMode = "whitelist";
      settings.siteAccessList = ["*.netflix.com"];
      expect(settings.passesSiteAccessGate()).toBe(true);
      expect(settings.getAccessBlockReason()).toBeNull();
    } finally {
      Object.defineProperty(window, "location", { configurable: true, value: origLocation });
    }
  });

  test("normalizeShortcut preserves explicitly cleared shortcuts", () => {
    const settings = globalThis.YSC_SETTINGS;
    const normalized = settings.normalizeShortcut(
      { code: "", label: "" },
      { code: "BracketRight", label: "]" }
    );
    expect(normalized.code).toBe("");
    expect(normalized.label).toBe("");
  });

  test("getEffectiveBoostRate never slows playback down when already at or above boostRate", () => {
    const settings = globalThis.YSC_SETTINGS;
    const controller = globalThis.YSC_CONTROLLER;
    settings.boostRate = 2;

    expect(controller.getEffectiveBoostRate(1)).toBe(2);
    expect(controller.getEffectiveBoostRate(1.5)).toBe(2);
    expect(controller.getEffectiveBoostRate(2)).toBe(3);
    expect(controller.getEffectiveBoostRate(2.5)).toBe(3.5);
    expect(controller.getEffectiveBoostRate(9.75)).toBe(10);
  });

  test("deleteChannelRate and deleteSitePolicy remove saved rules cleanly", () => {
    const settings = globalThis.YSC_SETTINGS;
    settings.channelRates = { "/@chanA": 1.5, "/@chanB": 2 };
    settings.sitePolicies = { "coursera.org": { preferredRate: 1.75 } };

    settings.deleteChannelRate("/@chanA");
    settings.deleteSitePolicy("coursera.org");

    expect(settings.channelRates["/@chanA"]).toBeUndefined();
    expect(settings.channelRates["/@chanB"]).toBe(2);
    expect(settings.sitePolicies["coursera.org"]).toBeUndefined();
  });
});
