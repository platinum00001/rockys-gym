(function () {
  function site() { return window.RockysSite; }
  function esc(value) { return site().escapeHtml(value); }

  function card(event, past) {
    var zone = (site().content().hours || {}).timezone;
    var when = window.RockysEvents.formatWhen(event, zone);
    var href = site().pageUrl("event.html") + "?id=" + encodeURIComponent(event.id);
    var cover = past && event.recap_image_url ? event.recap_image_url : event.image_url;
    var img = cover ? '<img src="' + esc(cover) + '" alt="" loading="lazy">' : "";
    var price = event.price_note ? "<p class=\"price-note\">" + esc(event.price_note) + "</p>" : "";
    var recap = past && event.recap ? '<p class="recap-tease">' + esc(event.recap) + "</p>" : "";
    return '<article class="card event-card">' + img +
      "<h2><a href=\"" + href + "\">" + esc(event.title) + "</a></h2>" +
      "<p class=\"when\">" + esc(when) + "</p>" +
      (event.location ? "<p>" + esc(event.location) + "</p>" : "") +
      price + recap +
      '<p><a class="text-link" href="' + href + '">' + (past ? "Photo recap and details" : "Details and RSVP") + "</a></p>" +
      "</article>";
  }

  function calendarButtons(event) {
    if (!event.starts_at) return "";
    var start = new Date(event.starts_at).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
    var endDate = event.ends_at ? new Date(event.ends_at) : new Date(new Date(event.starts_at).getTime() + 3600000);
    var end = endDate.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
    var google = "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" +
      encodeURIComponent(event.title) + "&dates=" + start + "/" + end +
      "&location=" + encodeURIComponent(event.location || "610 East Falmouth Highway, East Falmouth, MA");
    return '<a class="btn btn-outline ink" href="' + google + '" target="_blank" rel="noopener noreferrer">Google Calendar</a>';
  }

  function sourceNote(loaded) {
    if (loaded.source === "fallback" && loaded.reason === "error") {
      return "Showing the saved event list while the live calendar reconnects.";
    }
    return "";
  }

  async function renderList() {
    var root = document.getElementById("event-lists");
    if (!root) return;
    var note = document.getElementById("event-source");
    try {
      var loaded = await window.RockysEvents.load();
      var groups = window.RockysEvents.classify(loaded.events, new Date());
      if (note) note.textContent = sourceNote(loaded);
      var upcoming = groups.upcoming.length
        ? groups.upcoming.map(function (event) { return card(event, false); }).join("")
        : "<p>No upcoming events posted yet.</p>";
      var past = groups.past.length
        ? groups.past.map(function (event) { return card(event, true); }).join("")
        : "<p>No past events posted yet.</p>";
      root.innerHTML =
        '<div class="tab-panel" id="panel-upcoming" role="tabpanel">' + upcoming + "</div>" +
        '<div class="tab-panel" id="panel-past" role="tabpanel" hidden>' + past + "</div>";
      wireTabs();
    } catch (e) {
      root.innerHTML = "<p>Events could not be loaded. Call (508) 444-6421.</p>";
    }
  }

  function wireTabs() {
    var tabs = document.querySelectorAll('[role="tab"]');
    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () { select(tab.dataset.tab); });
    });
    function select(name) {
      tabs.forEach(function (tab) {
        var on = tab.dataset.tab === name;
        tab.setAttribute("aria-selected", on ? "true" : "false");
        tab.tabIndex = on ? 0 : -1;
      });
      var upcoming = document.getElementById("panel-upcoming");
      var past = document.getElementById("panel-past");
      if (upcoming) upcoming.hidden = name !== "upcoming";
      if (past) past.hidden = name !== "past";
    }
  }

  async function renderDetail() {
    var root = document.getElementById("event-detail");
    if (!root) return;
    var params = new URLSearchParams(location.search);
    var id = params.get("id");
    try {
      var loaded = await window.RockysEvents.load();
      var event = (loaded.events || []).filter(function (row) { return row.id === id; })[0];
      if (!event) {
        root.innerHTML = "<p>That event is not on the list. <a href=\"" + site().pageUrl("events.html") + "\">Back to events</a>.</p>";
        return;
      }
      var past = window.RockysEvents.isPast(event, new Date());
      var zone = (site().content().hours || {}).timezone;
      document.title = event.title + " · Rocky's Gym & Fitness";
      var cover = event.image_url
        ? '<img class="event-hero" src="' + esc(event.image_url) + '" alt="">'
        : "";
      var recapImg = event.recap_image_url
        ? '<img src="' + esc(event.recap_image_url) + '" alt="Recap photo from ' + esc(event.title) + '">'
        : "";
      var recap = past && (event.recap || event.recap_image_url)
        ? '<section class="card recap"><h2>Photo recap</h2>' +
          (event.recap ? "<p>" + esc(event.recap) + "</p>" : "") +
          recapImg + "</section>"
        : "";
      var ticket = event.rsvp_url
        ? '<p><a class="btn btn-navy" href="' + esc(event.rsvp_url) + '" target="_blank" rel="noopener noreferrer">Tickets or RSVP link</a></p>'
        : "";
      root.innerHTML = cover +
        '<p class="eyebrow">' + (past ? "Past event" : "Upcoming") + "</p>" +
        "<h1>" + esc(event.title) + "</h1>" +
        "<p class=\"lede\">" + esc(window.RockysEvents.formatWhen(event, zone)) + "</p>" +
        (event.location ? "<p>" + esc(event.location) + "</p>" : "") +
        (event.price_note ? "<p class=\"price-note\">" + esc(event.price_note) + "</p>" : "") +
        "<p>" + esc(event.description || "") + "</p>" +
        ticket +
        '<div class="hero-actions" id="event-actions"></div>' +
        recap;
      var actions = document.getElementById("event-actions");
      if (actions && !past) {
        actions.innerHTML =
          '<button type="button" class="btn btn-navy" id="save-event">Save event</button>' +
          calendarButtons(event);
        var save = document.getElementById("save-event");
        save.addEventListener("click", async function () {
          if (!window.RockysAuth || !window.RockysAuth.user()) {
            location.href = site().pageUrl("account.html");
            return;
          }
          var result = await window.RockysAuth.rest("rockys_saved_items?on_conflict=user_id,kind,item_key", {
            method: "POST",
            prefer: "resolution=merge-duplicates,return=minimal",
            body: {
              user_id: window.RockysAuth.user().id,
              kind: "event",
              item_key: event.id,
              title: event.title,
              starts_at: event.starts_at,
              ends_at: event.ends_at,
              location: event.location || ""
            }
          });
          save.textContent = result.ok ? "Saved" : "Could not save";
        });
      }
      var form = document.getElementById("rsvp-form");
      if (form) {
        form.hidden = false;
        var idInput = form.querySelector('input[name="event_id"]');
        var titleInput = form.querySelector('input[name="event_title"]');
        if (idInput) idInput.value = event.id;
        if (titleInput) titleInput.value = event.title;
      }
    } catch (e) {
      root.innerHTML = "<p>That event could not be loaded.</p>";
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (document.body.dataset.page === "events") renderList();
    if (document.body.dataset.page === "event") renderDetail();
  });
})();
