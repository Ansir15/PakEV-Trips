"use client";

import { motion, useReducedMotion } from "framer-motion";
import { COPY } from "@/content/copy";
import { cn } from "@/lib/utils";

interface BatteryGaugeProps {
  chargePercent: number;
  healthPercent?: number;
  label?: string;
  healthLabel?: string;
  className?: string;
}

function clampPercent(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function BatteryGauge({
  chargePercent,
  healthPercent = 100,
  label = COPY.batteryGauge.chargeLabel,
  healthLabel = COPY.batteryGauge.healthLabel,
  className,
}: BatteryGaugeProps) {
  const prefersReducedMotion = useReducedMotion();
  const clampedCharge = clampPercent(chargePercent);
  const clampedHealth = clampPercent(healthPercent);
  const isLowCharge = clampedCharge <= 20;
  const isReducedHealth = clampedHealth < 80;

  // Inner SVG track width is 144px (from x=10 to x=154).
  const maxInnerWidth = 144;
  const chargeWidth = (clampedCharge / 100) * maxInnerWidth;
  const healthWidth = (clampedHealth / 100) * maxInnerWidth;

  return (
    <div className={cn("w-full space-y-3", className)}>
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-0.5">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <p
            className={cn(
              "text-2xl font-bold tracking-tight",
              isLowCharge ? "text-accent-soft-foreground" : "text-foreground",
            )}
          >
            {clampedCharge}%
          </p>
        </div>

        <div className="space-y-0.5 text-right">
          <p className="text-sm font-medium text-muted-foreground">{healthLabel}</p>
          <p
            className={cn(
              "text-lg font-semibold",
              isReducedHealth ? "text-accent-soft-foreground" : "text-primary",
            )}
          >
            {clampedHealth}%
          </p>
        </div>
      </div>

      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={clampedCharge}
        aria-valuemin={0}
        aria-valuemax={100}
        className="w-full"
      >
        <svg viewBox="0 0 180 64" className="h-16 w-full max-w-[260px]" aria-hidden="true">
          {/* Outer battery body */}
          <rect
            x="4"
            y="6"
            width="156"
            height="40"
            rx="10"
            className="fill-secondary stroke-border"
            strokeWidth="2"
          />
          {/* Battery positive cap */}
          <rect x="162" y="18" width="8" height="16" rx="3" className="fill-border" />
          {/* Animated charge level fill */}
          <motion.rect
            x="10"
            y="12"
            height="28"
            rx="6"
            className={isLowCharge ? "fill-accent" : "fill-primary"}
            initial={prefersReducedMotion ? false : { width: 0 }}
            animate={{ width: chargeWidth }}
            transition={{ duration: 0.45, ease: "easeOut" }}
          />
          {/* Health bar track below battery */}
          <rect x="10" y="53" width={maxInnerWidth} height="6" rx="3" className="fill-secondary" />
          {/* Animated battery health bar */}
          <motion.rect
            x="10"
            y="53"
            height="6"
            rx="3"
            className={isReducedHealth ? "fill-accent" : "fill-primary/70"}
            initial={prefersReducedMotion ? false : { width: 0 }}
            animate={{ width: healthWidth }}
            transition={{ duration: 0.5, delay: 0.05, ease: "easeOut" }}
          />
        </svg>
      </div>
    </div>
  );
}
