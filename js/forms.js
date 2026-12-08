/* Insert-only forms. With Supabase connected, rows go in through the anon key.
   Without it, the browser keeps a local copy and tells the person to call the gym.
   The staff password is never involved here. */
(function () {
  var site = function () { return window.RockysSite; };

  function statusNode(form) {
    var node = form.querySelector(".form-status");
    if (!node) {
      node = document.createElement("p");
      node.className = "form-status";
      node.setAttribute("role", "status");
      form.appendChild(node);
    }
    return node;
  }

  function setStatus(form, message, kind) {
    var node = statusNode(form);
    node.textContent = message;
    node.classList.toggle("is-error", kind === "error");
    node.classList.toggle("is-ok", kind === "ok");
  }

  function collect(form) {
    var row = {};
    var data = new FormData(form);
    data.forEach(function (value, key) {
      if (key === "company" || key === "agreed") return;
      var text = String(value).trim();
      if (key === "guests") {
        row.guests = Number(text || "1");
        return;
      }
      row[key] = text === "" ? null : text;
    });
    if (form.dataset.extra === "waiver") {
      row.agreed = true;
      row.waiver_version = (site().content().waiver || {}).version || "placeholder";
    }
    if (form.dataset.table === "rockys_newsletter_signups" && !row.source) {
      row.source = document.body.dataset.page || "site";
    }
    return row;
  }

  function honeypotTripped(form) {
    var trap = form.querySelector('input[name="company"]');
    return !!(trap && trap.value);
  }

  function saveLocal(table, row) {
    var key = "rockys_outbox";
    var all = [];
    try { all = JSON.parse(localStorage.getItem(key) || "[]"); } catch (e) { all = []; }
    all.push({ table: table, row: row, saved_at: new Date().toISOString() });
    localStorage.setItem(key, JSON.stringify(all));
  }

  async function postRow(table, row) {
    var res = await fetch(site().supabaseBase() + "/rest/v1/" + table, {
      method: "POST",
      headers: {
        apikey: site().config().supabaseAnonKey,
        Authorization: "Bearer " + site().config().supabaseAnonKey,
        "Content-Type": "application/json",
        Prefer: "return=minimal"
      },
      body: JSON.stringify(row)
    });
    if (res.status === 409) return { ok: true, duplicate: true };
    if (!res.ok) return { ok: false, status: res.status };
    return { ok: true };
  }

  function bind(form) {
    if (!form || form.dataset.bound === "1") return;
    form.dataset.bound = "1";
    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      var table = form.dataset.table;
      if (!table) return;
      if (honeypotTripped(form)) {
        setStatus(form, "Thanks.", "ok");
        form.reset();
        return;
      }
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      var row = collect(form);
      var button = form.querySelector('button[type="submit"]');
      if (button) button.disabled = true;
      setStatus(form, "Sending…", "ok");
      try {
        if (!site().supabaseReady()) {
          saveLocal(table, row);
          setStatus(form, "Saved on this phone or computer only. The gym database is not connected yet, so please call (508) 444-6421 and the desk will take it from there.", "ok");
          form.reset();
          return;
        }
        var result = await postRow(table, row);
        if (result.duplicate) {
          setStatus(form, form.dataset.duplicate || "We already have that one.", "ok");
          return;
        }
        if (!result.ok) {
          setStatus(form, "That did not go through. Call (508) 444-6421 and the desk can take it.", "error");
          return;
        }
        setStatus(form, form.dataset.success || "Sent. Thank you.", "ok");
        form.reset();
      } catch (err) {
        saveLocal(table, row);
        setStatus(form, "The database did not answer. Your note is saved on this device. Please call (508) 444-6421 so the gym actually gets it.", "error");
      } finally {
        if (button) button.disabled = false;
      }
    });
  }

  function bindAll(scope) {
    (scope || document).querySelectorAll("form[data-table]").forEach(bind);
  }

  document.addEventListener("DOMContentLoaded", function () { bindAll(document); });

  window.RockysForms = { bind: bind, bindAll: bindAll };
})();
