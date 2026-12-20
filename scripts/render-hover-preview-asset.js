"use strict";

/**
 * Generates SpeedMint's final v0.3.3 feature screenshot (Spotlight Focus layout):
 * full Dark YouTube Home feed with 6 video cards and the hovered card lifted
 * (scale 1.11) with a mouse cursor, neon crimson glow, native Mute/CC buttons,
 * live captions, and SpeedMint's compact frosted +5s toast.
 *
 * Why this exists:
 * Keeps store-assets/ and website/assets/store/ synchronized with optimized
 * lossless PNG and WebP exports matching SpeedMint's crimson/cobalt theme.
 */

const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const rootDir = path.resolve(__dirname, "..");
const tempDir = path.join(os.tmpdir(), "speedmint-hover-preview-final");

const chromeCandidates = [
  process.env.CHROME_PATH,
  path.join(process.env.ProgramFiles || "", "Google", "Chrome", "Application", "chrome.exe"),
  path.join(process.env["ProgramFiles(x86)"] || "", "Google", "Chrome", "Application", "chrome.exe"),
  path.join(process.env.LocalAppData || "", "Google", "Chrome", "Application", "chrome.exe")
].filter(Boolean);

const chromePath = chromeCandidates.find((c) => fs.existsSync(c));
if (!chromePath) {
  throw new Error("Google Chrome was not found. Set CHROME_PATH to render the asset.");
}

fs.rmSync(tempDir, { recursive: true, force: true });
fs.mkdirSync(tempDir, { recursive: true });

const outStorePng = path.join(rootDir, "store-assets", "screenshot-07-hover-preview-1280x800.png");
const outWebPng = path.join(rootDir, "website", "assets", "store", "screenshot-07-hover-preview-1280x800.png");
const outWebWebp = path.join(rootDir, "website", "assets", "store", "screenshot-07-hover-preview-1280x800.webp");
const htmlFile = path.join(tempDir, "hover-preview-final.html");

const logoSvg = `
  <svg viewBox="0 0 1024 1024" aria-hidden="true">
    <circle cx="512" cy="512" r="452" fill="#080a0f"></circle>
    <circle cx="512" cy="512" r="452" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="30"></circle>
    <path d="M276 722a348 348 0 1 1 486 0" fill="none" stroke="#ff315a" stroke-width="104" stroke-linecap="round"></path>
    <path d="M420 322v380l292-190z" fill="#f8fbff"></path>
  </svg>
`;

const speakerIcon = `
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
    <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
    <path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>
  </svg>
`;

const cursorSvg = `
  <svg class="cursor" viewBox="0 0 28 28" aria-hidden="true">
    <path d="M4 2 L4 22 L9.5 17.5 L13.5 25 L16.8 23.3 L12.8 15.8 L19.5 15.8 Z" fill="#ffffff" stroke="#090b11" stroke-width="1.8" stroke-linejoin="round"/>
  </svg>
`;

const cards = [
  { tag: "TUTORIAL", title: "17 SALES IN 72 HOURS", name: "Building Digital Products Fast", ch: "Creator Lab · 58K · 2d ago", dur: "9:02", grad: "linear-gradient(135deg,#1e3a8a,#0ea5e9 72%,#0f172a)", av: "linear-gradient(135deg,#38bdf8,#1d4ed8)" },
  { tag: "HOVER PLAYING", title: "Why Founders Build Faster", name: "Why Founders Build Faster Now", ch: "Startup Daily · 122K · 6d ago", dur: "6:04", hovered: true, av: "linear-gradient(135deg,#ff315a,#22d3ee)" },
  { tag: "AI TOOLS", title: "ZERO TO APP IN 20 MIN", name: "Full AI Workflow Breakdown", ch: "Indie Studio · 1.2M · 2mo ago", dur: "18:30", grad: "linear-gradient(135deg,#4c1d95,#db2777 65%,#111827)", av: "linear-gradient(135deg,#ec4899,#7c3aed)" },
  { tag: "COURSE", title: "SYSTEM DESIGN 101", name: "Scaling APIs for Millions", ch: "Dev Academy · 240K · 1w ago", dur: "14:15", grad: "linear-gradient(135deg,#064e3b,#10b981 65%,#0f172a)", av: "linear-gradient(135deg,#10b981,#0f766e)" },
  { tag: "PODCAST", title: "FUTURE OF BROWSERS", name: "Ep. 88: Extensions & Speed", ch: "Tech Talk · 84K · 3d ago", dur: "42:10", grad: "linear-gradient(135deg,#7c2d12,#f59e0b 65%,#111827)", av: "linear-gradient(135deg,#f59e0b,#b45309)" },
  { tag: "GUIDE", title: "CLEAN JS PATTERNS", name: "Modern JavaScript Tips", ch: "Code Craft · 310K · 4w ago", dur: "19:11", grad: "linear-gradient(135deg,#1f2937,#6366f1 70%,#0b1120)", av: "linear-gradient(135deg,#818cf8,#312e81)" }
];

