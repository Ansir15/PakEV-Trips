import { Star } from "lucide-react";
import { COPY } from "@/content/copy";
import { cn } from "@/lib/utils";

interface RatingStarsProps {
  rating: number;
  reviewCount?: number;
  label?: string;
  className?: string;
}

export function RatingStars({ rating, reviewCount, label, className }: RatingStarsProps) {
  const clamped = Math.max(0, Math.min(5, rating));
  const roundedStars = Math.round(clamped);
  const ariaLabel = `${label ? `${label}: ` : ""}${COPY.rating.labelPrefix} ${clamped.toFixed(1)} ${COPY.rating.outOfFive}`;

  return (
    <div className={cn("inline-flex items-center gap-2", className)} aria-label={ariaLabel}>
      <div className="flex items-center gap-0.5" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((starIndex) => {
          const filled = starIndex <= roundedStars;
          return (
            <Star
              key={starIndex}
              className={cn(
                "h-4 w-4",
                filled ? "fill-accent text-accent" : "fill-transparent text-muted-foreground/40",
              )}
            />
          );
        })}
      </div>
      <span className="text-sm font-semibold text-foreground">{clamped.toFixed(1)}</span>
      {typeof reviewCount === "number" ? (
        <span className="text-sm text-muted-foreground">({reviewCount})</span>
      ) : null}
    </div>
  );
}
