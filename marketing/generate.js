/* eslint-disable @typescript-eslint/no-require-imports -- standalone Node script */
// Renders the LinkedIn and Instagram post images. Run from the project root:
//   node marketing/generate.js
// Needs Node 22+ and google-chrome.
const { spawn } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const root = path.resolve(__dirname, "..");
const logo = "data:image/png;base64," + fs.readFileSync(path.join(root, "public/logo.png")).toString("base64");
const W = 1080;
const H = 1350;

const css = (avatar) => `
* { margin:0; padding:0; box-sizing:border-box; }
body { width:${W}px; height:${H}px; overflow:hidden; color:#1A1916; font-family:Inter,"Ubuntu",system-ui,sans-serif;
  background:radial-gradient(900px 650px at 100% 0%,rgba(255,201,79,.28),transparent 70%),
             radial-gradient(900px 700px at 0% 100%,rgba(255,201,79,.16),transparent 70%),#F5F4EF; }
.page { height:100%; display:flex; flex-direction:column; padding:60px 72px; border-top:12px solid #FFC94F; }
header { display:flex; align-items:center; gap:22px; }
.avatar { width:104px; height:104px; border-radius:50%; border:4px solid #E7B43E; background:#FFC94F url(${avatar}) center/cover no-repeat; }
.brand { font-size:31px; font-weight:800; }
.brand small { display:block; font-size:22px; font-weight:700; color:#8A5A00; margin-top:4px; }
.step { margin-left:auto; font-size:24px; font-weight:700; color:#17150E; background:#FFC94F; border:2px solid #E7B43E; border-radius:99px; padding:10px 22px; }
main { flex:1; min-height:0; display:flex; flex-direction:column; justify-content:center; gap:30px; padding:30px 0; }
.kicker { font-size:28px; font-weight:800; letter-spacing:5px; text-transform:uppercase; color:#8A5A00; }
h1 { font-size:80px; line-height:1.08; letter-spacing:-2px; }
h1 em { font-style:normal; color:#8A5A00; text-decoration:underline; text-decoration-color:#FFC94F; text-decoration-thickness:8px; }
.sub { font-size:32px; line-height:1.4; color:#44423C; }
.card { flex:none; background:#FFFFFF; border:2px solid #DEDBD2; border-radius:28px; overflow:hidden; box-shadow:0 14px 34px rgba(26,25,22,.10); }
.card.code { background:#131317; border-color:#34333C; color:#ECEAE6; }
.bar { display:flex; align-items:center; gap:12px; padding:17px 30px; border-bottom:2px solid #ECEAE3; font-size:23px; color:#6B685F; }
.code .bar { border-color:#34333C; color:#B3B0AC; }
.dot { width:16px; height:16px; border-radius:50%; background:#FFC94F; }
.bar span { margin-left:12px; }
pre { padding:24px 36px; font:26px/1.55 "JetBrains Mono","Ubuntu Mono","DejaVu Sans Mono",monospace; }
.k { color:#FFC94F; font-weight:700; } .f { color:#34D399; } .c { color:#8E8A96; } .n { color:#FFD87A; }
.chips { display:flex; flex-wrap:wrap; gap:18px; }
.chip { font-size:28px; font-weight:700; padding:12px 28px; border-radius:99px; background:#FFC94F; color:#17150E; border:2px solid #E7B43E; }
.chip.p { background:#FFFFFF; color:#1A1916; border-color:#DEDBD2; }
.row { display:flex; align-items:center; gap:22px; padding:17px 32px; border-bottom:2px solid #ECEAE3; font-size:28px; }
.row:last-child { border-bottom:0; }
.mark { width:46px; height:46px; border-radius:50%; display:grid; place-items:center; font-size:26px; font-weight:800; flex:none; }
.ok { background:#DCFCE7; color:#047857; } .no { background:#FEE2E2; color:#B91C1C; }
.row small { display:block; font:22px/1.6 "JetBrains Mono","Ubuntu Mono","DejaVu Sans Mono",monospace; color:#6B685F; margin-top:6px; }
.tiles { display:grid; grid-template-columns:1fr; gap:24px; }
.tile { display:flex; gap:30px; align-items:center; padding:36px; }
.icon { width:96px; height:96px; border-radius:24px; display:grid; place-items:center; font-size:50px; flex:none; background:#FFF3D2; border:2px solid #E7B43E; }
.tile b { display:block; font-size:36px; }
.tile p { font-size:27px; color:#44423C; margin-top:8px; }
footer { display:flex; justify-content:space-between; align-items:center; gap:24px; border-top:2px solid #DEDBD2; padding-top:28px; font-size:28px; color:#44423C; }
.url { font-weight:800; color:#17150E; background:#FFC94F; border:2px solid #E7B43E; border-radius:16px; padding:18px 28px; white-space:nowrap; }
`;

