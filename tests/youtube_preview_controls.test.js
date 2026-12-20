/**
 * @jest-environment jsdom
 * @jest-environment-options {"url": "https://www.youtube.com/"}
 */
"use strict";

/**
 * Unit tests for YouTube Home Hover Preview Keyboard Controls.
 *
 * Why this exists:
 * Loads the real content.js into a jsdom YouTube page and validates that
 * ArrowRight/ArrowLeft (seek ±5s), M (mute/unmute), and C (captions toggle)
 * control only an actively hovered inline preview player without hijacking
 * scrolling, inputs, or the main /watch player.
 */

const fs = require("fs");
const path = require("path");

const CONTENT_SCRIPT = fs.readFileSync(
  path.resolve(__dirname, "../extension/src/content.js"),
  "utf8"
);

function setMockRect(el, rect) {
  Object.defineProperty(el, "getBoundingClientRect", {
    configurable: true,
    value: () => ({
      left: rect.left,
      top: rect.top,
      right: rect.left + rect.width,
      bottom: rect.top + rect.height,
      width: rect.width,
      height: rect.height
    })
  });
}

function createPreviewDOM({ withMuteBtn = true, withCaptionsBtn = true, duration = 60, currentTime = 10, muted = true } = {}) {
  const preview = document.createElement("ytd-video-preview");
  const player = document.createElement("div");
  player.id = "inline-preview-player";
  player.className = "html5-video-player";
  setMockRect(preview, { left: 100, top: 100, width: 320, height: 180 });
  setMockRect(player, { left: 100, top: 100, width: 320, height: 180 });

  const video = document.createElement("video");
  video.style.opacity = "1";
  setMockRect(video, { left: 100, top: 100, width: 320, height: 180 });
  Object.defineProperty(video, "duration", { configurable: true, get: () => duration });
  let time = currentTime;
  Object.defineProperty(video, "currentTime", {
    configurable: true,
    get: () => time,
    set: (v) => {
      time = v;
    }
  });
  let isMuted = muted;
  Object.defineProperty(video, "muted", {
    configurable: true,
    get: () => isMuted,
    set: (v) => {
      isMuted = Boolean(v);
    }
  });

  player.appendChild(video);

  let muteBtn = null;
  if (withMuteBtn) {
    muteBtn = document.createElement("button");
    muteBtn.className = "ytp-mute-button";
    muteBtn.style.opacity = "1";
    muteBtn.setAttribute("aria-label", isMuted ? "Unmute" : "Mute");
    setMockRect(muteBtn, { left: 370, top: 108, width: 36, height: 36 });
    muteBtn.addEventListener("click", () => {
      isMuted = !isMuted;
      muteBtn.setAttribute("aria-label", isMuted ? "Unmute" : "Mute");
    });
    player.appendChild(muteBtn);
  }

  let ccBtn = null;
  if (withCaptionsBtn) {
    ccBtn = document.createElement("button");
    ccBtn.className = "ytp-subtitles-button";
    ccBtn.style.opacity = "1";
    ccBtn.setAttribute("aria-label", "Subtitles/closed captions");
    ccBtn.setAttribute("aria-pressed", "false");
    setMockRect(ccBtn, { left: 370, top: 150, width: 36, height: 36 });
    ccBtn.addEventListener("click", () => {
      const next = ccBtn.getAttribute("aria-pressed") === "true" ? "false" : "true";
      ccBtn.setAttribute("aria-pressed", next);
    });
    player.appendChild(ccBtn);
  }

  preview.appendChild(player);
  document.body.appendChild(preview);
  return { preview, player, video, muteBtn, ccBtn };
}

function dispatchKey(code, options = {}) {
  const event = new KeyboardEvent("keydown", {
    code,
    bubbles: true,
    cancelable: true,
    ...options
  });
  window.dispatchEvent(event);
  return event;
}

