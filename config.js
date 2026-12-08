/* Rocky's Gym & Fitness — site configuration.
   Change this file when connecting Supabase, Square, or a custom domain.
   PLACEHOLDER values are not live credentials. Do not put the staff password
   or the Square webhook secret in this file. Those live only as Edge Function
   secrets. See SETUP.md. */
window.ROCKYS_CONFIG = {
  /* Public site origin, no trailing slash.
     PLACEHOLDER if you use a custom domain instead of GitHub Pages. */
  siteUrl: "https://platinum00001.github.io/rockys-gym",

  /* PLACEHOLDER until the Supabase project exists. */
  supabaseUrl: "https://YOUR_PROJECT.supabase.co",

  /* Anon or publishable key. PLACEHOLDER. Never put the service role key here. */
  supabaseAnonKey: "YOUR_SUPABASE_ANON_KEY",

  /* true lets the day-pass QR flow run in this browser without a card charge.
     Set to false before launch, and set the DEMO_MODE function secret to false. */
  demoMode: true,

  /* "24h" or "end_of_business_day".
     Must match the PASS_EXPIRY_RULE Edge Function secret.
     24h = expires 24 hours after purchase.
     end_of_business_day = expires at that day's closing time
     (or the next closing time if the pass is bought after close).
     Week passes always last 7 days. */
  passExpiryRule: "24h",

  /* Square Payment Link URLs. Leave "" until Rocky's Square account exists.
     Each one opens in a new tab. Day and week links should charge the same
     cents as DAY_PASS_CENTS and WEEK_PASS_CENTS (see SETUP.md). */
  squareLinks: {
    dayPass: "",
    weekPass: "",
    monthly: "",
    monthlyEft: "",
    monthlyDiscount: "",
    boxingAdult: "",
    boxingYouth: "",
    boxingAccess: "",
    keyTag: "",
    tanningDay: "",
    tanningUnlimited: ""
  },

  /* PLACEHOLDER. Paste the Google review URL when you have it.
     Until then the site links to a Google search for the gym. */
  googleReviewUrl: "",

  facebookUrl: "https://www.facebook.com/2285544568377696",

  /* No official account was found. Leave "" until one exists. */
  instagramUrl: "",
  tiktokUrl: "",

  maps: {
    google: "https://www.google.com/maps/search/?api=1&query=610+East+Falmouth+Highway%2C+East+Falmouth%2C+MA+02536",
    apple: "https://maps.apple.com/place?place-id=I675ADE6E81266B00",
    osm: "https://www.openstreetmap.org/?mlat=41.57693&mlon=-70.552226#map=17/41.57693/-70.552226"
  }
};
