import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BatteryGauge } from "@/components/battery-gauge";

describe("BatteryGauge", () => {
  it("renders accessible battery progress bar and clamps values", () => {
    render(<BatteryGauge percent={85} label="Battery level" />);
    const bar = screen.getByRole("progressbar", { name: "Battery level" });
    expect(bar).toHaveAttribute("aria-valuenow", "85");
    expect(screen.getByText("85%")).toBeInTheDocument();
  });

  it("clamps values above 100 and below 0", () => {
    const { rerender } = render(<BatteryGauge percent={140} label="Battery level" />);
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "100");

    rerender(<BatteryGauge percent={-10} label="Battery level" />);
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
  });
});
