export const COPY = {
  app: {
    name: "PakEV Trips",
    tagline: "Know how far your EV can really go in Pakistan.",
    shortDescription:
      "Plan city drives and mountain trips across Pakistan with real range estimates, charging stops, danger warnings, and a backup plan.",
    disclaimer: "This is an estimate, not a guarantee.",
  },
  nav: {
    skipToContent: "Skip to main content",
    homeLabel: "PakEV Trips home",
    themeToggleLabel: "Switch light or dark look",
    themeLight: "Light mode",
    themeDark: "Dark mode",
    offlineReadyBadge: "Works with built-in Pakistan data",
  },
  hero: {
    eyebrow: "Made for Pakistani roads",
    title: "Plan your EV trip without range worry",
    subtitle:
      "Pick your vehicle, enter your battery level, and see how far you can really drive — from Lahore to Karachi or up to Murree, Naran, and Hunza.",
    primaryAction: "Start trip check",
    secondaryNote: "No sign-up needed. Built for phones and slow internet.",
  },
  highlights: {
    sectionTitle: "What you get on every trip",
    items: [
      {
        id: "real-range",
        title: "Real range, not brochure claims",
        description:
          "We adjust your range for battery health, hills, AC or heater use, and outside temperature.",
      },
      {
        id: "charging-stops",
        title: "Clear charging stops",
        description:
          "See where you can plug in along the motorway, major cities, and northern highways.",
      },
      {
        id: "danger-zones",
        title: "Early danger warnings",
        description:
          "Spot long gaps with no chargers, steep mountain climbs, and cold weather before you leave.",
      },
      {
        id: "plan-b",
        title: "Simple Plan B if power runs low",
        description:
          "Get practical backup options like slow-charging spots, nearby towns, and recovery help.",
      },
    ],
  },
  preview: {
    sectionTitle: "Ready in our Pakistan database",
    sectionSubtitle:
      "Phase 1 sets up our vehicle list, charging stops, and popular routes. Trip maps and range math come next.",
    vehiclesLabel: "EVs supported",
    vehiclesHelper: "Cars, SUVs, e-bikes, and EV rickshaws common in Pakistan.",
    chargersLabel: "Charging stops mapped",
    chargersHelper: "Across M-2 Motorway, Lahore, Islamabad, Karachi, Multan, and the north.",
    routesLabel: "Popular routes",
    routesHelper: "City-to-city highways and mountain climbs.",
    sampleVehiclesTitle: "Sample vehicles ready to pick",
    sampleChargersTitle: "Sample charging stops in Pakistan",
    batteryUnit: "kWh battery",
    realRangeUnit: "km real range",
    powerUnit: "kW",
    planBPrefix: "Plan B:",
    estimateBadge: "Estimate preview",
    comingSoonBannerTitle: "Trip planner screen opens in Phase 2",
    comingSoonBannerText:
      "Right now, all vehicle data, charging stops, and design pieces are wired up and tested.",
  },
  status: {
    operational: "Working",
    limited: "Check first",
    planned: "Coming soon",
    offline: "Out of service",
  },
  vehicleCategories: {
    car: "Car",
    suv: "SUV",
    motorbike: "E-Bike",
    rickshaw: "EV Rickshaw",
  },
  footer: {
    copyright: "PakEV Trips",
    note: "Simple trip help for electric drivers across Pakistan.",
  },
  errors: {
    genericTitle: "Something went wrong",
    genericMessage: "We could not load this part right now. Please try again.",
    retryButton: "Try again",
  },
} as const;

export type AppCopy = typeof COPY;
