import { Bike, BusFront, CarFront, CarTaxiFront } from "lucide-react";
import type { VehicleType } from "@/server/adapters/catalog";
import { cn } from "@/lib/utils";

interface VehicleIllustrationProps {
  vehicleType: VehicleType;
  imageUrl?: string | null;
  alt: string;
  className?: string;
}

export function VehicleIllustration({
  vehicleType,
  imageUrl,
  alt,
  className,
}: VehicleIllustrationProps) {
  if (imageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={imageUrl}
        alt={alt}
        className={cn("h-16 w-24 rounded-xl object-cover border border-border", className)}
      />
    );
  }

  return (
    <div
      aria-label={alt}
      className={cn(
        "flex h-16 w-24 shrink-0 items-center justify-center rounded-xl border border-border bg-secondary/70 text-primary",
        className,
      )}
    >
      {vehicleType === "bike" ? (
        <Bike className="h-8 w-8" aria-hidden="true" />
      ) : vehicleType === "van" ? (
        <BusFront className="h-8 w-8" aria-hidden="true" />
      ) : vehicleType === "rickshaw" ? (
        <CarTaxiFront className="h-8 w-8" aria-hidden="true" />
      ) : (
        <CarFront className="h-8 w-8" aria-hidden="true" />
      )}
    </div>
  );
}
