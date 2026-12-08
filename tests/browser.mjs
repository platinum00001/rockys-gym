import { createRequire } from "node:module";

let puppeteer;
try {
  puppeteer = (await import("puppeteer-core")).default;
} catch {
  puppeteer = createRequire("/tmp/pw/package.json")("puppeteer-core");
}

const base = process.env.BASE_URL || "http://127.0.0.1:8765";
const chrome = process.env.CHROME || "/usr/bin/google-chrome";
const pages = [
  "/",
  "/memberships.html",
  "/events.html",
  "/event.html?id=11111111-1111-4111-8111-111111111111",
  "/classes.html",
  "/boxing.html",
  "/trainers.html",
  "/reviews.html",
  "/gallery.html",
  "/about.html",
  "/contact.html",
  "/faq.html",
  "/guest-pass.html",
  "/waiver.html",
  "/amenities.html",
  "/pass.html",
  "/staff/admin.html",
  "/staff/verify.html",
  "/404.html"
];

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: "new",
  args: ["--no-sandbox", "--disable-dev-shm-usage"]
});

const failures = [];

async function open(path, width) {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (err) => errors.push("pageerror: " + err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push("console: " + msg.text());
  });
  page.on("requestfailed", (req) => {
    const url = req.url();
    if (url.includes("fonts.gstatic") || url.includes("fonts.googleapis")) return;
    errors.push("requestfailed: " + url + " " + (req.failure() && req.failure().errorText));
  });
  await page.setViewport({ width, height: 844 });
  const response = await page.goto(base + path, { waitUntil: "networkidle0", timeout: 30000 });
  const status = response ? response.status() : 0;
  const text = await page.$eval("#main", (node) => node.innerText).catch(() => "");
  const header = await page.$("#site-header a.brand");
  if (status >= 400 && !path.startsWith("/404")) failures.push(path + " status " + status);
  if (!text.trim()) failures.push(path + " empty main at " + width);
  if (!header) failures.push(path + " missing header");
  if (errors.length) failures.push(path + " @ " + width + "\n  " + errors.join("\n  "));
  return page;
}

try {
  for (const path of pages) {
    const page = await open(path, 390);
    await page.close();
  }
  const desktop = await open("/events.html", 1280);
  await desktop.click("#tab-past");
  const pastVisible = await desktop.$eval("#panel-past", (node) => !node.hidden);
  const upcomingHidden = await desktop.$eval("#panel-upcoming", (node) => node.hidden);
  if (!pastVisible || !upcomingHidden) failures.push("past tab did not switch");
  const pastText = (await desktop.$eval("#panel-past", (node) => node.textContent)).toLowerCase();
  const upcomingText = (await desktop.$eval("#panel-upcoming", (node) => node.textContent)).toLowerCase();
  if (!pastText.includes("rumble on the rez")) failures.push("past list missing Rumble");
  if (pastText.includes("randy peters")) failures.push("undated meet landed in past");
  if (!upcomingText.includes("randy peters powerlifting meet")) failures.push("upcoming missing powerlifting");
  if (!upcomingText.includes("summer youth camp")) failures.push("upcoming missing camp");
  await desktop.close();

  const buy = await open("/memberships.html", 390);
  await buy.type('input[name="name"]', "Test Member");
  await buy.type('input[name="email"]', "member@example.com");
  await Promise.all([
    buy.waitForNavigation({ waitUntil: "networkidle0" }),
    buy.click("#demo-pass")
  ]);
  const qr = await buy.$("#qr-slot svg");
  const state = await buy.$eval("#pass-state", (node) => node.textContent);
  const countdown = await buy.$eval("#pass-countdown", (node) => node.textContent);
  if (!qr) failures.push("demo pass did not draw a QR code");
  if (state !== "Valid") failures.push("demo pass state " + state);
  if (!/^\d\d:\d\d:\d\d left$/.test(countdown)) failures.push("countdown " + countdown);
  const verifyHref = await buy.$eval("#verify-link", (node) => node.href);
  await buy.close();

  const scan = await open(new URL(verifyHref).pathname + new URL(verifyHref).search, 390);
  await scan.waitForSelector("#scan-result", { visible: true });
  const valid = await scan.$eval("#scan-result", (node) => node.textContent.trim());
  if (valid !== "VALID") failures.push("scanner said " + valid);
  await scan.click("#redeem");
  await scan.waitForFunction(() => document.querySelector("#scan-result").textContent.includes("ALREADY"));
  const used = await scan.$eval("#scan-result", (node) => node.textContent.trim());
  if (used !== "ALREADY USED") failures.push("after check-in " + used);
  await scan.evaluate(() => {
    const rows = JSON.parse(localStorage.getItem("rockys_demo_passes") || "[]");
    rows.push({
      id: "expired-demo",
      token: "ab".repeat(32),
      pass_type: "day",
      buyer_name: "Late",
      buyer_email: "late@example.com",
      purchased_at: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
      expires_at: new Date(Date.now() - 3600 * 1000).toISOString(),
      used_at: null,
      demo: true
    });
    localStorage.setItem("rockys_demo_passes", JSON.stringify(rows));
  });
  await scan.$eval("#manual-token", (node, token) => { node.value = token; }, "ab".repeat(32));
  await scan.click("#manual-check");
  await scan.waitForFunction(() => document.querySelector("#scan-result").textContent.trim() === "EXPIRED");
  await scan.close();

  const admin = await open("/staff/admin.html", 390);
  const password = await admin.$eval("#staff-password", (node) => node.value);
  const loginVisible = await admin.$eval("#login-panel", (node) => !node.hidden);
  if (password) failures.push("staff password was prefilled");
  if (!loginVisible) failures.push("staff login hidden");
  await admin.close();

  const contact = await open("/contact.html", 1280);
  const hours = await contact.$eval("[data-hours]", (node) => node.innerText);
  if (!hours.includes("5:00 AM") || !hours.includes("Saturday")) failures.push("hours missing");
  await contact.close();
} finally {
  await browser.close();
}

if (failures.length) {
  console.error(failures.join("\n\n"));
  process.exit(1);
}
console.log("browser checks ok");
