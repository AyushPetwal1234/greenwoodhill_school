import { chromium } from "playwright-core";
const B = "https://ua-demo.hidden-band-24e2.workers.dev";
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal", "--ignore-gpu-blocklist"] });
const pages = ["/", "/d", "/d/admissions", "/d/sports", "/d/transport", "/d/disclosure", "/e", "/e/admissions", "/e/sports", "/e/transport", "/e/disclosure", "/admin/login", "/a", "/b", "/alumni"];
let bad = 0;
for (const [w, h] of [[390, 844], [1440, 900]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: w < 700, hasTouch: w < 700 });
  for (const path of pages) {
    const p = await ctx.newPage();
    const errs = []; p.on("pageerror", (e) => errs.push(e.message.slice(0, 140))); p.on("console", (m) => m.type() === "error" && errs.push(m.text().slice(0, 140)));
    p.on("response", (r) => r.status() >= 400 && errs.push(r.status() + " " + r.url().slice(-80)));
    const res = await p.goto(B + path, { waitUntil: "load", timeout: 150000 }); await p.waitForTimeout(3000);
    const H = await p.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < H; y += 900) { await p.evaluate((y) => window.scrollTo(0, y), y); await p.waitForTimeout(200); }
    await p.waitForTimeout(1200);
    const ox = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (!(res.status() === 200 && ox <= 0 && errs.length === 0)) { bad++; console.log("BAD", w, path, res.status(), "overflowX", ox, errs.slice(0, 3).join(" | ")); }
    await p.close();
  }
  await ctx.close();
}
// portals must not be cached across sessions
const c1 = await b.newContext(); const p1 = await c1.newPage();
await p1.goto(B + "/a/student", { waitUntil: "load" }); await p1.waitForTimeout(1500);
await p1.getByRole("button", { name: /Use demo student/i }).click(); await p1.waitForSelector(".tp-nav", { timeout: 30000 });
const c2 = await b.newContext(); const r2 = await c2.request.get(B + "/a/student"); const t2 = await r2.text();
console.log("signed-out visitor sees dashboard:", /Good (morning|afternoon|evening)/.test(t2), "| cache header:", r2.headers()["x-ua-cache"]);
console.log(bad ? `${bad} problems` : "all 15 live pages clean at 390 and 1440");
await b.close();
