export const COPY = {
  app: {
    name: "PakEV Trips",
    tagline: "Plan your trip. Know where to charge.",
    shortDescription:
      "See how far your electric car or bike can really go in Pakistan, where to stop and charge, and what to do if power runs low.",
    disclaimer: "This is an estimate, not a guarantee.",
  },
  nav: {
    skipToContent: "Skip to main content",
    homeLabel: "PakEV Trips home",
    primaryNavLabel: "Main menu",
    mobileMenuLabel: "Mobile menu",
    openMenuLabel: "Open menu",
    closeMenuLabel: "Close menu",
    howItWorks: "How it works",
    features: "Features",
    destinations: "Destinations",
    themeToggleLabel: "Switch light or dark look",
    themeLight: "Light mode",
    themeDark: "Dark mode",
    offlineReadyBadge: "Works offline in Pakistan",
  },
  hero: {
    eyebrow: "Built for Pakistan roads",
    title: "Plan your trip. Know where to charge.",
    subtitle:
      "See your real EV range, charging stops, and danger spots across Pakistan before you drive.",
    secondaryNote: "Free to use. Built for phones and weak internet.",
    sampleCard: {
      badge: "Sample trip result",
      resultHeadline: "Lahore to Naran: 3 charging stops, about 5h 40m",
      stopsLine: "Stops: Bhera (M-2) · Islamabad · Mansehra",
      vehicleLine: "BYD Atto 3 · Leave at 90% charge",
      chargeLabel: "Arrival battery",
      healthLabel: "Battery health",
      planBHint: "Tip: Carry a 16A wall cable for mountain guest houses.",
    },
  },
  buttons: {
    startTripCheck: "Plan my trip",
    planTrip: "Plan my trip",
    backToHome: "Back to home",
    back: "Back",
    changeVehicle: "Change vehicle",
    viewStops: "See charging stops",
    viewPlanB: "See Plan B",
    unavailable: "Not ready",
    tryAgain: "Try again",
    close: "Close",
    resetSearch: "Clear search",
    gotIt: "Got it",
    openBackupAdvice: "See backup tips",
    showSavedMessage: "Show saved message",
  },
  sections: {
    howItWorks: {
      title: "How it works",
      subtitle: "Three simple steps before you start driving.",
      steps: [
        {
          step: "1",
          title: "Pick your EV and battery",
          description:
            "Choose your car, e-bike, or EV rickshaw and enter your battery charge and health.",
        },
        {
          step: "2",
          title: "Pick start and destination",
          description:
            "Enter a city, mountain spot, or family home anywhere from Karachi to Hunza.",
        },
        {
          step: "3",
          title: "See stops and Plan B",
          description:
            "Check your real driving range, where to charge, danger warnings, and backup spots.",
        },
      ],
    },
    features: {
      title: "Everything you need for worry-free EV travel",
      subtitle: "Simple tools made for Pakistani highways, city traffic, and mountain climbs.",
      items: [
        {
          id: "real-range",
          title: "Real range, not brochure claims",
          description:
            "Adjusts distance for battery health, highway speed, and everyday Pakistan driving.",
        },
        {
          id: "charging-stops",
          title: "Clear charging stops",
          description:
            "Find working fast and slow plugs on motorways, major cities, and northern highways.",
        },
        {
          id: "danger-zones",
          title: "Early danger warnings",
          description:
            "Spot long gaps with no chargers, steep climbs, and cold weather before you leave.",
        },
        {
          id: "plan-b",
          title: "Practical Plan B backups",
          description: "Get backup choices like hotel wall plugs, nearby towns, and recovery help.",
        },
        {
          id: "hills-weather",
          title: "Hill and weather checks",
          description:
            "Accounts for mountain climbs to Murree or Naran, summer AC, and winter heating.",
        },
        {
          id: "mobile-offline",
          title: "Fast on weak mobile internet",
          description:
            "Light pages and built-in Pakistan data work smoothly even when signal drops.",
        },
      ],
    },
    destinations: {
      title: "Popular EV-friendly destinations",
      subtitle:
        "Preview Pakistani cities and mountain stops loaded in our database. Full trip routes open next.",
      vehiclesReadyLabel: "EVs ready",
      chargersMappedLabel: "Charging stops",
      destinationsLoadedLabel: "Destinations",
      elevationUnit: "m high",
      winterLowPrefix: "Winter low",
      tempUnit: "°C",
      chargerSingular: "charging stop nearby",
      chargerPlural: "charging stops nearby",
      noChargerLabel: "No fast stop in town — check hotel plugs nearby",
      fastBadge: "Fast stop",
      slowBadge: "Slow / wall plug",
      categories: {
        city: "City",
        mountain: "Mountain",
        motorway_hub: "Motorway",
      },
    },
    finalCta: {
      title: "Ready to see how far your EV can really go?",
      subtitle:
        "All Pakistani vehicles, charging stops, and destination data are ready. Interactive trip routing arrives in Phase 2.",
      note: "Simple English, big buttons, and honest range numbers.",
    },
  },
  batteryGauge: {
    chargeLabel: "Battery charge",
    healthLabel: "Battery health",
    lowChargeNote: "Low battery — plan a charging stop soon.",
    healthyNote: "Battery health looks good.",
  },
  emptyState: {
    defaultTitle: "Nothing to show yet",
    defaultMessage: "Try a different search or clear your filters.",
  },
  rating: {
    labelPrefix: "Rated",
    outOfFive: "out of 5",
  },
  status: {
    operational: "Working",
    limited: "Check first",
    planned: "Coming soon",
    offline: "Not working",
  },
  vehicleCategories: {
    car: "Car",
    bike: "E-Bike",
    rickshaw: "EV Rickshaw",
    van: "Van",
  },
  footer: {
    copyright: "PakEV Trips",
    note: "Clear trip help for electric drivers across Pakistan.",
  },
  errors: {
    genericTitle: "Something went wrong",
    genericMessage: "We could not load this right now. Please try again.",
  },
  planPlaceholder: {
    badge: "Coming next",
    title: "Trip planner is coming soon",
    subtitle:
      "We are finishing real range math, charging stops, and backup Plan B advice for roads across Pakistan.",
  },
  destinationDetail: {
    regionLabel: "Region",
    altitudeLabel: "Altitude",
    bestSeasonLabel: "Best season",
    winterLowLabel: "Winter low",
    evScoreLabel: "EV readiness",
    scoreOutOfHundred: "/ 100",
    viewHint: "See details",
  },
  designSystem: {
    title: "PakEV Trips Design System",
    subtitle:
      "Hidden preview of every reusable piece in light and dark look. Made for easy reading and big phone taps.",
    lightModeHeading: "Light mode",
    darkModeHeading: "Dark mode",
    buttonsTitle: "Buttons & Tags",
    buttonsDescription: "One main button, calm secondary buttons, and clear status tags.",
    badgeGreen: "Working",
    badgeOrange: "Steep climb",
    badgeMuted: "M-2 Motorway",
    inputsTitle: "Form inputs",
    inputsDescription: "Big tap areas for vehicle pickers, battery sliders, and place search.",
    inputLabel: "Start city or town",
    inputPlaceholder: "Type Islamabad, Lahore, or Murree",
    selectLabel: "Pick your EV",
    selectPlaceholder: "Choose a car or bike",
    selectOptions: [
      { value: "byd-atto-3", label: "BYD Atto 3 (SUV)" },
      { value: "mg-zs-ev", label: "MG ZS EV (SUV)" },
      { value: "jolta-ebike", label: "Jolta JE-70L (E-Bike)" },
    ],
    sliderLabel: "Battery charge when you leave",
    tabsTitle: "Tabs, Popup & Notice",
    tabsDescription: "Switch trip views, open backup tips, and show quick notices.",
    tabOverview: "Trip overview",
    tabStops: "Charging stops",
    tabPlanB: "Plan B",
    tabOverviewBody: "Islamabad to Murree is 65 km with a steady mountain climb.",
    tabStopsBody: "Charge at Zero Point before climbing, or plug in overnight at Jhika Gali.",
    tabPlanBBody: "Keep a 16A travel cable in your car for hotel or tea-stall wall sockets.",
    dialogTitle: "What to do if battery gets low",
    dialogDescription: "Simple steps to stay safe on mountain or highway trips.",
    dialogBody:
      "Slow down to 70 km/h, turn down AC or heat, and stop at the nearest town or petrol pump for a 220V wall socket top-up.",
    toastTitle: "Trip draft saved",
    toastDescription: "Your vehicle and battery charge are ready.",
    gaugeTitle: "Battery Gauge & Rating",
    gaugeDescription: "Animated battery picture showing charge and health, plus stop ratings.",
    gaugeChargeLabel: "Charge",
    gaugeHealthLabel: "Health",
    loadingTitle: "Loading Boxes & Empty State",
    loadingDescription: "Calm loading boxes while slow phone internet loads your trip.",
    emptyTitle: "No charging stops found nearby",
    emptyMessage: "Try a wider search area or look for wall-plug stops.",
    ratingSampleLabel: "Bhera Service Area rating",
  },
} as const;

export type AppCopy = typeof COPY;
