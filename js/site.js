/* Small helpers shared by every page. */
(function () {
  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function rootPath() {
    var root = document.body && document.body.dataset.root;
    if (!root || root === ".") return "";
    return root.endsWith("/") ? root : root + "/";
  }

  function pageUrl(file) {
    if (!file || file === "index.html") return rootPath() || "./";
    return rootPath() + file;
  }

  function config() {
    return window.ROCKYS_CONFIG || {};
  }

  function content() {
    return window.ROCKYS_CONTENT || {};
  }

  function supabaseReady() {
    var cfg = config();
    var url = cfg.supabaseUrl || "";
    var key = cfg.supabaseAnonKey || "";
    if (!/^https:\/\/.+\.supabase\.co\/?$/.test(url)) return false;
    if (!key || key.indexOf("YOUR_SUPABASE") !== -1 || key.indexOf("YOUR_PROJECT") !== -1) return false;
    return true;
  }

  function supabaseBase() {
    return String(config().supabaseUrl || "").replace(/\/$/, "");
  }

  function siteOrigin() {
    var host = location.hostname;
    if (host === "localhost" || host === "127.0.0.1") {
      return new URL(rootPath() || "./", location.href).href.replace(/\/$/, "");
    }
    return String(config().siteUrl || "").replace(/\/$/, "");
  }

  function money(cents) {
    if (typeof cents !== "number") return "";
    return "$" + (cents / 100).toFixed(cents % 100 === 0 ? 0 : 2);
  }

  function formatClock(hhmm) {
    if (!hhmm) return "";
    var bits = hhmm.split(":");
    var hour = Number(bits[0]);
    var minute = bits[1] || "00";
    var suffix = hour >= 12 ? "PM" : "AM";
    var h12 = hour % 12;
    if (h12 === 0) h12 = 12;
    return h12 + ":" + minute + " " + suffix;
  }

  function hoursRows() {
    var hours = content().hours;
    if (!hours) return [];
    return hours.days || [];
  }

  function hoursTableHtml() {
    var hours = content().hours || {};
    var rows = (hours.days || []).map(function (day) {
      var note = day.conflict
        ? '<p class="needs-detail">' + escapeHtml(day.conflict) + "</p>"
        : "";
      return "<tr><th scope=\"row\">" + escapeHtml(day.label) + "</th><td>" +
        escapeHtml(formatClock(day.open) + " – " + formatClock(day.close)) + note + "</td></tr>";
    }).join("");
    return '<table class="hours"><caption class="visually-hidden">Weekly hours</caption><tbody>' +
      rows + "</tbody></table>" +
      (hours.holidayNote ? '<p class="fine">' + escapeHtml(hours.holidayNote) + "</p>" : "") +
      (hours.weekendNote ? '<p class="needs-detail">' + escapeHtml(hours.weekendNote) + "</p>" : "");
  }

  function business() {
    return content().business || {};
  }

  function telHref() {
    return "tel:" + (business().phoneTel || "+15084446421");
  }

  window.RockysSite = {
    escapeHtml: escapeHtml,
    rootPath: rootPath,
    pageUrl: pageUrl,
    config: config,
    content: content,
    supabaseReady: supabaseReady,
    supabaseBase: supabaseBase,
    siteOrigin: siteOrigin,
    money: money,
    formatClock: formatClock,
    hoursRows: hoursRows,
    hoursTableHtml: hoursTableHtml,
    business: business,
    telHref: telHref
  };
})();
