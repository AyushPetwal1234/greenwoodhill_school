#!/usr/bin/env node
/**
 * Headless screenshots of a demo route, stepping down the page, plus console errors.
 *
 *   node scripts/shot.mjs /a                       # desktop 1440x900, 8 steps
 *   node scripts/shot.mjs /b --mobile              # 390x844 phone
 *   node scripts/shot.mjs /c --steps 14 --out /tmp/shots-c
 *   node scripts/shot.mjs /a --at 3200             # one shot at scrollY=3200
 *
 * Uses the installed Google Chrome (no browser download). Dev server must be on :3100.
 * Scrolls with real wheel events so GSAP ScrollTrigger and Lenis respond as in a browser.
 */
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const route = args.find((a) => a.startsWith("/")) ?? "/";
const opt = (name, def) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : def;
};
const mobile = args.includes("--mobile");
const steps = Number(opt("--steps", 8));
const at = opt("--at", null);
const out = opt("--out", path.join(process.env.TMPDIR ?? "/tmp", `ua-shots${route.replace(/\//g, "-")}${mobile ? "-m" : ""}`));
const base = opt("--base", "http://127.0.0.1:3100");

fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch({
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: true,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const ctx = await browser.newContext(
  mobile
    ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
    : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
);
const page = await ctx.newPage();
const errors = [];
page.on("console", (m) => {
  const t = m.text();
  if (/_next\/hmr|webpack-hmr|\[HMR\]|\[Fast Refresh\]|Download the React DevTools/.test(t)) return; // dev-server noise
  if (m.type() === "error" || m.type() === "warning") errors.push(`[${m.type()}] ${t}`);
});
page.on("pageerror", (e) => errors.push(`[pageerror] ${e.message}`));

// "load", not "networkidle": streaming background video keeps a request open indefinitely.
await page.goto(base + route, { waitUntil: "load", timeout: 90000 });
await page.waitForTimeout(3500); // preloaders / intro animations

const total = await page.evaluate(() => document.documentElement.scrollHeight);
const vh = mobile ? 844 : 900;
const files = [];

async function scrollTo(y) {
  if (mobile) {
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
  } else {
    // wheel in chunks so Lenis/ScrollTrigger see real input
    const cur = await page.evaluate(() => window.scrollY);
    let delta = y - cur;
    while (Math.abs(delta) > 1) {
      const d = Math.max(-600, Math.min(600, delta));
      await page.mouse.wheel(0, d);
      await page.waitForTimeout(60);
      delta -= d;
    }
  }
  await page.waitForTimeout(1300);
}

await page.mouse.move(720, 450);
if (at !== null) {
  await scrollTo(Number(at));
  const f = path.join(out, `at-${at}.png`);
  await page.screenshot({ path: f });
  files.push(f);
} else {
  const n = Math.max(1, steps);
  for (let i = 0; i < n; i++) {
    const y = Math.round(((total - vh) * i) / Math.max(1, n - 1));
    await scrollTo(y);
    const f = path.join(out, `${String(i).padStart(2, "0")}-y${y}.png`);
    await page.screenshot({ path: f });
    files.push(f);
  }
}

const sideways = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
console.log(JSON.stringify({ route, viewport: mobile ? "390x844" : "1440x900", pageHeight: total, horizontalOverflowPx: sideways, files, errors: errors.slice(0, 30) }, null, 2));
await browser.close();
