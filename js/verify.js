/* Staff day-pass scanner. Same session token as the events admin. */
(function () {
  var SESSION = "rockys_staff_session";
  var scanning = false;
  var stopCamera = null;

  function site() { return window.RockysSite; }

  function session() { return sessionStorage.getItem(SESSION) || ""; }
  function setSession(token) {
    if (token) sessionStorage.setItem(SESSION, token);
    else sessionStorage.removeItem(SESSION);
  }

  function demoOffline() {
    return !!(site().config().demoMode && !site().supabaseReady());
  }

  function show(id, on) {
    var node = document.getElementById(id);
    if (node) node.hidden = !on;
  }

  async function login(password) {
    var res = await fetch(site().supabaseBase() + "/functions/v1/rockys-admin-events", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: site().config().supabaseAnonKey,
        Authorization: "Bearer " + site().config().supabaseAnonKey
      },
      body: JSON.stringify({ action: "login", password: password })
    });
    var data = {};
    try { data = await res.json(); } catch (e) { data = {}; }
    if (!res.ok) throw new Error(data.error || "Could not log in");
    setSession(data.token);
  }

  function tokenFromText(text) {
    try {
      var url = new URL(text);
      return url.searchParams.get("t") || url.searchParams.get("token") || "";
    } catch (e) {
      if (/^[a-f0-9]{32,}$/i.test(text)) return text;
      return "";
    }
  }

  function paint(result, pass) {
    var banner = document.getElementById("scan-result");
    var detail = document.getElementById("scan-detail");
    var labels = {
      VALID: "VALID",
      EXPIRED: "EXPIRED",
      ALREADY_USED: "ALREADY USED",
      REFUNDED: "REFUNDED",
      NOT_FOUND: "NOT FOUND"
    };
    banner.hidden = false;
    var n = pass ? (pass.check_in_count || (pass.used_at ? 1 : 0)) : 0;
    if (result === "CHECKED_IN") {
      banner.textContent = n > 1 ? "VALID — RE-ENTRY (check-in #" + n + ")" : "VALID — CHECKED IN";
    } else if (result === "VALID" && n > 0) {
      banner.textContent = "VALID — already checked in " + n + (n === 1 ? " time" : " times") + " (re-entry OK)";
    } else {
      banner.textContent = labels[result] || result;
    }
    banner.className = "status-banner status-" + (result === "CHECKED_IN" ? "valid" : String(result || "").toLowerCase());
    if (!pass) {
      detail.textContent = "No pass matched that code.";
      document.getElementById("redeem").hidden = true;
      return;
    }
    var zone = (site().content().hours || {}).timezone || "America/New_York";
    var when = new Intl.DateTimeFormat("en-US", { timeZone: zone, dateStyle: "medium", timeStyle: "short" });
    var lines = [
      pass.buyer_name || "Name not on the pass",
      pass.buyer_email || "",
      pass.pass_type === "week" ? "Week pass" : "Day pass",
      "Expires " + when.format(new Date(pass.expires_at))
    ];
    var count = pass.check_in_count || (pass.used_at ? 1 : 0);
    if (count > 0) {
      lines.push("Checked in " + count + (count === 1 ? " time" : " times") +
        (pass.last_used_at ? ", last at " + when.format(new Date(pass.last_used_at)) : (pass.used_at ? ", first at " + when.format(new Date(pass.used_at)) : "")));
    }
    detail.textContent = lines.filter(Boolean).join(" · ");
    var redeem = document.getElementById("redeem");
    redeem.hidden = !(result === "VALID" || result === "CHECKED_IN");
    redeem.textContent = n > 0 ? "Check in again (re-entry)" : "Check in";
    redeem.dataset.token = pass.token || "";
  }

  async function staffLookup(token, action) {
    var res = await fetch(site().supabaseBase() + "/functions/v1/rockys-verify-pass", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: site().config().supabaseAnonKey,
        Authorization: "Bearer " + site().config().supabaseAnonKey,
        "x-staff-session": session()
      },
      body: JSON.stringify({ action: action, token: token })
    });
    var data = {};
    try { data = await res.json(); } catch (e) { data = {}; }
    if (res.status === 401) {
      setSession("");
      show("scanner-app", false);
      show("scanner-login", true);
      document.getElementById("scan-login-error").textContent = "Log in again.";
      throw new Error("auth");
    }
    if (!res.ok) throw new Error(data.error || "Could not check that pass");
    return data;
  }

  async function checkToken(token) {
    if (!token) {
      paint("NOT_FOUND", null);
      return;
    }
    if (demoOffline()) {
      var pass = window.RockysPasses.findLocal(token);
      paint(window.RockysPasses.judge(pass), pass);
      return;
    }
    var data = await staffLookup(token, "staff_status");
    if (data.pass) data.pass.token = token;
    paint(data.result, data.pass);
  }

  async function startCamera() {
    var video = document.getElementById("scan-video");
    var note = document.getElementById("camera-note");
    if (!navigator.mediaDevices || typeof jsQR !== "function") {
      note.textContent = "This browser cannot scan from the camera. Paste the code instead.";
      return;
    }
    var stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false
      });
    } catch (e) {
      note.textContent = "Camera permission was blocked. Paste the code instead.";
      return;
    }
    video.hidden = false;
    video.srcObject = stream;
    await video.play();
    var canvas = document.createElement("canvas");
    var ctx = canvas.getContext("2d", { willReadFrequently: true });
    var stopped = false;
    stopCamera = function () {
      stopped = true;
      stream.getTracks().forEach(function (track) { track.stop(); });
      video.hidden = true;
    };
    var last = "";
    async function tick() {
      if (stopped) return;
      if (video.readyState >= video.HAVE_ENOUGH_DATA) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0);
        var image = ctx.getImageData(0, 0, canvas.width, canvas.height);
        var code = jsQR(image.data, image.width, image.height, { inversionAttempts: "dontInvert" });
        if (code && code.data && code.data !== last) {
          last = code.data;
          var token = tokenFromText(code.data.trim());
          document.getElementById("manual-token").value = token || code.data;
          try { await checkToken(token); } catch (e) { note.textContent = e.message; }
        }
      }
      requestAnimationFrame(tick);
    }
    scanning = true;
    requestAnimationFrame(tick);
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (document.body.dataset.page !== "verify") return;
    var params = new URLSearchParams(location.search);
    var initial = params.get("t") || "";
    if (initial) document.getElementById("manual-token").value = initial;

    var demoNote = document.getElementById("demo-scan-note");
    if (demoOffline()) {
      demoNote.hidden = false;
      show("scanner-login", false);
      show("scanner-app", true);
      if (initial) checkToken(initial);
    } else if (!site().supabaseReady()) {
      document.getElementById("scan-login-error").textContent = "Supabase is not connected, and demo mode is off. Connect config.js or turn demoMode on to try a local pass.";
      show("scanner-login", true);
    } else if (session()) {
      show("scanner-login", false);
      show("scanner-app", true);
      if (initial) checkToken(initial).catch(function () {});
    } else {
      show("scanner-login", true);
    }

    document.getElementById("scan-login").addEventListener("submit", async function (event) {
      event.preventDefault();
      var error = document.getElementById("scan-login-error");
      error.textContent = "";
      var password = document.getElementById("scan-password").value;
      document.getElementById("scan-password").value = "";
      try {
        await login(password);
        show("scanner-login", false);
        show("scanner-app", true);
        var token = document.getElementById("manual-token").value.trim();
        if (token) await checkToken(tokenFromText(token) || token);
      } catch (err) {
        error.textContent = err.message;
      }
    });

    document.getElementById("scan-logout").addEventListener("click", function () {
      setSession("");
      if (stopCamera) stopCamera();
      if (demoOffline()) return;
      show("scanner-app", false);
      show("scanner-login", true);
    });

    document.getElementById("manual-check").addEventListener("click", async function () {
      var raw = document.getElementById("manual-token").value.trim();
      try { await checkToken(tokenFromText(raw) || raw); }
      catch (err) { document.getElementById("camera-note").textContent = err.message; }
    });

    document.getElementById("start-camera").addEventListener("click", function () {
      if (!scanning) startCamera();
    });

    document.getElementById("redeem").addEventListener("click", async function () {
      var token = document.getElementById("redeem").dataset.token;
      if (!token) return;
      try {
        if (demoOffline()) {
          var pass = window.RockysPasses.markUsed(token) || window.RockysPasses.findLocal(token);
          paint(window.RockysPasses.judge(pass), pass);
          return;
        }
        var data = await staffLookup(token, "redeem");
        if (data.pass) data.pass.token = token;
        paint(data.result, data.pass);
      } catch (err) {
        if (err.message !== "auth") document.getElementById("camera-note").textContent = err.message;
      }
    });
  });
})();
