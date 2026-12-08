/* Optional Supabase Auth. The rest of the site works when nobody is signed in.
   Google, Facebook, and email magic links use the PKCE flow. Providers are
   switched on in the Supabase dashboard. See SETUP.md. */
(function () {
  var STORAGE = "rockys_member_session";
  var VERIFIER = "rockys_pkce";
  var listeners = [];

  function site() { return window.RockysSite; }
  function cfg() { return site().config(); }

  function ready() { return site().supabaseReady(); }

  function base() { return site().supabaseBase(); }

  function readSession() {
    try { return JSON.parse(localStorage.getItem(STORAGE) || "null"); }
    catch (e) { return null; }
  }

  function writeSession(session) {
    if (session) localStorage.setItem(STORAGE, JSON.stringify(session));
    else localStorage.removeItem(STORAGE);
    listeners.forEach(function (fn) { fn(session); });
  }

  function user() {
    var session = readSession();
    return session && session.user ? session.user : null;
  }

  function redirectUrl() {
    return new URL(site().pageUrl("account.html"), location.href).href.split("?")[0].split("#")[0];
  }

  function randomVerifier() {
    var bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    var text = "";
    bytes.forEach(function (b) { text += String.fromCharCode(b); });
    return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  }

  async function challengeFor(verifier) {
    var digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
    var text = "";
    new Uint8Array(digest).forEach(function (b) { text += String.fromCharCode(b); });
    return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  }

  async function authHeaders(token) {
    return {
      apikey: cfg().supabaseAnonKey,
      Authorization: "Bearer " + (token || cfg().supabaseAnonKey),
      "Content-Type": "application/json"
    };
  }

  async function exchange(code) {
    var verifier = sessionStorage.getItem(VERIFIER) || "";
    var res = await fetch(base() + "/auth/v1/token?grant_type=pkce", {
      method: "POST",
      headers: await authHeaders(),
      body: JSON.stringify({ auth_code: code, code_verifier: verifier })
    });
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok) throw new Error(data.msg || data.error_description || data.error || "Sign-in did not finish");
    writeSession({
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: Date.now() + (Number(data.expires_in) || 3600) * 1000,
      user: data.user || null
    });
    sessionStorage.removeItem(VERIFIER);
    return data.user;
  }

  async function refresh() {
    var session = readSession();
    if (!session || !session.refresh_token) return null;
    var res = await fetch(base() + "/auth/v1/token?grant_type=refresh_token", {
      method: "POST",
      headers: await authHeaders(),
      body: JSON.stringify({ refresh_token: session.refresh_token })
    });
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok) {
      writeSession(null);
      return null;
    }
    writeSession({
      access_token: data.access_token,
      refresh_token: data.refresh_token || session.refresh_token,
      expires_at: Date.now() + (Number(data.expires_in) || 3600) * 1000,
      user: data.user || session.user
    });
    return readSession();
  }

  async function ensureFresh() {
    var session = readSession();
    if (!session) return null;
    if (session.expires_at && session.expires_at > Date.now() + 60000) return session;
    return refresh();
  }

  async function signInProvider(provider) {
    if (!ready()) throw new Error("Sign-in is not connected yet.");
    var verifier = randomVerifier();
    sessionStorage.setItem(VERIFIER, verifier);
    var challenge = await challengeFor(verifier);
    var url = base() + "/auth/v1/authorize?provider=" + encodeURIComponent(provider) +
      "&redirect_to=" + encodeURIComponent(redirectUrl()) +
      "&code_challenge=" + encodeURIComponent(challenge) +
      "&code_challenge_method=s256";
    location.href = url;
  }

  async function sendMagicLink(email) {
    if (!ready()) throw new Error("Sign-in is not connected yet.");
    var verifier = randomVerifier();
    sessionStorage.setItem(VERIFIER, verifier);
    var challenge = await challengeFor(verifier);
    var res = await fetch(base() + "/auth/v1/otp?redirect_to=" + encodeURIComponent(redirectUrl()), {
      method: "POST",
      headers: await authHeaders(),
      body: JSON.stringify({
        email: email,
        create_user: true,
        code_challenge: challenge,
        code_challenge_method: "s256"
      })
    });
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok) throw new Error(data.msg || data.error_description || data.error || "Could not send the email");
  }

  async function signOut() {
    var session = readSession();
    if (session && ready()) {
      try {
        await fetch(base() + "/auth/v1/logout", {
          method: "POST",
          headers: await authHeaders(session.access_token)
        });
      } catch (e) { /* local sign-out still happens */ }
    }
    writeSession(null);
  }

  async function handleRedirect() {
    var params = new URLSearchParams(location.search);
    var error = params.get("error_description") || params.get("error");
    if (error) {
      history.replaceState({}, "", location.pathname);
      throw new Error(error);
    }
    var code = params.get("code");
    if (!code) return null;
    var signedIn = await exchange(code);
    history.replaceState({}, "", location.pathname);
    return signedIn;
  }

  async function rest(path, options) {
    var opts = options || {};
    var session = await ensureFresh();
    if (!session) return { ok: false, status: 401, data: null };
    var res = await fetch(base() + "/rest/v1/" + path, {
      method: opts.method || "GET",
      headers: {
        apikey: cfg().supabaseAnonKey,
        Authorization: "Bearer " + session.access_token,
        "Content-Type": "application/json",
        Prefer: opts.prefer || "return=representation"
      },
      body: opts.body ? JSON.stringify(opts.body) : undefined
    });
    var data = null;
    if (res.status !== 204) data = await res.json().catch(function () { return null; });
    return { ok: res.ok, status: res.status, data: data };
  }

  function accessToken() {
    var session = readSession();
    return session ? session.access_token : "";
  }

  document.addEventListener("click", function (event) {
    var button = event.target.closest("[data-save-class]");
    if (!button || !window.RockysAuth) return;
    event.preventDefault();
    window.RockysAuth.saveClass(button.dataset.saveClass, button.dataset.saveTitle);
  });

  async function saveClass(id, title) {
    if (!user()) {
      location.href = site().pageUrl("account.html");
      return;
    }
    var result = await rest("rockys_saved_items?on_conflict=user_id,kind,item_key", {
      method: "POST",
      prefer: "resolution=merge-duplicates,return=minimal",
      body: { user_id: user().id, kind: "class", item_key: id, title: title }
    });
    var note = document.getElementById("save-note");
    if (!note) return;
    note.textContent = result.ok ? "Saved to My Rocky's." : "Sign in on My Rocky's to keep this class.";
  }

  window.RockysAuth = {
    ready: ready,
    user: user,
    accessToken: accessToken,
    onChange: function (fn) { listeners.push(fn); },
    signInProvider: signInProvider,
    sendMagicLink: sendMagicLink,
    signOut: signOut,
    handleRedirect: handleRedirect,
    rest: rest,
    redirectUrl: redirectUrl,
    saveClass: saveClass
  };
})();
