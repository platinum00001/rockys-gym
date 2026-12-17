/* Membership interest form. Inserts into public.rockys_membership_inquiries
   (insert-only RLS) in the shared james-sites Supabase project, the same way
   the classic site's forms work. Only the public anon key is here. */
(function () {
  var SUPABASE_URL = "https://oiousqgzqcjanikglkxl.supabase.co";
  var ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9pb3VzcWd6cWNqYW5pa2dsa3hsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTIzMTI3NjEsImV4cCI6MjEwNzg4ODc2MX0.1xcTKCcgQPs5Xw-P_Rxq3rj9k3BdewGTElYZTMVsqIE";
  var form = document.getElementById("interest-form");
  var thanks = document.getElementById("thanks");
  if (!form) return;
  var status = form.querySelector(".form-status");
  function say(msg, bad) { status.textContent = msg; status.classList.toggle("is-error", !!bad); }
  var params = new URLSearchParams(location.search);
  if (params.get("plan")) { var sel = form.elements.plan; sel.value = params.get("plan"); }
  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    if (form.elements.company.value) { form.hidden = true; thanks.hidden = false; return; }
    if (!form.checkValidity()) { form.reportValidity(); say("Please fill in every field.", true); return; }
    var row = {
      name: form.elements.name.value.trim(),
      email: form.elements.email.value.trim(),
      phone: form.elements.phone.value.trim(),
      plan: form.elements.plan.value,
      source: "v2-memberships"
    };
    var btn = form.querySelector("button[type=submit]");
    btn.disabled = true; say("Sending…");
    try {
      var res = await fetch(SUPABASE_URL + "/rest/v1/rockys_membership_inquiries", {
        method: "POST",
        headers: { apikey: ANON_KEY, Authorization: "Bearer " + ANON_KEY, "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify(row)
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      form.reset(); say("");
      form.hidden = true; thanks.hidden = false; thanks.focus();
    } catch (err) {
      say("That did not go through. Please call (508) 444-6421 and the desk can take it.", true);
    } finally { btn.disabled = false; }
  });
  document.getElementById("again").addEventListener("click", function () { thanks.hidden = true; form.hidden = false; });
})();
