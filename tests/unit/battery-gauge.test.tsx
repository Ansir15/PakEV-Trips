import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BatteryGauge } from "@/components/battery-gauge";

describe("BatteryGauge", () => {
  it("renders accessible battery progress bar with charge and health percentages", () => {
    render(<BatteryGauge chargePercent={85} healthPercent={94} label="Battery charge" />);
    const bar = screen.getByRole("progressbar", { name: "Battery charge" });
    expect(bar).toHaveAttribute("aria-valuenow", "85");
    expect(screen.getByText("85%")).toBeInTheDocument();
    expect(screen.getByText("94%")).toBeInTheDocument();
  });

  it("clamps charge and health values between 0 and 100", () => {
    const { rerender } = render(
      <BatteryGauge chargePercent={140} healthPercent={120} label="Battery charge" />,
    );
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "100");
    expect(screen.getAllByText("100%")).toHaveLength(2);

    rerender(<BatteryGauge chargePercent={-10} healthPercent={-5} label="Battery charge" />);
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
    expect(screen.getAllByText("0%")).toHaveLength(2);
  });
});
