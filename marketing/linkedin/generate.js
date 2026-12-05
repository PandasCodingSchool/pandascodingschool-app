/* eslint-disable @typescript-eslint/no-require-imports -- standalone Node script */
// Renders the LinkedIn post images. Run from the project root:
//   node marketing/linkedin/generate.js
// Needs Node 22+ and google-chrome.
const { spawn } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const root = path.resolve(__dirname, "../..");
const logo = "data:image/png;base64," + fs.readFileSync(path.join(root, "public/logo.png")).toString("base64");
const W = 1080;
const H = 1350;

const css = `
* { margin:0; padding:0; box-sizing:border-box; }
body { width:${W}px; height:${H}px; overflow:hidden; color:#fff; font-family:Inter,"Ubuntu",system-ui,sans-serif;
  background:radial-gradient(900px 600px at 100% 0%,rgba(168,85,247,.24),transparent 70%),
             radial-gradient(900px 700px at 0% 100%,rgba(34,211,238,.18),transparent 70%),#05060f; }
.page { height:100%; display:flex; flex-direction:column; padding:60px 72px; }
header { display:flex; align-items:center; gap:22px; }
.avatar { width:92px; height:92px; border-radius:50%; border:3px solid #22d3ee; background:#05060f url(${logo}) no-repeat;
  background-size:176px; background-position:-43px -34px; }
.brand { font-size:30px; font-weight:700; }
.brand small { display:block; font-size:22px; font-weight:500; color:#22d3ee; margin-top:4px; }
.step { margin-left:auto; font-size:24px; color:#94a3b8; border:2px solid #1e293b; border-radius:99px; padding:10px 22px; }
main { flex:1; min-height:0; display:flex; flex-direction:column; justify-content:center; gap:30px; padding:30px 0; }
.kicker { font-size:28px; font-weight:700; letter-spacing:5px; text-transform:uppercase; color:#22d3ee; }
h1 { font-size:80px; line-height:1.08; letter-spacing:-2px; }
h1 em { font-style:normal; background:linear-gradient(90deg,#22d3ee,#a855f7); -webkit-background-clip:text; background-clip:text; color:transparent; }
.sub { font-size:32px; line-height:1.4; color:#cbd5e1; }
.card { flex:none; background:#0d1020; border:2px solid #232a45; border-radius:28px; overflow:hidden; }
.bar { display:flex; align-items:center; gap:12px; padding:17px 30px; border-bottom:2px solid #232a45; font-size:23px; color:#94a3b8; }
.dot { width:16px; height:16px; border-radius:50%; background:#334155; }
.bar span { margin-left:12px; }
pre { padding:24px 36px; font:26px/1.55 "JetBrains Mono","Ubuntu Mono","DejaVu Sans Mono",monospace; color:#e2e8f0; }
.k { color:#c084fc; } .f { color:#67e8f9; } .c { color:#64748b; } .n { color:#fbbf24; }
.chips { display:flex; flex-wrap:wrap; gap:18px; }
.chip { font-size:28px; font-weight:600; padding:12px 28px; border-radius:99px; border:2px solid #22d3ee; background:rgba(34,211,238,.08); }
.chip.p { border-color:#a855f7; background:rgba(168,85,247,.1); }
.row { display:flex; align-items:center; gap:22px; padding:17px 32px; border-bottom:2px solid #1b2138; font-size:28px; }
.row:last-child { border-bottom:0; }
.mark { width:46px; height:46px; border-radius:50%; display:grid; place-items:center; font-size:26px; font-weight:800; flex:none; }
.ok { background:rgba(52,211,153,.16); color:#34d399; } .no { background:rgba(248,113,113,.16); color:#f87171; }
.row small { display:block; font:22px/1.6 "Ubuntu Mono","DejaVu Sans Mono",monospace; color:#94a3b8; margin-top:6px; }
.tiles { display:grid; grid-template-columns:1fr; gap:24px; }
.tile { display:flex; gap:30px; align-items:center; padding:36px; }
.icon { width:96px; height:96px; border-radius:24px; display:grid; place-items:center; font-size:50px; flex:none;
  background:linear-gradient(135deg,rgba(34,211,238,.22),rgba(168,85,247,.28)); }
.tile b { display:block; font-size:36px; }
.tile p { font-size:27px; color:#94a3b8; margin-top:8px; }
footer { display:flex; justify-content:space-between; align-items:center; border-top:2px solid #1e293b; padding-top:28px; font-size:28px; color:#94a3b8; }
.url { font-weight:700; color:#fff; background:linear-gradient(90deg,#0891b2,#7e22ce); border-radius:16px; padding:18px 28px; }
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
      <div class="card">${bar("rate-limiter.js")}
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
      <div class="card">${bar("main.py")}
<pre><span class="k">from</span> collections <span class="k">import</span> Counter

logs = [<span class="n">"api"</span>, <span class="n">"db"</span>, <span class="n">"api"</span>]
<span class="f">print</span>(Counter(logs).most_common(<span class="n">1</span>))</pre></div>
      <div class="card">${bar("Output")}<pre>[('api', 2)]</pre></div>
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

const html = (post, i) => `<!doctype html><meta charset="utf-8"><style>${css}</style>
<div class="page">
  <header><div class="avatar"></div><div class="brand">Panda Coding School<small>Code · Build · AI · Future</small></div><div class="step">${i + 1} / ${posts.length}</div></header>
  <main>${post.body}</main>
  <footer><span>${post.note}</span><span class="url">${post.url}</span></footer>
</div>`;

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "pcs-linkedin-"));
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
    for (const [i, post] of posts.entries()) {
      const page = path.join(tmp, `${post.file}.html`);
      fs.writeFileSync(page, html(post, i));
      await send("Page.navigate", { url: `file://${page}` });
      await sleep(1200);
      // Content taller or wider than its area would be cut off in the image
      const overflow = (await send("Runtime.evaluate", {
        returnByValue: true,
        expression: `(() => { const m = document.querySelector('main'); const wide = [...document.querySelectorAll('pre, footer, header')].some(e => e.scrollWidth > e.clientWidth); const first = m.firstElementChild.getBoundingClientRect(), last = m.lastElementChild.getBoundingClientRect(), box = m.getBoundingClientRect(); return first.top < box.top + 10 || last.bottom > box.bottom - 10 || wide; })()`,
      })).result.result.value;
      const shot = await send("Page.captureScreenshot", { format: "png" });
      fs.writeFileSync(path.join(__dirname, `${post.file}.png`), Buffer.from(shot.result.data, "base64"));
      console.log(`${post.file}.png`, overflow ? "OVERFLOW" : "ok");
    }
    ws.close();
  } finally {
    chrome.kill();
    process.exit(0);
  }
})();
