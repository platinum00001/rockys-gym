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
    email: "rockquality@comcast.net",
    openedYear: 2006,
    lat: 41.57693,
    lng: -70.552226,
    facebookBlurb: "Old school meets new school. Tons of weight to help you reach a goal. Hammer Strength, Matrix, Cybex, cardio, and more."
  },

  hours: {
    timezone: "America/New_York",
    holidayNote: "Open 365 days a year, with half days on holidays.",
    days: [
      { id: "mon", label: "Monday", open: "05:00", close: "21:00" },
      { id: "tue", label: "Tuesday", open: "05:00", close: "21:00" },
      { id: "wed", label: "Wednesday", open: "05:00", close: "21:00" },
      { id: "thu", label: "Thursday", open: "05:00", close: "21:00" },
      { id: "fri", label: "Friday", open: "05:00", close: "21:00" },
      { id: "sat", label: "Saturday", open: "06:00", close: "19:00" },
      { id: "sun", label: "Sunday", open: "06:00", close: "18:00" }
    ]
  },

  /* squareKey matches a key in config.js squareLinks. */
  prices: [
    {
      id: "day",
      name: "Day pass",
      amount: "$15",
      cents: 1500,
      period: "one day",
      blurb: "Open gym for the day. You get a QR pass after you pay.",
      squareKey: "dayPass",
      passType: "day"
    },
    {
      id: "week",
      name: "Week pass",
      amount: "$30",
      cents: 3000,
      period: "7 days",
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
      blurb: "No contract. Pay as you go.",
      squareKey: "monthly"
    },
    {
      id: "eft",
      name: "Monthly with auto-pay",
      amount: "$30",
      cents: 3000,
      period: "per month",
      blurb: "A lower monthly rate when dues draft automatically.",
      squareKey: "monthlyEft"
    },
    {
      id: "discount",
      name: "Discounted monthly",
      amount: "$28",
      cents: 2800,
      period: "per month",
      blurb: "Seniors, military, medical field, students, and people in recovery.",
      squareKey: "monthlyDiscount"
    },
    {
      id: "boxing-adult",
      name: "Boxing Club, adults",
      amount: "$70",
      cents: 7000,
      period: "per month",
      blurb: "Adult boxing at Rocky's Boxing Club.",
      squareKey: "boxingAdult"
    },
    {
      id: "boxing-youth",
      name: "Boxing Club, 16 and under",
      amount: "$55",
      cents: 5500,
      period: "per month",
      blurb: "Youth boxing, 16 and under.",
      squareKey: "boxingYouth"
    },
    {
      id: "boxing-access",
      name: "Boxing monthly access",
      amount: "$35",
      cents: 3500,
      period: "per month",
      blurb: "Monthly access with the boxing club.",
      squareKey: "boxingAccess"
    },
    {
      id: "key-tag",
      name: "Key tag",
      amount: "$5",
      cents: 500,
      period: "one time",
      blurb: "One-time tag for the door. Required for everyone.",
      squareKey: "keyTag"
    }
  ],

  classes: [
    {
      id: "boxing",
      name: "Boxing",
      days: ["Mon", "Wed", "Fri"],
      time: "",
      timeNote: "",
      summary: "Youth and adult boxing, private lessons, and strength and conditioning in the second-floor studio. Rocky and Brian McCutcheon coach. Call or stop by for the start time.",
      confirmed: false
    },
    {
      id: "muay-thai",
      name: "Muay Thai",
      days: ["Mon", "Wed", "Fri"],
      time: "",
      timeNote: "",
      summary: "Youth and adult Muay Thai with the boxing coaches. Call or stop by for the start time.",
      confirmed: false
    },
    {
      id: "sizzle",
      name: "SIZZLE",
      days: ["Tue", "Thu"],
      time: "7:00 PM",
      timeNote: "",
      summary: "Women's dance fitness for 18 and over: hip-hop, Latin, burlesque, and street dance with Kelsey.",
      confirmed: true
    },
    {
      id: "open-gym",
      name: "Open gym",
      days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      time: "During open hours",
      timeNote: "",
      summary: "Weights, machines, and cardio whenever the doors are open.",
      confirmed: true
    }
  ],

  classNotes: [],

  trainers: [
    {
      id: "rocky",
      name: "Paul \"Rocky\" Rodriques",
      role: "Owner and head coach",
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
        "Coaches boxing at the club."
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
    }
  ],

  reviews: {
    summary: "Members write about the people, the prices, and the boxing.",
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
      src: "images/rockys-logo.jpg",
      width: 1200,
      height: 1256,
      alt: "Rocky's Gym & Fitness logo",
      caption: "Rocky's Gym & Fitness."
    },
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
      a: "Monday through Friday, 5:00 AM to 9:00 PM. Saturday, 6:00 AM to 7:00 PM. Sunday, 6:00 AM to 6:00 PM."
    },
    {
      q: "Are you open on holidays?",
      a: "Yes. The gym stays open 365 days, with half days on holidays, including for people in recovery and sober houses."
    },
    {
      q: "Is there a contract?",
      a: "No contracts. Pay as you go. Call the desk if you need to stop auto-pay."
    },
    {
      q: "How does the key tag work?",
      a: "A key tag is $5 once, and everyone needs one for the door."
    },
    {
      q: "Can I bring a guest?",
      a: "Yes. Request a free first visit and the desk will set it up, or call (508) 444-6421."
    },
    {
      q: "How old do I have to be?",
      a: "Boxing has a rate for 16 and under. SIZZLE is 18 and over. Call the desk about younger kids on the gym floor."
    },
    {
      q: "When is boxing?",
      a: "Group boxing and Muay Thai run Monday, Wednesday, and Friday. Call or stop by for current class times. SIZZLE is Tuesday and Thursday at 7:00 PM."
    },
    {
      q: "Do you have showers and parking?",
      a: "Yes. Locker rooms include a women's locker room called the Pink Ladies, and hot showers. The water heater was repaired in September 2026. There is an outdoor parking lot."
    },
    {
      q: "Do you help people in recovery?",
      a: "The discounted monthly rate is $28 for people in recovery, along with seniors, military, the medical field, and students. Rocky keeps the doors open on holidays for people in recovery and sober houses, and the gym has a long history with Gosnold groups."
    },
    {
      q: "Can I rent a U-Haul here?",
      a: "The gym is a U-Haul rental location with self-checkout by a QR code posted inside. Use the code at the gym, not a copy on this website."
    },
    {
      q: "How do I reach the gym?",
      a: "Call (508) 444-6421 or email rockquality@comcast.net."
    }
  ],

  waiver: {
    version: "2026-12-08",
    title: "Visitor acknowledgment",
    placeholder: false,
    paragraphs: [
      "Training at Rocky's is physical. You agree to work within your limits and to follow direction from the coaches and the desk.",
      "Tell the desk about any injury or condition they should know before you start. In an emergency the gym will call the contact you list on this form.",
      "By signing, you confirm that you read this acknowledgment and that the name below is yours."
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
    "Cold drinks and vending",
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
