/** Port of js/expiry.js. Keep the two copies in sync. */

export type CloseMap = Record<string, string>;

export function zonedParts(date: Date, timeZone: string) {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });
  const parts: Record<string, string> = {};
  dtf.formatToParts(date).forEach((part) => {
    parts[part.type] = part.value;
  });
  let hour = Number(parts.hour);
  if (hour === 24) hour = 0;
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour,
    minute: Number(parts.minute),
    second: Number(parts.second),
    weekday: parts.weekday
  };
}

export function zonedDateTimeToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  timeZone: string
): Date {
  let utc = new Date(Date.UTC(year, month - 1, day, hour, minute, second || 0));
  for (let i = 0; i < 3; i++) {
    const got = zonedParts(utc, timeZone);
    const gotAsUtc = Date.UTC(got.year, got.month - 1, got.day, got.hour, got.minute, got.second);
    const desiredAsUtc = Date.UTC(year, month - 1, day, hour, minute, second || 0);
    const diff = gotAsUtc - desiredAsUtc;
    if (diff === 0) break;
    utc = new Date(utc.getTime() - diff);
  }
  return utc;
}

function addCalendarDays(year: number, month: number, day: number, days: number) {
  const dt = new Date(Date.UTC(year, month - 1, day + days));
  return { year: dt.getUTCFullYear(), month: dt.getUTCMonth() + 1, day: dt.getUTCDate() };
}

function endOfBusinessDay(purchased: Date, timeZone: string, closeByWeekday: CloseMap): Date {
  const local = zonedParts(purchased, timeZone);
  const close = closeByWeekday[local.weekday] || "21:00";
  const bits = close.split(":");
  let closeUtc = zonedDateTimeToUtc(local.year, local.month, local.day, Number(bits[0]), Number(bits[1]), 0, timeZone);
  if (closeUtc.getTime() <= purchased.getTime()) {
    const next = addCalendarDays(local.year, local.month, local.day, 1);
    const noon = zonedDateTimeToUtc(next.year, next.month, next.day, 12, 0, 0, timeZone);
    const nextLocal = zonedParts(noon, timeZone);
    const nextClose = (closeByWeekday[nextLocal.weekday] || "21:00").split(":");
    closeUtc = zonedDateTimeToUtc(
      nextLocal.year,
      nextLocal.month,
      nextLocal.day,
      Number(nextClose[0]),
      Number(nextClose[1]),
      0,
      timeZone
    );
  }
  return closeUtc;
}

export function closeMapFromEnv(): CloseMap {
  const weekday = Deno.env.get("ROCKYS_CLOSE_MON_FRI") || "21:00";
  return {
    Mon: weekday,
    Tue: weekday,
    Wed: weekday,
    Thu: weekday,
    Fri: weekday,
    Sat: Deno.env.get("ROCKYS_CLOSE_SAT") || "19:00",
    Sun: Deno.env.get("ROCKYS_CLOSE_SUN") || "18:00"
  };
}

export function computeExpiry(purchased: Date, passType: string): Date {
  if (passType === "week") {
    return new Date(purchased.getTime() + 7 * 24 * 60 * 60 * 1000);
  }
  const rule = Deno.env.get("ROCKYS_PASS_EXPIRY_RULE") || "24h";
  if (rule === "end_of_business_day") {
    const zone = Deno.env.get("ROCKYS_BUSINESS_TIMEZONE") || "America/New_York";
    return endOfBusinessDay(purchased, zone, closeMapFromEnv());
  }
  return new Date(purchased.getTime() + 24 * 60 * 60 * 1000);
}
