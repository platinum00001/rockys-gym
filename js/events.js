/* Public events. Supabase is the live list. data/events.json is the backup. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.RockysEvents = api;
  root.RockysEvents = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  var COLUMNS = "id,title,starts_at,ends_at,all_day,schedule_note,location,description,price_note,image_url,rsvp_url,recap,recap_image_url,published";

  function endStamp(event) {
    return event.ends_at || event.starts_at || null;
  }

  function isPast(event, now) {
    var end = endStamp(event);
    if (!end) return false;
    return new Date(end).getTime() < now.getTime();
  }

  function classify(events, now, options) {
    var clock = now || new Date();
    var keepHidden = options && options.keepHidden;
    var upcoming = [];
    var past = [];
    (events || []).forEach(function (event) {
      if (!keepHidden && event.published === false) return;
      if (isPast(event, clock)) past.push(event);
      else upcoming.push(event);
    });
    upcoming.sort(function (a, b) {
      if (!a.starts_at && !b.starts_at) return a.title.localeCompare(b.title);
      if (!a.starts_at) return 1;
      if (!b.starts_at) return -1;
      return new Date(a.starts_at) - new Date(b.starts_at);
    });
    past.sort(function (a, b) {
      return new Date(endStamp(b) || 0) - new Date(endStamp(a) || 0);
    });
    return { upcoming: upcoming, past: past };
  }

  function formatWhen(event, timeZone) {
    var zone = timeZone || "America/New_York";
    if (!event.starts_at) return event.schedule_note || "See the desk for the date.";
    var start = new Date(event.starts_at);
    var dateFmt = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      weekday: "short",
      month: "long",
      day: "numeric",
      year: "numeric"
    });
    var timeFmt = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      hour: "numeric",
      minute: "2-digit"
    });
    var text = dateFmt.format(start);
    if (event.ends_at) {
      var end = new Date(event.ends_at);
      var sameDay = dateFmt.format(start) === dateFmt.format(end);
      if (event.all_day) {
        text = sameDay ? text : text + " – " + dateFmt.format(end);
      } else if (sameDay) {
        text += ", " + timeFmt.format(start) + " – " + timeFmt.format(end);
      } else {
        text += ", " + timeFmt.format(start) + " – " + dateFmt.format(end) + ", " + timeFmt.format(end);
      }
    } else if (!event.all_day) {
      text += ", " + timeFmt.format(start);
    }
    if (event.schedule_note) text += " · " + event.schedule_note;
    return text;
  }

  async function loadFromSupabase() {
    var site = window.RockysSite;
    if (!site || !site.supabaseReady()) return null;
    var url = site.supabaseBase() + "/rest/v1/rockys_events?select=" + COLUMNS +
      "&published=eq.true&order=starts_at.asc.nullslast";
    var res = await fetch(url, {
      headers: {
        apikey: site.config().supabaseAnonKey,
        Authorization: "Bearer " + site.config().supabaseAnonKey
      }
    });
    if (!res.ok) throw new Error("events");
    var rows = await res.json();
    if (!Array.isArray(rows)) throw new Error("events");
    return rows;
  }

  async function loadFallback() {
    var prefix = window.RockysSite ? window.RockysSite.rootPath() : "";
    var res = await fetch(prefix + "data/events.json");
    if (!res.ok) throw new Error("fallback");
    return res.json();
  }

  async function load() {
    var source = "fallback";
    var reason = window.RockysSite && window.RockysSite.supabaseReady() ? "error" : "unconfigured";
    var events = null;
    if (reason === "error") {
      try {
        events = await loadFromSupabase();
        source = "supabase";
        reason = "";
      } catch (e) {
        events = null;
      }
    }
    if (!events) {
      events = await loadFallback();
      source = "fallback";
    }
    return { events: events, source: source, reason: reason };
  }

  return {
    classify: classify,
    isPast: isPast,
    formatWhen: formatWhen,
    load: load
  };
});
