/* eslint-disable @typescript-eslint/no-require-imports -- standalone Node script */
// Renders 1200x675 blog thumbnails into public/assets. Run from the project root:
//   node marketing/thumbnails.js
// Needs google-chrome and sharp. The panda is cropped from the existing solid.png thumbnail.
const { execFileSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const sharp = require("sharp");

const root = path.resolve(__dirname, "..");
const out = path.join(root, "public/assets");

const C = { ink: "#1A1916", green: "#8A5A00", mint: "#FFC94F", deep: "#8A5A00", tan: "#FFE49E", slate: "#44423C", line: "#E7B43E", bg: "#F5F4EF", card: "#FFFFFF", dot: "rgba(26,25,22,0.09)" };

const node = (x, y, w, h, label, fill = "#fff", color = C.ink) =>
  `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${fill}" stroke="${C.line}" stroke-width="3"/>
   <text x="${x + w / 2}" y="${y + h / 2 + 7}" text-anchor="middle" font-size="20" font-weight="700" fill="${color}">${label}</text></g>`;
const arrow = (d) => `<path d="${d}" fill="none" stroke="${C.line}" stroke-width="3" marker-end="url(#a)"/>`;
const defs = `<defs><marker id="a" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${C.line}"/></marker></defs>`;

const posts = [
  {
    file: "langgraph-tutorial.png",
    tag: "TUTORIALS",
    fs: 76,
    l1: "LANGGRAPH",
    l2: "AI AGENTS",
    sub: "State • Loops • Human approval",
    svg: `${defs}
      <circle cx="840" cy="340" r="290" fill="#e8efe9"/>
      ${node(690, 120, 110, 54, "START", C.mint)}
      ${node(660, 230, 170, 60, "Write draft")}
      ${node(660, 350, 170, 60, "Critique", "#fff")}
      <g><path d="M745 480 L830 520 L745 560 L660 520 Z" fill="#fff" stroke="${C.line}" stroke-width="3"/>
         <text x="745" y="527" text-anchor="middle" font-size="19" font-weight="700" fill="${C.ink}">Good?</text></g>
      ${node(930, 490, 190, 60, "Human OK?", C.tan)}
      ${node(960, 580, 130, 50, "END", C.mint)}
      ${arrow("M745 174 L745 228")}${arrow("M745 290 L745 348")}${arrow("M745 410 L745 478")}
      ${arrow("M830 520 L928 520")}
      <text x="878" y="508" text-anchor="middle" font-size="17" font-weight="700" fill="${C.deep}">yes</text>
      ${arrow("M1025 550 L1025 578")}
      <path d="M660 520 C560 520 560 260 658 260" fill="none" stroke="${C.line}" stroke-width="3" stroke-dasharray="8 7" marker-end="url(#a)"/>
      <text x="575" y="400" text-anchor="middle" font-size="17" font-weight="700" fill="${C.deep}">no · retry</text>`,
  },
  {
    file: "posthog-nextjs.png",
    tag: "TUTORIALS",
    fs: 92,
    l1: "POSTHOG",
    l2: "+ NEXT.JS",
    sub: "Analytics • Flags • Proxy",
    svg: `${defs}
      <circle cx="840" cy="340" r="290" fill="#e8efe9"/>
      <g><rect x="640" y="130" width="230" height="150" rx="16" fill="#fff" stroke="${C.line}" stroke-width="3"/>
         <rect x="640" y="130" width="230" height="36" rx="16" fill="${C.mint}"/><rect x="640" y="150" width="230" height="16" fill="${C.mint}"/>
         <circle cx="662" cy="148" r="6" fill="#fff"/><circle cx="682" cy="148" r="6" fill="#fff"/><circle cx="702" cy="148" r="6" fill="#fff"/>
         <text x="755" y="205" text-anchor="middle" font-size="21" font-weight="800" fill="${C.ink}">Next.js app</text>
         <text x="755" y="240" text-anchor="middle" font-size="17" font-weight="600" fill="${C.deep}">posthog.capture()</text></g>
      <g><rect x="930" y="150" width="190" height="110" rx="16" fill="${C.tan}" stroke="${C.line}" stroke-width="3"/>
         <text x="1025" y="200" text-anchor="middle" font-size="24" font-weight="800" fill="${C.ink}">PostHog</text>
         <text x="1025" y="232" text-anchor="middle" font-size="16" font-weight="600" fill="${C.ink}">events · flags</text></g>
      ${arrow("M872 205 L928 205")}
      <text x="900" y="190" text-anchor="middle" font-size="15" font-weight="800" fill="${C.deep}">/ingest</text>
      <g><rect x="640" y="330" width="230" height="230" rx="16" fill="#fff" stroke="${C.line}" stroke-width="3"/>
         <text x="660" y="368" font-size="19" font-weight="800" fill="${C.ink}">Signup funnel</text>
         <rect x="660" y="390" width="190" height="26" rx="6" fill="${C.mint}"/>
         <rect x="660" y="430" width="140" height="26" rx="6" fill="${C.green}"/>
         <rect x="660" y="470" width="86" height="26" rx="6" fill="${C.slate}"/>
         <rect x="660" y="510" width="44" height="26" rx="6" fill="${C.tan}"/></g>
      <g><rect x="930" y="330" width="190" height="110" rx="16" fill="#fff" stroke="${C.line}" stroke-width="3"/>
         <text x="950" y="370" font-size="19" font-weight="800" fill="${C.ink}">new-dashboard</text>
         <rect x="950" y="392" width="72" height="30" rx="15" fill="${C.green}"/><circle cx="1007" cy="407" r="11" fill="#fff"/>
         <text x="1040" y="413" font-size="16" font-weight="700" fill="${C.deep}">ON</text></g>
      <g><rect x="930" y="470" width="190" height="90" rx="16" fill="#fff" stroke="${C.line}" stroke-width="3"/>
         <text x="950" y="510" font-size="19" font-weight="800" fill="${C.ink}">Ad blocker?</text>
         <text x="950" y="538" font-size="17" font-weight="700" fill="${C.deep}">Proxy beats it ✓</text></g>`,
  },
  {
    file: "kafka-vs-rabbitmq.png",
    tag: "ARCHITECTURE",
    fs: 70,
    l1: "KAFKA",
    l2: "VS RABBITMQ",
    sub: "The logbook or the mailbox?",
    svg: `${defs}
      <circle cx="840" cy="340" r="290" fill="#e8efe9"/>
      <text x="740" y="130" text-anchor="middle" font-size="22" font-weight="800" fill="${C.deep}">KAFKA · LOGBOOK</text>
      ${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${600 + i * 48}" y="150" width="44" height="52" rx="8" fill="${[C.mint, C.mint, C.green, C.green, C.slate, C.tan][i]}" stroke="${C.line}" stroke-width="2"/><text x="${622 + i * 48}" y="184" text-anchor="middle" font-size="19" font-weight="800" fill="${i > 1 && i < 5 ? "#fff" : C.ink}">${i}</text>`).join("")}
      <text x="670" y="238" text-anchor="middle" font-size="16" font-weight="700" fill="${C.ink}">Service A</text>
      <path d="M670 208 L670 222" stroke="${C.line}" stroke-width="3"/>
      <text x="862" y="238" text-anchor="middle" font-size="16" font-weight="700" fill="${C.ink}">Service B</text>
      <path d="M862 208 L862 222" stroke="${C.line}" stroke-width="3"/>
      <text x="765" y="268" text-anchor="middle" font-size="17" font-weight="700" fill="${C.deep}">events are kept · replayable</text>
      <line x1="620" y1="290" x2="1110" y2="290" stroke="${C.mint}" stroke-width="3" stroke-dasharray="7 8"/>
      <text x="740" y="352" text-anchor="middle" font-size="22" font-weight="800" fill="${C.deep}">RABBITMQ · MAILBOX</text>
      ${node(600, 395, 100, 60, "Producer")}
      ${node(745, 395, 130, 60, "Exchange", C.tan)}
      ${node(930, 395, 100, 60, "Queue", C.mint)}
      ${arrow("M700 425 L743 425")}${arrow("M875 425 L928 425")}
      ${node(930, 510, 120, 56, "Worker")}
      ${arrow("M980 455 L980 508")}
      <text x="990" y="598" text-anchor="middle" font-size="17" font-weight="700" fill="${C.deep}">ack → removed</text>
      <text x="690" y="560" text-anchor="middle" font-size="17" font-weight="700" fill="${C.ink}">routing · jobs · priorities</text>`,
  },
];

const html = (p, panda) => `<!doctype html><meta charset="utf-8"><style>
*{margin:0;padding:0;box-sizing:border-box}
body{width:1200px;height:675px;overflow:hidden;background:${C.bg};background-image:radial-gradient(${C.dot} 1.5px,transparent 1.5px);background-size:24px 24px;border-top:10px solid ${C.mint};font-family:Inter,system-ui,sans-serif;position:relative}
.pill{position:absolute;left:66px;top:62px;background:${C.mint};border:2px solid ${C.line};color:#17150E;font-weight:800;font-size:22px;letter-spacing:1.5px;padding:14px 26px;border-radius:99px}
h1{position:absolute;z-index:2;left:66px;top:140px;font-size:var(--fs);line-height:1.02;font-weight:900;letter-spacing:-2px;color:${C.ink}}
h1 span{display:block;color:${C.green}}
.sub{position:absolute;z-index:2;white-space:nowrap;left:68px;top:395px;font-size:28px;color:${C.ink};font-weight:500;max-width:520px}
.panda{position:absolute;left:55px;top:470px;width:200px;height:190px}
svg{position:absolute;left:0;top:0}
</style>
<div class="pill">${p.tag}</div>
<h1 style="--fs:${p.fs}px">${p.l1}<span>${p.l2}</span></h1>
<div class="sub">${p.sub}</div>
<img class="panda" src="${panda}">
<svg width="1200" height="675" viewBox="0 0 1200 675" font-family="Inter,system-ui,sans-serif">${p.svg}</svg>`;

(async () => {
  const buf = await sharp(path.join(out, "solid.png")).extract({ left: 55, top: 470, width: 200, height: 190 }).png().toBuffer();
  const panda = "data:image/png;base64," + buf.toString("base64");
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "thumbs-"));
  for (const p of posts) {
    const page = path.join(tmp, p.file + ".html");
    fs.writeFileSync(page, html(p, panda));
    const shot = path.join(tmp, p.file);
    execFileSync("google-chrome", ["--headless=new", "--no-sandbox", "--hide-scrollbars", "--window-size=1200,675", `--screenshot=${shot}`, `file://${page}`], { stdio: "ignore" });
    await sharp(shot).resize(1200, 675).png({ compressionLevel: 9 }).toFile(path.join(out, p.file));
    console.log("wrote", p.file);
  }
})();
