/**
 * Central editable assumptions for cost comparisons and emergency recovery numbers.
 * Update petrol price, fuel mileage, EV grid tariff, or recovery phone numbers here.
 */
export const TRIP_SETTINGS = {
  petrol: {
    defaultKmPerLiter: 12,
    defaultPricePkrPerLiter: 255,
    minKmPerLiter: 4,
    maxKmPerLiter: 35,
  },
  ev: {
    defaultPricePkrPerKwh: 85,
    homeSocketVoltageV: 220,
    homeSocketEfficiency: 0.9,
  },
  emergencyContacts: [
    {
      id: "motorway-police",
      label: "Motorway & Highway Helpline",
      number: "130",
      note: "For M-1, M-2, M-3, M-5 and major highways",
    },
    {
      id: "rescue-1122",
      label: "Emergency Rescue 1122",
      number: "1122",
      note: "Medical, fire, and emergency help across Punjab & KPK",
    },
    {
      id: "ev-flatbed-placeholder",
      label: "EV Flatbed Recovery (Placeholder)",
      number: "+92-300-0000000",
      note: "Replace with your insurer or verified flatbed tow number before traveling",
    },
  ],
} as const;
