/* Day and week passes. Demo passes live in this browser when Supabase is off.
   Live passes are created by the Square webhook, not by this file. */
(function () {
  var STORAGE = "rockys_demo_passes";
  var CURRENT = "rockys_current_pass";

  function site() { return window.RockysSite; }

  function readAll() {
    try { return JSON.parse(localStorage.getItem(STORAGE) || "[]"); }
    catch (e) { return []; }
  }

  function writeAll(rows) {
    localStorage.setItem(STORAGE, JSON.stringify(rows));
  }

  function randomToken() {
    var bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    return Array.prototype.map.call(bytes, function (b) {
      return b.toString(16).padStart(2, "0");
    }).join("");
  }

  function expiryOptions() {
    var content = site().content();
    var hours = content.hours || {};
    return {
      rule: site().config().passExpiryRule,
      timeZone: hours.timezone || "America/New_York",
      closeByWeekday: window.RockysExpiry.closeMapFromHours(hours.days || [])
    };
  }

  function buildLocalPass(input) {
    var purchased = new Date();
    var pass = {
      id: crypto.randomUUID(),
      token: randomToken(),
      pass_type: input.pass_type === "week" ? "week" : "day",
      buyer_name: input.buyer_name || "",
      buyer_email: input.buyer_email || "",
      purchased_at: purchased.toISOString(),
      expires_at: window.RockysExpiry.computeExpiry(purchased, input.pass_type === "week" ? "week" : "day", expiryOptions()).toISOString(),
      used_at: null,
      demo: true
    };
    var all = readAll();
    all.push(pass);
    writeAll(all);
    sessionStorage.setItem(CURRENT, pass.token);
    return pass;
  }

  async function createDemoPass(input) {
    if (site().supabaseReady() && site().config().demoMode) {
      try {
        var memberToken = window.RockysAuth && window.RockysAuth.accessToken ? window.RockysAuth.accessToken() : "";
        var res = await fetch(site().supabaseBase() + "/functions/v1/rockys-create-demo-pass", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: site().config().supabaseAnonKey,
            Authorization: "Bearer " + (memberToken || site().config().supabaseAnonKey)
          },
          body: JSON.stringify({
            buyer_name: input.buyer_name,
            buyer_email: input.buyer_email,
            pass_type: input.pass_type
          })
        });
        if (res.ok) {
          var pass = await res.json();
          pass.demo = true;
          var all = readAll().filter(function (row) { return row.token !== pass.token; });
          all.push(pass);
          writeAll(all);
          sessionStorage.setItem(CURRENT, pass.token);
          return { pass: pass, where: "server" };
        }
      } catch (e) {
        /* Fall through to a local demo pass. */
      }
    }
    return { pass: buildLocalPass(input), where: "browser" };
  }

  function findLocal(token) {
    return readAll().filter(function (row) { return row.token === token; })[0] || null;
  }

  function markUsed(token) {
    var all = readAll();
    var found = null;
    all.forEach(function (row) {
      if (row.token === token) {
        var now = new Date().toISOString();
        if (!row.used_at) row.used_at = now;
        row.check_in_count = (row.check_in_count || 0) + 1;
        row.last_used_at = now;
        found = row;
      }
    });
    writeAll(all);
    return found;
  }

  function judge(pass, now) {
    if (!pass) return "NOT_FOUND";
    var clock = now || new Date();
    /* Earlier check-ins do not block re-entry while the pass is unexpired. */
    if (pass.status === "refunded") return "REFUNDED";
    if (new Date(pass.expires_at).getTime() <= clock.getTime()) return "EXPIRED";
    return "VALID";
  }

  function verifyUrl(token) {
    return site().siteOrigin() + "/staff/verify.html?t=" + encodeURIComponent(token);
  }

  function passPageUrl(token) {
    return site().siteOrigin() + "/pass.html?t=" + encodeURIComponent(token);
  }

  window.RockysPasses = {
    createDemoPass: createDemoPass,
    findLocal: findLocal,
    markUsed: markUsed,
    judge: judge,
    verifyUrl: verifyUrl,
    passPageUrl: passPageUrl,
    currentToken: function () { return sessionStorage.getItem(CURRENT) || ""; },
    remember: function (token) { sessionStorage.setItem(CURRENT, token); }
  };
})();
