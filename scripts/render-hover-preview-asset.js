"use strict";

/**
 * Generates SpeedMint's v0.3.3 feature screenshot showing a full YouTube home
 * page grid with multiple video cards and one hovered card highlighted with a
 * mouse cursor, native mute/CC buttons, live captions, and SpeedMint toast.
 *
 * Why this exists:
 * A single isolated card can look like an opened video player. Showing the full
 * YouTube home feed makes it immediately obvious that Seek (±5s), Mute (M), and
 * Captions (C) work directly on hover without opening the video.
 */

const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const rootDir = path.resolve(__dirname, "..");
const tempDir = path.join(os.tmpdir(), "speedmint-hover-preview-asset");

const chromeCandidates = [
  process.env.CHROME_PATH,
  path.join(process.env.ProgramFiles || "", "Google", "Chrome", "Application", "chrome.exe"),
  path.join(process.env["ProgramFiles(x86)"] || "", "Google", "Chrome", "Application", "chrome.exe"),
  path.join(process.env.LocalAppData || "", "Google", "Chrome", "Application", "chrome.exe")
].filter(Boolean);

const chromePath = chromeCandidates.find((candidate) => fs.existsSync(candidate));
if (!chromePath) {
  throw new Error("Google Chrome was not found. Set CHROME_PATH to render the asset.");
}

fs.rmSync(tempDir, { recursive: true, force: true });
fs.mkdirSync(tempDir, { recursive: true });

