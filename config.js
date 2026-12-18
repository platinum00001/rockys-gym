/* Rocky's Gym & Fitness — site configuration.
   Change this file when connecting Supabase, Square, or a custom domain.
   PLACEHOLDER values are not live credentials. Do not put the staff password
   or the Square webhook secret in this file. Those live only as Edge Function
   secrets. See SETUP.md. */
window.ROCKYS_CONFIG = {
  /* Public site origin, no trailing slash.
     PLACEHOLDER if you use a custom domain instead of GitHub Pages. */
  siteUrl: "https://platinum00001.github.io/rockys-gym",

  /* Shared james-sites Supabase project. Gym objects are prefixed rockys_. */
  supabaseUrl: "https://oiousqgzqcjanikglkxl.supabase.co",

  /* Public anon key (safe to publish; RLS protects the data). Never put the service role key here. */
  supabaseAnonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9pb3VzcWd6cWNqYW5pa2dsa3hsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTIzMTI3NjEsImV4cCI6MjEwNzg4ODc2MX0.1xcTKCcgQPs5Xw-P_Rxq3rj9k3BdewGTElYZTMVsqIE",

  /* true lets the day-pass QR flow run in this browser without a card charge.
     Set to false before launch, and set the ROCKYS_DEMO_MODE function secret to false. */
  demoMode: true,

  /* "24h" or "end_of_business_day".
     Must match the ROCKYS_PASS_EXPIRY_RULE Edge Function secret.
     (legacy) Day passes now always expire at 11:59:59 PM Eastern on the calendar day of purchase.
     end_of_business_day = expires at that day's closing time
     (or the next closing time if the pass is bought after close).
     Week passes always last 7 days. */
  passExpiryRule: "24h",

  /* Square Payment Link URLs. Leave "" until Rocky's Square account exists.
     Each one opens in a new tab. Day and week links should charge the same
     cents as ROCKYS_DAY_PASS_CENTS and ROCKYS_WEEK_PASS_CENTS (see SETUP.md). */
  squareLinks: {
    dayPass: "",
    weekPass: "",
    monthly: "",
    monthlyEft: "",
    monthlyDiscount: "",
    boxingAdult: "",
    boxingYouth: "",
    boxingAccess: "",
    keyTag: ""
  },

  /* PLACEHOLDER. Paste the Google review URL when you have it.
     Until then the site links to a Google search for the gym. */
  googleReviewUrl: "",

  facebookUrl: "https://www.facebook.com/2285544568377696",

  /* Leave "" until an account exists. Empty links are not shown. */
  instagramUrl: "",
  tiktokUrl: "",
  youtubeUrl: "",

  maps: {
    google: "https://www.google.com/maps/search/?api=1&query=610+East+Falmouth+Highway%2C+East+Falmouth%2C+MA+02536",
    apple: "https://maps.apple.com/place?place-id=I675ADE6E81266B00",
    osm: "https://www.openstreetmap.org/?mlat=41.57693&mlon=-70.552226#map=17/41.57693/-70.552226"
  }
};
