import { NextResponse } from "next/server";
import { getCatalogAdapter } from "@/server/adapters/catalog";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const vehicleType = searchParams.get("type")?.trim() || "";
  const brandId = searchParams.get("brandId")?.trim() || "";
  const modelId = searchParams.get("modelId")?.trim() || "";
  const query = searchParams.get("q")?.trim().toLowerCase() || "";

  const catalog = getCatalogAdapter();
  const [brands, models, vehicles] = await Promise.all([
    catalog.listBrands(),
    catalog.listModels(brandId || undefined),
    catalog.listVehicles(),
  ]);

  const filteredVehicles = vehicles.filter((vehicle) => {
    if (vehicleType && vehicle.vehicleType !== vehicleType) {
      return false;
    }
    if (brandId && vehicle.brandId !== brandId) {
      return false;
    }
    if (modelId && vehicle.modelId !== modelId) {
      return false;
    }
    if (query) {
      const haystack = `${vehicle.make} ${vehicle.model} ${vehicle.variant}`.toLowerCase();
      if (!haystack.includes(query)) {
        return false;
      }
    }
    return true;
  });

  const activeBrandIds = new Set(
    vehicles.filter((v) => !vehicleType || v.vehicleType === vehicleType).map((v) => v.brandId),
  );
  const filteredBrands = brands.filter((brand) => activeBrandIds.has(brand.id));

  const filteredModels = models.filter(
    (model) => !vehicleType || model.vehicleType === vehicleType,
  );

  return NextResponse.json({
    brands: filteredBrands,
    models: filteredModels,
    variants: filteredVehicles,
  });
}
