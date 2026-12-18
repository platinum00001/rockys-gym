(function () {
  function site() { return window.RockysSite; }
  function esc(value) { return site().escapeHtml(value); }

  function drawQr(url) {
    var slot = document.getElementById("qr-slot");
    if (!slot || typeof qrcode !== "function") {
      if (slot) slot.textContent = url;
      return;
    }
    var qr = qrcode(0, "M");
    qr.addData(url);
    qr.make();
    slot.innerHTML = qr.createSvgTag({
      cellSize: 6,
      margin: 2,
      scalable: true,
      alt: "QR code for this pass",
      title: "Day pass QR code"
    });
  }

  function paint(pass) {
    var result = window.RockysPasses.judge(pass, new Date());
    var banner = document.getElementById("pass-state");
    var name = document.getElementById("pass-name");
    var meta = document.getElementById("pass-meta");
    var countdown = document.getElementById("pass-countdown");
    var labels = {
      VALID: "Valid",
      EXPIRED: "Expired",
      ALREADY_USED: "Already used",
      REFUNDED: "Refunded",
      NOT_FOUND: "Not found"
    };
    banner.textContent = labels[result] || result;
    banner.className = "status-banner status-" + result.toLowerCase();
    name.textContent = pass.buyer_name || "Pass holder";
    var when = new Intl.DateTimeFormat("en-US", {
      timeZone: (site().content().hours || {}).timezone || "America/New_York",
      dateStyle: "medium",
      timeStyle: "short"
    });
    meta.textContent = (pass.pass_type === "week" ? "Week pass" : "Day pass") +
      " · bought " + when.format(new Date(pass.purchased_at)) +
      " · expires " + when.format(new Date(pass.expires_at));
    var verify = window.RockysPasses.verifyUrl(pass.token);
    drawQr(verify);
    var link = document.getElementById("verify-link");
    link.href = verify;
    link.textContent = verify;
    tick();
    setInterval(tick, 1000);

    function tick() {
      var left = new Date(pass.expires_at).getTime() - Date.now();
      if (left <= 0) {
        countdown.textContent = "This pass is past its expiration.";
        banner.textContent = "Expired";
        banner.className = "status-banner status-expired";
        return;
      }
      var total = Math.floor(left / 1000);
      var hours = Math.floor(total / 3600);
      var minutes = Math.floor((total % 3600) / 60);
      var seconds = total % 60;
      function pad(n) { return String(n).padStart(2, "0"); }
      var n = pass.check_in_count || (pass.used_at ? 1 : 0);
      countdown.textContent = pad(hours) + ":" + pad(minutes) + ":" + pad(seconds) + " left" +
        (n > 0 ? " · checked in " + n + (n === 1 ? " time" : " times") + (pass.pass_type === "week" ? "" : ", re-entry OK today") : "");
    }
  }

  async function loadPass(token) {
    var local = window.RockysPasses.findLocal(token);
    if (!site().supabaseReady()) return local || null;
    var res = await fetch(site().supabaseBase() + "/functions/v1/rockys-verify-pass", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: site().config().supabaseAnonKey,
        Authorization: "Bearer " + site().config().supabaseAnonKey
      },
      body: JSON.stringify({ action: "buyer", token: token })
    });
    if (!res.ok) return local || null;
    var data = await res.json();
    /* Prefer the server copy so check-in counts stay current; fall back to the local demo copy. */
    return data.pass || local || null;
  }

  async function pollOrder(orderId) {
    var note = document.getElementById("pass-wait");
    note.hidden = false;
    for (var i = 0; i < 15; i += 1) {
      try {
        var res = await fetch(site().supabaseBase() + "/functions/v1/rockys-verify-pass", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: site().config().supabaseAnonKey,
            Authorization: "Bearer " + site().config().supabaseAnonKey
          },
          body: JSON.stringify({ action: "lookup_order", order_id: orderId })
        });
        if (res.ok) {
          var data = await res.json();
          if (data && data.pass && data.pass.token) {
            note.hidden = true;
            return data.pass;
          }
        }
      } catch (e) { /* keep polling */ }
      await new Promise(function (resolve) { setTimeout(resolve, 2000); });
    }
    note.textContent = "The payment is not on the pass list yet. If you just paid, wait a minute and refresh.";
    return null;
  }

  document.addEventListener("DOMContentLoaded", async function () {
    if (document.body.dataset.page !== "pass") return;
    var params = new URLSearchParams(location.search);
    var token = params.get("t") || window.RockysPasses.currentToken();
    var orderId = params.get("orderId") || params.get("order_id") || params.get("transactionId");
    var empty = document.getElementById("pass-empty");
    var view = document.getElementById("pass-view");
    try {
      var pass = null;
      if (token) pass = await loadPass(token);
      if (!pass && orderId && site().supabaseReady()) pass = await pollOrder(orderId);
      if (!pass) {
        empty.hidden = false;
        return;
      }
      view.hidden = false;
      paint(pass);
    } catch (e) {
      empty.hidden = false;
    }
  });
})();