const renderCard = (c) => {
  if (c.hovered) {
    return `
      <div class="card hovered">
        <div class="thumb">
          <span class="live-dot"><i></i>Hover Playing</span>
          <div class="yt-controls">
            <div class="yt-btn mute-hi">${speakerIcon}</div>
            <div class="yt-btn cc-hi">CC</div>
          </div>
          <div class="toast">
            <small>Preview</small>
            <strong>+5s</strong>
            <div class="bar"><i></i></div>
          </div>
          <span class="cc-line">Captions stay on while hovering...</span>
          <span class="duration">${c.dur}</span>
          <div class="prog"><i></i></div>
          ${cursorSvg}
        </div>
        <div class="card-meta">
          <span class="ch-avatar" style="background:${c.av}"></span>
          <div class="card-text">
            <strong>${c.name}</strong>
            <span>${c.ch}</span>
          </div>
        </div>
      </div>`;
  }
  return `
    <div class="card dim">
      <div class="thumb" style="background:${c.grad}">
        <span class="thumb-label">${c.tag}</span>
        <div class="thumb-headline">${c.title}</div>
        <span class="duration">${c.dur}</span>
      </div>
      <div class="card-meta">
        <span class="ch-avatar" style="background:${c.av}"></span>
        <div class="card-text">
          <strong>${c.name}</strong>
          <span>${c.ch}</span>
        </div>
      </div>
    </div>`;
};

