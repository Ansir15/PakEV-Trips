/**
 * Physics constants and empirical assumptions for the PakEV Trips range model.
 * Kept in one file for straightforward calibration and documentation.
 */
export const RANGE_PHYSICS = {
  /** Standard Earth gravitational acceleration (m/s^2). */
  GRAVITY_M_S2: 9.81,
  /** Sea-level standard air density at ~20 C (kg/m^3). */
  AIR_DENSITY_SEA_LEVEL_KG_M3: 1.225,
  /** Atmospheric scale height used for altitude air-density adjustment (m). */
  AIR_SCALE_HEIGHT_M: 8500,

  /** Tire rolling resistance coefficient for passenger EVs / vans on asphalt. */
  ROLLING_RESISTANCE_CAR: 0.0118,
  /** Higher rolling resistance for small-tire EV bikes and rickshaws. */
  ROLLING_RESISTANCE_LIGHT_EV: 0.015,

  /** Combined inverter + motor + gearbox drivetrain efficiency when accelerating/cruising. */
  DRIVETRAIN_EFFICIENCY: 0.84,
  /** Downhill regenerative braking power limit as a fraction of vehicle battery capacity (kW per kWh -> ~0.8C). */
  MAX_REGEN_C_RATE: 0.8,

  /** Average mass assumed per passenger including clothes/hand-carry (kg). */
  PASSENGER_WEIGHT_KG: 75,
  /** Luggage weights matching TripInput options (kg). */
  LUGGAGE_WEIGHT_KG: {
    light: 10,
    normal: 40,
    heavy: 90,
  },
  /** Roof rack extra mass (kg) and aerodynamic drag multiplier. */
  ROOF_RACK_WEIGHT_KG: 18,
  ROOF_RACK_CD_MULTIPLIER: 1.15,

  /** Baseline auxiliary electronics draw (BMS, lights, screens) in kW. */
  BASE_AUX_KW_CAR: 0.55,
  BASE_AUX_KW_LIGHT_EV: 0.06,
  /** Typical AC compressor draw when cooling in hot Pakistan weather (kW). */
  AC_COOLING_KW_MODERATE: 1.1,
  AC_COOLING_KW_HIGH: 1.9,
  /** Cabin heater draw below 12 C (resistive vs heat pump) in kW. */
  HEATER_KW_HEAT_PUMP: 1.1,
  HEATER_KW_RESISTIVE: 2.3,

  /** Cold-weather cell internal-resistance energy penalty thresholds. */
  COLD_THRESHOLD_C: 10,
  COLD_PENALTY_PER_DEG_C: 0.0085,
  MAX_COLD_PENALTY_FACTOR: 1.24,

  /** Speed profiles by road class & user driving style (km/h). Motorways capped at 120 km/h. */
  SPEED_PROFILES_KPH: {
    city: { relaxed: 40, normal: 50, fast: 60 },
    mixed: { relaxed: 70, normal: 80, fast: 90 },
    motorway: { relaxed: 100, normal: 110, fast: 120 },
  },
  MOTORWAY_MAX_KPH: 120,
  STEEP_GRADE_MAX_KPH: 65,
} as const;
