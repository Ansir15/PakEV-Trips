"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

interface BatteryGaugeProps {
  percent: number;
  label: string;
  className?: string;
}

export function BatteryGauge({ percent, label, className }: BatteryGaugeProps) {
  const prefersReducedMotion = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const isLow = clamped <= 20;

  return (
    <div
      className={cn("w-full space-y-1.5", className)}
      role="progressbar"
      aria-label={label}
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className="flex items-center justify-between text-sm font-medium">
        <span className="text-muted-foreground">{label}</span>
        <span className={isLow ? "text-accent-soft-foreground font-semibold" : "text-foreground"}>
          {clamped}%
        </span>
      </div>
      <div className="h-3 w-full overflow-hidden rounded-full bg-secondary">
        <motion.div
          className={cn("h-full rounded-full", isLow ? "bg-accent" : "bg-primary")}
          initial={prefersReducedMotion ? false : { width: 0 }}
          animate={{ width: `${clamped}%` }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        />
      </div>
    </div>
  );
}