const htmlPath = path.join(tempDir, "hover-preview.html");
const outStorePng = path.join(rootDir, "store-assets", "screenshot-07-hover-preview-1280x800.png");
const outWebPng = path.join(rootDir, "website", "assets", "store", "screenshot-07-hover-preview-1280x800.png");
const outWebWebp = path.join(rootDir, "website", "assets", "store", "screenshot-07-hover-preview-1280x800.webp");

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<style>
  :root {
    --bg: #080a0f;
    --text: #f8fbff;
    --muted: rgba(235, 240, 255, 0.68);
    --accent: #ff315a;
    --cyan: #22d3ee;
    --violet: #a855f7;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1280px;
    height: 800px;
    overflow: hidden;
    font-family: "Segoe UI", Inter, -apple-system, Roboto, Arial, sans-serif;
    background:
      radial-gradient(640px 420px at 14% 10%, rgba(255, 49, 90, 0.30), transparent 65%),
      radial-gradient(700px 460px at 88% 92%, rgba(14, 165, 233, 0.24), transparent 68%),
      radial-gradient(500px 360px at 50% 42%, rgba(124, 58, 237, 0.14), transparent 72%),
      #090b11;
    color: var(--text);
  }
  .canvas {
    width: 1280px;
    height: 800px;
    padding: 36px 52px 30px;
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  /* Header bar */
  .header {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 24px;
  }
  .header-left {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .eyebrow {
    display: inline-flex;
    align-self: flex-start;
    padding: 4px 12px;
    border-radius: 999px;
    background: rgba(255, 49, 90, 0.15);
    border: 1px solid rgba(255, 49, 90, 0.45);
    color: #ff9ab0;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  h1 {
    font-size: 38px;
    font-weight: 800;
    letter-spacing: -0.025em;
    line-height: 1.08;
  }
  .sub {
    font-size: 15.5px;
    color: var(--muted);
  }
  .brand-pill {
    display: inline-flex;
    align-items: center;
    gap: 9px;
    padding: 8px 14px;
    border-radius: 999px;
    background: rgba(15, 18, 28, 0.85);
    border: 1px solid rgba(255, 255, 255, 0.12);
    font-size: 13px;
    font-weight: 700;
    color: rgba(255, 255, 255, 0.9);
    white-space: nowrap;
  }
  .brand-pill svg { width: 22px; height: 22px; }

  /* Full YouTube Home browser window mockup */
  .yt-window {
    position: relative;
    flex: 1;
    border-radius: 20px;
    background: #0f0f0f;
    border: 1px solid rgba(255, 255, 255, 0.14);
    box-shadow:
      0 26px 64px rgba(0, 0, 0, 0.62),
      0 0 0 1px rgba(255, 255, 255, 0.03) inset;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  /* Browser chrome strip */
  .browser-chrome {
    height: 36px;
    background: #171922;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 0 16px;
    flex-shrink: 0;
  }
  .win-dots { display: flex; gap: 6px; }
  .win-dots i { width: 9px; height: 9px; border-radius: 50%; display: block; }
  .win-dots i:nth-child(1) { background: #ff5f56; }
  .win-dots i:nth-child(2) { background: #ffbd2e; }
  .win-dots i:nth-child(3) { background: #27c93f; }
  .omnibox {
    background: rgba(255, 255, 255, 0.06);
    border-radius: 999px;
    padding: 3px 16px;
    font-size: 12px;
    color: rgba(255, 255, 255, 0.72);
    width: 320px;
  }
  .chrome-note {
    margin-left: auto;
    font-size: 11px;
    font-weight: 600;
    color: rgba(255, 255, 255, 0.48);
    letter-spacing: 0.02em;
  }

  /* YouTube top navbar */
  .yt-topbar {
    height: 48px;
    background: #0f0f0f;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 18px;
    flex-shrink: 0;
  }
  .yt-logo-group {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .hamburger {
    width: 18px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    opacity: 0.7;
  }
  .hamburger i { height: 2px; background: #fff; border-radius: 2px; display: block; }
  .yt-logo {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 15px;
    font-weight: 800;
    letter-spacing: -0.03em;
  }
  .yt-play-badge {
    width: 24px;
    height: 17px;
    border-radius: 4px;
    background: #ff0033;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .yt-play-badge::after {
    content: "";
    border-left: 7px solid #fff;
    border-top: 4px solid transparent;
    border-bottom: 4px solid transparent;
    margin-left: 1px;
  }
  .yt-search {
    display: flex;
    align-items: center;
    width: 420px;
    height: 32px;
    border-radius: 999px;
    border: 1px solid rgba(255, 255, 255, 0.16);
    background: #121212;
    overflow: hidden;
    padding-left: 14px;
    color: rgba(255, 255, 255, 0.42);
    font-size: 12.5px;
  }
  .yt-search-btn {
    margin-left: auto;
    width: 46px;
    height: 100%;
    background: rgba(255, 255, 255, 0.08);
    display: flex;
    align-items: center;
    justify-content: center;
    color: rgba(255, 255, 255, 0.7);
    font-size: 13px;
  }
  .yt-top-right {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .yt-create {
    padding: 5px 12px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.08);
    font-size: 11.5px;
    font-weight: 600;
    color: rgba(255, 255, 255, 0.85);
  }
  .yt-user {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: linear-gradient(135deg, #3b82f6, #a855f7);
    font-size: 12px;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  /* YouTube body: sidebar + feed */
  .yt-body {
    flex: 1;
    display: grid;
    grid-template-columns: 142px 1fr;
    min-height: 0;
  }
  .yt-sidebar {
    padding: 10px 10px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    border-right: 1px solid rgba(255, 255, 255, 0.05);
  }
  .side-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 7px 10px;
    border-radius: 9px;
    font-size: 12px;
    color: rgba(255, 255, 255, 0.62);
    font-weight: 500;
  }
  .side-item.active {
    background: rgba(255, 255, 255, 0.11);
    color: #fff;
    font-weight: 600;
  }
  .side-dot {
    width: 12px;
    height: 12px;
    border-radius: 3px;
    background: rgba(255, 255, 255, 0.35);
    flex-shrink: 0;
  }
  .side-item.active .side-dot { background: #fff; }
  .side-sep {
    height: 1px;
    background: rgba(255, 255, 255, 0.08);
    margin: 6px 8px;
  }

  /* Feed area */
  .yt-feed {
    padding: 8px 20px 16px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-height: 0;
  }
  .chips {
    display: flex;
    gap: 8px;
    align-items: center;
  }
  .chip {
    padding: 5px 12px;
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.09);
    font-size: 11.5px;
    font-weight: 600;
    color: rgba(255, 255, 255, 0.85);
    white-space: nowrap;
  }
  .chip.active {
    background: #fff;
    color: #0f0f0f;
  }

  /* 3x2 video grid */
  .grid {
    flex: 1;
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    grid-template-rows: repeat(2, 1fr);
    gap: 16px 16px;
  }
  .card {
    display: flex;
    flex-direction: column;
    gap: 8px;
    position: relative;
  }
  .card.dim {
    opacity: 0.42;
    filter: saturate(0.75);
  }
  .thumb {
    position: relative;
    height: 158px;
    border-radius: 12px;
    overflow: hidden;
    background: #1d2230;
  }
  .thumb-label {
    position: absolute;
    left: 12px;
    top: 12px;
    font-size: 11px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    padding: 3px 8px;
    border-radius: 5px;
    background: rgba(0, 0, 0, 0.55);
    color: rgba(255, 255, 255, 0.92);
  }
  .thumb-headline {
    position: absolute;
    left: 14px;
    right: 14px;
    bottom: 28px;
    font-size: 18px;
    font-weight: 900;
    line-height: 1.1;
    letter-spacing: -0.02em;
    text-shadow: 0 2px 10px rgba(0, 0, 0, 0.65);
  }
  .duration {
    position: absolute;
    right: 8px;
    bottom: 8px;
    padding: 2px 6px;
    border-radius: 5px;
    background: rgba(0, 0, 0, 0.85);
    font-size: 10.5px;
    font-weight: 700;
    color: #fff;
  }
  .card-meta {
    display: flex;
    gap: 9px;
    align-items: flex-start;
  }
  .ch-avatar {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    flex-shrink: 0;
  }
  .card-text strong {
    display: block;
    font-size: 12.2px;
    font-weight: 600;
    line-height: 1.25;
    color: #f1f5f9;
  }
  .card-text span {
    display: block;
    font-size: 10.8px;
    color: rgba(255, 255, 255, 0.55);
    margin-top: 2px;
  }

  /* Dim card thumbnail palettes */
  .t1 { background: linear-gradient(135deg, #1e3a8a, #0ea5e9 70%, #0f172a); }
  .t3 { background: linear-gradient(135deg, #4c1d95, #db2777 65%, #111827); }
  .t4 { background: linear-gradient(135deg, #064e3b, #10b981 65%, #0f172a); }
  .t5 { background: linear-gradient(135deg, #7c2d12, #f59e0b 65%, #111827); }
  .t6 { background: linear-gradient(135deg, #1f2937, #6366f1 70%, #0b1120); }

  /* HIGHLIGHTED HOVERED CARD (Top Middle) */
  .card.hovered {
    z-index: 10;
    padding: 6px;
    margin: -6px;
    border-radius: 16px;
    background: rgba(38, 18, 28, 0.94);
    border: 2px solid #ff315a;
    box-shadow:
      0 0 0 4px rgba(255, 49, 90, 0.22),
      0 22px 54px rgba(0, 0, 0, 0.78),
      0 0 38px rgba(255, 49, 90, 0.28);
  }
  .card.hovered .thumb {
    border: 1.5px solid rgba(255, 255, 255, 0.22);
    background:
      radial-gradient(220px 140px at 26% 42%, rgba(255, 49, 90, 0.34), transparent 70%),
      radial-gradient(200px 140px at 78% 68%, rgba(34, 211, 238, 0.28), transparent 70%),
      linear-gradient(135deg, #1d2436 0%, #2b172d 55%, #0d2b40 100%);
  }
  .live-dot {
    position: absolute;
    left: 9px;
    top: 9px;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 3px 8px;
    border-radius: 999px;
    background: rgba(8, 10, 15, 0.78);
    border: 1px solid rgba(255, 255, 255, 0.16);
    font-size: 9.5px;
    font-weight: 700;
    letter-spacing: 0.05em;
    color: #fff;
    text-transform: uppercase;
  }
  .live-dot i {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #ff315a;
    box-shadow: 0 0 8px #ff315a;
  }
  /* YouTube native Mute & CC buttons on top-right of hovered card */
  .yt-controls {
    position: absolute;
    top: 8px;
    right: 8px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    z-index: 4;
  }
  .yt-btn {
    width: 30px;
    height: 30px;
    border-radius: 50%;
    background: rgba(10, 12, 18, 0.86);
    border: 1.5px solid rgba(255, 255, 255, 0.28);
    display: flex;
    align-items: center;
    justify-content: center;
    color: #fff;
    font-size: 10px;
    font-weight: 800;
  }
  .yt-btn.mute-hi { border-color: #ff315a; box-shadow: 0 0 12px rgba(255, 49, 90, 0.55); }
  .yt-btn.cc-hi { border-color: #22d3ee; box-shadow: 0 0 12px rgba(34, 211, 238, 0.55); }

  /* SpeedMint compact toast inside hovered card */
  .toast {
    position: absolute;
    left: 50%;
    top: 44%;
    transform: translate(-50%, -50%);
    min-width: 88px;
    padding: 7px 14px;
    border-radius: 12px;
    background: rgba(14, 17, 26, 0.84);
    border: 1px solid rgba(255, 255, 255, 0.22);
    box-shadow: 0 12px 28px rgba(0, 0, 0, 0.55), 0 0 18px rgba(168, 85, 247, 0.32);
    text-align: center;
    z-index: 5;
  }
  .toast small {
    display: block;
    font-size: 8.5px;
    font-weight: 700;
    letter-spacing: 0.08em;
    color: rgba(255, 255, 255, 0.65);
    text-transform: uppercase;
  }
  .toast strong {
    display: block;
    font-size: 20px;
    font-weight: 800;
    color: #fff;
    line-height: 1.1;
  }
  .toast .bar {
    margin-top: 5px;
    height: 3px;
    border-radius: 99px;
    background: rgba(255, 255, 255, 0.18);
    overflow: hidden;
  }
  .toast .bar i {
    display: block;
    width: 62%;
    height: 100%;
    background: #ff315a;
  }

  /* Live subtitle on hovered card */
  .cc-line {
    position: absolute;
    left: 10px;
    bottom: 13px;
    padding: 2px 7px;
    border-radius: 4px;
    background: rgba(0, 0, 0, 0.82);
    color: #fff;
    font-size: 10px;
    font-weight: 500;
    z-index: 3;
  }
  .prog {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 3.5px;
    background: rgba(255, 255, 255, 0.25);
  }
  .prog i {
    display: block;
    width: 44%;
    height: 100%;
    background: #ff0033;
  }

  /* Crisp mouse cursor hovering on the highlighted card */
  .cursor {
    position: absolute;
    left: 62%;
    top: 56%;
    width: 30px;
    height: 30px;
    z-index: 20;
    filter: drop-shadow(0 4px 10px rgba(0, 0, 0, 0.75));
  }

  /* Bottom shortcut legend strip */
  .shortcut-strip {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 18px;
    flex-shrink: 0;
  }
  .sc-pill {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 10px 18px;
    border-radius: 14px;
    background: rgba(15, 19, 29, 0.92);
    border: 1px solid rgba(255, 255, 255, 0.14);
    box-shadow: 0 12px 28px rgba(0, 0, 0, 0.36);
    font-size: 14px;
    font-weight: 600;
    color: #eef2ff;
  }
  .sc-pill.seek { border-color: rgba(168, 85, 247, 0.65); }
  .sc-pill.mute { border-color: rgba(255, 49, 90, 0.65); }
  .sc-pill.cc { border-color: rgba(34, 211, 238, 0.65); }
  .sc-pill kbd {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 34px;
    height: 28px;
    padding: 0 9px;
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.1);
    border: 1px solid rgba(255, 255, 255, 0.22);
    color: #fff;
    font-family: "Segoe UI", ui-monospace, monospace;
    font-size: 12.5px;
    font-weight: 800;
  }
  .sc-pill span.sub-note {
    font-size: 12px;
    color: rgba(255, 255, 255, 0.58);
    font-weight: 500;
  }
</style>
</head>
<body>
  <div class="canvas">
    <div class="header">
      <div class="header-left">
        <span class="eyebrow">New in v0.3.3</span>
        <h1>Control YouTube previews right on the Home feed</h1>
        <p class="sub">Hover any video card on youtube.com to seek, mute, or toggle captions — without opening the video.</p>
      </div>
      <div class="brand-pill">
        <svg viewBox="0 0 1024 1024" aria-hidden="true">
          <circle cx="512" cy="512" r="452" fill="#080a0f"></circle>
          <circle cx="512" cy="512" r="452" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="30"></circle>
          <path d="M276 722a348 348 0 1 1 486 0" fill="none" stroke="#ff315a" stroke-width="104" stroke-linecap="round"></path>
          <path d="M420 322v380l292-190z" fill="#f8fbff"></path>
        </svg>
        <span>SpeedMint v0.3.3</span>
      </div>
    </div>

    <div class="yt-window">
      <div class="browser-chrome">
        <span class="win-dots"><i></i><i></i><i></i></span>
        <span class="omnibox">youtube.com</span>
        <span class="chrome-note">Video NOT opened &middot; Just hovering on Home feed</span>
      </div>

      <div class="yt-topbar">
        <div class="yt-logo-group">
          <span class="hamburger"><i></i><i></i><i></i></span>
          <span class="yt-logo"><span class="yt-play-badge"></span>YouTube</span>
        </div>
        <div class="yt-search">Search<span class="yt-search-btn">&#128269;</span></div>
        <div class="yt-top-right">
          <span class="yt-create">+ Create</span>
          <span class="yt-user">D</span>
        </div>
      </div>

      <div class="yt-body">
        <aside class="yt-sidebar">
          <div class="side-item active"><span class="side-dot"></span>Home</div>
          <div class="side-item"><span class="side-dot"></span>Shorts</div>
          <div class="side-item"><span class="side-dot"></span>Subscriptions</div>
          <div class="side-sep"></div>
          <div class="side-item"><span class="side-dot"></span>History</div>
          <div class="side-item"><span class="side-dot"></span>Playlists</div>
          <div class="side-item"><span class="side-dot"></span>Watch later</div>
          <div class="side-item"><span class="side-dot"></span>Liked videos</div>
        </aside>

        <section class="yt-feed">
          <div class="chips">
            <span class="chip active">All</span>
            <span class="chip">AI</span>
            <span class="chip">Programming</span>
            <span class="chip">Podcasts</span>
            <span class="chip">Startups</span>
            <span class="chip">Web Dev</span>
            <span class="chip">Tutorials</span>
            <span class="chip">Design</span>
          </div>

          <div class="grid">
            <!-- Card 1 (dimmed) -->
            <div class="card dim">
              <div class="thumb t1">
                <span class="thumb-label">Tutorial</span>
                <div class="thumb-headline">17 SALES IN 72 HOURS</div>
                <span class="duration">9:02</span>
              </div>
              <div class="card-meta">
                <span class="ch-avatar" style="background:linear-gradient(135deg,#38bdf8,#1d4ed8)"></span>
                <div class="card-text">
                  <strong>Building Digital Products Fast</strong>
                  <span>Creator Lab &middot; 58K views &middot; 2d ago</span>
                </div>
              </div>
            </div>

            <!-- Card 2 (HOVERED & HIGHLIGHTED) -->
            <div class="card hovered">
              <div class="thumb">
                <span class="live-dot"><i></i>Hover Playing</span>

                <div class="yt-controls">
                  <div class="yt-btn mute-hi" title="Mute (M)">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
                      <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
                      <path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>
                    </svg>
                  </div>
                  <div class="yt-btn cc-hi" title="Captions (C)">CC</div>
                </div>

                <div class="toast">
                  <small>Preview</small>
                  <strong>+5s</strong>
                  <div class="bar"><i></i></div>
                </div>

                <span class="cc-line">Captions stay on while hovering...</span>
                <span class="duration" style="bottom:8px; right:8px;">6:04</span>
                <div class="prog"><i></i></div>

                <!-- Pointer cursor hovering on the card -->
                <svg class="cursor" viewBox="0 0 28 28" aria-hidden="true">
                  <path d="M4 2 L4 22 L9.5 17.5 L13.5 25 L16.8 23.3 L12.8 15.8 L19.5 15.8 Z" fill="#ffffff" stroke="#090b11" stroke-width="1.8" stroke-linejoin="round"/>
                </svg>
              </div>
              <div class="card-meta">
                <span class="ch-avatar" style="background:linear-gradient(135deg,#ff315a,#22d3ee)"></span>
                <div class="card-text">
                  <strong>Why Founders Are Building Faster Now</strong>
                  <span>Startup Daily &middot; 122K views &middot; 6d ago</span>
                </div>
              </div>
            </div>

            <!-- Card 3 (dimmed) -->
            <div class="card dim">
              <div class="thumb t3">
                <span class="thumb-label">AI Tools</span>
                <div class="thumb-headline">ZERO TO APP IN 20 MIN</div>
                <span class="duration">18:30</span>
              </div>
              <div class="card-meta">
                <span class="ch-avatar" style="background:linear-gradient(135deg,#ec4899,#7c3aed)"></span>
                <div class="card-text">
                  <strong>Full AI Workflow Breakdown</strong>
                  <span>Indie Studio &middot; 1.2M views &middot; 2mo ago</span>
                </div>
              </div>
            </div>

            <!-- Card 4 (dimmed) -->
            <div class="card dim">
              <div class="thumb t4">
                <span class="thumb-label">Course</span>
                <div class="thumb-headline">SYSTEM DESIGN 101</div>
                <span class="duration">14:15</span>
              </div>
              <div class="card-meta">
                <span class="ch-avatar" style="background:linear-gradient(135deg,#10b981,#0f766e)"></span>
                <div class="card-text">
                  <strong>Scaling APIs for Millions</strong>
                  <span>Dev Academy &middot; 240K views &middot; 1w ago</span>
                </div>
              </div>
            </div>

            <!-- Card 5 (dimmed) -->
            <div class="card dim">
              <div class="thumb t5">
                <span class="thumb-label">Podcast</span>
                <div class="thumb-headline">FUTURE OF BROWSERS</div>
                <span class="duration">42:10</span>
              </div>
              <div class="card-meta">
                <span class="ch-avatar" style="background:linear-gradient(135deg,#f59e0b,#b45309)"></span>
                <div class="card-text">
                  <strong>Ep. 88: Extensions &amp; Speed</strong>
                  <span>Tech Talk &middot; 84K views &middot; 3d ago</span>
                </div>
              </div>
            </div>

            <!-- Card 6 (dimmed) -->
            <div class="card dim">
              <div class="thumb t6">
                <span class="thumb-label">Guide</span>
                <div class="thumb-headline">CLEAN JS PATTERNS</div>
                <span class="duration">19:11</span>
              </div>
              <div class="card-meta">
                <span class="ch-avatar" style="background:linear-gradient(135deg,#818cf8,#312e81)"></span>
                <div class="card-text">
                  <strong>Modern JavaScript Tips</strong>
                  <span>Code Craft &middot; 310K views &middot; 4w ago</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>

    <div class="shortcut-strip">
      <div class="sc-pill seek">
        <kbd>&larr;</kbd><kbd>&rarr;</kbd>
        <span>Seek Preview &plusmn;5s</span>
      </div>
      <div class="sc-pill mute">
        <kbd>M</kbd>
        <span>Mute / Unmute Audio</span>
      </div>
      <div class="sc-pill cc">
        <kbd>C</kbd>
        <span>Toggle Captions (CC)</span>
      </div>
      <div class="sc-pill">
        <span class="sub-note">Only active while hovering a card &middot; Zero scroll hijacking</span>
      </div>
    </div>
  </div>
</body>
</html>`;

fs.writeFileSync(htmlPath, html, "utf8");

const fileUrl = `file:///${htmlPath.replace(/\\/g, "/").replace(/ /g, "%20")}`;
const renderResult = spawnSync(chromePath, [
  "--headless=new",
  "--disable-gpu",
  "--hide-scrollbars",
  "--window-size=1280,800",
  "--force-device-scale-factor=1",
  `--screenshot=${outStorePng}`,
  fileUrl
], { encoding: "utf8" });

if (renderResult.status !== 0 || !fs.existsSync(outStorePng)) {
  console.error(renderResult.stderr || renderResult.stdout);
  throw new Error("Failed to render hover preview screenshot via headless Chrome.");
}

fs.mkdirSync(path.dirname(outWebPng), { recursive: true });

const pyScript = `
from PIL import Image
im = Image.open(r"${outStorePng}").convert("RGB")
im.save(r"${outStorePng}", "PNG", optimize=True, compress_level=9)
im.save(r"${outWebPng}", "PNG", optimize=True, compress_level=9)
im.save(r"${outWebWebp}", "WEBP", quality=82, method=6)
print("Optimized PNG/WebP:", im.size)
`;
const pyResult = spawnSync("python", ["-c", pyScript], { encoding: "utf8" });
if (pyResult.status === 0) {
  console.log(pyResult.stdout.trim());
} else {
  fs.copyFileSync(outStorePng, outWebPng);
  console.warn("Pillow optimization skipped:", pyResult.stderr || pyResult.stdout);
}

fs.rmSync(tempDir, { recursive: true, force: true });
console.log("Rendered:", outStorePng);
console.log("Copied:", outWebPng);
