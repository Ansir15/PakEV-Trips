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
    closeLabel: "Close",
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
  batteryGauge: {
    chargeLabel: "Battery charge",
    healthLabel: "Battery health",
    lowChargeNote: "Low charge — plan a stop soon.",
    healthyNote: "Battery health looks good.",
  },
  emptyState: {
    defaultTitle: "Nothing to show here yet",
    defaultMessage: "Try changing your search or clearing filters.",
  },
  rating: {
    labelPrefix: "Rated",
    outOfFive: "out of 5",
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
  designSystem: {
    title: "PakEV Trips Design System",
    subtitle:
      "Hidden preview of every reusable UI block in light mode and dark mode. Built for simple reading and big phone taps.",
    lightModeHeading: "Light mode",
    darkModeHeading: "Dark mode",
    buttonsTitle: "Buttons & Badges",
    buttonsDescription: "One clear main button, calm secondary buttons, and soft status tags.",
    primaryButton: "Plan my trip",
    secondaryButton: "Change car",
    outlineButton: "View stops",
    accentButton: "View Plan B",
    disabledButton: "Unavailable",
    badgeGreen: "Working",
    badgeOrange: "Steep climb",
    badgeMuted: "Motorway M-2",
    inputsTitle: "Form controls",
    inputsDescription: "Large tap targets for vehicle pickers, battery sliders, and place search.",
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
    tabsTitle: "Tabs, Dialog & Toast",
    tabsDescription: "Switch trip views, open backup details, and confirm quick actions.",
    tabOverview: "Trip overview",
    tabStops: "Charging stops",
    tabPlanB: "Plan B",
    tabOverviewBody: "Islamabad to Murree is 65 km with a steady mountain climb.",
    tabStopsBody: "Top up at Zero Point before climbing, or plug in overnight at Jhika Gali.",
    tabPlanBBody: "Keep a portable 16A cable in the boot for hotel or tea-stall wall sockets.",
    dialogTrigger: "Open backup advice",
    dialogTitle: "What to do if battery gets low",
    dialogDescription: "Simple steps to stay safe on mountain or highway drives.",
    dialogBody:
      "Slow down to 70 km/h, turn off heavy AC or heater, and pull into the nearest town or petrol station for a 220V wall socket top-up.",
    dialogConfirm: "Got it",
    toastTrigger: "Show saved message",
    toastTitle: "Trip draft saved",
    toastDescription: "Your vehicle and battery level are ready.",
    gaugeTitle: "Battery Gauge & Rating",
    gaugeDescription: "Animated SVG gauge showing both charge and health, plus stop ratings.",
    gaugeChargeLabel: "Charge",
    gaugeHealthLabel: "Health",
    loadingTitle: "Loading Skeletons & Empty State",
    loadingDescription: "Calm placeholders while slow mobile internet loads route info.",
    emptyTitle: "No charging stops found nearby",
    emptyMessage: "Try widening your search area or checking slow wall-plug spots.",
    emptyAction: "Reset search",
    ratingSampleLabel: "Bhera Service Area rating",
  },
} as const;

export type AppCopy = typeof COPY;
