/* Expiry and Eastern Time helpers.
   Week passes last 7 days. Day passes expire at 11:59:59 PM Eastern on the calendar day of purchase.
   The Edge Function copy is supabase/functions/_shared/expiry.ts — keep in sync. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.RockysExpiry = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  var WEEKDAY_FROM_ID = {
    mon: "Mon",
    tue: "Tue",
    wed: "Wed",
    thu: "Thu",
    fri: "Fri",
    sat: "Sat",
    sun: "Sun"
  };

  function zonedParts(date, timeZone) {
    var dtf = new Intl.DateTimeFormat("en-US", {
      timeZone: timeZone,
      hourCycle: "h23",
      weekday: "short",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
    var parts = {};
    dtf.formatToParts(date).forEach(function (part) {
      parts[part.type] = part.value;
    });
    var hour = Number(parts.hour);
    if (hour === 24) hour = 0;
    return {
      year: Number(parts.year),
      month: Number(parts.month),
      day: Number(parts.day),
      hour: hour,
      minute: Number(parts.minute),
      second: Number(parts.second),
      weekday: parts.weekday
    };
  }

  function zonedDateTimeToUtc(year, month, day, hour, minute, second, timeZone) {
    var utc = new Date(Date.UTC(year, month - 1, day, hour, minute, second || 0));
    for (var i = 0; i < 3; i += 1) {
      var got = zonedParts(utc, timeZone);
      var gotAsUtc = Date.UTC(got.year, got.month - 1, got.day, got.hour, got.minute, got.second);
      var desiredAsUtc = Date.UTC(year, month - 1, day, hour, minute, second || 0);
      var diff = gotAsUtc - desiredAsUtc;
      if (diff === 0) break;
      utc = new Date(utc.getTime() - diff);
    }
    return utc;
  }

  function addCalendarDays(year, month, day, days) {
    var dt = new Date(Date.UTC(year, month - 1, day + days));
    return {
      year: dt.getUTCFullYear(),
      month: dt.getUTCMonth() + 1,
      day: dt.getUTCDate()
    };
  }

  function closeMapFromHours(days) {
    var map = {};
    (days || []).forEach(function (day) {
      var key = WEEKDAY_FROM_ID[day.id];
      if (key && day.close) map[key] = day.close;
    });
    return map;
  }

  function endOfBusinessDay(purchased, timeZone, closeByWeekday) {
    var local = zonedParts(purchased, timeZone);
    var close = closeByWeekday[local.weekday] || "21:00";
    var bits = close.split(":");
    var closeUtc = zonedDateTimeToUtc(local.year, local.month, local.day, Number(bits[0]), Number(bits[1]), 0, timeZone);
    if (closeUtc.getTime() <= purchased.getTime()) {
      var next = addCalendarDays(local.year, local.month, local.day, 1);
      var noon = zonedDateTimeToUtc(next.year, next.month, next.day, 12, 0, 0, timeZone);
      var nextLocal = zonedParts(noon, timeZone);
      var nextClose = (closeByWeekday[nextLocal.weekday] || "21:00").split(":");
      closeUtc = zonedDateTimeToUtc(nextLocal.year, nextLocal.month, nextLocal.day, Number(nextClose[0]), Number(nextClose[1]), 0, timeZone);
    }
    return closeUtc;
  }

  function computeExpiry(purchased, passType, options) {
    var when = purchased instanceof Date ? purchased : new Date(purchased);
    var opts = options || {};
    if (passType === "week") {
      return new Date(when.getTime() + 7 * 24 * 60 * 60 * 1000);
    }
    /* Day passes expire at 11:59:59 PM Eastern on the calendar day of purchase. */
    var zone = opts.timeZone || "America/New_York";
    var local = zonedParts(when, zone);
    return zonedDateTimeToUtc(local.year, local.month, local.day, 23, 59, 59, zone);
  }

  function dayPassSentence(rule) {
    /* Copy only: a day pass is good for the calendar day of purchase, any number of visits. */
    return "A day pass is good for the calendar day you buy it, as many times as you want that day.";
  }

  function toDatetimeLocalValue(iso, timeZone) {
    if (!iso) return "";
    var parts = zonedParts(new Date(iso), timeZone);
    function pad(n) { return String(n).padStart(2, "0"); }
    return parts.year + "-" + pad(parts.month) + "-" + pad(parts.day) + "T" + pad(parts.hour) + ":" + pad(parts.minute);
  }

  function toDateInputValue(iso, timeZone) {
    if (!iso) return "";
    var parts = zonedParts(new Date(iso), timeZone);
    function pad(n) { return String(n).padStart(2, "0"); }
    return parts.year + "-" + pad(parts.month) + "-" + pad(parts.day);
  }

  return {
    zonedParts: zonedParts,
    zonedDateTimeToUtc: zonedDateTimeToUtc,
    addCalendarDays: addCalendarDays,
    closeMapFromHours: closeMapFromHours,
    computeExpiry: computeExpiry,
    dayPassSentence: dayPassSentence,
    toDatetimeLocalValue: toDatetimeLocalValue,
    toDateInputValue: toDateInputValue
  };
});
