/* My Rocky's dashboard. Calculator and round timer also run signed out. */
(function () {
  function site() { return window.RockysSite; }
  function esc(value) { return site().escapeHtml(value); }
  function auth() { return window.RockysAuth; }
  function tools() { return window.RockysTools; }

  function today() {
    return new Date().toISOString().slice(0, 10);
  }

  function icsStamp(iso) {
    var date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  }

  function download(filename, text, type) {
    var blob = new Blob([text], { type: type || "text/plain" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  function calendarLinks(item) {
    if (!item.starts_at) return "";
    var start = icsStamp(item.starts_at);
    var end = icsStamp(item.ends_at || new Date(new Date(item.starts_at).getTime() + 60 * 60 * 1000).toISOString());
    var ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Rockys Gym//EN",
      "BEGIN:VEVENT",
      "DTSTART:" + start,
      "DTEND:" + end,
      "SUMMARY:" + String(item.title || "Rocky's").replace(/\n/g, " "),
      "LOCATION:" + String(item.location || "Rocky's Gym & Fitness"),
      "END:VEVENT",
      "END:VCALENDAR"
    ].join("\r\n");
    var google = "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" +
      encodeURIComponent(item.title || "Rocky's") +
      "&dates=" + start + "/" + end +
      "&location=" + encodeURIComponent(item.location || "610 East Falmouth Highway, East Falmouth, MA");
    return '<button type="button" class="btn btn-navy" data-ics="' + esc(ics) + '">Add to phone calendar</button> ' +
      '<a class="btn btn-outline ink" href="' + google + '" target="_blank" rel="noopener noreferrer">Google Calendar</a>';
  }

  function sectionNav() {
    return '<nav class="dash-nav" aria-label="My Rocky\'s">' +
      '<a href="#profile">Profile</a>' +
      '<a href="#schedule">Schedule</a>' +
      '<a href="#passes">Passes</a>' +
      '<a href="#fuel">Fuel</a>' +
      '<a href="#training">Training</a>' +
      '<a href="#body">Body</a>' +
      "</nav>";
  }

  function signedOut(message) {
    return '<section class="card" id="sign-in">' +
      "<h2>Sign in</h2>" +
      "<p>Optional. The gym, the class list, and a day pass all work without an account. Sign in to keep your log on any phone.</p>" +
      (message ? '<p class="form-status is-error" role="alert">' + esc(message) + "</p>" : "") +
      '<div class="hero-actions">' +
        '<button type="button" class="btn btn-navy" id="sign-google">Sign in with Google</button>' +
        '<button type="button" class="btn btn-navy" id="sign-facebook">Sign in with Facebook</button>' +
      "</div>" +
      '<form id="magic-link">' +
        "<label>Email magic link <input name=\"email\" type=\"email\" required autocomplete=\"email\"></label>" +
        '<button class="btn btn-sun" type="submit">Email me a link</button>' +
        '<p id="magic-status" class="form-status" role="status"></p>' +
      "</form>" +
      '<p class="fine">By signing in you can choose what to store. Read the <a href="' + site().pageUrl("privacy.html") + '">privacy note</a>.</p>' +
      "</section>" +
      toolsBlock();
  }

  function choice(value, label, current) {
    return '<option value="' + value + '"' + (String(current) === String(value) ? " selected" : "") + ">" + label + "</option>";
  }

  function toolsBlock(saved) {
    var row = saved || {};
    var goal = row.goal || "lean-bulk";
    var activity = Number(row.activity || 1.55);
    return '<section class="card" id="fuel">' +
      "<h2>Bodybuilding Macro Calculator</h2>" +
      "<p>General guidance for lifters, not medical advice.</p>" +
      '<form id="tdee-form" class="macro-setup">' +
        '<label>Sex <select name="sex">' +
          choice("male", "Male", row.sex || "male") +
          choice("female", "Female", row.sex || "male") +
        "</select></label>" +
        '<label>Age <input name="age" type="number" min="14" max="90" value="' + esc(row.age || 30) + '" required></label>' +
        '<label>Weight (lb) <input name="weightLb" type="number" min="80" max="500" step="0.1" value="' + esc(row.weight_lb || 180) + '" required></label>' +
        '<label>Height (inches) <input name="heightIn" type="number" min="48" max="90" step="0.1" value="' + esc(row.height_in || 70) + '" required></label>' +
        '<label>Training <select name="activity">' +
          choice("1.2", "Lifting 0–1 day a week", activity) +
          choice("1.375", "Lifting 2–3 days", activity) +
          choice("1.55", "Lifting 4–5 days", activity) +
          choice("1.725", "Lifting 6 days, or a physical job", activity) +
        "</select></label>" +
        '<label>Goal <select name="goal">' +
          choice("lean-bulk", "Lean bulk", goal) +
          choice("bulk", "Bulk", goal) +
          choice("cut", "Cut", goal) +
          choice("shred", "Contest prep / shred", goal) +
          choice("maintain", "Maintain", goal) +
        "</select></label>" +
        '<label>Protein (grams per lb) <input name="proteinPerLb" type="number" min="0.6" max="1.6" step="0.1" value="' + esc(row.protein_per_lb || 1) + '" required></label>' +
        '<label>Carbs share of the calories left after protein (%) <input name="carbPercent" type="number" min="20" max="80" value="' + esc(row.carb_percent || 60) + '" required></label>' +
        '<label>Meals per day <input name="meals" type="number" min="3" max="6" value="' + esc(row.meals || 4) + '" required></label>' +
        '<label>Training days per week <input name="trainingDays" type="number" min="1" max="6" value="' + esc(row.training_days || 4) + '" required></label>' +
        '<button class="btn btn-sun" type="submit">Calculate</button>' +
      "</form>" +
      '<div id="tdee-out" class="tdee-out" aria-live="polite"></div>' +
      '<p id="macro-save" class="form-status" role="status"></p>' +
      foodForm() +
      "</section>" +
      '<section class="card" id="training">' +
      "<h2>Boxing round timer</h2>" +
      '<form id="timer-form" class="timer-setup">' +
        '<label>Rounds <input name="rounds" type="number" min="1" max="20" value="3"></label>' +
        '<label>Work (seconds) <input name="work" type="number" min="10" max="600" value="180"></label>' +
        '<label>Rest (seconds) <input name="rest" type="number" min="0" max="300" value="60"></label>' +
      "</form>" +
      '<p id="timer-face" class="timer-face">3:00</p>' +
      '<p id="timer-label">Ready</p>' +
      '<div class="hero-actions">' +
        '<button type="button" class="btn btn-sun" id="timer-start">Start</button>' +
        '<button type="button" class="btn btn-outline ink" id="timer-reset">Reset</button>' +
      "</div>" +
      workoutForm() +
      "</section>";
  }

  function foodForm() {
    if (!auth().user()) return "<p>Sign in to save a food log on your account.</p>";
    return '<h3>Today\'s food</h3><form id="food-form">' +
      '<label>What you ate <input name="name" required maxlength="160"></label>' +
      '<label>Calories <input name="calories" type="number" min="0" max="8000" required></label>' +
      '<label>Protein (g) <input name="protein_g" type="number" min="0" max="500" value="0"></label>' +
      '<label>Carbs (g) <input name="carbs_g" type="number" min="0" max="800" value="0"></label>' +
      '<label>Fat (g) <input name="fat_g" type="number" min="0" max="400" value="0"></label>' +
      '<button class="btn btn-navy" type="submit">Add to today</button></form>' +
      '<ul id="food-list" class="plain-list"></ul>';
  }

  function workoutForm() {
    if (!auth().user()) return "<p>Sign in to save sets and personal records.</p>";
    return '<h3>Workout log</h3><form id="workout-form">' +
      '<label>Exercise <input name="exercise" required maxlength="120" placeholder="Bench press"></label>' +
      '<label>Sets <input name="sets" type="number" min="1" max="50" value="3" required></label>' +
      '<label>Reps <input name="reps" type="number" min="1" max="200" value="8" required></label>' +
      '<label>Weight (lb) <input name="weight_lb" type="number" min="0" max="2000" step="0.5" value="0" required></label>' +
      '<button class="btn btn-navy" type="submit">Save set</button></form>' +
      '<div id="pr-list"></div><ul id="workout-list" class="plain-list"></ul>';
  }

  async function profileForm(profile) {
    var row = profile || {};
    return '<section class="card" id="profile"><h2>Profile</h2>' +
      '<form id="profile-form">' +
      '<label>Name <input name="name" required maxlength="200" value="' + esc(row.name || "") + '"></label>' +
      '<label>Email <input name="email" type="email" required maxlength="320" value="' + esc(row.email || (auth().user() || {}).email || "") + '"></label>' +
      '<label>Phone <input name="phone" type="tel" maxlength="40" value="' + esc(row.phone || "") + '"></label>' +
      '<label>Goals <textarea name="goals" maxlength="2000">' + esc(row.goals || "") + "</textarea></label>" +
      '<label>How you heard about us <select name="heard_about">' +
        ["", "Friend", "Facebook", "Drove by", "Recovery community", "Family", "Other"].map(function (option) {
          return '<option' + (row.heard_about === option ? " selected" : "") + ">" + esc(option || "Choose one") + "</option>";
        }).join("") +
      "</select></label>" +
      '<label class="check"><input type="checkbox" name="marketing_opt_in"' + (row.marketing_opt_in ? " checked" : "") + "> Email me gym news and fight nights.</label>" +
      '<label class="check"><input type="checkbox" name="consent" required' + (row.consent_at ? " checked" : "") + "> I agree Rocky's can store this profile on my account. <a href=\"" + site().pageUrl("privacy.html") + "\">Privacy note</a>.</label>" +
      '<button class="btn btn-sun" type="submit">Save profile</button>' +
      '<p id="profile-status" class="form-status" role="status"></p></form></section>';
  }

  async function loadRows(table, query) {
    var result = await auth().rest(table + "?" + query);
    return result.ok && Array.isArray(result.data) ? result.data : [];
  }

  function drawChart(rows) {
    if (!rows.length) return "<p>Log a weigh-in and the line will show up here.</p>";
    var sorted = rows.slice().sort(function (a, b) { return a.measured_on < b.measured_on ? -1 : 1; });
    var weights = sorted.map(function (row) { return Number(row.weight_lb); });
    var min = Math.min.apply(null, weights) - 2;
    var max = Math.max.apply(null, weights) + 2;
    var span = Math.max(1, max - min);
    var w = 320;
    var h = 140;
    var points = sorted.map(function (row, index) {
      var x = sorted.length === 1 ? w / 2 : (index / (sorted.length - 1)) * (w - 16) + 8;
      var y = h - 12 - ((Number(row.weight_lb) - min) / span) * (h - 24);
      return x + "," + y;
    }).join(" ");
    var latest = weights[weights.length - 1];
    return '<svg class="weight-chart" viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="Weight over time, latest ' + latest + ' pounds">' +
      '<polyline fill="none" stroke="#0b1a3b" stroke-width="3" points="' + points + '"/></svg>' +
      "<p>Latest " + latest + " lb</p>";
  }

  var timer = { left: 180, running: false, round: 1, rounds: 3, work: 180, rest: 60, phase: "work", handle: 0, audio: null };

  function beep() {
    try {
      var ctx = timer.audio || new (window.AudioContext || window.webkitAudioContext)();
      timer.audio = ctx;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.frequency.value = 880;
      gain.gain.value = 0.08;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.18);
    } catch (e) { /* visual timer still runs */ }
  }

  function paintTimer() {
    var face = document.getElementById("timer-face");
    var label = document.getElementById("timer-label");
    if (!face) return;
    var minutes = Math.floor(timer.left / 60);
    var seconds = timer.left % 60;
    face.textContent = minutes + ":" + String(seconds).padStart(2, "0");
    label.textContent = "Round " + timer.round + " of " + timer.rounds + " · " + (timer.phase === "work" ? "Work" : "Rest");
  }

  function tick() {
    timer.left -= 1;
    if (timer.left <= 0) {
      beep();
      if (timer.phase === "work") {
        if (timer.round >= timer.rounds) {
          timer.running = false;
          clearInterval(timer.handle);
          document.getElementById("timer-label").textContent = "Done";
          document.getElementById("timer-start").textContent = "Start";
          return;
        }
        timer.phase = "rest";
        timer.left = timer.rest || 0;
        if (!timer.rest) {
          timer.round += 1;
          timer.phase = "work";
          timer.left = timer.work;
        }
      } else {
        timer.round += 1;
        timer.phase = "work";
        timer.left = timer.work;
      }
    }
    paintTimer();
  }

  function wireTimer() {
    var start = document.getElementById("timer-start");
    if (!start || start.dataset.bound) return;
    start.dataset.bound = "1";
    start.addEventListener("click", function () {
      var form = document.getElementById("timer-form");
      if (!timer.running) {
        if (timer.left <= 0 || document.getElementById("timer-label").textContent === "Done" || document.getElementById("timer-label").textContent === "Ready") {
          timer.rounds = Number(form.rounds.value) || 3;
          timer.work = Number(form.work.value) || 180;
          timer.rest = Number(form.rest.value) || 0;
          timer.round = 1;
          timer.phase = "work";
          timer.left = timer.work;
        }
        timer.running = true;
        start.textContent = "Pause";
        clearInterval(timer.handle);
        timer.handle = setInterval(tick, 1000);
        paintTimer();
      } else {
        timer.running = false;
        start.textContent = "Start";
        clearInterval(timer.handle);
      }
    });
    document.getElementById("timer-reset").addEventListener("click", function () {
      timer.running = false;
      clearInterval(timer.handle);
      var form = document.getElementById("timer-form");
      timer.work = Number(form.work.value) || 180;
      timer.left = timer.work;
      timer.round = 1;
      timer.phase = "work";
      start.textContent = "Start";
      document.getElementById("timer-label").textContent = "Ready";
      paintTimer();
    });
  }

  function mealLines(day) {
    return day.meals.map(function (meal, index) {
      return '<p class="meal-line"><span>Meal ' + (index + 1) + "</span><span>" +
        meal.protein + "p / " + meal.carbs + "c / " + meal.fat + "f</span></p>";
    }).join("");
  }

  function dayCard(title, day) {
    var note = day.note ? "<p>" + esc(day.note) + "</p>" : "";
    return '<article class="macro-day"><h3>' + title + "</h3>" +
      "<p><strong>" + day.calories + "</strong> calories</p>" +
      "<p>" + day.protein + "g protein · " + day.carbs + "g carbs · " + day.fat + "g fat</p>" +
      note + mealLines(day) + "</article>";
  }

  function renderPlan(result) {
    var bmi = tools().bmi(
      document.querySelector('#tdee-form [name="weightLb"]').value,
      document.querySelector('#tdee-form [name="heightIn"]').value
    );
    return "<p><strong>" + result.goalName + "</strong> · weekly average " + result.average + " calories</p>" +
      "<p>" + esc(result.weeklyText) + "</p>" +
      "<p>Protein " + result.proteinPerLb + " g per lb. After protein, " +
      result.carbPercent + "% of the remaining calories are carbs and " +
      result.fatPercent + "% are fat, across " + result.meals + " meals.</p>" +
      "<p>BMR " + result.bmr + " · maintenance " + result.maintain +
      " · BMI " + bmi + " · " + esc(tools().bmiLabel(bmi)) + "</p>" +
      '<div class="macro-days">' +
        dayCard("Training day", result.training) +
        dayCard("Rest day", result.rest) +
      "</div>";
  }

  function readMacroForm(form) {
    var data = new FormData(form);
    return {
      sex: data.get("sex"),
      age: data.get("age"),
      weightLb: data.get("weightLb"),
      heightIn: data.get("heightIn"),
      activity: data.get("activity"),
      goal: data.get("goal"),
      proteinPerLb: data.get("proteinPerLb"),
      carbPercent: data.get("carbPercent"),
      meals: data.get("meals"),
      trainingDays: data.get("trainingDays")
    };
  }

  function wireCalculator() {
    var form = document.getElementById("tdee-form");
    if (!form || form.dataset.bound) return;
    form.dataset.bound = "1";
    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      var input = readMacroForm(form);
      var result = tools().macroPlan(input);
      document.getElementById("tdee-out").innerHTML = renderPlan(result);
      var status = document.getElementById("macro-save");
      if (!auth().user()) {
        status.textContent = "Sign in to keep this plan on your account.";
        return;
      }
      var saved = await auth().rest("rockys_macro_plans?on_conflict=user_id", {
        method: "POST",
        prefer: "resolution=merge-duplicates,return=minimal",
        body: {
          user_id: auth().user().id,
          sex: input.sex === "female" ? "female" : "male",
          age: Number(input.age),
          weight_lb: Number(input.weightLb),
          height_in: Number(input.heightIn),
          activity: Number(input.activity),
          goal: input.goal,
          protein_per_lb: Number(input.proteinPerLb),
          carb_percent: Number(input.carbPercent),
          meals: Number(input.meals),
          training_days: Number(input.trainingDays),
          updated_at: new Date().toISOString()
        }
      });
      status.textContent = saved.ok ? "Saved to your account." : "The numbers are here. Saving the plan did not go through.";
    });
  }

  async function renderSignedIn() {
    var me = auth().user();
    var profileRows = await loadRows("rockys_members", "select=*&id=eq." + me.id);
    var profile = profileRows[0] || null;
    if (profile) {
      await auth().rest("rockys_members?id=eq." + me.id, {
        method: "PATCH",
        prefer: "return=minimal",
        body: { last_login: new Date().toISOString() }
      });
    }
    var saved = await loadRows("rockys_saved_items", "select=*&order=created_at.desc");
    var rsvps = await loadRows("rockys_member_rsvps", "select=*&order=created_at.desc");
    var passes = await loadRows("rockys_day_passes", "select=id,token,pass_type,buyer_name,purchased_at,expires_at,used_at,check_in_count,status&order=purchased_at.desc");
    var foods = await loadRows("rockys_food_logs", "select=*&eaten_on=eq." + today() + "&order=created_at.desc");
    var workouts = await loadRows("rockys_workouts", "select=*&order=trained_on.desc&limit=30");
    var body = await loadRows("rockys_body_stats", "select=*&order=measured_on.asc");
    var plans = await loadRows("rockys_macro_plans", "select=*&user_id=eq." + me.id);
    var root = document.getElementById("account-root");
    root.innerHTML = '<p class="eyebrow">Signed in</p><h1>My Rocky\'s</h1>' +
      '<button type="button" class="btn btn-outline ink" id="sign-out">Sign out</button>' +
      sectionNav() +
      await profileForm(profile) +
      scheduleBlock(saved, rsvps) +
      passesBlock(passes) +
      toolsBlock(plans[0] || null) +
      bodyBlock(body);
    wireCommon();
    wireSignedIn(me, foods, workouts);
  }

  function scheduleBlock(saved, rsvps) {
    var items = saved.map(function (item) {
      return "<li><strong>" + esc(item.title) + "</strong> · " + esc(item.kind) +
        "<div class=\"hero-actions\">" + calendarLinks(item) +
        (item.kind === "event" ? ' <button type="button" class="btn btn-sun" data-rsvp="' + esc(item.item_key) + '" data-title="' + esc(item.title) + '">RSVP</button>' : "") +
        ' <button type="button" class="btn btn-outline ink" data-unsave="' + esc(item.id) + '">Remove</button></div></li>';
    }).join("") || "<li>Save a class from the schedule, or an event from its page.</li>";
    var going = rsvps.map(function (row) {
      return "<li>" + esc(row.event_title) + " · " + row.guests + " going</li>";
    }).join("");
    return '<section class="card" id="schedule"><h2>My schedule</h2><ul class="plain-list">' + items + "</ul>" +
      (going ? "<h3>RSVPs</h3><ul class=\"plain-list\">" + going + "</ul>" : "") +
      '<p id="schedule-status" class="form-status" role="status"></p></section>';
  }

  function passesBlock(passes) {
    if (!passes.length) {
      return '<section class="card" id="passes"><h2>My passes</h2><p>Day and week passes you buy while signed in, or with the same email, show up here. <a href="' + site().pageUrl("memberships.html") + '">Get a pass</a>.</p></section>';
    }
    var cards = passes.map(function (pass) {
      var state = window.RockysPasses.judge(pass);
      return '<article class="pass-mini"><p class="eyebrow">' + esc(state.replace("_", " ")) + "</p>" +
        "<p>" + esc(pass.pass_type) + " pass</p>" +
        '<div class="mini-qr" data-token="' + esc(pass.token) + '"></div>' +
        ((pass.check_in_count || (pass.used_at ? 1 : 0)) > 0 ? "<p>Checked in " + esc(String(pass.check_in_count || 1)) + ((pass.check_in_count || 1) === 1 ? " time" : " times") + (state === "VALID" && pass.pass_type !== "week" ? " · re-entry OK today" : "") + "</p>" : "<p>Not checked in yet</p>") +
        "</article>";
    }).join("");
    return '<section class="card" id="passes"><h2>My passes</h2><div class="stack">' + cards + "</div></section>";
  }

  function bodyBlock(rows) {
    var height = 70;
    var latest = rows.length ? Number(rows[rows.length - 1].weight_lb) : 0;
    var bmiText = latest ? "BMI " + tools().bmi(latest, height) + " at a 70 inch height. Change the height in the calculator above for your number." : "";
    return '<section class="card" id="body"><h2>Body stats</h2>' + drawChart(rows) +
      "<p>" + bmiText + "</p>" +
      '<form id="body-form"><label>Weight today (lb) <input name="weight_lb" type="number" min="50" max="700" step="0.1" required></label>' +
      '<button class="btn btn-navy" type="submit">Save weigh-in</button></form></section>';
  }

  function paintQr() {
    if (typeof qrcode !== "function") return;
    document.querySelectorAll(".mini-qr").forEach(function (slot) {
      var url = site().siteOrigin() + "/staff/verify.html?t=" + encodeURIComponent(slot.dataset.token);
      var qr = qrcode(0, "M");
      qr.addData(url);
      qr.make();
      slot.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true, alt: "Pass QR code" });
    });
  }

  function wireCommon() {
    wireCalculator();
    wireTimer();
    paintQr();
    if (!document.body.dataset.icsBound) {
      document.body.dataset.icsBound = "1";
      document.body.addEventListener("click", function (event) {
        var ics = event.target.closest("[data-ics]");
        if (ics) download("rockys-event.ics", ics.dataset.ics, "text/calendar");
      });
    }
  }

  function wireSignedIn(me, foods, workouts) {
    document.getElementById("sign-out").addEventListener("click", function () { auth().signOut(); });
    document.getElementById("profile-form").addEventListener("submit", async function (event) {
      event.preventDefault();
      var data = new FormData(event.target);
      if (!data.get("consent")) return;
      var heard = data.get("heard_about");
      var row = {
        id: me.id,
        name: String(data.get("name") || "").trim(),
        email: String(data.get("email") || me.email || "").trim().toLowerCase(),
        phone: String(data.get("phone") || "").trim() || null,
        goals: String(data.get("goals") || "").trim() || null,
        heard_about: heard && heard !== "Choose one" ? heard : null,
        marketing_opt_in: !!data.get("marketing_opt_in"),
        consent_at: new Date().toISOString(),
        last_login: new Date().toISOString()
      };
      var result = await auth().rest("rockys_members?on_conflict=id", {
        method: "POST",
        prefer: "resolution=merge-duplicates,return=minimal",
        body: row
      });
      document.getElementById("profile-status").textContent = result.ok ? "Saved." : "Could not save that profile yet.";
    });
    var foodList = document.getElementById("food-list");
    function paintFood(rows) {
      var total = rows.reduce(function (sum, row) { return sum + Number(row.calories); }, 0);
      foodList.innerHTML = rows.map(function (row) {
        return "<li>" + esc(row.name) + " · " + row.calories + " cal</li>";
      }).join("") + (rows.length ? "<li><strong>" + total + " calories today</strong></li>" : "");
    }
    if (foodList) paintFood(foods);
    var foodFormEl = document.getElementById("food-form");
    if (foodFormEl) foodFormEl.addEventListener("submit", async function (event) {
      event.preventDefault();
      var data = new FormData(event.target);
      var row = {
        user_id: me.id,
        eaten_on: today(),
        name: String(data.get("name")),
        calories: Number(data.get("calories")),
        protein_g: Number(data.get("protein_g") || 0),
        carbs_g: Number(data.get("carbs_g") || 0),
        fat_g: Number(data.get("fat_g") || 0)
      };
      var result = await auth().rest("rockys_food_logs", { method: "POST", body: row });
      if (result.ok && result.data && result.data[0]) {
        foods.unshift(result.data[0]);
        paintFood(foods);
        event.target.reset();
      }
    });
    var pr = document.getElementById("pr-list");
    function paintWork(rows) {
      var best = {};
      rows.forEach(function (row) {
        var key = row.exercise.toLowerCase();
        if (!best[key] || Number(row.weight_lb) > Number(best[key].weight_lb)) best[key] = row;
      });
      pr.innerHTML = "<h3>Personal records</h3><ul class=\"plain-list\">" +
        Object.keys(best).map(function (key) {
          return "<li>" + esc(best[key].exercise) + " · " + best[key].weight_lb + " lb</li>";
        }).join("") + "</ul>";
      document.getElementById("workout-list").innerHTML = rows.slice(0, 12).map(function (row) {
        return "<li>" + esc(row.exercise) + " · " + row.sets + "x" + row.reps + " @ " + row.weight_lb + " lb</li>";
      }).join("");
    }
    if (pr) paintWork(workouts);
    var workoutFormEl = document.getElementById("workout-form");
    if (workoutFormEl) workoutFormEl.addEventListener("submit", async function (event) {
      event.preventDefault();
      var data = new FormData(event.target);
      var row = {
        user_id: me.id,
        trained_on: today(),
        exercise: String(data.get("exercise")),
        sets: Number(data.get("sets")),
        reps: Number(data.get("reps")),
        weight_lb: Number(data.get("weight_lb"))
      };
      var result = await auth().rest("rockys_workouts", { method: "POST", body: row });
      if (result.ok && result.data && result.data[0]) {
        workouts.unshift(result.data[0]);
        paintWork(workouts);
        event.target.reset();
      }
    });
    document.getElementById("body-form").addEventListener("submit", async function (event) {
      event.preventDefault();
      var weight = Number(new FormData(event.target).get("weight_lb"));
      await auth().rest("rockys_body_stats?on_conflict=user_id,measured_on", {
        method: "POST",
        prefer: "resolution=merge-duplicates,return=minimal",
        body: { user_id: me.id, measured_on: today(), weight_lb: weight }
      });
      location.reload();
    });
    document.getElementById("schedule").addEventListener("click", async function (event) {
      var remove = event.target.closest("[data-unsave]");
      var rsvp = event.target.closest("[data-rsvp]");
      var status = document.getElementById("schedule-status");
      if (remove) {
        await auth().rest("rockys_saved_items?id=eq." + remove.dataset.unsave, { method: "DELETE", prefer: "return=minimal" });
        remove.closest("li").remove();
      }
      if (rsvp) {
        var result = await auth().rest("rockys_member_rsvps?on_conflict=user_id,event_id", {
          method: "POST",
          prefer: "resolution=merge-duplicates,return=minimal",
          body: { user_id: me.id, event_id: rsvp.dataset.rsvp, event_title: rsvp.dataset.title, guests: 1 }
        });
        status.textContent = result.ok ? "RSVP saved." : "Could not save that RSVP.";
      }
    });
  }

  function wireSignedOut() {
    document.getElementById("sign-google").addEventListener("click", function () {
      auth().signInProvider("google").catch(showSignError);
    });
    document.getElementById("sign-facebook").addEventListener("click", function () {
      auth().signInProvider("facebook").catch(showSignError);
    });
    document.getElementById("magic-link").addEventListener("submit", async function (event) {
      event.preventDefault();
      var status = document.getElementById("magic-status");
      try {
        await auth().sendMagicLink(new FormData(event.target).get("email"));
        status.textContent = "Check your email for the sign-in link.";
      } catch (err) {
        status.textContent = err.message;
      }
    });
    wireCommon();
  }

  function showSignError(err) {
    var root = document.getElementById("account-root");
    root.innerHTML = signedOut(err.message || "Sign-in did not start");
    wireSignedOut();
  }

  async function boot() {
    if (document.body.dataset.page !== "account") return;
    var root = document.getElementById("account-root");
    try {
      await auth().handleRedirect();
    } catch (err) {
      root.innerHTML = signedOut(err.message);
      wireSignedOut();
      return;
    }
    if (auth().user()) await renderSignedIn();
    else {
      root.innerHTML = signedOut("");
      wireSignedOut();
    }
  }

  document.addEventListener("DOMContentLoaded", boot);
  if (window.RockysAuth) {
    window.RockysAuth.onChange(function () {
      if (document.body.dataset.page === "account") boot();
    });
  }
})();
