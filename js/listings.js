/* Renders the data-file pages: classes, trainers, reviews, FAQ, gallery, prices. */
(function () {
  function site() { return window.RockysSite; }
  function esc(value) { return site().escapeHtml(value); }

  function mount(id) { return document.getElementById(id); }

  function renderClasses() {
    var root = mount("schedule-root");
    if (!root) return;
    var content = site().content();
    var cards = (content.classes || []).map(function (item) {
      var when = item.time
        ? esc(item.days.join(", ") + " · " + item.time)
        : esc(item.days.join(", "));
      var timeNote = item.timeNote
        ? '<p class="needs-detail"><span>Needs a detail from Rocky</span> ' + esc(item.timeNote) + "</p>"
        : "";
      return '<article class="card class-card">' +
        "<header><h2>" + esc(item.name) + "</h2><p class=\"when\">" + when + "</p></header>" +
        "<p>" + esc(item.summary) + "</p>" +
        "<ul><li>Ages: " + esc(item.ages) + "</li><li>Lead: " + esc(item.lead) + "</li><li>Where: " + esc(item.where) + "</li></ul>" +
        timeNote +
        "</article>";
    }).join("");
    var notes = (content.classNotes || []).map(function (note) {
      return '<li class="needs-detail"><span>Not on the schedule</span> ' + esc(note) + "</li>";
    }).join("");
    root.innerHTML = '<div class="stack">' + cards + "</div>" +
      (notes ? '<ul class="plain-list class-notes">' + notes + "</ul>" : "");
  }

  function renderTrainers() {
    var root = mount("trainer-root");
    if (!root) return;
    root.innerHTML = (site().content().trainers || []).map(function (person) {
      var photo = person.photo
        ? '<img src="' + site().pageUrl(person.photo) + '" alt="' + esc(person.photoAlt) + '" width="640" height="800">'
        : '<div class="photo-missing" role="img" aria-label="Photo not published yet">Photo coming from Rocky</div>';
      var facts = (person.facts || []).map(function (fact) {
        return "<li>" + esc(fact) + "</li>";
      }).join("");
      var bio = person.bio
        ? "<p>" + esc(person.bio) + "</p>"
        : '<p class="needs-detail"><span>Needs a detail from Rocky</span> A bio and certifications were not published. Add them in data/content.js.</p>';
      return '<article class="person card">' + photo +
        "<div><h2>" + esc(person.name) + "</h2><p class=\"role\">" + esc(person.role) + "</p>" +
        bio + "<ul>" + facts + "</ul></div></article>";
    }).join("");
  }

  function renderReviews() {
    var root = mount("review-root");
    if (!root) return;
    var reviews = site().content().reviews || { quotes: [] };
    var summary = mount("review-summary");
    if (summary) summary.textContent = reviews.summary || "";
    root.innerHTML = (reviews.quotes || []).map(function (item) {
      var meta = [item.name, item.source, item.when].filter(Boolean).join(" · ");
      var stars = item.stars ? '<p class="stars">' + item.stars + " stars</p>" : "";
      return '<blockquote class="card review"><p>“' + esc(item.quote) + "”</p>" +
        stars + "<footer>" + esc(meta) + "</footer></blockquote>";
    }).join("");
  }

  function renderFaq() {
    var root = mount("faq-root");
    if (!root) return;
    root.innerHTML = (site().content().faqs || []).map(function (item) {
      return "<details class=\"faq\"><summary>" + esc(item.q) + "</summary><p>" + esc(item.a) + "</p></details>";
    }).join("");
  }

  function renderGallery() {
    var root = mount("gallery-root");
    if (!root) return;
    root.innerHTML = (site().content().gallery || []).map(function (shot, index) {
      return '<figure><button type="button" data-index="' + index + '">' +
        '<img src="' + site().pageUrl(shot.src) + '" alt="' + esc(shot.alt) + '" width="' + shot.width + '" height="' + shot.height + '" loading="lazy">' +
        "</button><figcaption>" + esc(shot.caption) + "</figcaption></figure>";
    }).join("");
    var dialog = document.getElementById("lightbox");
    var img = document.getElementById("lightbox-img");
    var cap = document.getElementById("lightbox-cap");
    if (!dialog || !img) return;
    root.addEventListener("click", function (event) {
      var button = event.target.closest("button[data-index]");
      if (!button) return;
      var shot = site().content().gallery[Number(button.dataset.index)];
      img.src = site().pageUrl(shot.src);
      img.alt = shot.alt;
      cap.textContent = shot.caption;
      if (typeof dialog.showModal === "function") dialog.showModal();
    });
    var close = document.getElementById("lightbox-close");
    if (close) close.addEventListener("click", function () { dialog.close(); });
  }

  function priceCard(item) {
    var note = item.confirmed ? "" :
      '<p class="needs-detail"><span>Confirm before checkout</span> ' + esc(item.confirmNote) + "</p>";
    var cfg = site().config();
    var href = item.squareKey ? (cfg.squareLinks || {})[item.squareKey] : "";
    var pay = href
      ? '<a class="btn btn-navy" href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">Pay with Square</a>'
      : '<p class="fine">Online card link not set yet. Pay at the gym, or add the Square link in config.js.</p>';
    return '<article class="card price-card" id="price-' + esc(item.id) + '">' +
      "<h2>" + esc(item.name) + "</h2>" +
      '<p class="amount">' + esc(item.amount) + ' <small>' + esc(item.period) + "</small></p>" +
      "<p>" + esc(item.blurb) + "</p>" + note + pay + "</article>";
  }

  function renderPrices() {
    var root = mount("price-root");
    if (!root) return;
    root.innerHTML = (site().content().prices || []).map(priceCard).join("");
  }

  function renderEquipment() {
    var root = mount("equipment-root");
    if (!root) return;
    root.innerHTML = (site().content().equipment || []).map(function (item) {
      return "<li>" + esc(item) + "</li>";
    }).join("");
  }

  function renderPress() {
    var root = mount("press-root");
    if (!root) return;
    root.innerHTML = (site().content().press || []).map(function (item) {
      return '<li><a href="' + esc(item.href) + '" rel="noopener noreferrer">' + esc(item.title) + "</a> <span>" + esc(item.detail) + "</span></li>";
    }).join("");
  }

  function renderWaiver() {
    var root = mount("waiver-copy");
    if (!root) return;
    var waiver = site().content().waiver || { paragraphs: [] };
    var banner = waiver.placeholder
      ? '<p class="needs-detail"><span>Placeholder</span> Replace this text in data/content.js before anyone signs for real. Version ' + esc(waiver.version) + ".</p>"
      : "";
    root.innerHTML = banner + (waiver.paragraphs || []).map(function (p) {
      return "<p>" + esc(p) + "</p>";
    }).join("");
  }

  document.addEventListener("DOMContentLoaded", function () {
    var page = document.body.dataset.page;
    if (page === "classes") renderClasses();
    if (page === "trainers") renderTrainers();
    if (page === "reviews") renderReviews();
    if (page === "faq") renderFaq();
    if (page === "gallery") renderGallery();
    if (page === "memberships") renderPrices();
    if (page === "amenities" || page === "about") renderEquipment();
    if (page === "about" || page === "boxing") renderPress();
    if (page === "waiver") renderWaiver();
    document.querySelectorAll("[data-hours]").forEach(function (node) {
      node.innerHTML = site().hoursTableHtml();
    });
    var rule = document.querySelector("[data-expiry-rule]");
    if (rule && window.RockysExpiry) {
      rule.textContent = window.RockysExpiry.dayPassSentence(site().config().passExpiryRule) +
        " A week pass lasts 7 days from purchase.";
    }
  });
})();
