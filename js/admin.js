/* Staff events admin. The password is sent once to the Edge Function and is not stored. */
(function () {
  var SESSION = "rockys_staff_session";
  var zone = "America/New_York";

  function site() { return window.RockysSite; }
  function esc(value) { return site().escapeHtml(value); }

  function session() {
    return sessionStorage.getItem(SESSION) || "";
  }

  function setSession(token) {
    if (token) sessionStorage.setItem(SESSION, token);
    else sessionStorage.removeItem(SESSION);
  }

  async function call(body, sessionToken) {
    var headers = {
      "Content-Type": "application/json",
      apikey: site().config().supabaseAnonKey,
      Authorization: "Bearer " + site().config().supabaseAnonKey
    };
    if (sessionToken) headers["x-staff-session"] = sessionToken;
    var res = await fetch(site().supabaseBase() + "/functions/v1/rockys-admin-events", {
      method: "POST",
      headers: headers,
      body: JSON.stringify(body)
    });
    var data = {};
    try { data = await res.json(); } catch (e) { data = {}; }
    if (res.status === 401) {
      setSession("");
      showLogin(data.error || "Log in again.");
      throw new Error("auth");
    }
    if (!res.ok) throw new Error(data.error || "Request failed");
    return data;
  }

  function showLogin(message) {
    document.getElementById("login-panel").hidden = false;
    document.getElementById("admin-app").hidden = true;
    var node = document.getElementById("login-error");
    if (message) node.textContent = message;
  }

  function showApp() {
    document.getElementById("login-panel").hidden = true;
    document.getElementById("admin-app").hidden = false;
  }

  function fileToBase64(file) {
    return new Promise(function (resolve, reject) {
      if (!file) return resolve("");
      if (file.size > 4 * 1024 * 1024) {
        reject(new Error("Photos need to be under 4 MB."));
        return;
      }
      var reader = new FileReader();
      reader.onload = function () { resolve(String(reader.result || "")); };
      reader.onerror = function () { reject(new Error("Could not read that photo.")); };
      reader.readAsDataURL(file);
    });
  }

  function formEls() {
    return document.getElementById("event-form");
  }

  function input(form, name) {
    return form.querySelector('[name="' + name + '"]');
  }

  function readSchedule(form) {
    var mode = form.querySelector('input[name="when_mode"]:checked');
    var kind = mode ? mode.value : "timed";
    var exp = window.RockysExpiry;
    if (kind === "tba") {
      return { starts_at: null, ends_at: null, all_day: false, schedule_note: "Date not announced" };
    }
    if (kind === "all_day") {
      var startDate = input(form, "starts_date").value;
      var endDate = input(form, "ends_date").value || startDate;
      if (!startDate) return { error: "Add a start date." };
      var sBits = startDate.split("-").map(Number);
      var eBits = endDate.split("-").map(Number);
      var starts = exp.zonedDateTimeToUtc(sBits[0], sBits[1], sBits[2], 0, 0, 0, zone);
      var ends = exp.zonedDateTimeToUtc(eBits[0], eBits[1], eBits[2], 23, 59, 59, zone);
      return {
        starts_at: starts.toISOString(),
        ends_at: ends.toISOString(),
        all_day: true,
        schedule_note: input(form, "schedule_note").value.trim()
      };
    }
    if (!input(form, "starts_at").value) return { error: "Add a start date and time." };
    var startParts = input(form, "starts_at").value.split("T");
    var sDay = startParts[0].split("-").map(Number);
    var sTime = startParts[1].split(":").map(Number);
    var startsAt = exp.zonedDateTimeToUtc(sDay[0], sDay[1], sDay[2], sTime[0], sTime[1], 0, zone);
    var endsAt = null;
    if (input(form, "ends_at").value) {
      var endParts = input(form, "ends_at").value.split("T");
      var eDay = endParts[0].split("-").map(Number);
      var eTime = endParts[1].split(":").map(Number);
      endsAt = exp.zonedDateTimeToUtc(eDay[0], eDay[1], eDay[2], eTime[0], eTime[1], 0, zone).toISOString();
    }
    return {
      starts_at: startsAt.toISOString(),
      ends_at: endsAt,
      all_day: false,
      schedule_note: input(form, "schedule_note").value.trim()
    };
  }

  async function payloadFromForm() {
    var form = formEls();
    var schedule = readSchedule(form);
    if (schedule.error) throw new Error(schedule.error);
    var cover = input(form, "cover").files[0];
    var recap = input(form, "recap_photo").files[0];
    return {
      id: input(form, "event_id").value || undefined,
      title: input(form, "title").value.trim(),
      starts_at: schedule.starts_at,
      ends_at: schedule.ends_at,
      all_day: schedule.all_day,
      schedule_note: schedule.schedule_note,
      location: input(form, "location").value.trim(),
      description: input(form, "description").value.trim(),
      price_note: input(form, "price_note").value.trim(),
      rsvp_url: input(form, "rsvp_url").value.trim(),
      published: input(form, "published").checked,
      recap: input(form, "recap").value.trim(),
      clear_image: input(form, "clear_image").checked,
      clear_recap_image: input(form, "clear_recap").checked,
      image_base64: await fileToBase64(cover),
      image_content_type: cover ? cover.type : "",
      recap_image_base64: await fileToBase64(recap),
      recap_image_content_type: recap ? recap.type : ""
    };
  }

  function setMode(kind) {
    var form = formEls();
    form.querySelectorAll("[data-when]").forEach(function (node) {
      node.hidden = node.dataset.when !== kind;
    });
  }

  function fillForm(event) {
    var form = formEls();
    input(form, "event_id").value = event.id;
    input(form, "title").value = event.title || "";
    input(form, "location").value = event.location || "";
    input(form, "description").value = event.description || "";
    input(form, "price_note").value = event.price_note || "";
    input(form, "rsvp_url").value = event.rsvp_url || "";
    input(form, "published").checked = event.published !== false;
    input(form, "recap").value = event.recap || "";
    input(form, "schedule_note").value = event.schedule_note || "";
    input(form, "clear_image").checked = false;
    input(form, "clear_recap").checked = false;
    input(form, "cover").value = "";
    input(form, "recap_photo").value = "";
    var exp = window.RockysExpiry;
    if (!event.starts_at) {
      form.querySelector('input[value="tba"]').checked = true;
      setMode("tba");
    } else if (event.all_day) {
      form.querySelector('input[value="all_day"]').checked = true;
      input(form, "starts_date").value = exp.toDateInputValue(event.starts_at, zone);
      input(form, "ends_date").value = event.ends_at ? exp.toDateInputValue(event.ends_at, zone) : "";
      setMode("all_day");
    } else {
      form.querySelector('input[value="timed"]').checked = true;
      input(form, "starts_at").value = exp.toDatetimeLocalValue(event.starts_at, zone);
      input(form, "ends_at").value = event.ends_at ? exp.toDatetimeLocalValue(event.ends_at, zone) : "";
      setMode("timed");
    }
    document.getElementById("form-heading").textContent = "Edit event";
    document.getElementById("save-event").textContent = "Update event";
    document.getElementById("cancel-edit").hidden = false;
    form.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function resetForm() {
    var form = formEls();
    form.reset();
    input(form, "event_id").value = "";
    input(form, "published").checked = true;
    form.querySelector('input[value="timed"]').checked = true;
    setMode("timed");
    document.getElementById("form-heading").textContent = "Add an event";
    document.getElementById("save-event").textContent = "Add event";
    document.getElementById("cancel-edit").hidden = true;
  }

  function renderList(events) {
    var root = document.getElementById("admin-event-list");
    var groups = window.RockysEvents.classify(events, new Date(), { keepHidden: true });
    var pastIds = {};
    groups.past.forEach(function (event) { pastIds[event.id] = true; });
    if (!events.length) {
      root.innerHTML = "<p>No events yet.</p>";
      return;
    }
    root.innerHTML = events.map(function (event) {
      var label = pastIds[event.id] ? "Past" : "Upcoming";
      if (!event.published) label = "Unpublished · " + label;
      var when = window.RockysEvents.formatWhen(event, zone);
      return '<li class="card admin-row">' +
        "<div><p class=\"eyebrow\">" + esc(label) + "</p><h3>" + esc(event.title) + "</h3><p>" + esc(when) + "</p></div>" +
        '<div class="row-actions">' +
          '<button type="button" data-edit="' + esc(event.id) + '">Edit</button>' +
          '<button type="button" data-delete="' + esc(event.id) + '" class="danger">Delete</button>' +
        "</div></li>";
    }).join("");
    root.querySelectorAll("[data-edit]").forEach(function (button) {
      button.addEventListener("click", function () {
        var event = events.filter(function (row) { return row.id === button.dataset.edit; })[0];
        if (event) fillForm(event);
      });
    });
    root.querySelectorAll("[data-delete]").forEach(function (button) {
      button.addEventListener("click", async function () {
        var event = events.filter(function (row) { return row.id === button.dataset.delete; })[0];
        if (!event) return;
        if (!window.confirm("Delete “" + event.title + "”? This cannot be undone.")) return;
        await call({ action: "delete", id: event.id }, session());
        if (input(formEls(), "event_id").value === event.id) resetForm();
        await refresh();
      });
    });
  }

  async function refresh() {
    var data = await call({ action: "list" }, session());
    renderList(data.events || []);
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (document.body.dataset.page !== "admin") return;
    var loginForm = document.getElementById("staff-login");
    var status = document.getElementById("admin-status");
    zone = (site().content().hours || {}).timezone || zone;

    loginForm.addEventListener("submit", async function (event) {
      event.preventDefault();
      var error = document.getElementById("login-error");
      error.textContent = "";
      if (!site().supabaseReady()) {
        error.textContent = "Supabase is not connected. Add the project URL and anon key in config.js, deploy the admin function, and set the staff password secret from SETUP.md.";
        return;
      }
      var password = document.getElementById("staff-password").value;
      document.getElementById("staff-password").value = "";
      try {
        var data = await call({ action: "login", password: password }, "");
        setSession(data.token);
        showApp();
        await refresh();
      } catch (err) {
        if (err.message !== "auth") error.textContent = err.message;
      }
    });

    document.getElementById("logout").addEventListener("click", function () {
      setSession("");
      showLogin("");
    });

    formEls().querySelectorAll('input[name="when_mode"]').forEach(function (input) {
      input.addEventListener("change", function () { setMode(input.value); });
    });
    setMode("timed");

    document.getElementById("cancel-edit").addEventListener("click", function () {
      resetForm();
    });

    formEls().addEventListener("submit", async function (event) {
      event.preventDefault();
      status.textContent = "Saving…";
      status.className = "form-status";
      try {
        var eventRow = await payloadFromForm();
        await call({ action: "save", event: eventRow }, session());
        status.textContent = "Saved.";
        status.className = "form-status is-ok";
        resetForm();
        await refresh();
      } catch (err) {
        if (err.message === "auth") return;
        status.textContent = err.message;
        status.className = "form-status is-error";
      }
    });

    if (!site().supabaseReady()) {
      showLogin("Supabase is not connected yet. The public events page is using the backup list.");
      return;
    }
    if (!session()) {
      showLogin("");
      return;
    }
    showApp();
    refresh().catch(function (err) {
      if (err.message !== "auth") showLogin(err.message);
    });
  });
})();
