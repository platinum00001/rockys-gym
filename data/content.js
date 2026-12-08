/* Editable gym facts. Prices, hours, classes, reviews, trainers, and FAQ live here.
   Events the public site shows come from Supabase. data/events.json is only the
   backup list used when Supabase cannot be reached. Do not invent new prices
   or quotes in page HTML — edit this file. */
window.ROCKYS_CONTENT = {
  business: {
    name: "Rocky's Gym & Fitness",
    boxingName: "Rocky's Boxing Club",
    motto: "Respect All, Fear None",
    owner: "Paul \"Rocky\" Rodriques",
    street: "610 East Falmouth Highway",
    streetLine: "610 East Falmouth Highway (Route 28)",
    city: "East Falmouth",
    region: "MA",
    postalCode: "02536",
    phone: "(508) 444-6421",
    phoneTel: "+15084446421",
    /* PLACEHOLDER — confirm this is the inbox Rocky wants on the site. */
    email: "rockquality@comcast.net",
    emailConfirmed: false,
    /* PLACEHOLDER — an older article listed this number. Not used as the main phone. */
    legacyPhone: "(508) 540-0018",
    openedYear: 2006,
    lat: 41.57693,
    lng: -70.552226,
    facebookBlurb: "Old school meets new school. Tons of weight to help you reach a goal. Hammer Strength, Matrix, Cybex, cardio, and more."
  },

  hours: {
    timezone: "America/New_York",
    /* Weekday hours match every listing. Weekend hours below are the Facebook
       page hours. Other directories say Saturday and Sunday 7:00 AM – 7:00 PM. */
    weekendNote: "Weekend hours need Rocky's confirmation. This page shows the Facebook hours (Saturday 6:00 AM – 7:00 PM, Sunday 6:00 AM – 6:00 PM). Some map listings say 7:00 AM – 7:00 PM both days.",
    holidayNote: "Open 365 days a year, with half days on holidays. The exact holiday clock times were not published.",
    days: [
      { id: "mon", label: "Monday", open: "05:00", close: "21:00" },
      { id: "tue", label: "Tuesday", open: "05:00", close: "21:00" },
      { id: "wed", label: "Wednesday", open: "05:00", close: "21:00" },
      { id: "thu", label: "Thursday", open: "05:00", close: "21:00" },
      { id: "fri", label: "Friday", open: "05:00", close: "21:00" },
      {
        id: "sat",
        label: "Saturday",
        open: "06:00",
        close: "19:00",
        conflict: "Some listings say 7:00 AM – 7:00 PM."
      },
      {
        id: "sun",
        label: "Sunday",
        open: "06:00",
        close: "18:00",
        conflict: "Some listings say 7:00 AM – 7:00 PM."
      }
    ]
  },

  /* confirmed: false means do not treat the figure as final.
     squareKey matches a key in config.js squareLinks. */
  prices: [
    {
      id: "day",
      name: "Day pass",
      amount: "$15",
      cents: 1500,
      period: "one day",
      confirmed: false,
      confirmNote: "The 2025 draft site listed $15. A 2023 interview said $10. Both numbers are still in this file's note so the conflict stays visible.",
      blurb: "Open gym for the day. After a real Square payment, or in demo mode, you get a QR pass.",
      squareKey: "dayPass",
      passType: "day"
    },
    {
      id: "week",
      name: "Week pass",
      amount: "$30",
      cents: 3000,
      period: "7 days",
      confirmed: false,
      confirmNote: "Listed on the 2025 draft site.",
      blurb: "Seven days from the time of purchase.",
      squareKey: "weekPass",
      passType: "week"
    },
    {
      id: "month",
      name: "Monthly membership",
      amount: "$40",
      cents: 4000,
      period: "per month",
      confirmed: false,
      confirmNote: "Listed on the 2025 draft as the 2025 gym membership price. A 2023 interview said $25 with no contract.",
      blurb: "No-contract, pay as you go. That is Rocky's stated approach.",
      squareKey: "monthly"
    },
    {
      id: "eft",
      name: "Monthly with auto-pay",
      amount: "$30",
      cents: 3000,
      period: "per month",
      confirmed: false,
      confirmNote: "Listed on the 2025 draft as the EFT price.",
      blurb: "A lower monthly rate when dues are drafted automatically.",
      squareKey: "monthlyEft"
    },
    {
      id: "discount",
      name: "Discounted monthly",
      amount: "$28",
      cents: 2800,
      period: "per month",
      confirmed: false,
      confirmNote: "2025 draft price for seniors, military, medical field, students, and recovery. Bring whatever proof the desk asks for — the exact ID rule was not published.",
      blurb: "Seniors, military, medical field, students, and people in recovery.",
      squareKey: "monthlyDiscount"
    },
    {
      id: "boxing-adult",
      name: "Boxing Club, adults",
      amount: "$70",
      cents: 7000,
      period: "per month",
      confirmed: false,
      confirmNote: "Posted for October 1, 2026.",
      blurb: "Adult boxing at Rocky's Boxing Club.",
      squareKey: "boxingAdult"
    },
    {
      id: "boxing-youth",
      name: "Boxing Club, 16 and under",
      amount: "$55",
      cents: 5500,
      period: "per month",
      confirmed: false,
      confirmNote: "Posted for October 1, 2026.",
      blurb: "Youth boxing. The age line in the post was 16 and under.",
      squareKey: "boxingYouth"
    },
    {
      id: "boxing-access",
      name: "Boxing monthly access",
      amount: "$35",
      cents: 3500,
      period: "per month",
      confirmed: false,
      confirmNote: "PLACEHOLDER. The October 1, 2026 post listed \"Monthly Access\" at $35 and did not say what it includes. It may be a gym add-on. Do not describe it as a full membership until Rocky says so.",
      blurb: "Listed next to the boxing rates. Meaning still needs Rocky's OK.",
      squareKey: "boxingAccess"
    },
    {
      id: "key-tag",
      name: "Key tag",
      amount: "$5",
      cents: 500,
      period: "one time",
      confirmed: false,
      confirmNote: "The October 1, 2026 boxing post said a key tag is required for everyone.",
      blurb: "One-time tag for door access.",
      squareKey: "keyTag"
    },
    {
      id: "tan-day",
      name: "Tanning day pass",
      amount: "$12",
      cents: 1200,
      period: "one day",
      confirmed: false,
      confirmNote: "Listed on the 2025 draft site.",
      blurb: "A single tanning visit.",
      squareKey: "tanningDay"
    },
    {
      id: "tan-unlimited",
      name: "Unlimited tanning",
      amount: "$75",
      cents: 7500,
      period: "see the desk",
      confirmed: false,
      confirmNote: "Listed on the 2025 draft site. The billing period (month or package) was not spelled out.",
      blurb: "Unlimited tanning. Confirm the term at the desk.",
      squareKey: "tanningUnlimited"
    }
  ],

  classes: [
    {
      id: "boxing",
      name: "Boxing",
      days: ["Mon", "Wed", "Fri"],
      time: "",
      timeNote: "PLACEHOLDER. Group classes are Monday, Wednesday, and Friday. Start times were not published.",
      ages: "Youth and adult",
      lead: "Brian McCutcheon and Evan",
      where: "Second-floor boxing studio with a ring",
      summary: "Youth and adult boxing, private lessons, and strength and conditioning, with positive mentorship.",
      confirmed: false
    },
    {
      id: "muay-thai",
      name: "Muay Thai",
      days: ["Mon", "Wed", "Fri"],
      time: "",
      timeNote: "PLACEHOLDER. Muay Thai is part of the boxing club. A separate clock time was not published, so it is listed on the same Monday / Wednesday / Friday pattern until Rocky sets one.",
      ages: "Ask the desk",
      lead: "Boxing club coaches",
      where: "Boxing studio",
      summary: "Striking classes under the boxing club.",
      confirmed: false
    },
    {
      id: "sizzle",
      name: "SIZZLE",
      days: ["Tue", "Thu"],
      time: "7:00 PM",
      timeNote: "",
      ages: "18+",
      lead: "Kelsey",
      where: "Dance space",
      summary: "Women's dance fitness: hip-hop, Latin, burlesque, and street dance. Started June 2026.",
      confirmed: true
    },
    {
      id: "open-gym",
      name: "Open gym",
      days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      time: "During open hours",
      timeNote: "",
      ages: "A minimum age was not published",
      lead: "Floor staff",
      where: "Main floor",
      summary: "Weights, machines, and cardio whenever the doors are open.",
      confirmed: true
    }
  ],

  classNotes: [
    "A 2023 profile also listed yoga, aerobics, and punching-bag classes. They are not on the grid until someone confirms they are still on the schedule.",
    "The unpublished draft site showed Hip Hop Groove, Pump It Up, Zumba, Full Body Strength, Power Fight, and Fight Endurance with $15 buttons. Those names match a website template, so they are not listed here."
  ],

  trainers: [
    {
      id: "rocky",
      name: "Paul \"Rocky\" Rodriques",
      role: "Owner",
      photo: "images/rocky-portrait.jpg",
      photoAlt: "Paul Rocky Rodriques in a black Rocky's Gym shirt, leaning on a bar in the weight room.",
      facts: [
        "Pro boxer, personal trainer, SAG actor, and real-estate agent.",
        "Retired after 25 years at the Steamship Authority.",
        "25-plus years sober as of 2023.",
        "Owns the building. The gym opened in 2006.",
        "His father was the first Cape Verdean police chief in Massachusetts."
      ],
      bio: ""
    },
    {
      id: "brian",
      name: "Brian McCutcheon",
      role: "Boxing coach",
      photo: "",
      photoAlt: "",
      facts: [
        "Ran Salty Dog Boxing at Rocky's in 2023.",
        "Trainer of Thomas \"Huck\" Huckemeyer."
      ],
      bio: ""
    },
    {
      id: "evan",
      name: "Evan",
      role: "Boxing coach",
      photo: "",
      photoAlt: "",
      facts: [
        "Named in a June 2026 Google review as a boxing coach.",
        "A last name, bio, and photo were not published."
      ],
      bio: ""
    },
    {
      id: "kelsey",
      name: "Kelsey",
      role: "SIZZLE instructor",
      photo: "",
      photoAlt: "",
      facts: [
        "Leads SIZZLE, the 18+ women's dance fitness class, Tuesday and Thursday at 7:00 PM."
      ],
      bio: ""
    },
    {
      id: "bobby",
      name: "Bobby",
      role: "Staff",
      photo: "",
      photoAlt: "",
      facts: [
        "Named in a January 2026 Google review.",
        "A last name and bio were not published."
      ],
      bio: ""
    }
  ],

  reviews: {
    summary: "Public directories in December 2026 did not agree on one score. Snapshots ranged from about 4.5 to 4.7 stars, with review counts from the low 30s to about 50. Apple Maps showed 5 positive ratings. Confirm the live Google profile before printing a single star number.",
    quotes: [
      {
        quote: "Great local gym. Nothing fancy but has everything you need for a great workout for a very reasonable price. They also offer a variety of different training options including boxing. Rockys is also a huge help to people in the recovery community. All the staff are wonderful!",
        name: "Freddie",
        source: "Google",
        when: "November 2026",
        stars: 4
      },
      {
        quote: "Evan is the best boxing coach ever! Within 1 hour, our group was able to master the basics and have the most fun while doing it. You must go to Rocky's gym for your first boxing class and bring friends!",
        name: "Google reviewer",
        source: "Google",
        when: "June 2026",
        stars: null
      },
      {
        quote: "Went for the gym and stayed for the people. Rocky, Bobby, and all the other workers are amazing. This place is what a gym should be.",
        name: "Google reviewer",
        source: "Google",
        when: "January 2026",
        stars: null
      },
      {
        quote: "Great gym and solid boxing area, with good prices for membership! Very supportive crew and has the 'old school' gym vibe to it, which I love!",
        name: "Google reviewer",
        source: "Google",
        when: "October 2025",
        stars: null
      },
      {
        quote: "Rockys Gym is a great place. It has become like a second family.",
        name: "Gary G.",
        source: "Yelp",
        when: "",
        stars: null
      },
      {
        quote: "Great gym and good atmosphere, I love the owners too. It is quiet and has all the right equipment a young or old whippersnapper would need",
        name: "Grace K.",
        source: "Yelp",
        when: "May 25, 2022",
        stars: null
      },
      {
        quote: "Wonderful part of the community, kind caring and helpful love to staff love the place",
        name: "Google reviewer",
        source: "Google",
        when: "November 2026",
        stars: null
      },
      {
        quote: "this is our favorite place to get U-Haul rental trucks... Rocky's is great to work with.",
        name: "Google reviewer",
        source: "Google",
        when: "November 2026",
        stars: null
      }
    ]
  },

  gallery: [
    {
      src: "images/gym-floor.jpg",
      width: 1495,
      height: 640,
      alt: "Wide view of the gym floor with cable machines, benches, plates, and flags along the far wall.",
      caption: "The main floor: free weights, machines, and cardio."
    },
    {
      src: "images/storefront-awning.jpg",
      width: 1229,
      height: 1229,
      alt: "Red awning over double doors that reads Welcome, Rocky's Gym and Fitness.",
      caption: "610 East Falmouth Highway."
    },
    {
      src: "images/weight-room.jpg",
      width: 1944,
      height: 1296,
      alt: "Squat racks and plates in the weight room, with a Boxing Club banner on the back wall.",
      caption: "Racks, plates, and the boxing club banner."
    },
    {
      src: "images/rocky-portrait.jpg",
      width: 1872,
      height: 1248,
      alt: "Paul Rocky Rodriques smiling in a Rocky's Gym shirt, hands on a bar in the gym.",
      caption: "Paul \"Rocky\" Rodriques."
    },
    {
      src: "images/dumbbells.jpg",
      width: 1944,
      height: 1296,
      alt: "A long rack of round dumbbells with exercise balls on shelves behind them.",
      caption: "Dumbbells on the floor."
    }
  ],

  faqs: [
    {
      q: "What time do you open?",
      a: "Monday through Friday the listings agree: 5:00 AM to 9:00 PM. Weekend hours on this site follow the Facebook page — Saturday 6:00 AM to 7:00 PM, Sunday 6:00 AM to 6:00 PM. Some map sites say 7:00 AM to 7:00 PM on both weekend days. Confirm the weekend clock before you rely on it."
    },
    {
      q: "Are you open on holidays?",
      a: "Yes. The gym stays open 365 days, with half days on holidays, including for people in recovery and sober houses. Exact holiday hours were not published."
    },
    {
      q: "Is there a contract?",
      a: "Rocky's stated approach is no contracts and pay as you go. A separate written cancellation policy was not published. Call the desk if you need to stop auto-pay."
    },
    {
      q: "How does the key tag work?",
      a: "An October 1, 2026 boxing post said a key tag costs $5 once and is required for everyone. Ask the desk whether that tag covers the whole gym or the boxing club."
    },
    {
      q: "Can I bring a guest?",
      a: "PLACEHOLDER. A written guest policy was not published. Use the free guest-pass request or call (508) 444-6421. A request is not a confirmed visit until the gym says so."
    },
    {
      q: "How old do I have to be?",
      a: "PLACEHOLDER. A general age rule for the gym floor was not published. Boxing posted a 16-and-under rate. SIZZLE is 18+."
    },
    {
      q: "When is boxing?",
      a: "Group boxing is Monday, Wednesday, and Friday. Start times were not published. SIZZLE is Tuesday and Thursday at 7:00 PM."
    },
    {
      q: "Do you have showers and parking?",
      a: "Yes. Locker rooms include a women's locker room called the Pink Ladies, and hot showers. The water heater was repaired in September 2026. There is an outdoor parking lot."
    },
    {
      q: "Do you help people in recovery?",
      a: "The gym has a long history of free or $5 workouts for people in recovery, including Gosnold groups, and Rocky keeps the doors open on holidays for that reason. The 2025 draft also listed a $28 recovery monthly rate. Ask the desk which of those is current."
    },
    {
      q: "Can I rent a U-Haul here?",
      a: "The gym is a U-Haul rental location with self-checkout by a QR code posted inside. Use the code at the gym, not a copy on this website."
    },
    {
      q: "Which phone number is current?",
      a: "Call (508) 444-6421. A 2023 article listed (508) 540-0018, which is probably an old number."
    },
    {
      q: "Which email should I use?",
      a: "PLACEHOLDER. The draft site listed rockquality@comcast.net. Confirm it before you send anything important."
    }
  ],

  waiver: {
    version: "placeholder-2026-12-08",
    title: "Visitor acknowledgment",
    /* Replace this whole text before the form is used for real. */
    placeholder: true,
    paragraphs: [
      "PLACEHOLDER. This is not Rocky's official waiver. Replace every paragraph in data/content.js (and bump waiver.version) before you ask anyone to sign.",
      "Until that text exists, this form only stores a note that the person read this placeholder and typed their name. It is not a finished liability release.",
      "The real waiver should be the one Rocky's own advisor writes. Do not treat this page as legal advice or as a signed release."
    ]
  },

  equipment: [
    "Free weights, squat racks, and a deadlift platform",
    "Rogue deadlift bar",
    "Hammer Strength, Matrix, Cybex, and Nautilus machines",
    "Treadmills and ellipticals",
    "Second-floor boxing studio with a ring",
    "Pink Ladies women's locker room and large locker rooms",
    "Hot showers",
    "Tanning",
    "Juice bar, cold drinks, and vending",
    "Flat-screen TVs",
    "Rocky's shirts sold at the gym",
    "Outdoor parking lot",
    "Air-purifier system added during the COVID period"
  ],

  press: [
    {
      title: "Cape Cod Times on Thomas \"Huck\" Huckemeyer",
      href: "https://eu.capecodtimes.com/story/sports/2023/07/20/thomas-huckemeyer-falmouth-wins-first-two-amateur-fights-43/70421620007/",
      detail: "July 20, 2023"
    },
    {
      title: "Amplify POC Cape Cod entrepreneur spotlight",
      href: "https://www.amplifypoccapecod.com/news/rockys-gym-entrepreneur-spotlight",
      detail: "March 13, 2023"
    },
    {
      title: "Stephanie in the Morning — Huck on boxing",
      href: "https://stephanieinthemorning.com/shows/huck-on-boxing-he-is-here-with-the-belts-to-prove-it-rocky-s-gym-has-new-xjcwuouawfy",
      detail: "Huck also appeared on the show in 2023. This link is the episode that covers newer programming at the gym."
    }
  ]
};
