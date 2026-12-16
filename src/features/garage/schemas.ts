import { z } from "zod";

export const vehicleTypeSchema = z.enum(["car", "bike", "rickshaw", "van"]);

export const manualVehicleSchema = z.object({
  name: z.string().trim().min(2, "Enter a short vehicle name").max(80),
  vehicleType: vehicleTypeSchema,
  batteryKwhUsable: z.coerce
    .number()
    .min(0.5, "Battery size must be at least 0.5 kWh")
    .max(250, "Battery size cannot be above 250 kWh"),
  officialRangeKm: z.coerce
    .number()
    .int()
    .min(10, "Official range must be at least 10 km")
    .max(1500, "Official range cannot be above 1500 km"),
  weightKg: z.coerce
    .number()
    .int()
    .min(40, "Weight must be at least 40 kg")
    .max(5000, "Weight cannot be above 5000 kg"),
});

export const garageVehicleSchema = z
  .object({
    id: z.string().min(1),
    nickname: z.string().trim().min(1, "Enter a nickname").max(60),
    batteryHealthPercent: z.coerce.number().int().min(50).max(100).default(100),
    isDefault: z.boolean().default(false),
    source: z.enum(["catalog", "manual"]),
    variantId: z.string().min(1).optional(),
    manualVehicle: manualVehicleSchema.optional(),
    createdAt: z.string().min(1),
  })
  .superRefine((data, ctx) => {
    if (data.source === "catalog" && !data.variantId) {
      ctx.addIssue({
        code: "custom",
        path: ["variantId"],
        message: "Pick a vehicle variant.",
      });
    }
    if (data.source === "manual" && !data.manualVehicle) {
      ctx.addIssue({
        code: "custom",
        path: ["manualVehicle"],
        message: "Enter your vehicle details.",
      });
    }
  });

export type ManualVehicleInput = z.infer<typeof manualVehicleSchema>;
export type GarageVehicle = z.infer<typeof garageVehicleSchema>;
