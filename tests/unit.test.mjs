import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const expiry = require("../js/expiry.js");
const events = require("../js/events.js");

const zone = "America/New_York";
const close = {
  Mon: "21:00", Tue: "21:00", Wed: "21:00", Thu: "21:00", Fri: "21:00",
  Sat: "19:00", Sun: "18:00"
};

const tenAm = expiry.zonedDateTimeToUtc(2026, 7, 11, 10, 0, 0, zone);
assert.equal(tenAm.toISOString(), "2026-07-11T14:00:00.000Z");

const day = expiry.computeExpiry(tenAm, "day", { rule: "24h", timeZone: zone, closeByWeekday: close });
// Day passes expire at 11:59:59 PM Eastern on the calendar day of purchase.
assert.equal(day.toISOString(), "2026-07-12T03:59:59.000Z");

const week = expiry.computeExpiry(tenAm, "week", { rule: "24h", timeZone: zone, closeByWeekday: close });
assert.equal(week.toISOString(), "2026-07-18T14:00:00.000Z");

const mondayMorning = expiry.zonedDateTimeToUtc(2026, 12, 7, 6, 0, 0, zone);
const mondayClose = expiry.computeExpiry(mondayMorning, "day", {
  rule: "end_of_business_day",
  timeZone: zone,
  closeByWeekday: close
});
assert.equal(mondayClose.toISOString(), "2026-12-08T04:59:59.000Z");

const saturdayLate = expiry.zonedDateTimeToUtc(2026, 12, 12, 20, 0, 0, zone);
const nextClose = expiry.computeExpiry(saturdayLate, "day", {
  rule: "end_of_business_day",
  timeZone: zone,
  closeByWeekday: close
});
assert.equal(nextClose.toISOString(), "2026-12-13T04:59:59.000Z");

const list = [
  { id: "a", title: "Future", starts_at: "2026-12-20T15:00:00.000Z", ends_at: null, published: true },
  { id: "b", title: "Done", starts_at: "2026-07-11T14:00:00.000Z", ends_at: "2026-07-11T22:00:00.000Z", published: true },
  { id: "c", title: "Hidden", starts_at: "2026-12-20T15:00:00.000Z", published: false },
  { id: "d", title: "Undated", starts_at: null, published: true }
];
const grouped = events.classify(list, new Date("2026-12-08T18:00:00.000Z"));
assert.deepEqual(grouped.upcoming.map((row) => row.id), ["a", "d"]);
assert.deepEqual(grouped.past.map((row) => row.id), ["b"]);

const signature = crypto.createHmac("sha256", "asdf1234")
  .update("https://example.com/webhook" + "{\"hello\":\"world\"}")
  .digest("base64");
assert.equal(signature, "2kRE5qRU2tR+tBGlDwMEw2avJ7QM4ikPYD/PJ3bd9Og=");

const backup = JSON.parse(fs.readFileSync(new URL("../data/events.json", import.meta.url)));
const sql = fs.readFileSync(new URL("../supabase/migrations/20261208190000_init.sql", import.meta.url), "utf8");
for (const event of backup) {
  assert.ok(sql.includes(event.id), event.id);
  assert.ok(sql.includes(event.title), event.title);
}
assert.equal(backup.some((event) => /randy peters/i.test(event.title)), false);
assert.equal(sql.includes("Randy Peters"), false);
const cleanup = fs.readFileSync(new URL("../supabase/migrations/20261208203000_remove_powerlifting_event.sql", import.meta.url), "utf8");
assert.ok(cleanup.includes("66666666-6666-4666-8666-666666666666"));
const content = fs.readFileSync(new URL("../data/content.js", import.meta.url), "utf8");
assert.equal(/tanning/i.test(content), false);

const banned = [];
function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    const full = dir + "/" + name;
    if (name === "node_modules" || name === "vendor" || name === "tests") continue;
    const stat = fs.statSync(full);
    if (stat.isDirectory()) walk(full);
    else if (/\.(js|html|css|json)$/.test(name) && !full.includes("/supabase/")) {
      const text = fs.readFileSync(full, "utf8");
      if (text.includes("ROCKYS_STAFF_PASSWORD")) banned.push(full);
    }
  }
}
walk(new URL("..", import.meta.url).pathname);
assert.deepEqual(banned, []);

const tools = require("../js/tools.js");
const plan = tools.macroPlan({
  sex: "male", age: 40, weightLb: 180, heightIn: 70, activity: 1.55,
  goal: "lean-bulk", proteinPerLb: 1, carbPercent: 60, meals: 4, trainingDays: 4
});
assert.equal(plan.training.protein, 180);
assert.equal(plan.weeklyLb, 0.5);
assert.equal(plan.training.meals.length, 4);
assert.ok(plan.training.calories > plan.rest.calories);
assert.equal(plan.fatPercent, 40);
const shred = tools.macroPlan({
  sex: "male", age: 30, weightLb: 200, heightIn: 72, activity: 1.55,
  goal: "shred", proteinPerLb: 1.2, carbPercent: 40, meals: 5, trainingDays: 5
});
assert.equal(shred.weeklyLb, -1.5);
assert.equal(shred.training.meals.length, 5);
assert.equal(tools.bmi(180, 70) > 20, true);
const home = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
assert.equal(home.includes("home-events"), false);
assert.equal(home.includes("See upcoming events"), true);
assert.equal(/tanning/i.test(home), false);

console.log("unit tests ok");
