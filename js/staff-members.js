(function () {
  var SESSION = "rockys_staff_session";
  var rows = [];

  function site() { return window.RockysSite; }

  function session() { return sessionStorage.getItem(SESSION) || ""; }

  async function call(url, body, token) {
    var headers = {
      "Content-Type": "application/json",
      apikey: site().config().supabaseAnonKey,
      Authorization: "Bearer " + site().config().supabaseAnonKey
    };
    if (token) headers["x-staff-session"] = token;
    var res = await fetch(site().supabaseBase() + url, {
      method: "POST",
      headers: headers,
      body: JSON.stringify(body)
    });
    var data = {};
    try { data = await res.json(); } catch (e) { data = {}; }
    if (!res.ok) throw new Error(data.error || "Request failed");
    return data;
  }

  function paint() {
    var body = document.querySelector("#member-table tbody");
    document.getElementById("member-count").textContent = rows.length + (rows.length === 1 ? " member" : " members");
    body.innerHTML = rows.map(function (row) {
      var cells = [
        row.name, row.email, row.phone || "", row.goals || "", row.heard_about || "",
        row.marketing_opt_in ? "Yes" : "No",
        row.created_at ? new Date(row.created_at).toLocaleDateString() : "",
        row.last_login ? new Date(row.last_login).toLocaleString() : ""
      ];
      return "<tr>" + cells.map(function (cell) {
        return "<td>" + site().escapeHtml(cell) + "</td>";
      }).join("") + "</tr>";
    }).join("");
  }

  function csvCell(value) {
    var text = String(value == null ? "" : value).replace(/"/g, '""');
    return '"' + text + '"';
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (document.body.dataset.page !== "members") return;
    var login = document.getElementById("member-login");
    var app = document.getElementById("member-app");

    async function load() {
      var data = await call("/functions/v1/rockys-admin-members", { action: "list" }, session());
      rows = data.members || [];
      login.hidden = true;
      app.hidden = false;
      paint();
    }

    document.getElementById("member-login-form").addEventListener("submit", async function (event) {
      event.preventDefault();
      var error = document.getElementById("member-login-error");
      error.textContent = "";
      if (!site().supabaseReady()) {
        error.textContent = "Supabase is not connected.";
        return;
      }
      var password = document.getElementById("member-password").value;
      document.getElementById("member-password").value = "";
      try {
        var data = await call("/functions/v1/rockys-admin-events", { action: "login", password: password }, "");
        sessionStorage.setItem(SESSION, data.token);
        await load();
      } catch (err) {
        error.textContent = err.message;
      }
    });

    document.getElementById("member-logout").addEventListener("click", function () {
      sessionStorage.removeItem(SESSION);
      app.hidden = true;
      login.hidden = false;
    });

    document.getElementById("export-csv").addEventListener("click", function () {
      var header = ["name", "email", "phone", "goals", "heard_about", "marketing_opt_in", "created_at", "last_login"];
      var lines = [header.join(",")].concat(rows.map(function (row) {
        return header.map(function (key) { return csvCell(row[key]); }).join(",");
      }));
      var blob = new Blob([lines.join("\n")], { type: "text/csv" });
      var url = URL.createObjectURL(blob);
      var link = document.createElement("a");
      link.href = url;
      link.download = "rockys-members.csv";
      link.click();
      URL.revokeObjectURL(url);
    });

    if (session() && site().supabaseReady()) {
      load().catch(function () {
        sessionStorage.removeItem(SESSION);
      });
    }
  });
})();
