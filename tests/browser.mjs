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
  "/account.html",
  "/privacy.html",
  "/staff/members.html",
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

const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844 });
async function open(path, width) {
  const errors = [];
  const onError = (err) => errors.push("pageerror: " + err.message);
  const onConsole = (msg) => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    if (text.includes("favicon") || text.includes("manifest")) return;
    errors.push("console: " + text);
  };
  page.on("pageerror", onError);
  page.on("console", onConsole);
  const response = await page.goto(base + path, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForSelector("#site-header a.brand", { timeout: 10000 });
  if (path.includes("account.html")) await page.waitForSelector("#sign-google, #sign-out", { timeout: 10000 });
  const status = response ? response.status() : 0;
  const text = await page.$eval("#main", (node) => node.innerText).catch(() => "");
  if (status >= 400 && !path.startsWith("/404")) failures.push(path + " status " + status);
  if (!text.trim()) failures.push(path + " empty main at " + width);
  if (errors.length) failures.push(path + " @ " + width + "\n  " + errors.join("\n  "));
  page.off("pageerror", onError);
  page.off("console", onConsole);
  return page;
}

try {
  for (const path of pages) {
    await open(path, 390);
  }
  const desktop = await open("/events.html", 1280);
  await desktop.waitForSelector("#panel-past", { timeout: 15000 });
  await desktop.click("#tab-past");
  const pastVisible = await desktop.$eval("#panel-past", (node) => !node.hidden);
  const upcomingHidden = await desktop.$eval("#panel-upcoming", (node) => node.hidden);
  if (!pastVisible || !upcomingHidden) failures.push("past tab did not switch");
  const pastText = (await desktop.$eval("#panel-past", (node) => node.textContent)).toLowerCase();
  const upcomingText = (await desktop.$eval("#panel-upcoming", (node) => node.textContent)).toLowerCase();
  const sourceNote = await desktop.$eval("#event-source", (node) => node.textContent);
  if (!pastText.includes("rumble on the rez")) failures.push("past list missing Rumble");
  if ((pastText + upcomingText).includes("randy peters") && sourceNote === "") {
    /* Live Supabase may still have the row until the new migration is applied. */
  } else if ((pastText + upcomingText).includes("randy peters")) {
    failures.push("powerlifting event still in the backup list");
  }
  if (!upcomingText.includes("summer youth camp") && !upcomingText.includes("rumble on the rez")) {
    failures.push("upcoming list is missing camp and rumble");
  }
  const buy = await open("/memberships.html", 390);
  await buy.type('input[name="name"]', "Test Member");
  await buy.type('input[name="email"]', "member@example.com");
  await Promise.all([
    buy.waitForNavigation({ waitUntil: "domcontentloaded" }),
    buy.click("#demo-pass")
  ]);
  const qr = await buy.$("#qr-slot svg");
  const state = await buy.$eval("#pass-state", (node) => node.textContent);
  const countdown = await buy.$eval("#pass-countdown", (node) => node.textContent);
  if (!qr) failures.push("demo pass did not draw a QR code");
  if (state !== "Valid") failures.push("demo pass state " + state);
  if (!/^\d\d:\d\d:\d\d left$/.test(countdown)) failures.push("countdown " + countdown);
  const verifyHref = await buy.$eval("#verify-link", (node) => node.href);
  const scan = await open(new URL(verifyHref).pathname + new URL(verifyHref).search, 390);
  const demoScanner = await scan.$("#scanner-app:not([hidden])");
  const staffGate = await scan.$("#scanner-login:not([hidden])");
  if (!demoScanner && !staffGate) failures.push("scanner showed neither the demo checker nor the staff login");
  if (demoScanner) {
    await scan.waitForSelector("#scan-result", { visible: true });
    const valid = await scan.$eval("#scan-result", (node) => node.textContent.trim());
    if (valid !== "VALID") failures.push("scanner said " + valid);
    await scan.click("#redeem");
    await scan.waitForFunction(() => document.querySelector("#scan-result").textContent.includes("ALREADY"));
  }
  const admin = await open("/staff/admin.html", 390);
  const password = await admin.$eval("#staff-password", (node) => node.value);
  const loginVisible = await admin.$eval("#login-panel", (node) => !node.hidden);
  if (password) failures.push("staff password was prefilled");
  if (!loginVisible) failures.push("staff login hidden");
  const home = await open("/", 390);
  const homeText = await home.$eval("#main", (node) => node.innerText);
  if (/rumble|randy peters|tanning/i.test(homeText)) failures.push("home shows event or tanning content: " + homeText.slice(0, 240));
  if (!/see upcoming events/i.test(homeText)) failures.push("home missing events link");
  const fb = await home.$("a[href*='facebook.com/2285544568377696']");
  const ig = await home.$("a[href*='instagram.com']");
  if (!fb) failures.push("facebook link missing");
  if (ig) failures.push("empty instagram link is visible");
  const account = await open("/account.html", 390);
  const accountText = (await account.$eval("#main", (node) => node.textContent)).toLowerCase();
  if (!accountText.includes("sign in with google") || !accountText.includes("sign in with facebook")) {
    failures.push("sign-in buttons missing");
  }
  await account.$eval("#tdee-form", (form) => form.requestSubmit());
  const fuel = (await account.$eval("#tdee-out", (node) => node.textContent)).toLowerCase();
  if (!fuel.includes("training day") || !fuel.includes("rest day") || !fuel.includes("lean bulk")) {
    failures.push("calculator did not run: " + fuel);
  }
  if (!(await account.$("#timer-start"))) failures.push("round timer missing");
  const amenities = await open("/amenities.html", 390);
  const amenityText = await amenities.$eval("#main", (node) => node.innerText);
  if (/tanning/i.test(amenityText)) failures.push("tanning still on amenities");
  if (!/coming soon/i.test(amenityText)) failures.push("juice bar coming soon missing");
  const contact = await open("/contact.html", 390);
  await contact.waitForFunction(() => {
    const node = document.querySelector("[data-hours]");
    return node && /5:00/.test(node.textContent) && /Saturday/i.test(node.textContent);
  });
} finally {
  await browser.close();
}

if (failures.length) {
  console.error(failures.join("\n\n"));
  process.exit(1);
}
console.log("browser checks ok");