describe("YouTube Home Hover Preview Keyboard Controls", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
    if (window.__youtubeSpeedControllerCleanup) {
      window.__youtubeSpeedControllerCleanup();
    }
    if (!window.requestAnimationFrame) {
      window.requestAnimationFrame = (cb) => setTimeout(cb, 0);
    }
    if (!window.matchMedia) {
      window.matchMedia = () => ({ matches: false });
    }
    // Load shared constants and real content script
    require("../extension/src/constants.js");
    eval(CONTENT_SCRIPT); // eslint-disable-line no-eval
  });

  afterEach(() => {
    if (window.__youtubeSpeedControllerCleanup) {
      window.__youtubeSpeedControllerCleanup();
    }
    document.body.innerHTML = "";
  });

  async function waitForStart() {
    await new Promise((r) => setTimeout(r, 10));
  }

  function hoverVideo(video, x = 200, y = 180) {
    const observer = globalThis.YSC_CONTROLLER.observer;
    observer.lastPointerVideo = video;
    observer.lastPointerClientX = x;
    observer.lastPointerClientY = y;
  }

  test("ArrowRight and ArrowLeft seek hovered preview ±5s with clamping", async () => {
    await waitForStart();
    const { video } = createPreviewDOM({ currentTime: 58, duration: 60 });
    hoverVideo(video);

    const eRight = dispatchKey("ArrowRight");
    expect(eRight.defaultPrevented).toBe(true);
    expect(video.currentTime).toBe(60);

    video.currentTime = 2;
    const eLeft = dispatchKey("ArrowLeft");
    expect(eLeft.defaultPrevented).toBe(true);
    expect(video.currentTime).toBe(0);

    video.currentTime = 10;
    dispatchKey("ArrowRight", { repeat: true });
    expect(video.currentTime).toBe(15);
  });

  test("KeyM clicks native mute button and ignores key repeat", async () => {
    await waitForStart();
    const { video, muteBtn } = createPreviewDOM({ muted: true });
    hoverVideo(video);
    const clickSpy = jest.spyOn(muteBtn, "click");

    const eMute = dispatchKey("KeyM");
    expect(eMute.defaultPrevented).toBe(true);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(video.muted).toBe(false);

    // Repeated keydown while held must not rapidly strobe mute
    dispatchKey("KeyM", { repeat: true });
    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  test("KeyM falls back to video.muted when native mute button is missing", async () => {
    await waitForStart();
    const { video } = createPreviewDOM({ withMuteBtn: false, muted: true });
    hoverVideo(video);

    dispatchKey("KeyM");
    expect(video.muted).toBe(false);
    expect(document.querySelector(".ysc-speed-toast-rate")?.textContent).toBe("Unmuted");
  });

  test("KeyC clicks native CC button and updates toast state", async () => {
    await waitForStart();
    const { video, ccBtn } = createPreviewDOM({ withCaptionsBtn: true });
    hoverVideo(video);

    dispatchKey("KeyC");
    expect(ccBtn.getAttribute("aria-pressed")).toBe("true");
    expect(document.querySelector(".ysc-speed-toast-rate")?.textContent).toBe("On");

    dispatchKey("KeyC");
    expect(ccBtn.getAttribute("aria-pressed")).toBe("false");
    expect(document.querySelector(".ysc-speed-toast-rate")?.textContent).toBe("Off");
  });

  test("KeyC reports N/A when captions button is absent", async () => {
    await waitForStart();
    const { video } = createPreviewDOM({ withCaptionsBtn: false });
    hoverVideo(video);

    dispatchKey("KeyC");
    expect(document.querySelector(".ysc-speed-toast-rate")?.textContent).toBe("N/A");
  });

  test("Does not intercept keys when pointer is outside preview card", async () => {
    await waitForStart();
    const { video } = createPreviewDOM({ currentTime: 10 });
    hoverVideo(video, 900, 900);

    const e = dispatchKey("ArrowRight");
    expect(e.defaultPrevented).toBe(false);
    expect(video.currentTime).toBe(10);
  });

  test("Does not intercept keys when typing in search input or holding modifiers", async () => {
    await waitForStart();
    const { video } = createPreviewDOM({ currentTime: 10 });
    hoverVideo(video);

    const input = document.createElement("input");
    document.body.appendChild(input);
    input.focus();

    const eTyping = dispatchKey("KeyM");
    expect(eTyping.defaultPrevented).toBe(false);
    expect(video.muted).toBe(true);

    input.blur();
    const eMod = dispatchKey("KeyM", { ctrlKey: true });
    expect(eMod.defaultPrevented).toBe(false);
    expect(video.muted).toBe(true);
  });
});