const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1280px; height: 800px; overflow: hidden;
    font-family: "Segoe UI", Inter, -apple-system, Roboto, Arial, sans-serif;
    background:
      radial-gradient(660px 460px at 50% 0%, rgba(255,49,90,.30), transparent 65%),
      radial-gradient(720px 520px at 10% 100%, rgba(168,85,247,.26), transparent 68%),
      radial-gradient(700px 480px at 92% 95%, rgba(34,211,238,.22), transparent 68%),
      #07090f;
    color: #f8fbff;
  }
  .wrap { width:1280px; height:800px; padding:34px 50px 28px; display:flex; flex-direction:column; gap:16px; }
  .top { text-align:center; }
  .eyebrow { display:inline-block; padding:4px 12px; border-radius:999px; background:rgba(255,49,90,.16); border:1px solid rgba(255,49,90,.45); color:#ff9ab0; font-size:11px; font-weight:700; letter-spacing:.09em; text-transform:uppercase; }
  h1 { font-size:40px; font-weight:800; letter-spacing:-.03em; margin-top:6px; }
  .sub { font-size:15.5px; color:rgba(235,240,255,.68); margin-top:4px; }
  .yt-win {
    flex:1; background:#0f0f0f; border-radius:20px; border:1px solid rgba(255,255,255,.14);
    box-shadow: 0 32px 80px rgba(0,0,0,.68); overflow:hidden; display:flex; flex-direction:column;
  }
  .chrome { height:32px; background:#161822; border-bottom:1px solid rgba(255,255,255,.07); display:flex; align-items:center; gap:12px; padding:0 16px; font-size:11.5px; color:rgba(255,255,255,.6); }
  .dots { display:flex; gap:6px; } .dots i { width:9px; height:9px; border-radius:50%; display:block; background:#ff5f56; } .dots i:nth-child(2){background:#ffbd2e;} .dots i:nth-child(3){background:#27c93f;}
  .url { background:rgba(255,255,255,.07); padding:2px 14px; border-radius:99px; }
  .yt-bar { height:44px; padding:0 18px; display:flex; align-items:center; justify-content:space-between; }
  .yt-logo { display:flex; align-items:center; gap:6px; font-weight:800; font-size:15px; }
  .yt-play-badge { width:24px; height:17px; border-radius:4px; background:#ff0033; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0; }
  .yt-play-badge::after { content:""; border-left:7px solid #fff; border-top:4px solid transparent; border-bottom:4px solid transparent; margin-left:1px; }
  .search { width:380px; height:29px; border-radius:99px; border:1px solid rgba(255,255,255,.16); background:#121212; display:flex; align-items:center; padding-left:14px; font-size:12px; color:rgba(255,255,255,.4); }
  .brand-mini { display:flex; align-items:center; gap:7px; font-size:12px; font-weight:700; color:rgba(255,255,255,.8); }
  .brand-mini svg { width:20px; height:20px; }
  .body { flex:1; display:grid; grid-template-columns:136px 1fr; }
  .side { padding:8px 10px; border-right:1px solid rgba(255,255,255,.06); display:flex; flex-direction:column; gap:4px; }
  .si { font-size:11.5px; color:rgba(255,255,255,.55); padding:6px 10px; border-radius:8px; }
  .si.active { background:rgba(255,255,255,.1); color:#fff; font-weight:600; }
  .feed { padding:6px 20px 14px; display:flex; flex-direction:column; gap:12px; }
  .chips { display:flex; gap:7px; }
  .chip { padding:4px 11px; border-radius:7px; font-size:11px; font-weight:600; background:rgba(255,255,255,.08); color:rgba(255,255,255,.82); }
  .chip.active { background:#fff; color:#0f0f0f; }
  .grid { flex:1; display:grid; grid-template-columns:repeat(3,1fr); grid-template-rows:repeat(2,1fr); gap:16px; }
  .card { display:flex; flex-direction:column; gap:7px; position:relative; }
  .card.dim { opacity:.32; filter:blur(.5px) saturate(.7); }
  .thumb { position:relative; height:152px; border-radius:12px; overflow:hidden; }
  .thumb-label { position:absolute; left:10px; top:10px; font-size:10px; font-weight:800; padding:2px 7px; border-radius:5px; background:rgba(0,0,0,.55); }
  .thumb-headline { position:absolute; left:12px; right:12px; bottom:24px; font-size:17px; font-weight:900; line-height:1.1; }
  .duration { position:absolute; right:7px; bottom:7px; padding:2px 6px; border-radius:5px; background:rgba(0,0,0,.85); font-size:10px; font-weight:700; }
  .card-meta { display:flex; gap:8px; align-items:flex-start; }
  .ch-avatar { width:26px; height:26px; border-radius:50%; flex-shrink:0; }
  .card-text strong { display:block; font-size:12px; line-height:1.25; }
  .card-text span { display:block; font-size:10.5px; color:rgba(255,255,255,.55); margin-top:1px; }
  .card.hovered {
    z-index:20; transform:scale(1.11); padding:7px; border-radius:16px;
    background:rgba(28,16,24,.97); border:2px solid #ff315a;
    box-shadow: 0 0 0 4px rgba(255,49,90,.2), 0 28px 64px rgba(0,0,0,.88), 0 0 44px rgba(255,49,90,.35);
  }
  .card.hovered .thumb {
    background:
      radial-gradient(210px 140px at 26% 42%, rgba(255,49,90,.36), transparent 70%),
      radial-gradient(200px 140px at 78% 68%, rgba(34,211,238,.28), transparent 70%),
      linear-gradient(135deg,#1d2436 0%,#2b172d 55%,#0d2b40 100%);
  }
  .live-dot { position:absolute; left:8px; top:8px; display:inline-flex; align-items:center; gap:5px; padding:2px 8px; border-radius:99px; background:rgba(0,0,0,.78); font-size:9px; font-weight:700; text-transform:uppercase; letter-spacing:.05em; }
  .live-dot i { width:6px; height:6px; border-radius:50%; background:#ff315a; box-shadow:0 0 8px #ff315a; }
  .yt-controls { position:absolute; top:7px; right:7px; display:flex; flex-direction:column; gap:5px; }
  .yt-btn { width:28px; height:28px; border-radius:50%; background:rgba(10,12,18,.88); display:flex; align-items:center; justify-content:center; font-size:9.5px; font-weight:800; color:#fff; }
  .mute-hi { border:1.5px solid #ff315a; box-shadow:0 0 10px rgba(255,49,90,.55); }
  .cc-hi { border:1.5px solid #22d3ee; box-shadow:0 0 10px rgba(34,211,238,.55); }
  .toast { position:absolute; left:50%; top:43%; transform:translate(-50%,-50%); min-width:84px; padding:6px 13px; border-radius:11px; background:rgba(14,17,26,.88); border:1px solid rgba(255,255,255,.24); text-align:center; box-shadow:0 12px 28px rgba(0,0,0,.55); }
  .toast small { display:block; font-size:8px; font-weight:700; letter-spacing:.08em; color:rgba(255,255,255,.65); text-transform:uppercase; }
  .toast strong { display:block; font-size:19px; font-weight:800; }
  .toast .bar { margin-top:4px; height:3px; border-radius:99px; background:rgba(255,255,255,.18); } .toast .bar i { display:block; width:64%; height:100%; background:#ff315a; border-radius:99px; }
  .cc-line { position:absolute; left:9px; bottom:12px; padding:2px 6px; border-radius:4px; background:rgba(0,0,0,.85); font-size:9.5px; }
  .prog { position:absolute; left:0; right:0; bottom:0; height:3px; background:rgba(255,255,255,.25); } .prog i { display:block; width:46%; height:100%; background:#ff0033; }
  .cursor { position:absolute; left:61%; top:56%; width:30px; height:30px; z-index:30; filter:drop-shadow(0 4px 10px rgba(0,0,0,.65)); }
  .bar-bottom { display:flex; justify-content:center; gap:14px; }
  .pill { display:inline-flex; align-items:center; gap:9px; padding:9px 18px; border-radius:13px; background:rgba(15,19,29,.92); font-size:13.5px; font-weight:600; border:1px solid rgba(255,255,255,.15); }
  .pill.p1 { border-color:rgba(168,85,247,.7); } .pill.p2 { border-color:rgba(255,49,90,.7); } .pill.p3 { border-color:rgba(34,211,238,.7); }
  kbd { padding:3px 9px; border-radius:7px; background:rgba(255,255,255,.11); border:1px solid rgba(255,255,255,.24); font-family:ui-monospace,monospace; font-size:12px; font-weight:800; }
</style></head><body><div class="wrap">
  <div class="top">
    <span class="eyebrow">New in v0.3.3</span>
    <h1>Hover any YouTube card. Control it instantly.</h1>
    <p class="sub">Seek ±5s, mute audio, and toggle captions right from the YouTube Home feed — zero clicks needed.</p>
  </div>
  <div class="yt-win">
    <div class="chrome"><span class="dots"><i></i><i></i><i></i></span><span class="url">youtube.com</span><span style="margin-left:auto;">Home feed · Video NOT opened</span></div>
    <div class="yt-bar">
      <div class="yt-logo"><span class="yt-play-badge"></span>YouTube</div>
      <div class="search">Search</div>
      <div class="brand-mini">${logoSvg}SpeedMint v0.3.3</div>
    </div>
    <div class="body">
      <div class="side"><div class="si active">Home</div><div class="si">Shorts</div><div class="si">Subscriptions</div><div class="si" style="margin-top:10px;opacity:.5;">History</div><div class="si" style="opacity:.5;">Watch later</div><div class="si" style="opacity:.5;">Liked videos</div></div>
      <div class="feed">
        <div class="chips"><span class="chip active">All</span><span class="chip">AI</span><span class="chip">Coding</span><span class="chip">Startups</span><span class="chip">Podcasts</span><span class="chip">Tutorials</span></div>
        <div class="grid">${cards.map(renderCard).join("")}</div>
      </div>
    </div>
  </div>
  <div class="bar-bottom">
    <div class="pill p1"><kbd>←</kbd><kbd>→</kbd> Seek ±5s</div>
    <div class="pill p2"><kbd>M</kbd> Mute / Unmute</div>
    <div class="pill p3"><kbd>C</kbd> Captions On / Off</div>
  </div>
</div></body></html>`;

fs.writeFileSync(htmlFile, html, "utf8");
const renderRes = spawnSync(chromePath, [
  "--headless=new",
  "--disable-gpu",
  "--hide-scrollbars",
  "--window-size=1280,800",
  "--force-device-scale-factor=1",
  `--screenshot=${outStorePng}`,
  `file:///${htmlFile.replace(/\\/g, "/").replace(/ /g, "%20")}`
], { encoding: "utf8" });

if (renderRes.status !== 0 || !fs.existsSync(outStorePng)) {
  throw new Error(renderRes.stderr || renderRes.stdout || "Failed to render final screenshot.");
}

fs.mkdirSync(path.dirname(outWebPng), { recursive: true });
const py = `
import os
from PIL import Image
im = Image.open(r"${outStorePng}").convert("RGB")
im.save(r"${outStorePng}", "PNG", optimize=True, compress_level=9)
im.save(r"${outWebPng}", "PNG", optimize=True, compress_level=9)
im.save(r"${outWebWebp}", "WEBP", quality=82, method=6)
print("PNG:", round(os.path.getsize(r"${outStorePng}") / 1024, 1), "KB")
print("WebP:", round(os.path.getsize(r"${outWebWebp}") / 1024, 1), "KB")
`;
const pyRes = spawnSync("python", ["-c", py], { encoding: "utf8" });
console.log(pyRes.stdout.trim() || pyRes.stderr.trim());

fs.rmSync(tempDir, { recursive: true, force: true });
