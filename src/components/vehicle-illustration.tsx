import { Bike, BusFront, CarFront } from "lucide-react";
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
        <svg
          viewBox="0 0 48 32"
          className="h-8 w-11 stroke-current"
          fill="none"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M8 22V12l8-6h14l6 10v6" />
          <path d="M16 6v10h18" />
          <circle cx="13" cy="24" r="4" />
          <circle cx="33" cy="24" r="4" />
        </svg>
      ) : (
        <CarFront className="h-8 w-8" aria-hidden="true" />
      )}
    </div>
  );
}
