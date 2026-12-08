(function () {
  function site() { return window.RockysSite; }
  function esc(value) { return site().escapeHtml(value); }

  function renderPrices() {
    var root = document.getElementById("home-prices");
    if (!root) return;
    var want = { day: 1, month: 1, "boxing-adult": 1 };
    root.innerHTML = (site().content().prices || []).filter(function (item) {
      return want[item.id];
    }).map(function (item) {
      return '<a class="card price-link" href="' + site().pageUrl("memberships.html") + "#price-" + item.id + '">' +
        "<span>" + esc(item.name) + "</span><strong>" + esc(item.amount) + "</strong><small>" + esc(item.period) + "</small></a>";
    }).join("");
  }

  function renderReviews() {
    var root = document.getElementById("home-reviews");
    if (!root) return;
    var quotes = (site().content().reviews || {}).quotes || [];
    root.innerHTML = quotes.slice(0, 3).map(function (item) {
      return '<blockquote class="card review"><p>“' + esc(item.quote) + "”</p><footer>" +
        esc([item.name, item.source].filter(Boolean).join(" · ")) + "</footer></blockquote>";
    }).join("");
  }

  function jsonLd() {
    var biz = site().business();
    var hours = site().content().hours || { days: [] };
    var spec = hours.days.map(function (day) {
      return {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: day.label,
        opens: day.open,
        closes: day.close
      };
    });
    var data = {
      "@context": "https://schema.org",
      "@type": "ExerciseGym",
      name: biz.name,
      alternateName: biz.boxingName,
      slogan: biz.motto,
      telephone: biz.phoneTel,
      email: biz.email,
      url: site().config().siteUrl,
      address: {
        "@type": "PostalAddress",
        streetAddress: "610 East Falmouth Highway",
        addressLocality: biz.city,
        addressRegion: biz.region,
        postalCode: biz.postalCode,
        addressCountry: "US"
      },
      geo: {
        "@type": "GeoCoordinates",
        latitude: biz.lat,
        longitude: biz.lng
      },
      openingHoursSpecification: spec
    };
    var script = document.createElement("script");
    script.type = "application/ld+json";
    script.textContent = JSON.stringify(data);
    document.head.appendChild(script);
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (document.body.dataset.page !== "home") return;
    renderPrices();
    renderReviews();
    jsonLd();
    var node = document.querySelector("[data-hours]");
    if (node) node.innerHTML = site().hoursTableHtml();
  });
})();
