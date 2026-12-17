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
    { id: "guest", href: "guest-pass.html", label: "Day pass info" },
    { id: "waiver", href: "waiver.html", label: "Waiver" },
    { id: "contact", href: "contact.html", label: "Contact" },
    { id: "account", href: "account.html", label: "My Rocky's" },
    { id: "privacy", href: "privacy.html", label: "Privacy" }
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
        socialHtml("header-social") +
        '<a class="btn btn-sun header-cta" href="' + site().pageUrl("memberships.html") + '">Day pass</a>' +
        '<button class="nav-toggle" type="button" aria-expanded="false" aria-controls="mobile-panel">Menu</button>' +
      "</div>" +
      '<div id="mobile-panel" class="mobile-panel" hidden>' +
        socialHtml("panel-social") +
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

  var SOCIALS = [
    ["facebook", "facebookUrl", "Facebook", '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M14 9h3V6h-3c-2.2 0-4 1.8-4 4v2H8v3h2v7h3v-7h3l1-3h-4V10c0-.6.4-1 1-1z"/></svg>'],
    ["instagram", "instagramUrl", "Instagram", '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm5 4.5A4.5 4.5 0 1 0 16.5 12 4.5 4.5 0 0 0 12 7.5zm6.2-.9a1.1 1.1 0 1 0 1.1 1.1 1.1 1.1 0 0 0-1.1-1.1zM12 9.2A2.8 2.8 0 1 1 9.2 12 2.8 2.8 0 0 1 12 9.2z"/></svg>'],
    ["tiktok", "tiktokUrl", "TikTok", '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M14 3h2.2a5 5 0 0 0 3.3 3.2V8a7 7 0 0 1-3.3-1v6.4a5.6 5.6 0 1 1-5.6-5.6c.3 0 .6 0 .9.1v2.3a3.3 3.3 0 1 0 2.3 3.1V3z"/></svg>'],
    ["youtube", "youtubeUrl", "YouTube", '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M23 12.2s0-3.2-.4-4.6a3 3 0 0 0-2.1-2.1C18.9 5 12 5 12 5s-6.9 0-8.5.5a3 3 0 0 0-2.1 2.1C1 9 1 12.2 1 12.2s0 3.2.4 4.6a3 3 0 0 0 2.1 2.1C5.1 19.4 12 19.4 12 19.4s6.9 0 8.5-.5a3 3 0 0 0 2.1-2.1c.4-1.4.4-4.6.4-4.6zM9.8 15.5v-6.6l6.2 3.3z"/></svg>']
  ];

  function socialItems() {
    var cfg = site().config();
    return SOCIALS.filter(function (row) { return cfg[row[1]]; }).map(function (row) {
      return '<a class="social-link" href="' + cfg[row[1]] + '" rel="noopener noreferrer">' +
        row[3] + '<span>' + row[2] + "</span></a>";
    }).join("");
  }

  function socialHtml(className) {
    var items = socialItems();
    if (!items) return "";
    return '<div class="' + className + '" aria-label="Social media">' + items + "</div>";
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
          (socialItems() ? '<h2>Follow us</h2><div class="socials">' + socialItems() + "</div>" : "") +
          '<p><a href="' + reviewHref() + '" rel="noopener noreferrer">' +
            (cfg.googleReviewUrl ? "Leave a Google review" : "Find Rocky's on Google") +
          "</a></p>" +
        "</section>" +
      "</div>" +
      '<div class="wrap footer-end"><p>© ' + new Date().getFullYear() + " Rocky's Gym &amp; Fitness. Respect All, Fear None.</p></div>";
    if (window.RockysForms) window.RockysForms.bindAll(footer);
  }

  function installApp() {
    if (!document.querySelector('link[rel="manifest"]')) {
      var link = document.createElement("link");
      link.rel = "manifest";
      link.href = site().pageUrl("manifest.webmanifest");
      document.head.appendChild(link);
    }
    var root = document.body.dataset.root || ".";
    if ((root === "." || root === "./") && "serviceWorker" in navigator) {
      navigator.serviceWorker.register(site().pageUrl("sw.js")).catch(function () {});
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    renderHeader();
    renderFooter();
    installApp();
  });
})();
