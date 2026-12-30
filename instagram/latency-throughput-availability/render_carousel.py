"""Render 6-slide 1080x1350 Instagram carousel for System Design Lesson 3:
Latency, Throughput, Availability & Estimation — aligned with Panda Coding School website theme.
"""
from __future__ import annotations

import base64
from pathlib import Path
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
LOGO_B64 = base64.b64encode((ROOT / "public" / "logo.png").read_bytes()).decode("ascii")
LOGO_URI = f"data:image/png;base64,{LOGO_B64}"

HTML = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Latency, Throughput &amp; Availability — Panda Coding School</title>
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  :root {{
    --paper: #F5F4EF;
    --panel: #FFFFFF;
    --inset: #ECEAE3;
    --line: #DEDBD2;
    --ink: #1A1916;
    --ink2: #44423C;
    --acc: #FFC94F;
    --acc-bd: #E7B43E;
    --acc-ink: #17150E;
    --acc-txt: #8A5A00;
    --night: #131317;
    --night2: #1B1B21;
    --nline: #34333C;
    --nink: #ECEAE6;
    --nmuted: #B3B0AC;
    --ok: #047857;
    --ok-bg: #DCFCE7;
    --red: #B91C1C;
    --red-bg: #FEE2E2;
  }}
  body {{
    background: #0d0d10;
    font-family: "Inter", "Noto Sans", system-ui, -apple-system, sans-serif;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 40px;
    padding: 40px;
    -webkit-font-smoothing: antialiased;
  }}
  .slide {{
    width: 1080px;
    height: 1350px;
    padding: 84px 76px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    position: relative;
    overflow: hidden;
  }}
  .slide--dark {{
    background: var(--night);
    color: var(--nink);
    border-top: 12px solid var(--acc);
  }}
  .slide--dark::before {{
    content: "";
    position: absolute;
    top: -220px;
    right: -200px;
    width: 780px;
    height: 780px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(255, 201, 79, 0.16) 0%, transparent 66%);
    pointer-events: none;
  }}
  .slide--light {{
    background-color: var(--paper);
    background-image: radial-gradient(rgba(26, 25, 22, 0.09) 1.5px, transparent 1.5px);
    background-size: 26px 26px;
    color: var(--ink);
    border-top: 12px solid var(--acc);
  }}
  .hdr {{
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
    position: relative;
    z-index: 1;
  }}
  .brand {{
    display: flex;
    align-items: center;
    gap: 16px;
  }}
  .brand-tile {{
    width: 56px;
    height: 56px;
    border-radius: 14px;
    background: var(--acc);
    border: 2px solid var(--acc-bd);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 6px;
  }}
  .brand-tile img {{ width: 42px; height: 42px; object-fit: contain; }}
  .brand-name {{ font-size: 24px; font-weight: 800; letter-spacing: -0.02em; }}
  .pill {{
    font-family: "JetBrains Mono", monospace;
    font-size: 20px;
    font-weight: 700;
    padding: 10px 22px;
    border-radius: 999px;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }}
  .pill--gold {{ background: var(--acc); color: var(--acc-ink); border: 2px solid var(--acc-bd); }}
  .pill--dark {{ background: var(--night); color: var(--acc); border: 2px solid var(--nline); }}
  .pill--outline {{ background: var(--panel); color: var(--acc-txt); border: 2px solid var(--line); }}

  .ftr {{
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-top: 2px solid var(--line);
    padding-top: 24px;
    font-family: "JetBrains Mono", monospace;
    font-size: 21px;
    color: var(--ink2);
    position: relative;
    z-index: 1;
  }}
  .slide--dark .ftr {{
    border-top-color: var(--nline);
    color: var(--nmuted);
  }}

  .center-col {{
    margin: auto 0;
    display: flex;
    flex-direction: column;
    gap: 28px;
    position: relative;
    z-index: 1;
  }}
  .kicker {{
    font-family: "JetBrains Mono", monospace;
    font-size: 22px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--acc-txt);
  }}
  .slide--dark .kicker {{ color: var(--acc); }}

  .h1-hero {{
    font-size: 98px;
    font-weight: 900;
    line-height: 1.02;
    letter-spacing: -0.04em;
  }}
  .h2-slide {{
    font-size: 56px;
    font-weight: 800;
    line-height: 1.08;
    letter-spacing: -0.03em;
  }}
  .sub-hero {{
    font-size: 36px;
    line-height: 1.38;
    color: var(--nmuted);
    max-width: 860px;
  }}
  .sub-light {{
    font-size: 30px;
    line-height: 1.4;
    color: var(--ink2);
  }}
  .mark-gold {{
    color: var(--acc);
    text-decoration: underline;
    text-decoration-color: var(--acc);
    text-decoration-thickness: 8px;
    text-underline-offset: 10px;
  }}
  .card {{
    background: var(--panel);
    border: 2px solid var(--line);
    border-radius: 26px;
    padding: 32px 36px;
    box-shadow: 0 12px 32px -12px rgba(26, 25, 22, 0.12);
  }}
  .card--night {{
    background: var(--night);
    border: 2px solid var(--nline);
    color: var(--nink);
    border-radius: 26px;
    padding: 30px 36px;
  }}
  .row-item {{
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
    padding: 28px 34px;
    background: var(--panel);
    border: 2px solid var(--line);
    border-radius: 22px;
    box-shadow: 0 8px 24px -12px rgba(26, 25, 22, 0.08);
  }}
  .row-item strong {{ font-size: 40px; font-weight: 800; letter-spacing: -0.02em; }}
  .row-item small {{ display: block; font-size: 24px; color: var(--ink2); margin-top: 4px; }}
  .badge-stat {{
    font-family: "JetBrains Mono", monospace;
    font-size: 28px;
    font-weight: 800;
    padding: 12px 24px;
    border-radius: 14px;
    white-space: nowrap;
  }}
  .badge-red {{ background: var(--red-bg); color: var(--red); border: 2px solid #FCA5A5; }}
  .badge-amber {{ background: #FFF3D2; color: #8A5A00; border: 2px solid var(--acc-bd); }}
  .badge-ok {{ background: var(--ok-bg); color: var(--ok); border: 2px solid #6EE7B7; }}

  .bar-track {{
    width: 100%;
    height: 36px;
    background: var(--inset);
    border-radius: 12px;
    overflow: hidden;
    margin-top: 12px;
    border: 1.5px solid var(--line);
  }}
  .bar-fill {{ height: 100%; border-radius: 10px; }}
  .step-num {{
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 56px;
    height: 56px;
    border-radius: 14px;
    background: var(--acc-ink);
    color: var(--acc);
    font-family: "JetBrains Mono", monospace;
    font-size: 24px;
    font-weight: 800;
    flex-shrink: 0;
  }}
</style>
</head>
<body>

  <!-- Slide 1: Hook -->
  <section class="slide slide--dark" id="slide-01-hook">
    <div class="hdr">
      <div class="brand">
        <div class="brand-tile"><img src="{LOGO_URI}" alt="Panda Coding School" /></div>
        <span class="brand-name">Panda Coding School</span>
      </div>
      <span class="pill pill--gold">Lesson 03</span>
    </div>

    <div class="center-col">
      <div class="kicker">SYSTEM DESIGN SERIES // FOUNDATIONS</div>
      <h1 class="h1-hero"><span class="mark-gold">99.9%</span> uptime isn&apos;t &ldquo;always up.&rdquo;</h1>
      <p class="sub-hero">It still allows <strong style="color:#FFC94F">8.77 hours</strong> of outage every year. Here is the performance math every engineer should know.</p>
    </div>

    <footer class="ftr">
      <span>@pandacodingschool</span>
      <span>Swipe →</span>
    </footer>
  </section>

  <!-- Slide 2: Availability & The Nines -->
  <section class="slide slide--light" id="slide-02-nines">
    <div class="hdr">
      <div>
        <div class="kicker">AVAILABILITY MATH</div>
        <h2 class="h2-slide" style="margin-top:8px">Counting &ldquo;The Nines&rdquo;</h2>
      </div>
      <span class="pill pill--outline">01 / Uptime</span>
    </div>

    <div class="center-col" style="gap:22px">
      <div class="row-item">
        <div>
          <strong>99% (Two 9s)</strong>
          <small>Fine for internal dev or staging tools</small>
        </div>
        <span class="badge-stat badge-red">3.65 days/yr</span>
      </div>
      <div class="row-item" style="border-color:#E7B43E; background:#FFFDF6;">
        <div>
          <strong>99.9% (Three 9s)</strong>
          <small>Standard consumer web &amp; SaaS target</small>
        </div>
        <span class="badge-stat badge-amber">8.77 hrs/yr</span>
      </div>
      <div class="row-item">
        <div>
          <strong>99.99% (Four 9s)</strong>
          <small>Checkout, messaging, multi-AZ failover</small>
        </div>
        <span class="badge-stat badge-ok">52.6 mins/yr</span>
      </div>
      <div class="row-item">
        <div>
          <strong>99.999% (Five 9s)</strong>
          <small>Payments &amp; critical core infrastructure</small>
        </div>
        <span class="badge-stat badge-ok">5.26 mins/yr</span>
      </div>
    </div>

    <footer class="ftr">
      <span>pandascodingschool.com</span>
      <span>Swipe →</span>
    </footer>
  </section>

  <!-- Slide 3: Latency vs Throughput -->
  <section class="slide slide--light" id="slide-03-latency-throughput">
    <div class="hdr">
      <div>
        <div class="kicker">TWO CORE METRICS</div>
        <h2 class="h2-slide" style="margin-top:8px">Latency vs. Throughput</h2>
      </div>
      <span class="pill pill--outline">02 / Speed</span>
    </div>

    <div class="center-col" style="gap:24px">
      <div class="card">
        <div class="kicker">LATENCY · PER REQUEST</div>
        <div style="font-size:46px; font-weight:800; margin-top:10px">How fast 1 trip finishes</div>
        <p class="sub-light" style="margin-top:12px">Measured in <strong>ms</strong>. Like one car driving from highway entry to exit. Slow queries or distant servers hurt latency.</p>
      </div>

      <div class="card">
        <div class="kicker">THROUGHPUT · PER SECOND</div>
        <div style="font-size:46px; font-weight:800; margin-top:10px">How many trips happen at once</div>
        <p class="sub-light" style="margin-top:12px">Measured in <strong>RPS / QPS</strong>. Like how many cars clear a tollbooth per hour. Needs scaling &amp; load balancing.</p>
      </div>

      <div class="card--night">
        <div class="kicker">RULE OF THUMB</div>
        <div style="font-size:32px; font-weight:700; margin-top:10px; line-height:1.3">Fast for 1 user ≠ healthy at 5,000 RPS. Scale workers and cache hot reads.</div>
      </div>
    </div>

    <footer class="ftr">
      <span>pandascodingschool.com</span>
      <span>Swipe →</span>
    </footer>
  </section>

  <!-- Slide 4: Why the Average Lies (Percentiles) -->
  <section class="slide slide--light" id="slide-04-percentiles">
    <div class="hdr">
      <div>
        <div class="kicker">TAIL LATENCY</div>
        <h2 class="h2-slide" style="margin-top:8px">Why the Average Lies</h2>
      </div>
      <span class="pill pill--outline">03 / p95 · p99</span>
    </div>

    <div class="center-col" style="gap:22px">
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; font-size:28px; font-weight:700;">
          <span>p50 (Median · typical user)</span>
          <span style="color:#047857; font-family:'JetBrains Mono', monospace;">45 ms</span>
        </div>
        <div class="bar-track"><div class="bar-fill" style="width:28%; background:#10B981;"></div></div>

        <div style="display:flex; justify-content:space-between; align-items:center; font-size:28px; font-weight:700; margin-top:28px;">
          <span>p95 (Slowest 5% of calls)</span>
          <span style="color:#8A5A00; font-family:'JetBrains Mono', monospace;">190 ms</span>
        </div>
        <div class="bar-track"><div class="bar-fill" style="width:54%; background:#FFC94F;"></div></div>

        <div style="display:flex; justify-content:space-between; align-items:center; font-size:28px; font-weight:700; margin-top:28px;">
          <span>p99 (Slowest 1% · DB locks / GC)</span>
          <span style="color:#B91C1C; font-family:'JetBrains Mono', monospace;">850 ms+</span>
        </div>
        <div class="bar-track"><div class="bar-fill" style="width:92%; background:#EF4444;"></div></div>
      </div>

      <div class="card--night">
        <div class="kicker">THE AVERAGE TRAP</div>
        <div style="font-size:32px; font-weight:700; margin-top:10px; line-height:1.35">99 requests at 20ms + 1 stalled request at 5s = calm 70ms average, while 1 in 5 multi-call pages freezes.</div>
      </div>
    </div>

    <footer class="ftr">
      <span>pandascodingschool.com</span>
      <span>Swipe →</span>
    </footer>
  </section>

  <!-- Slide 5: Back-of-the-Envelope Estimation -->
  <section class="slide slide--light" id="slide-05-estimation">
    <div class="hdr">
      <div>
        <div class="kicker">INTERVIEW MATH · 5M DAU PHOTO APP</div>
        <h2 class="h2-slide" style="margin-top:8px">Estimate in 30 Seconds</h2>
      </div>
      <span class="pill pill--outline">04 / Scale</span>
    </div>

    <div class="center-col" style="gap:22px">
      <div class="row-item" style="justify-content:flex-start;">
        <div class="step-num">01</div>
        <div>
          <strong style="font-size:34px;">1 Day ≈ 100,000 sec</strong>
          <small>Exact is 86,400 sec. Dividing daily requests by 10⁵ gives instant RPS in your head.</small>
        </div>
      </div>

      <div class="row-item" style="justify-content:flex-start;">
        <div class="step-num">02</div>
        <div>
          <strong style="font-size:34px;">1M uploads/day ≈ 12 writes/s</strong>
          <small>Peak load (3×–5×) hits ~60 writes/sec, while 20 photo views/user drives ~5,000 peak read RPS.</small>
        </div>
      </div>

      <div class="row-item" style="justify-content:flex-start; border-color:#E7B43E; background:#FFFDF6;">
        <div class="step-num">03</div>
        <div>
          <strong style="font-size:34px;">1M × 500 KB = 182.5 TB/yr</strong>
          <small>500 GB/day × 365 days proves 1 server disk fails immediately — you need S3 + CDN + Caching.</small>
        </div>
      </div>
    </div>

    <footer class="ftr">
      <span>pandascodingschool.com</span>
      <span>Swipe →</span>
    </footer>
  </section>

  <!-- Slide 6: CTA -->
  <section class="slide slide--dark" id="slide-06-cta">
    <div class="hdr">
      <div class="brand">
        <div class="brand-tile"><img src="{LOGO_URI}" alt="Panda Coding School" /></div>
        <span class="brand-name">Panda Coding School</span>
      </div>
      <span class="pill pill--dark">Save &amp; Share</span>
    </div>

    <div class="center-col" style="align-items:center; text-align:center;">
      <div class="kicker">30-SECOND INTERVIEW TAKEAWAY</div>
      <h2 style="font-size:56px; font-weight:800; line-height:1.15; letter-spacing:-0.03em; max-width:900px;">
        Track <span style="color:#FFC94F">p95/p99</span> instead of averages, turn uptime nines into downtime budgets, and convert DAU into RPS before drawing boxes.
      </h2>
      <div style="background:var(--acc); color:var(--acc-ink); border:2px solid var(--acc-bd); border-radius:18px; padding:24px 40px; font-size:28px; font-weight:800;">
        Read Lesson 3 + Diagram → pandascodingschool.com/system-design
      </div>
    </div>

    <footer class="ftr">
      <span>@pandacodingschool</span>
      <span>Lesson 3 of 22 Live</span>
    </footer>
  </section>

</body>
</html>
"""


def main() -> None:
    html_path = HERE / "carousel.html"
    html_path.write_text(HTML, encoding="utf-8")

    slide_ids = [
        "slide-01-hook",
        "slide-02-nines",
        "slide-03-latency-throughput",
        "slide-04-percentiles",
        "slide-05-estimation",
        "slide-06-cta",
    ]

    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 1200, "height": 1500}, device_scale_factor=1)
        page.goto(f"file://{html_path}", wait_until="networkidle")
        page.wait_for_timeout(300)
        for sid in slide_ids:
            loc = page.locator(f"#{sid}")
            out_png = HERE / f"{sid}.png"
            loc.screenshot(path=str(out_png))
            print(f"Wrote {out_png.name}")
        browser.close()


if __name__ == "__main__":
    main()
