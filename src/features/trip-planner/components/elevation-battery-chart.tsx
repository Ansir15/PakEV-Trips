"use client";

import * as React from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { COPY } from "@/content/copy";

interface ProfilePoint {
  distanceKm: number;
  elevationM: number;
  socPercent: number;
  temperatureC: number;
}

interface ElevationBatteryChartProps {
  data: ProfilePoint[];
}

export function ElevationBatteryChart({ data }: ElevationBatteryChartProps) {
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        setMounted(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Downsample gently so mobile tooltips remain crisp without hundreds of points
  const chartData = React.useMemo(() => {
    if (data.length <= 60) {
      return data;
    }
    const step = Math.ceil(data.length / 60);
    return data.filter((_, idx) => idx % step === 0 || idx === data.length - 1);
  }, [data]);

  const copy = COPY.planResult.chart;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{copy.title}</CardTitle>
        <CardDescription>{copy.subtitle}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-72 w-full">
          {mounted ? (
            <ResponsiveContainer width="100%" height={280}>
              <ComposedChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="currentColor"
                  className="text-border"
                />
                <XAxis
                  dataKey="distanceKm"
                  tickFormatter={(v) => `${Math.round(Number(v))}${copy.distanceAxisLabel}`}
                  tick={{ fontSize: 12 }}
                />
                <YAxis
                  yAxisId="soc"
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 12 }}
                />
                <YAxis
                  yAxisId="elev"
                  orientation="right"
                  tickFormatter={(v) => `${v}m`}
                  tick={{ fontSize: 12 }}
                />
                <Tooltip
                  formatter={(value, name) => {
                    const num = Number(value ?? 0);
                    if (name === copy.batterySeriesLabel) {
                      return [`${Math.round(num)}%`, name];
                    }
                    return [`${Math.round(num)} m`, name ?? copy.elevationSeriesLabel];
                  }}
                  labelFormatter={(label) => `${Math.round(Number(label))} km`}
                />
                <Area
                  yAxisId="elev"
                  type="monotone"
                  dataKey="elevationM"
                  name={copy.elevationSeriesLabel}
                  fill="#94a3b8"
                  fillOpacity={0.22}
                  stroke="#64748b"
                  strokeWidth={1.5}
                />
                <Line
                  yAxisId="soc"
                  type="monotone"
                  dataKey="socPercent"
                  name={copy.batterySeriesLabel}
                  stroke="#15803d"
                  strokeWidth={3}
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          ) : (
            <Skeleton className="h-full w-full rounded-xl" />
          )}
        </div>
      </CardContent>
    </Card>
  );
}