const bar = (name) => `<div class="bar"><i class="dot"></i><i class="dot"></i><i class="dot"></i><span>${name}</span></div>`;
const test = (ok, name, detail) =>
  `<div class="row"><div class="mark ${ok ? "ok" : "no"}">${ok ? "✓" : "✕"}</div><div>${name}${detail ? `<small>${detail}</small>` : ""}</div></div>`;
const tile = (icon, title, text) =>
  `<div class="card tile"><div class="icon">${icon}</div><div><b>${title}</b><p>${text}</p></div></div>`;

const posts = [
  {
    file: "1-launch",
    url: "pandascodingschool.com/challenges",
    note: "Free · No signup",
    body: `
      <div class="kicker">Now live</div>
      <h1>Don't just read it.<br><em>Code it.</em></h1>
      <p class="sub">17 practical engineering challenges you can solve right in your browser.</p>
      <div class="chips"><div class="chip">JavaScript</div><div class="chip p">TypeScript</div><div class="chip">Python</div><div class="chip p">SQL</div></div>
      <div class="card">${bar("challenges")}
        ${test(true, "Fix the pagination bug")}
        ${test(true, "Chunk text for RAG")}
        ${test(true, "Design an LRU cache")}
      </div>`,
  },
  {
    file: "2-rate-limiter",
    url: "pandascodingschool.com/challenges",
    note: "Challenge spotlight",
    body: `
      <div class="kicker">Medium · JavaScript</div>
      <h1>One noisy client.<br><em>Can you stop it?</em></h1>
      <p class="sub">Build a sliding window rate limiter.</p>
      <div class="card code">${bar("rate-limiter.js")}
<pre><span class="k">function</span> <span class="f">createRateLimiter</span>(limit, windowMs, now) {
  <span class="k">return function</span> <span class="f">allow</span>(userId) {
    <span class="c">// Return true if the request is allowed</span>
  };
}</pre></div>
      <div class="card">
        ${test(true, "Allow only <b>limit</b> requests per window")}
        ${test(true, "Old requests stop counting as time moves")}
        ${test(true, "Rejected requests don't use a slot")}
      </div>`,
  },
  {
    file: "3-how-it-works",
    url: "pandascodingschool.com/challenges",
    note: "Hints included",
    body: `
      <div class="kicker">How it works</div>
      <h1>See exactly<br><em>what broke.</em></h1>
      <p class="sub">Every test shows what was expected and what your code returned.</p>
      <div class="card">${bar("Fix the Pagination Bug · 2 of 5 tests passing")}
        ${test(false, "Page 1 starts at the first item", "expected [1,2] · got [3,4]")}
        ${test(false, "The last partial page is returned", "expected [5] · got []")}
        ${test(false, "totalPages counts the partial page", "expected 3 · got 2")}
        ${test(true, "An exact fit has no extra page")}
        ${test(true, "An empty list has zero pages")}
      </div>`,
  },
  {
    file: "4-playground",
    url: "pandascodingschool.com/playground",
    note: "Nothing to install",
    body: `
      <div class="kicker">Online playground</div>
      <h1>Got an idea?<br><em>Run it now.</em></h1>
      <p class="sub">JavaScript, TypeScript, Python and SQL in your browser.</p>
      <div class="card code">${bar("main.py")}
<pre><span class="k">from</span> collections <span class="k">import</span> Counter

logs = [<span class="n">"api"</span>, <span class="n">"db"</span>, <span class="n">"api"</span>]
<span class="f">print</span>(Counter(logs).most_common(<span class="n">1</span>))</pre></div>
      <div class="card code">${bar("Output")}<pre>[('api', 2)]</pre></div>
      <div class="chips"><div class="chip">Editable examples inside articles</div></div>`,
  },
  {
    file: "5-daily-habit",
    url: "pandascodingschool.com/challenges",
    note: "Come back tomorrow",
    body: `
      <div class="kicker">Build the habit</div>
      <h1>Small practice.<br><em>Every day.</em></h1>
      <div class="tiles">
        ${tile("📅", "Challenge of the Day", "A featured problem to pick up daily")}
        ${tile("🔥", "Solving streak", "It grows as you keep solving")}
        ${tile("🏆", "Shareable solve card", "Download it and post your win")}
      </div>
      <p class="sub">Solve today's challenge, share your card and tag us.</p>`,
  },
];

