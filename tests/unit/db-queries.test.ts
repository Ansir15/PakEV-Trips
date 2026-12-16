import { describe, expect, it, vi } from "vitest";
import { findChargingStationsWithinKm, type SqlExecutor } from "@/db/queries";

describe("findChargingStationsWithinKm DB helper", () => {
  it("executes the spatial SQL query and returns typed nearby station rows", async () => {
    const sampleRows = [
      {
        id: "m2-bhera-service-area",
        name: "M-2 Bhera Service Area (Sample)",
        city: "Bhera",
        province: "Punjab",
        status: "operational",
        max_power_kw: 120,
        latitude: 32.4563,
        longitude: 72.9056,
        distance_km: 12.4,
      },
    ];

    const execute = vi.fn().mockResolvedValue({ rows: sampleRows });
    const mockDb: SqlExecutor = { execute };

    const rows = await findChargingStationsWithinKm(32.5, 72.9, 50, mockDb);

    expect(execute).toHaveBeenCalledTimes(1);
    expect(rows).toEqual(sampleRows);
  });

  it("rejects out-of-range coordinates or non-positive search radius", async () => {
    const mockDb: SqlExecutor = { execute: vi.fn() };

    await expect(findChargingStationsWithinKm(100, 73, 25, mockDb)).rejects.toThrow(
      /Invalid latitude/,
    );
    await expect(findChargingStationsWithinKm(33, 200, 25, mockDb)).rejects.toThrow(
      /Invalid longitude/,
    );
    await expect(findChargingStationsWithinKm(33, 73, 0, mockDb)).rejects.toThrow(
      /Invalid radiusKm/,
    );
  });
});
