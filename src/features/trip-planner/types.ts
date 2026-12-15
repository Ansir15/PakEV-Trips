export interface TripInputDraft {
  vehicleId: string;
  startChargePercent: number;
  batteryHealthPercent: number;
  startPlaceId: string;
  destinationPlaceId: string;
}

export const DEFAULT_TRIP_DRAFT: TripInputDraft = {
  vehicleId: "byd-atto-3-extended",
  startChargePercent: 85,
  batteryHealthPercent: 96,
  startPlaceId: "islamabad",
  destinationPlaceId: "murree",
};