// Instagram captions cannot hold clickable links, so those images point to the bio
const platforms = {
  linkedin: (post) => post.url,
  instagram: () => "Link in bio",
};

const html = (post, i, link, avatar) => `<!doctype html><meta charset="utf-8"><style>${css(avatar)}</style>
<div class="page">
  <header><div class="avatar"></div><div class="brand">Panda Coding School<small>pandascodingschool.com</small></div><div class="step">${i + 1} / ${posts.length}</div></header>
  <main>${post.body}</main>
  <footer><span>${post.note}</span><span class="url">${link}</span></footer>
</div>`;

// Crops the panda's head from the logo. The logo file has a checkerboard drawn
// into its background, so near-white grey pixels are painted plain white.
const cropAvatar = `(async () => {
  const image = new Image();
  image.src = ${JSON.stringify(logo)};
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 400;
  const context = canvas.getContext('2d');
  // A 480px window around the head (in the 759px logo), so the ears fit the circle
  const zoom = 400 / 480;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, 400, 400);
  context.drawImage(image, -139 * zoom, 25 * zoom, 759 * zoom, 759 * zoom);
  const pixels = context.getImageData(0, 0, 400, 400);
  const d = pixels.data;
  for (let i = 0; i < d.length; i += 4) {
    const low = Math.min(d[i], d[i + 1], d[i + 2]);
    if (low > 225 && Math.max(d[i], d[i + 1], d[i + 2]) - low < 9) d[i] = d[i + 1] = d[i + 2] = 255;
  }
  context.putImageData(pixels, 0, 0);
  return canvas.toDataURL();
})()`;

