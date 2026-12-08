/* Header, footer, and mobile menu. */
(function () {
  var PRIMARY = [
    { id: "home", href: "index.html", label: "Home" },
    { id: "memberships", href: "memberships.html", label: "Memberships" },
    { id: "classes", href: "classes.html", label: "Classes" },
    { id: "boxing", href: "boxing.html", label: "Boxing" },
    { id: "events", href: "events.html", label: "Events" }
  ];

  var MORE = [
    { id: "trainers", href: "trainers.html", label: "Trainers" },
    { id: "amenities", href: "amenities.html", label: "Amenities" },
    { id: "gallery", href: "gallery.html", label: "Gallery" },
    { id: "reviews", href: "reviews.html", label: "Reviews" },
    { id: "about", href: "about.html", label: "About" },
    { id: "faq", href: "faq.html", label: "FAQ" },
    { id: "guest", href: "guest-pass.html", label: "Guest pass" },
    { id: "waiver", href: "waiver.html", label: "Waiver" },
    { id: "contact", href: "contact.html", label: "Contact" }
  ];

  function site() { return window.RockysSite; }

  function link(item, current) {
    var href = site().pageUrl(item.href);
    var attrs = item.id === current ? ' aria-current="page"' : "";
    return '<a href="' + href + '"' + attrs + ">" + item.label + "</a>";
  }

  function renderHeader() {
    var current = document.body.dataset.page || "";
    var header = document.getElementById("site-header");
    if (!header) return;
    var biz = site().business();
    header.className = "site-header";
    header.innerHTML =
      '<div class="wrap header-bar">' +
        '<a class="brand" href="' + site().pageUrl("index.html") + '">' +
          '<span class="brand-mark">R</span>' +
          '<span><strong>Rocky\'s</strong><small>Gym &amp; Fitness</small></span>' +
        "</a>" +
        '<nav class="desk-nav" aria-label="Primary">' +
          PRIMARY.map(function (item) { return link(item, current); }).join("") +
          '<details class="more">' +
            "<summary>More</summary>" +
            '<div class="more-panel">' +
              MORE.map(function (item) { return link(item, current); }).join("") +
            "</div>" +
          "</details>" +
        "</nav>" +
        '<a class="btn btn-sun header-cta" href="' + site().pageUrl("memberships.html") + '">Day pass</a>' +
        '<button class="nav-toggle" type="button" aria-expanded="false" aria-controls="mobile-panel">Menu</button>' +
      "</div>" +
      '<div id="mobile-panel" class="mobile-panel" hidden>' +
        '<nav aria-label="Mobile">' +
          PRIMARY.concat(MORE).map(function (item) { return link(item, current); }).join("") +
        "</nav>" +
      "</div>";

    var toggle = header.querySelector(".nav-toggle");
    var panel = header.querySelector(".mobile-panel");
    function closeMenu() {
      panel.hidden = true;
      toggle.setAttribute("aria-expanded", "false");
      document.body.classList.remove("nav-open");
    }
    function openMenu() {
      panel.hidden = false;
      toggle.setAttribute("aria-expanded", "true");
      document.body.classList.add("nav-open");
      var first = panel.querySelector("a");
      if (first) first.focus();
    }
    toggle.addEventListener("click", function () {
      if (panel.hidden) openMenu();
      else closeMenu();
    });
    panel.addEventListener("click", function (event) {
      if (event.target.closest("a")) closeMenu();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        if (!panel.hidden) {
          closeMenu();
          toggle.focus();
        }
        var more = header.querySelector(".more[open]");
        if (more) more.removeAttribute("open");
      }
    });
    header.dataset.ready = "1";
  }

  function socialLinks() {
    var cfg = site().config();
    var parts = [];
    if (cfg.facebookUrl) parts.push('<a href="' + cfg.facebookUrl + '" rel="noopener noreferrer">Facebook</a>');
    if (cfg.instagramUrl) parts.push('<a href="' + cfg.instagramUrl + '" rel="noopener noreferrer">Instagram</a>');
    if (cfg.tiktokUrl) parts.push('<a href="' + cfg.tiktokUrl + '" rel="noopener noreferrer">TikTok</a>');
    return parts.join("");
  }

  function reviewHref() {
    var cfg = site().config();
    if (cfg.googleReviewUrl) return cfg.googleReviewUrl;
    return "https://www.google.com/search?q=Rocky%27s+Gym+%26+Fitness+East+Falmouth+MA+reviews";
  }

  function renderFooter() {
    var footer = document.getElementById("site-footer");
    if (!footer) return;
    var biz = site().business();
    var cfg = site().config();
    footer.className = "site-footer";
    footer.innerHTML =
      '<div class="wrap footer-grid">' +
        "<section><h2>Visit</h2>" +
          "<p><strong>" + site().escapeHtml(biz.name) + "</strong><br>" +
          site().escapeHtml(biz.streetLine) + "<br>" +
          site().escapeHtml(biz.city + ", " + biz.region + " " + biz.postalCode) + "</p>" +
          '<p><a href="' + site().telHref() + '">' + site().escapeHtml(biz.phone) + "</a><br>" +
          '<a href="mailto:' + site().escapeHtml(biz.email) + '">' + site().escapeHtml(biz.email) + "</a></p>" +
          '<p><a href="' + cfg.maps.google + '" rel="noopener noreferrer">Google Maps</a> · ' +
          '<a href="' + cfg.maps.apple + '" rel="noopener noreferrer">Apple Maps</a></p>' +
          site().hoursTableHtml() +
        "</section>" +
        "<section><h2>On this site</h2><ul class=\"footer-links\">" +
          PRIMARY.concat(MORE).map(function (item) {
            return "<li>" + link(item, document.body.dataset.page || "") + "</li>";
          }).join("") +
          '<li><a href="' + site().pageUrl("staff/admin.html") + '">Staff login</a></li>' +
        "</ul></section>" +
        "<section><h2>Stay in the loop</h2>" +
          "<p>Gym news, fight nights, and the next Rumble. No spam folder novels.</p>" +
          '<form data-table="rockys_newsletter_signups" data-success="You are on the list." data-duplicate="That email is already on the list.">' +
            '<label>Email <input name="email" type="email" required autocomplete="email" maxlength="320"></label>' +
            '<label class="hp">Company <input name="company" tabindex="-1" autocomplete="off" aria-hidden="true"></label>' +
            '<button class="btn btn-sun" type="submit">Sign up</button>' +
            '<p class="form-status" role="status"></p>' +
          "</form>" +
          '<p class="socials">' + socialLinks() + "</p>" +
          '<p><a href="' + reviewHref() + '" rel="noopener noreferrer">' +
            (cfg.googleReviewUrl ? "Leave a Google review" : "Find Rocky's on Google") +
          "</a></p>" +
        "</section>" +
      "</div>" +
      '<div class="wrap footer-end"><p>© ' + new Date().getFullYear() + " Rocky's Gym &amp; Fitness. Respect All, Fear None.</p></div>";
    if (window.RockysForms) window.RockysForms.bindAll(footer);
  }

  document.addEventListener("DOMContentLoaded", function () {
    renderHeader();
    renderFooter();
  });
})();
