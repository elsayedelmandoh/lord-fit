import puppeteer from "puppeteer-core";
import fs from "node:fs";
import path from "node:path";

const URL = "https://elsayedelmandoh-lord-fit.static.hf.space/";
const OUT = "/tmp/vid/frames";
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: "new",
  args: [
    "--no-sandbox",
    "--disable-gpu",
    "--hide-scrollbars",
    "--force-device-scale-factor=2",
    "--font-render-hinting=none",
  ],
  defaultViewport: { width: 1280, height: 800, deviceScaleFactor: 2 },
});

const page = await browser.newPage();
await page.goto(URL, { waitUntil: "networkidle2", timeout: 60000 });
await page.evaluate(() => document.fonts.ready);
await sleep(1500);

const client = await page.createCDPSession();
const frames = [];
let t0 = Date.now();

client.on("Page.screencastFrame", async (ev) => {
  const ts = Date.now() - t0;
  const file = path.join(OUT, `f${String(frames.length).padStart(5, "0")}.jpg`);
  fs.writeFileSync(file, Buffer.from(ev.data, "base64"));
  frames.push({ ts, file });
  try {
    await client.send("Page.screencastFrameAck", { sessionId: ev.sessionId });
  } catch {
    /* session may close at the end */
  }
});

await client.send("Page.startScreencast", {
  format: "jpeg",
  quality: 85,
  maxWidth: 2560,
  maxHeight: 1600,
  everyNthFrame: 1,
});

const click = async (sel) => {
  await page.waitForSelector(sel, { timeout: 8000 });
  await page.click(sel);
};
const hover = async (sel) => {
  await page.waitForSelector(sel, { timeout: 8000 });
  await page.hover(sel);
};
const hash = async (h) => {
  await page.evaluate((x) => {
    window.location.hash = x;
  }, h);
};

// 1. landing (Arabic)
await sleep(3000);

// 2. owner dashboard
await click('[data-go="#/owner"]');
await sleep(1400);
await page.mouse.move(640, 400);
await sleep(1200);
await page.mouse.wheel({ deltaY: 260 });
await sleep(1500);
await page.mouse.wheel({ deltaY: -260 });
await sleep(700);

// 3. coach overview
await hash("#/coach/coach_mahmoud/overview");
await sleep(900);
await hover(".hero-card");
await sleep(1600);

// 4. library
await click('[data-tab="library"]');
await sleep(1000);
await hover(".vidcard");
await sleep(1500);

// 5. open a video
await click(".vidcard");
await sleep(2200);
await click("[data-close]");
await sleep(700);

// 6. clients and subscription control
await click('[data-tab="clients"]');
await sleep(1400);
await hover(".table tbody tr");
await sleep(700);
await click("[data-extend]");
await sleep(2000);
await click("[data-close]");
await sleep(600);

// 7. switch to English
await click('[data-lang="en"]');
await sleep(2400);

// 8. client portal
await hash("#/client/client_nour/portal");
await sleep(1000);
await hover(".hero-card");
await sleep(1600);

// 9. client workouts
await click('[data-tab="workouts"]');
await sleep(2200);

// 10. light theme
await click("[data-theme]");
await sleep(2400);

await client.send("Page.stopScreencast");
await sleep(200);
await browser.close();

fs.writeFileSync("/tmp/vid/timeline.json", JSON.stringify({ frames, duration: Date.now() - t0 }, null, 0));
console.log("frames", frames.length, "duration_ms", Date.now() - t0);
