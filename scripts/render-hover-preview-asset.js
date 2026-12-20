"use strict";

/**
 * Generates SpeedMint's v0.3.3 feature screenshot showcasing YouTube home/feed
 * hover preview keyboard controls (Arrow seek, M mute, C captions).
 *
 * Why this exists:
 * Keeps the new v0.3.3 store screenshot and website showcase image aligned with
 * SpeedMint's crimson/cobalt studio theme without regenerating unchanged legacy assets.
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
    --card: rgba(17, 20, 30, 0.88);
    --border: rgba(255, 255, 255, 0.12);
    --text: #f8fbff;
    --muted: rgba(235, 240, 255, 0.68);
    --accent: #ff315a;
    --cyan: #22d3ee;
    --violet: #a855f7;
    --green: #10b981;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1280px;
    height: 800px;
    overflow: hidden;
    font-family: "Segoe UI", Inter, -apple-system, Roboto, Arial, sans-serif;
    background:
      radial-gradient(620px 520px at 14% 12%, rgba(255, 49, 90, 0.34), transparent 65%),
      radial-gradient(680px 560px at 88% 88%, rgba(14, 165, 233, 0.28), transparent 68%),
      radial-gradient(500px 400px at 52% 45%, rgba(124, 58, 237, 0.14), transparent 70%),
      #090b11;
    color: var(--text);
  }
  .canvas {
    position: relative;
    width: 1280px;
    height: 800px;
    padding: 64px 68px;
    display: grid;
    grid-template-columns: 540px 1fr;
    gap: 56px;
    align-items: center;
  }
  /* Left mockup: YouTube home hover preview card */
  .stage {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }
  .browser-shell {
    background: rgba(12, 15, 22, 0.92);
    border: 1px solid rgba(168, 85, 247, 0.45);
    border-radius: 22px;
    padding: 18px 18px 22px;
    box-shadow:
      0 28px 65px rgba(0, 0, 0, 0.58),
      0 0 0 1px rgba(255, 255, 255, 0.04) inset,
      0 0 42px rgba(168, 85, 247, 0.18);
  }
  .browser-bar {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 16px;
    padding: 8px 14px;
    background: rgba(255, 255, 255, 0.05);
    border-radius: 999px;
    font-size: 13px;
    color: rgba(255, 255, 255, 0.65);
  }
  .dots { display: flex; gap: 6px; margin-right: 4px; }
  .dots i { width: 9px; height: 9px; border-radius: 50%; background: rgba(255, 255, 255, 0.22); display: block; }
  .dots i:first-child { background: #ff5f56; }
  .dots i:nth-child(2) { background: #ffbd2e; }
  .dots i:nth-child(3) { background: #27c93f; }
  .url { font-weight: 500; letter-spacing: 0.01em; }
  .yt-badge {
    margin-left: auto;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    background: rgba(255, 49, 90, 0.16);
    border: 1px solid rgba(255, 49, 90, 0.42);
    color: #ff9ab0;
    font-size: 11px;
    font-weight: 700;
    padding: 3px 9px;
    border-radius: 999px;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }
  .preview-card {
    position: relative;
    border-radius: 16px;
    overflow: hidden;
    background: linear-gradient(135deg, #1b2234 0%, #2a1830 52%, #0f293e 100%);
    border: 2px solid rgba(255, 49, 90, 0.65);
    box-shadow: 0 18px 40px rgba(0, 0, 0, 0.45);
    height: 296px;
  }
  .preview-art {
    position: absolute;
    inset: 0;
    background:
      radial-gradient(280px 180px at 30% 42%, rgba(255, 49, 90, 0.28), transparent 70%),
      radial-gradient(260px 200px at 78% 70%, rgba(34, 211, 238, 0.24), transparent 70%);
  }
  /* Subtle grid lines suggesting a live video frame */
  .wave-bar {
    position: absolute;
    left: 26px;
    bottom: 52px;
    display: flex;
    align-items: flex-end;
    gap: 6px;
    opacity: 0.22;
  }
  .wave-bar span {
    width: 6px;
    border-radius: 4px;
    background: linear-gradient(180deg, #ffffff, rgba(255, 255, 255, 0.2));
  }
  /* Native YouTube hover preview overlay controls (top-right) */
  .yt-native-controls {
    position: absolute;
    top: 14px;
    right: 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    z-index: 2;
  }
  .yt-icon-btn {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: rgba(10, 12, 18, 0.78);
    border: 1px solid rgba(255, 255, 255, 0.2);
    display: flex;
    align-items: center;
    justify-content: center;
    color: #fff;
    font-size: 12px;
    font-weight: 800;
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.35);
  }
  .yt-icon-btn.active-mute { border-color: rgba(255, 49, 90, 0.8); box-shadow: 0 0 0 3px rgba(255, 49, 90, 0.18); }
  .yt-icon-btn.active-cc { border-color: rgba(34, 211, 238, 0.8); box-shadow: 0 0 0 3px rgba(34, 211, 238, 0.18); }
  /* SpeedMint compact frosted toast on preview */
  .toast-hud {
    position: absolute;
    left: 50%;
    top: 48%;
    transform: translate(-50%, -50%);
    min-width: 126px;
    padding: 12px 22px;
    border-radius: 16px;
    background: rgba(14, 17, 26, 0.78);
    border: 1px solid rgba(255, 255, 255, 0.18);
    box-shadow: 0 18px 42px rgba(0, 0, 0, 0.5), 0 0 28px rgba(168, 85, 247, 0.25);
    backdrop-filter: blur(16px);
    text-align: center;
    z-index: 3;
  }
  .toast-hud small {
    display: block;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.11em;
    color: rgba(255, 255, 255, 0.62);
    text-transform: uppercase;
  }
  .toast-hud strong {
    display: block;
    font-size: 30px;
    font-weight: 800;
    letter-spacing: -0.02em;
    margin-top: 2px;
    color: #fff;
  }
  .toast-hud .mini-track {
    margin-top: 8px;
    height: 4px;
    border-radius: 99px;
    background: rgba(255, 255, 255, 0.16);
    overflow: hidden;
  }
  .toast-hud .mini-fill {
    width: 62%;
    height: 100%;
    background: linear-gradient(90deg, #ff315a, #ff7a96);
    border-radius: 99px;
  }
  /* Hovering caption pill + compact speed widget */
  .caption-chip {
    position: absolute;
    left: 16px;
    bottom: 24px;
    background: rgba(8, 10, 15, 0.8);
    color: #fff;
    font-size: 13px;
    font-weight: 500;
    padding: 5px 10px;
    border-radius: 6px;
    border: 1px solid rgba(255, 255, 255, 0.12);
  }
  .duration-chip {
    position: absolute;
    right: 14px;
    bottom: 22px;
    background: rgba(8, 10, 15, 0.86);
    color: #fff;
    font-size: 12px;
    font-weight: 700;
    padding: 3px 7px;
    border-radius: 6px;
  }
  .mini-progress {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 4px;
    background: rgba(255, 255, 255, 0.22);
  }
  .mini-progress i {
    display: block;
    width: 38%;
    height: 100%;
    background: #ff0033;
  }
  .meta-row {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-top: 14px;
    padding: 0 2px;
  }
  .avatar {
    width: 38px;
    height: 38px;
    border-radius: 50%;
    background: linear-gradient(135deg, #ff315a, #22d3ee);
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 800;
    font-size: 15px;
  }
  .meta-text strong { display: block; font-size: 15px; font-weight: 700; color: #f8fbff; }
  .meta-text span { display: block; font-size: 12.5px; color: rgba(255, 255, 255, 0.56); margin-top: 2px; }
  /* Callout row underneath mockup */
  .callout-row {
    display: flex;
    justify-content: center;
    gap: 14px;
    margin-top: 4px;
  }
  .pill {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 8px 14px;
    border-radius: 999px;
    background: rgba(12, 15, 22, 0.9);
    font-size: 13px;
    font-weight: 700;
    box-shadow: 0 10px 24px rgba(0, 0, 0, 0.35);
  }
  .pill.pink { border: 1.5px solid #ff315a; color: #ffd4de; }
  .pill.cyan { border: 1.5px solid #22d3ee; color: #cffafe; }
  .pill.violet { border: 1.5px solid #a855f7; color: #f3e8ff; }

  /* Right column: Typography & feature cards */
  .copy {
    display: flex;
    flex-direction: column;
    gap: 20px;
  }
  .eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    align-self: flex-start;
    padding: 6px 14px;
    border-radius: 999px;
    background: rgba(255, 49, 90, 0.14);
    border: 1px solid rgba(255, 49, 90, 0.42);
    color: #ff98ad;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  h1 {
    font-size: 52px;
    line-height: 1.06;
    font-weight: 800;
    letter-spacing: -0.03em;
  }
  .lede {
    font-size: 19px;
    line-height: 1.48;
    color: var(--muted);
    max-width: 560px;
  }
  .features {
    display: flex;
    flex-direction: column;
    gap: 14px;
    margin-top: 8px;
  }
  .fcard {
    display: flex;
    align-items: center;
    gap: 16px;
    background: var(--card);
    border: 1px solid var(--border);
    border-radius: 16px;
    padding: 16px 18px;
    box-shadow: 0 12px 30px rgba(0, 0, 0, 0.28);
  }
  .dot {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    flex-shrink: 0;
  }
  .dot.violet { background: var(--violet); box-shadow: 0 0 14px var(--violet); }
  .dot.pink { background: var(--accent); box-shadow: 0 0 14px var(--accent); }
  .dot.cyan { background: var(--cyan); box-shadow: 0 0 14px var(--cyan); }
  .dot.green { background: var(--green); box-shadow: 0 0 14px var(--green); }
  .fcard-body { flex: 1; }
  .fcard-body strong { display: block; font-size: 17px; font-weight: 700; color: #fff; }
  .fcard-body span { display: block; font-size: 13.5px; color: var(--muted); margin-top: 2px; }
  kbd {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 48px;
    height: 36px;
    padding: 0 12px;
    border-radius: 10px;
    background: rgba(255, 255, 255, 0.09);
    border: 1px solid rgba(255, 255, 255, 0.2);
    color: #fff;
    font-family: "Segoe UI", ui-monospace, monospace;
    font-size: 14px;
    font-weight: 700;
    box-shadow: 0 2px 0 rgba(0, 0, 0, 0.35);
    white-space: nowrap;
  }
  .footer-brand {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-top: 6px;
    font-size: 14px;
    font-weight: 600;
    color: rgba(255, 255, 255, 0.6);
  }
  .logo-mini { width: 26px; height: 26px; }
</style>
</head>
<body>
  <div class="canvas">
    <div class="stage">
      <div class="browser-shell">
        <div class="browser-bar">
          <span class="dots"><i></i><i></i><i></i></span>
          <span class="url">youtube.com</span>
          <span class="yt-badge">Hover Preview</span>
        </div>

        <div class="preview-card">
          <div class="preview-art"></div>

          <div class="wave-bar">
            <span style="height:24px"></span><span style="height:44px"></span><span style="height:32px"></span>
            <span style="height:58px"></span><span style="height:38px"></span><span style="height:28px"></span>
            <span style="height:52px"></span><span style="height:64px"></span><span style="height:42px"></span>
            <span style="height:30px"></span><span style="height:48px"></span><span style="height:34px"></span>
          </div>

          <div class="yt-native-controls">
            <div class="yt-icon-btn active-mute" title="Mute">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>
              </svg>
            </div>
            <div class="yt-icon-btn active-cc" title="Captions">CC</div>
          </div>

          <div class="toast-hud">
            <small>Preview</small>
            <strong>+5s</strong>
            <div class="mini-track"><div class="mini-fill"></div></div>
          </div>

          <div class="caption-chip">Captions stay synced on hover...</div>
          <div class="duration-chip">12:04</div>
          <div class="mini-progress"><i></i></div>
        </div>

        <div class="meta-row">
          <div class="avatar">S</div>
          <div class="meta-text">
            <strong>Live Preview Without Opening the Video</strong>
            <span>YouTube Home &amp; Search Cards &middot; SpeedMint v0.3.3</span>
          </div>
        </div>
      </div>

      <div class="callout-row">
        <span class="pill violet">&larr; / &rarr; Seek &plusmn;5s</span>
        <span class="pill pink">M Mute / Unmute</span>
        <span class="pill cyan">C Captions</span>
      </div>
    </div>

    <div class="copy">
      <div class="eyebrow">New in v0.3.3</div>
      <h1>Control YouTube previews on hover</h1>
      <p class="lede">Seek, mute, and toggle captions directly on YouTube home and feed preview cards without opening the video page.</p>

      <div class="features">
        <div class="fcard">
          <span class="dot violet"></span>
          <div class="fcard-body">
            <strong>Seek forward or backward</strong>
            <span>Jump +5s or -5s inside the hovered preview video</span>
          </div>
          <kbd>&larr; / &rarr;</kbd>
        </div>

        <div class="fcard">
          <span class="dot pink"></span>
          <div class="fcard-body">
            <strong>Toggle audio mute</strong>
            <span>Clicks YouTube's native speaker icon to stay in sync</span>
          </div>
          <kbd>M</kbd>
        </div>

        <div class="fcard">
          <span class="dot cyan"></span>
          <div class="fcard-body">
            <strong>Toggle closed captions</strong>
            <span>Turn CC on or off on hovered cards when available</span>
          </div>
          <kbd>C</kbd>
        </div>

        <div class="fcard">
          <span class="dot green"></span>
          <div class="fcard-body">
            <strong>Zero scroll or input hijacking</strong>
            <span>Active only while hovering an inline YouTube preview</span>
          </div>
          <kbd>SAFE</kbd>
        </div>
      </div>

      <div class="footer-brand">
        <svg class="logo-mini" viewBox="0 0 1024 1024" aria-hidden="true">
          <circle cx="512" cy="512" r="452" fill="#080a0f"></circle>
          <circle cx="512" cy="512" r="452" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="30"></circle>
          <path d="M276 722a348 348 0 1 1 486 0" fill="none" stroke="#ff315a" stroke-width="104" stroke-linecap="round"></path>
          <path d="M420 322v380l292-190z" fill="#f8fbff"></path>
        </svg>
        <span>SpeedMint &ndash; Video Speed Controller</span>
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
fs.copyFileSync(outStorePng, outWebPng);

// Generate web-optimized WebP using Python Pillow if available
const pyScript = `
from PIL import Image
im = Image.open(r"${outWebPng}")
im.save(r"${outWebWebp}", "WEBP", quality=88, method=6)
print("Saved WebP:", im.size)
`;
const pyResult = spawnSync("python", ["-c", pyScript], { encoding: "utf8" });
if (pyResult.status === 0) {
  console.log(pyResult.stdout.trim());
} else {
  console.warn("Pillow WebP conversion skipped:", pyResult.stderr || pyResult.stdout);
}

fs.rmSync(tempDir, { recursive: true, force: true });
console.log("Rendered:", outStorePng);
console.log("Copied:", outWebPng);
