import { spawn } from "node:child_process";
import http from "node:http";
import path from "node:path";
import { SITE_URL, WWW_HOST } from "../lib/site-url";

/**
 * Requests www URLs against the local production build (`next start`) using a
 * Host header and asserts a 301 to the apex host, preserving path + query.
 * Requires `pnpm run build` first.
 */
const PORT = 3107;

const cases: { path: string; expectLocation: string }[] = [
  { path: "/", expectLocation: SITE_URL },
  { path: "/news/openai-skydive-macos-computer-use-guide", expectLocation: `${SITE_URL}/news/openai-skydive-macos-computer-use-guide` },
  { path: "/blog?q=kafka", expectLocation: `${SITE_URL}/blog?q=kafka` },
  { path: "/system-design/what-is-a-cdn?utm_source=test&a=1", expectLocation: `${SITE_URL}/system-design/what-is-a-cdn?utm_source=test&a=1` },
  { path: "/sitemap.xml", expectLocation: `${SITE_URL}/sitemap.xml` },
];

function request(host: string, reqPath: string): Promise<{ status: number; location?: string }> {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { host: "127.0.0.1", port: PORT, path: reqPath, method: "GET", headers: { Host: host } },
      (res) => {
        res.resume();
        resolve({ status: res.statusCode ?? 0, location: res.headers.location });
      }
    );
    req.on("error", reject);
    req.end();
  });
}

async function waitForServer(): Promise<void> {
  for (let i = 0; i < 60; i++) {
    try {
      await request("localhost", "/robots.txt");
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  throw new Error("next start did not become ready in time");
}

async function main(): Promise<void> {
  const nextBin = path.join(process.cwd(), "node_modules", ".bin", "next");
  const server = spawn(nextBin, ["start", "-p", String(PORT)], { stdio: "ignore" });
  let failed = 0;

  try {
    await waitForServer();

    for (const c of cases) {
      const res = await request(WWW_HOST, c.path);
      const ok = res.status === 301 && res.location === c.expectLocation;
      console.log(`${ok ? "PASS" : "FAIL"}  Host: ${WWW_HOST}  GET ${c.path}  -> ${res.status} Location: ${res.location}`);
      if (!ok) {
        console.log(`      expected 301 Location: ${c.expectLocation}`);
        failed++;
      }
    }

    // Apex must NOT redirect.
    const apex = await request("pandascodingschool.com", "/robots.txt");
    const apexOk = apex.status === 200;
    console.log(`${apexOk ? "PASS" : "FAIL"}  Host: pandascodingschool.com  GET /robots.txt  -> ${apex.status} (no redirect expected)`);
    if (!apexOk) failed++;
  } finally {
    server.kill("SIGTERM");
  }

  if (failed > 0) {
    console.error(`\n${failed} redirect check(s) failed.`);
    process.exit(1);
  }
  console.log("\nAll www -> apex redirect checks passed.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