// LinkedIn company page cover (1128x191, rendered at 4x). The page logo covers
// the lower left corner and narrow screens trim the sides, so text starts well in.
const BANNER = { width: 1128, height: 191, scale: 4 };
const banner = (avatar) => `<!doctype html><meta charset="utf-8"><style>
* { margin:0; padding:0; box-sizing:border-box; }
body { width:${BANNER.width}px; height:${BANNER.height}px; overflow:hidden; color:#2f3437; font-family:Inter,"Ubuntu",system-ui,sans-serif;
  background:radial-gradient(520px 300px at 100% 0%,rgba(168,213,200,.85),transparent 75%),
             radial-gradient(420px 260px at 0% 100%,rgba(168,213,200,.6),transparent 75%),#f4f8f5; }
.banner { height:100%; display:flex; align-items:center; justify-content:space-between; padding:0 48px 0 262px; }
h1 { font-size:38px; line-height:1.1; letter-spacing:-1px; white-space:nowrap; }
h1 em { font-style:normal; color:#55866e; }
p { font-size:15px; font-weight:600; color:#4b5358; margin-top:9px; }
.tags { display:flex; gap:7px; margin-top:12px; align-items:center; }
.tag { font-size:12px; font-weight:700; padding:4px 11px; border-radius:99px; background:#fff; color:#3f6954; border:1px solid #8fbca8; }
.url { font-size:12px; font-weight:700; padding:5px 12px; border-radius:7px; background:#2f3437; color:#fff; margin-left:8px; }
.panda { width:148px; height:148px; border-radius:50%; border:4px solid #6a9480; background:#fff url(${avatar}) center/cover no-repeat; flex:none; }
</style>
<div class="banner">
  <div>
    <h1>Don't just read it. <em>Code it.</em></h1>
    <p>Free coding challenges and practical AI engineering articles</p>
    <div class="tags"><span class="tag">JavaScript</span><span class="tag">TypeScript</span><span class="tag">Python</span><span class="tag">SQL</span><span class="url">pandascodingschool.com</span></div>
  </div>
  <div class="panda"></div>
</div>`;

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "pcs-social-"));
  const port = 9341;
  const chrome = spawn("google-chrome", ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${tmp}/profile`, "--no-first-run", "about:blank"], { stdio: "ignore" });
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  try {
    await sleep(3000);
    const target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page");
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((r) => (ws.onopen = r));
    let id = 0;
    const pending = new Map();
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id) pending.get(m.id)(m);
    };
    const send = (method, params = {}) => new Promise((r) => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
    await send("Page.enable");
    await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    const avatar = (await send("Runtime.evaluate", { expression: cropAvatar, awaitPromise: true, returnByValue: true })).result.result.value;
    for (const [platform, link] of Object.entries(platforms)) {
      for (const [i, post] of posts.entries()) {
        const page = path.join(tmp, `${platform}-${post.file}.html`);
        fs.writeFileSync(page, html(post, i, link(post), avatar));
        await send("Page.navigate", { url: `file://${page}` });
        await sleep(1200);
        // Content taller or wider than its area would be cut off in the image
        const overflow = (await send("Runtime.evaluate", {
          returnByValue: true,
          expression: `(() => { const m = document.querySelector('main'); const wide = [...document.querySelectorAll('pre, footer, header')].some(e => e.scrollWidth > e.clientWidth); const first = m.firstElementChild.getBoundingClientRect(), last = m.lastElementChild.getBoundingClientRect(), box = m.getBoundingClientRect(); return first.top < box.top + 10 || last.bottom > box.bottom - 10 || wide; })()`,
        })).result.result.value;
        const shot = await send("Page.captureScreenshot", { format: "png" });
        fs.writeFileSync(path.join(__dirname, platform, `${post.file}.png`), Buffer.from(shot.result.data, "base64"));
        console.log(`${platform}/${post.file}.png`, overflow ? "OVERFLOW" : "ok");
      }
    }
    const cover = path.join(tmp, "banner.html");
    fs.writeFileSync(cover, banner(avatar));
    await send("Emulation.setDeviceMetricsOverride", { width: BANNER.width, height: BANNER.height, deviceScaleFactor: BANNER.scale, mobile: false });
    await send("Page.navigate", { url: `file://${cover}` });
    await sleep(1200);
    const cramped = (await send("Runtime.evaluate", {
      returnByValue: true,
      expression: `document.querySelector('.banner > div').getBoundingClientRect().right > document.querySelector('.panda').getBoundingClientRect().left - 20`,
    })).result.result.value;
    fs.writeFileSync(path.join(__dirname, "linkedin", "banner.png"), Buffer.from((await send("Page.captureScreenshot", { format: "png" })).result.data, "base64"));
    console.log("linkedin/banner.png", cramped ? "OVERFLOW" : "ok");
    ws.close();
  } finally {
    chrome.kill();
    process.exit(0);
  }
})();
