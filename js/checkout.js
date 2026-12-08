(function () {
  function site() { return window.RockysSite; }

  function squareHref(key) {
    var links = (site().config().squareLinks || {});
    var href = links[key] || "";
    if (!href || href.indexOf("REPLACE") !== -1) return "";
    return href;
  }

  document.addEventListener("DOMContentLoaded", function () {
    var form = document.getElementById("pass-checkout");
    if (!form) return;
    var demoButton = document.getElementById("demo-pass");
    var note = document.getElementById("checkout-note");
    var dayLink = squareHref("dayPass");
    var weekLink = squareHref("weekPass");
    if (!site().config().demoMode && demoButton) demoButton.hidden = true;
    var squareButton = form.querySelector("[data-pay='square']");
    if (squareButton && !dayLink && !weekLink) squareButton.hidden = true;
    if (note && window.RockysExpiry) {
      note.textContent = window.RockysExpiry.dayPassSentence(site().config().passExpiryRule) +
        " A week pass lasts 7 days.";
    }

    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      var data = new FormData(form);
      var passType = data.get("pass_type") === "week" ? "week" : "day";
      var submitter = event.submitter;
      if (submitter && submitter.dataset.pay === "square") {
        var href = passType === "week" ? weekLink : dayLink;
        if (!href) {
          note.textContent = "Pay at the gym. Cards are accepted at the desk.";
          return;
        }
        sessionStorage.setItem("rockys_checkout_draft", JSON.stringify({
          buyer_name: data.get("name"),
          buyer_email: data.get("email"),
          pass_type: passType
        }));
        window.open(href, "_blank", "noopener");
        note.textContent = "Square is open in a new tab. After you pay, come back to the pass page if Square sends you there. The pass is created when Square tells our server the payment finished.";
        return;
      }
      if (demoButton) demoButton.disabled = true;
      note.textContent = "Making your pass…";
      try {
        var result = await window.RockysPasses.createDemoPass({
          buyer_name: String(data.get("name") || ""),
          buyer_email: String(data.get("email") || ""),
          pass_type: passType
        });
        location.href = site().pageUrl("pass.html") + "?t=" + encodeURIComponent(result.pass.token);
      } catch (e) {
        note.textContent = "The demo pass could not be created in this browser.";
        if (demoButton) demoButton.disabled = false;
      }
    });

    document.querySelectorAll("[data-square]").forEach(function (anchor) {
      var href = squareHref(anchor.dataset.square);
      if (!href) return;
      anchor.href = href;
      anchor.hidden = false;
    });
  });
})();
