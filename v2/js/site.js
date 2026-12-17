/* Mobile menu + footer year. */
(function () {
  var btn = document.querySelector(".menu-btn");
  var nav = document.getElementById("site-nav");
  if (btn && nav) btn.addEventListener("click", function () {
    var open = nav.classList.toggle("open");
    btn.setAttribute("aria-expanded", open ? "true" : "false");
  });
  var y = document.getElementById("year");
  if (y) y.textContent = String(new Date().getFullYear());
})();
